import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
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

interface UserDetailScreenProps {
  route: {
    params: {
      userId: string;
    };
  };
  navigation: any;
}

const UserDetailScreen: React.FC<UserDetailScreenProps> = ({ route, navigation }) => {
  const { userId } = route.params;
  const { user, isAnonymousMode } = useAuth();
  const { saveDraft, sendMessage } = useMessages();

  const [userData, setUserData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [encrypt, setEncrypt] = useState(false);

  useEffect(() => {
    const fetchUserDetails = async () => {
      try {
        const userDoc = await firestore().collection('users').doc(userId).get();

        if (userDoc.exists) {
          setUserData({ id: userDoc.id, ...userDoc.data() });
        } else {
          Alert.alert('Error', 'User not found');
          navigation.goBack();
        }
      } catch (error) {
        console.error('Error fetching user details:', error);
        Alert.alert('Error', 'Failed to load user details');
      } finally {
        setLoading(false);
      }
    };

    fetchUserDetails();
  }, [userId, navigation]);

  const handleSendMessage = async () => {
    if (!message.trim()) {
      Alert.alert('Error', 'Message cannot be empty');
      return;
    }

    try {
      setSending(true);
      await sendMessage(userId, message, encrypt);
      Alert.alert('Success', 'Message sent successfully');
      setMessage('');
    } catch (error) {
      console.error('Error sending message:', error);
      Alert.alert('Error', 'Failed to send message');
    } finally {
      setSending(false);
    }
  };

  const handleSaveDraft = async () => {
    if (!message.trim()) {
      Alert.alert('Error', 'Message cannot be empty');
      return;
    }

    try {
      await saveDraft(userId, message);
      Alert.alert('Success', 'Draft saved successfully');
    } catch (error) {
      console.error('Error saving draft:', error);
      Alert.alert('Error', 'Failed to save draft');
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#6200ee" />
        <Text style={styles.loadingText}>Loading user details...</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.profileCard}>
          <View style={styles.avatarContainer}>
            <Text style={styles.avatarText}>
              {userData?.displayName ? userData.displayName[0].toUpperCase() : '?'}
            </Text>
          </View>

          <Text style={styles.userName}>{userData?.displayName}</Text>
          {!isAnonymousMode && (
            <Text style={styles.userEmail}>{userData?.email}</Text>
          )}

          <View style={styles.userStats}>
            <View style={styles.statItem}>
              <Icon name="time-outline" size={16} color="#666" />
              <Text style={styles.statText}>
                Last active: {userData?.lastActive
                  ? new Date(userData.lastActive.toDate()).toLocaleString()
                  : 'Unknown'}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.messageCard}>
          <Text style={styles.messageTitle}>Send a Message</Text>

          <TextInput
            style={styles.messageInput}
            placeholder="Type your message here..."
            value={message}
            onChangeText={setMessage}
            multiline
            textAlignVertical="top"
          />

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

          <View style={styles.messageActions}>
            <TouchableOpacity
              style={styles.draftButton}
              onPress={handleSaveDraft}
            >
              <Text style={styles.draftButtonText}>Save as Draft</Text>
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
        </View>
      </ScrollView>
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
  profileCard: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 20,
    alignItems: 'center',
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  avatarContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#6200ee',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  avatarText: {
    color: '#fff',
    fontSize: 32,
    fontWeight: 'bold',
  },
  userName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  userEmail: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  userStats: {
    marginTop: 16,
    width: '100%',
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  statText: {
    fontSize: 14,
    color: '#666',
    marginLeft: 8,
  },
  messageCard: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  messageTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 16,
  },
  messageInput: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    minHeight: 120,
    textAlignVertical: 'top',
    backgroundColor: '#fafafa',
    marginBottom: 16,
  },
  encryptionContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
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
  messageActions: {
    flexDirection: 'row',
  },
  draftButton: {
    flex: 1,
    backgroundColor: '#f0f0f0',
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  draftButtonText: {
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

export default UserDetailScreen;
