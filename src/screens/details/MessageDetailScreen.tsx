import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import firestore from '@react-native-firebase/firestore';
import { useAuth } from '../../contexts/AuthContext';
import { useMessages } from '../../contexts/MessageContext';
import Icon from 'react-native-vector-icons/Ionicons';
import { MessageDetailScreenProps } from '../../navigation/types';

const MessageDetailScreen: React.FC<MessageDetailScreenProps> = ({ route, navigation }) => {
  const { messageId } = route.params;
  const { user, isAnonymousMode } = useAuth();
  const { messages, markAsSeen, deleteMessage } = useMessages();
  const [message, setMessage] = useState<any>(null);
  const [otherUserName, setOtherUserName] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchMessageDetails = async () => {
      try {
        // First check if the message is in the context
        const contextMessage = messages.find(msg => msg.id === messageId);

        if (contextMessage) {
          setMessage(contextMessage);

          // Fetch the other user's name
          const otherUserId = contextMessage.senderId === user?.uid
            ? contextMessage.recipientId
            : contextMessage.senderId;

          const userDoc = await firestore().collection('users').doc(otherUserId).get();
          if (userDoc.exists) {
            setOtherUserName(userDoc.data()?.displayName || 'Unknown User');
          } else {
            setOtherUserName('Unknown User');
          }
        } else {
          // If not in context, fetch from Firestore
          const messageDoc = await firestore().collection('messages').doc(messageId).get();

          if (messageDoc.exists) {
            setMessage({ id: messageDoc.id, ...messageDoc.data() });

            // Fetch the other user's name
            const otherUserId = messageDoc.data()?.senderId === user?.uid
              ? messageDoc.data()?.recipientId
              : messageDoc.data()?.senderId;

            const userDoc = await firestore().collection('users').doc(otherUserId).get();
            if (userDoc.exists) {
              setOtherUserName(userDoc.data()?.displayName || 'Unknown User');
            } else {
              setOtherUserName('Unknown User');
            }
          } else {
            Alert.alert('Error', 'Message not found');
            navigation.goBack();
          }
        }

        // Mark message as seen if it's an incoming message
        if (contextMessage && contextMessage.recipientId === user?.uid && contextMessage.status !== 'seen') {
          await markAsSeen(messageId);
        }
      } catch (error) {
        console.error('Error fetching message details:', error);
        Alert.alert('Error', 'Failed to load message details');
      } finally {
        setLoading(false);
      }
    };

    fetchMessageDetails();
  }, [messageId, messages, user, markAsSeen, navigation]);

  const handleDeleteMessage = () => {
    Alert.alert(
      'Delete Message',
      'Are you sure you want to delete this message?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteMessage(messageId);
              navigation.goBack();
            } catch (error) {
              console.error('Error deleting message:', error);
              Alert.alert('Error', 'Failed to delete message');
            }
          },
        },
      ]
    );
  };

  const formatTimestamp = (timestamp: any) => {
    if (!timestamp) return '';

    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);

    return date.toLocaleString([], {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'sent':
        return 'Sent';
      case 'delivered':
        return 'Delivered';
      case 'seen':
        return 'Seen';
      default:
        return status;
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#6200ee" />
        <Text style={styles.loadingText}>Loading message...</Text>
      </View>
    );
  }

  const isIncoming = message?.recipientId === user?.uid;
  const shouldHideContent = message?.isEncrypted && isAnonymousMode;

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.messageHeader}>
          <View style={styles.userInfo}>
            <Text style={styles.direction}>
              {isIncoming ? 'From: ' : 'To: '}
              <Text style={styles.userName}>{otherUserName}</Text>
            </Text>
            <Text style={styles.timestamp}>
              {formatTimestamp(message?.timestamp)}
            </Text>
          </View>

          {message?.isEncrypted && (
            <View style={styles.encryptedBadge}>
              <Icon name="lock-closed" size={14} color="#6200ee" />
              <Text style={styles.encryptedText}>Encrypted</Text>
            </View>
          )}
        </View>

        <View style={styles.messageContent}>
          {shouldHideContent ? (
            <View style={styles.encryptedContainer}>
              <Icon name="lock-closed" size={40} color="#6200ee" />
              <Text style={styles.encryptedMessage}>
                This message is encrypted and can only be viewed in visible mode.
              </Text>
              <TouchableOpacity
                style={styles.visibilityButton}
                onPress={() => {
                  // Navigate to the Profile tab
                  navigation.getParent()?.navigate('Profile');
                }}
              >
                <Text style={styles.visibilityButtonText}>
                  Go to Settings
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            <Text style={styles.messageText}>{message?.content}</Text>
          )}
        </View>

        {!isIncoming && (
          <View style={styles.statusContainer}>
            <Icon
              name={message?.status === 'seen' ? 'checkmark-done' : 'checkmark'}
              size={16}
              color={message?.status === 'seen' ? '#6200ee' : '#999'}
            />
            <Text style={styles.statusText}>
              {getStatusText(message?.status)}
            </Text>
          </View>
        )}
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity
          style={styles.deleteButton}
          onPress={handleDeleteMessage}
        >
          <Icon name="trash-outline" size={20} color="#fff" />
          <Text style={styles.deleteButtonText}>Delete Message</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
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
  scrollContent: {
    flexGrow: 1,
    padding: 16,
  },
  messageHeader: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  userInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  direction: {
    fontSize: 16,
    color: '#666',
  },
  userName: {
    fontWeight: '600',
    color: '#333',
  },
  timestamp: {
    fontSize: 14,
    color: '#999',
  },
  encryptedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f0e6ff',
    alignSelf: 'flex-start',
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 12,
  },
  encryptedText: {
    fontSize: 12,
    color: '#6200ee',
    marginLeft: 4,
  },
  messageContent: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 16,
    minHeight: 200,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  messageText: {
    fontSize: 16,
    color: '#333',
    lineHeight: 24,
  },
  encryptedContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  encryptedMessage: {
    textAlign: 'center',
    fontSize: 16,
    color: '#666',
    marginTop: 16,
    marginBottom: 20,
  },
  visibilityButton: {
    backgroundColor: '#6200ee',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 20,
  },
  visibilityButtonText: {
    color: '#fff',
    fontWeight: '600',
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginTop: 8,
  },
  statusText: {
    fontSize: 14,
    color: '#999',
    marginLeft: 4,
  },
  footer: {
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#eee',
    backgroundColor: '#fff',
  },
  deleteButton: {
    backgroundColor: '#ff3b30',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    borderRadius: 8,
  },
  deleteButtonText: {
    color: '#fff',
    fontWeight: '600',
    marginLeft: 8,
  },
});

export default MessageDetailScreen;
