import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Switch,
} from 'react-native';
import firestore from '@react-native-firebase/firestore';
import { useAuth } from '../../contexts/AuthContext';
import { useMessages } from '../../contexts/MessageContext';
import Icon from 'react-native-vector-icons/Ionicons';

interface DraftDetailScreenProps {
  route: {
    params: {
      draftId: string;
    };
  };
  navigation: any;
}

const DraftDetailScreen: React.FC<DraftDetailScreenProps> = ({ route, navigation }) => {
  const { draftId } = route.params;
  const { user } = useAuth();
  const { drafts, saveDraft, deleteDraft, sendMessage } = useMessages();

  const [draft, setDraft] = useState<any>(null);
  const [content, setContent] = useState('');
  const [recipientName, setRecipientName] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [sending, setSending] = useState(false);
  const [encrypt, setEncrypt] = useState(false);

  useEffect(() => {
    const fetchDraftDetails = async () => {
      try {
        // Find the draft in the context
        const foundDraft = drafts.find(d => d.id === draftId);

        if (foundDraft) {
          setDraft(foundDraft);
          setContent(foundDraft.content);

          // Fetch recipient name
          const userDoc = await firestore()
            .collection('users')
            .doc(foundDraft.recipientId)
            .get();

          if (userDoc.exists) {
            setRecipientName(userDoc.data()?.displayName || 'Unknown User');
          } else {
            setRecipientName('Unknown User');
          }
        } else {
          Alert.alert('Error', 'Draft not found');
          navigation.goBack();
        }
      } catch (error) {
        console.error('Error fetching draft details:', error);
        Alert.alert('Error', 'Failed to load draft details');
      } finally {
        setLoading(false);
      }
    };

    fetchDraftDetails();
  }, [draftId, drafts, navigation]);

  const handleSaveDraft = async () => {
    if (!content.trim()) {
      Alert.alert('Error', 'Message content cannot be empty');
      return;
    }

    try {
      setSaving(true);
      await saveDraft(draft.recipientId, content);
      Alert.alert('Success', 'Draft saved successfully');
    } catch (error) {
      console.error('Error saving draft:', error);
      Alert.alert('Error', 'Failed to save draft');
    } finally {
      setSaving(false);
    }
  };

  const handleSendMessage = async () => {
    if (!content.trim()) {
      Alert.alert('Error', 'Message content cannot be empty');
      return;
    }

    Alert.alert(
      'Send Message',
      `Send this message to ${recipientName}?`,
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Send',
          onPress: async () => {
            try {
              setSending(true);
              await sendMessage(draft.recipientId, content, encrypt);
              Alert.alert('Success', 'Message sent successfully', [
                { text: 'OK', onPress: () => navigation.goBack() }
              ]);
            } catch (error) {
              console.error('Error sending message:', error);
              Alert.alert('Error', 'Failed to send message');
              setSending(false);
            }
          },
        },
      ]
    );
  };

  const handleDeleteDraft = () => {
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
              await deleteDraft(draftId);
              navigation.goBack();
            } catch (error) {
              console.error('Error deleting draft:', error);
              Alert.alert('Error', 'Failed to delete draft');
            }
          },
        },
      ]
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#6200ee" />
        <Text style={styles.loadingText}>Loading draft...</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <Text style={styles.recipient}>
            To: <Text style={styles.recipientName}>{recipientName}</Text>
          </Text>
          <Text style={styles.draftLabel}>Draft</Text>
        </View>

        <View style={styles.messageContainer}>
          <TextInput
            style={styles.messageInput}
            placeholder="Type your message here..."
            value={content}
            onChangeText={setContent}
            multiline
            textAlignVertical="top"
          />
        </View>

        <View style={styles.encryptionContainer}>
          <View style={styles.encryptionInfo}>
            <Icon name={encrypt ? 'lock-closed' : 'lock-open'} size={20} color="#6200ee" />
            <Text style={styles.encryptionText}>Encrypt Message</Text>
          </View>
          <Switch
            value={encrypt}
            onValueChange={setEncrypt}
            trackColor={{ false: '#d1d1d1', true: '#b388ff' }}
            thumbColor={encrypt ? '#6200ee' : '#f4f3f4'}
          />
        </View>

        <Text style={styles.lastSaved}>
          Last saved: {new Date(draft.lastUpdated).toLocaleString()}
        </Text>
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity
          style={styles.deleteButton}
          onPress={handleDeleteDraft}
        >
          <Icon name="trash-outline" size={20} color="#ff3b30" />
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.saveButton, saving && styles.disabledButton]}
          onPress={handleSaveDraft}
          disabled={saving}
        >
          <Text style={styles.saveButtonText}>
            {saving ? 'Saving...' : 'Save Draft'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.sendButton, sending && styles.disabledButton]}
          onPress={handleSendMessage}
          disabled={sending}
        >
          <Text style={styles.sendButtonText}>
            {sending ? 'Sending...' : 'Send'}
          </Text>
          {!sending && <Icon name="send" size={16} color="#fff" style={styles.sendIcon} />}
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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
  recipient: {
    fontSize: 16,
    color: '#666',
  },
  recipientName: {
    fontWeight: '600',
    color: '#333',
  },
  draftLabel: {
    fontSize: 14,
    color: '#6200ee',
    fontWeight: '600',
    backgroundColor: '#f0e6ff',
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 12,
  },
  messageContainer: {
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
  messageInput: {
    fontSize: 16,
    color: '#333',
    minHeight: 200,
    textAlignVertical: 'top',
    lineHeight: 24,
  },
  encryptionContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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
  encryptionInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  encryptionText: {
    fontSize: 16,
    color: '#333',
    marginLeft: 8,
  },
  lastSaved: {
    fontSize: 12,
    color: '#999',
    textAlign: 'center',
    marginBottom: 16,
  },
  footer: {
    flexDirection: 'row',
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#eee',
    backgroundColor: '#fff',
  },
  deleteButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#ff3b30',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  saveButton: {
    flex: 1,
    backgroundColor: '#f0f0f0',
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  saveButtonText: {
    color: '#333',
    fontWeight: '600',
  },
  sendButton: {
    flex: 1,
    backgroundColor: '#6200ee',
    borderRadius: 8,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendButtonText: {
    color: '#fff',
    fontWeight: '600',
  },
  sendIcon: {
    marginLeft: 8,
  },
  disabledButton: {
    opacity: 0.6,
  },
});

export default DraftDetailScreen;
