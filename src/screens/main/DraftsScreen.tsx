import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
} from 'react-native';
import firestore from '@react-native-firebase/firestore';
import { useAuth } from '../../contexts/AuthContext';
import { useMessages } from '../../contexts/MessageContext';
import Icon from 'react-native-vector-icons/Ionicons';

interface DraftWithUserInfo {
  id: string;
  recipientId: string;
  content: string;
  lastUpdated: any;
  recipientName: string;
}

interface DraftsScreenProps {
  navigation: any;
}

const DraftsScreen: React.FC<DraftsScreenProps> = ({ navigation }) => {
  const { user } = useAuth();
  const { drafts, deleteDraft, sendMessage } = useMessages();
  const [draftsWithUserInfo, setDraftsWithUserInfo] = useState<DraftWithUserInfo[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchRecipientNames = async () => {
      if (drafts.length === 0) {
        setDraftsWithUserInfo([]);
        setLoading(false);
        return;
      }

      try {
        const draftsWithNames: DraftWithUserInfo[] = [];

        for (const draft of drafts) {
          try {
            const userDoc = await firestore()
              .collection('users')
              .doc(draft.recipientId)
              .get();

            const recipientName = userDoc.exists
              ? userDoc.data()?.displayName || 'Unknown User'
              : 'Unknown User';

            draftsWithNames.push({
              ...draft,
              recipientName,
            });
          } catch (error) {
            console.error(`Error fetching recipient ${draft.recipientId}:`, error);
            draftsWithNames.push({
              ...draft,
              recipientName: 'Unknown User',
            });
          }
        }

        // Sort by last updated (newest first)
        draftsWithNames.sort((a, b) => {
          const timeA = new Date(a.lastUpdated).getTime();
          const timeB = new Date(b.lastUpdated).getTime();
          return timeB - timeA;
        });

        setDraftsWithUserInfo(draftsWithNames);
      } catch (error) {
        console.error('Error processing drafts:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchRecipientNames();
  }, [drafts]);

  const handleDraftPress = (draft: DraftWithUserInfo) => {
    navigation.navigate('DraftDetail', { draftId: draft.id });
  };

  const handleSendDraft = (draft: DraftWithUserInfo) => {
    Alert.alert(
      'Send Message',
      `Send this message to ${draft.recipientName}?`,
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Send',
          onPress: async () => {
            try {
              await sendMessage(draft.recipientId, draft.content);
              Alert.alert('Success', 'Message sent successfully');
            } catch (error) {
              console.error('Error sending message:', error);
              Alert.alert('Error', 'Failed to send message. Please try again.');
            }
          },
        },
      ]
    );
  };

  const handleDeleteDraft = (draft: DraftWithUserInfo) => {
    Alert.alert(
      'Delete Draft',
      'Are you sure you want to delete this draft?',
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
              await deleteDraft(draft.id);
            } catch (error) {
              console.error('Error deleting draft:', error);
              Alert.alert('Error', 'Failed to delete draft. Please try again.');
            }
          },
        },
      ]
    );
  };

  const renderDraftItem = ({ item }: { item: DraftWithUserInfo }) => {
    const formattedDate = new Date(item.lastUpdated).toLocaleString([], {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

    return (
      <View style={styles.draftCard}>
        <TouchableOpacity
          style={styles.draftContent}
          onPress={() => handleDraftPress(item)}
        >
          <View style={styles.draftHeader}>
            <Text style={styles.recipientName}>To: {item.recipientName}</Text>
            <Text style={styles.draftDate}>{formattedDate}</Text>
          </View>
          <Text style={styles.draftPreview} numberOfLines={2}>
            {item.content}
          </Text>
        </TouchableOpacity>

        <View style={styles.draftActions}>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => handleSendDraft(item)}
          >
            <Icon name="send" size={20} color="#6200ee" />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => handleDeleteDraft(item)}
          >
            <Icon name="trash-outline" size={20} color="#ff3b30" />
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <FlatList
        data={draftsWithUserInfo}
        renderItem={renderDraftItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContainer}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Icon name="document-text-outline" size={50} color="#ccc" />
            <Text style={styles.emptyText}>No drafts</Text>
            <Text style={styles.emptySubtext}>
              Unsent messages will appear here
            </Text>
          </View>
        }
      />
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
  draftCard: {
    backgroundColor: '#fff',
    borderRadius: 10,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  draftContent: {
    padding: 16,
  },
  draftHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  recipientName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  draftDate: {
    fontSize: 12,
    color: '#999',
  },
  draftPreview: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
  draftActions: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: '#eee',
  },
  actionButton: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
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

export default DraftsScreen;
