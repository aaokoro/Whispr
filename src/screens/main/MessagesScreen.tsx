import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import firestore from '@react-native-firebase/firestore';
import { useAuth } from '../../contexts/AuthContext';
import { useMessages } from '../../contexts/MessageContext';
import Icon from 'react-native-vector-icons/Ionicons';

interface MessagePreview {
  id: string;
  senderId: string;
  recipientId: string;
  content: string;
  timestamp: any;
  status: 'draft' | 'sent' | 'delivered' | 'seen';
  isEncrypted: boolean;
  senderName?: string;
}

interface MessagesScreenProps {
  navigation: any;
}

const MessagesScreen: React.FC<MessagesScreenProps> = ({ navigation }) => {
  const { user, isAnonymousMode } = useAuth();
  const { messages, markAsSeen } = useMessages();
  const [messagePreviews, setMessagePreviews] = useState<MessagePreview[]>([]);
  const [loading, setLoading] = useState(true);
  const [userNames, setUserNames] = useState<Record<string, string>>({});

  useEffect(() => {
    if (messages.length > 0) {
      // Get unique user IDs from messages
      const userIds = new Set<string>();
      messages.forEach(message => {
        if (message.senderId !== user?.uid) {
          userIds.add(message.senderId);
        }
        if (message.recipientId !== user?.uid) {
          userIds.add(message.recipientId);
        }
      });

      // Fetch user names
      const fetchUserNames = async () => {
        const namesMap: Record<string, string> = {};

        for (const id of userIds) {
          try {
            const userDoc = await firestore().collection('users').doc(id).get();
            if (userDoc.exists) {
              namesMap[id] = userDoc.data()?.displayName || 'Unknown User';
            }
          } catch (error) {
            console.error(`Error fetching user ${id}:`, error);
          }
        }

        setUserNames(namesMap);
      };

      fetchUserNames();

      // Group messages by conversation (same sender/recipient pair)
      const conversations = new Map<string, MessagePreview[]>();

      messages.forEach(message => {
        const otherUserId = message.senderId === user?.uid
          ? message.recipientId
          : message.senderId;

        const key = [user?.uid, otherUserId].sort().join('-');

        if (!conversations.has(key)) {
          conversations.set(key, []);
        }

        conversations.get(key)?.push({
          ...message,
          senderName: message.senderId === user?.uid ? 'You' : userNames[message.senderId],
        });
      });

      // Get the most recent message from each conversation
      const previews: MessagePreview[] = [];

      conversations.forEach(convoMessages => {
        // Sort by timestamp (newest first)
        const sorted = [...convoMessages].sort((a, b) => {
          const timeA = a.timestamp?.toDate?.() || new Date(0);
          const timeB = b.timestamp?.toDate?.() || new Date(0);
          return timeB.getTime() - timeA.getTime();
        });

        if (sorted.length > 0) {
          previews.push(sorted[0]);
        }
      });

      setMessagePreviews(previews);
      setLoading(false);
    } else {
      setMessagePreviews([]);
      setLoading(false);
    }
  }, [messages, user, userNames]);

  const handleMessagePress = async (message: MessagePreview) => {
    // If this is an unread message to the current user, mark it as seen
    if (message.recipientId === user?.uid && message.status !== 'seen') {
      await markAsSeen(message.id);
    }

    // Navigate to message detail
    navigation.navigate('MessageDetail', { messageId: message.id });
  };

  const getMessagePreview = (content: string, isEncrypted: boolean) => {
    if (isEncrypted && isAnonymousMode) {
      return '[Encrypted message]';
    }

    // Truncate long messages
    return content.length > 40 ? content.substring(0, 40) + '...' : content;
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'sent':
        return <Icon name="checkmark" size={16} color="#999" />;
      case 'delivered':
        return <Icon name="checkmark-done" size={16} color="#999" />;
      case 'seen':
        return <Icon name="checkmark-done" size={16} color="#6200ee" />;
      default:
        return null;
    }
  };

  const renderMessageItem = ({ item }: { item: MessagePreview }) => {
    const isIncoming = item.recipientId === user?.uid;
    const otherUserId = isIncoming ? item.senderId : item.recipientId;
    const otherUserName = userNames[otherUserId] || 'Unknown User';

    return (
      <TouchableOpacity
        style={[
          styles.messageCard,
          isIncoming && item.status !== 'seen' && styles.unreadMessage,
        ]}
        onPress={() => handleMessagePress(item)}
      >
        <View style={styles.userAvatar}>
          <Text style={styles.avatarText}>
            {otherUserName ? otherUserName[0].toUpperCase() : '?'}
          </Text>
        </View>

        <View style={styles.messageInfo}>
          <View style={styles.messageHeader}>
            <Text style={styles.userName}>{otherUserName}</Text>
            <Text style={styles.messageTime}>
              {item.timestamp?.toDate?.()
                ? new Date(item.timestamp.toDate()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                : ''}
            </Text>
          </View>

          <View style={styles.messagePreview}>
            {isIncoming ? null : getStatusIcon(item.status)}
            <Text
              style={[
                styles.previewText,
                isIncoming && item.status !== 'seen' && styles.unreadText,
              ]}
              numberOfLines={1}
            >
              {isIncoming ? '' : 'You: '}
              {getMessagePreview(item.content, item.isEncrypted)}
            </Text>
            {item.isEncrypted && (
              <Icon name="lock-closed" size={14} color="#999" style={styles.encryptedIcon} />
            )}
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#6200ee" />
          <Text style={styles.loadingText}>Loading messages...</Text>
        </View>
      ) : (
        <FlatList
          data={messagePreviews}
          renderItem={renderMessageItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContainer}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Icon name="chatbubble-ellipses-outline" size={50} color="#ccc" />
              <Text style={styles.emptyText}>No messages yet</Text>
              <Text style={styles.emptySubtext}>
                Your conversations will appear here
              </Text>
            </View>
          }
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  listContainer: {
    padding: 16,
    paddingBottom: 20,
  },
  messageCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  unreadMessage: {
    backgroundColor: '#f0e6ff',
  },
  userAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#6200ee',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
  },
  messageInfo: {
    flex: 1,
    marginLeft: 16,
  },
  messageHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  userName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  messageTime: {
    fontSize: 12,
    color: '#999',
  },
  messagePreview: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  previewText: {
    fontSize: 14,
    color: '#666',
    flex: 1,
    marginLeft: 4,
  },
  unreadText: {
    fontWeight: '600',
    color: '#333',
  },
  encryptedIcon: {
    marginLeft: 6,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#666',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  emptyText: {
    marginTop: 10,
    fontSize: 18,
    fontWeight: '500',
    color: '#999',
  },
  emptySubtext: {
    marginTop: 5,
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
  },
});

export default MessagesScreen;
