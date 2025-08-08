import React, { createContext, useState, useEffect, useContext } from 'react';
import firestore from '@react-native-firebase/firestore';
import { useAuth } from './AuthContext';
import EncryptedStorage from 'react-native-encrypted-storage';

interface Message {
  id: string;
  senderId: string;
  recipientId: string;
  content: string;
  timestamp: any;
  status: 'draft' | 'sent' | 'delivered' | 'seen';
  isEncrypted: boolean;
}

interface Draft {
  id: string;
  recipientId: string;
  content: string;
  lastUpdated: any;
}

interface MessageContextType {
  messages: Message[];
  drafts: Draft[];
  unreadCount: number;
  unsendCount: number;
  saveDraft: (recipientId: string, content: string) => Promise<void>;
  sendMessage: (recipientId: string, content: string, isEncrypted?: boolean) => Promise<string>;
  markAsSeen: (messageId: string) => Promise<void>;
  deleteDraft: (draftId: string) => Promise<void>;
  deleteMessage: (messageId: string) => Promise<void>;
}

const MessageContext = createContext<MessageContextType | undefined>(undefined);

export const useMessages = () => {
  const context = useContext(MessageContext);
  if (context === undefined) {
    throw new Error('useMessages must be used within a MessageProvider');
  }
  return context;
};

export const MessageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isAnonymousMode } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [unsendCount, setUnsendCount] = useState(0);

  // Load and sync messages from Firestore
  useEffect(() => {
    if (!user) return;

    // Subscribe to messages where user is recipient
    const unsubscribeIncoming = firestore()
      .collection('messages')
      .where('recipientId', '==', user.uid)
      .onSnapshot((snapshot) => {
        const incomingMessages = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        })) as Message[];

        // Count unread messages
        const unread = incomingMessages.filter(
          (msg) => msg.status !== 'seen'
        ).length;
        setUnreadCount(unread);

        // Update messages state
        setMessages((prevMessages) => {
          const outgoingMessages = prevMessages.filter(
            (msg) => msg.senderId === user.uid
          );
          return [...outgoingMessages, ...incomingMessages];
        });
      });

    // Subscribe to messages where user is sender
    const unsubscribeOutgoing = firestore()
      .collection('messages')
      .where('senderId', '==', user.uid)
      .onSnapshot((snapshot) => {
        const outgoingMessages = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        })) as Message[];

        // Count unsent/undelivered messages
        const unsent = outgoingMessages.filter(
          (msg) => msg.status === 'sent'
        ).length;
        setUnsendCount(unsent);

        // Update messages state
        setMessages((prevMessages) => {
          const incomingMessages = prevMessages.filter(
            (msg) => msg.recipientId === user.uid
          );
          return [...incomingMessages, ...outgoingMessages];
        });
      });

    // Load drafts from encrypted storage
    const loadDrafts = async () => {
      try {
        const draftsJson = await EncryptedStorage.getItem('message_drafts');
        if (draftsJson) {
          const loadedDrafts = JSON.parse(draftsJson);
          setDrafts(loadedDrafts);
        }
      } catch (error) {
        console.error('Error loading drafts:', error);
      }
    };

    loadDrafts();

    return () => {
      unsubscribeIncoming();
      unsubscribeOutgoing();
    };
  }, [user]);

  // Save drafts to encrypted storage whenever they change
  useEffect(() => {
    if (drafts.length > 0) {
      const saveDraftsToStorage = async () => {
        try {
          await EncryptedStorage.setItem('message_drafts', JSON.stringify(drafts));
        } catch (error) {
          console.error('Error saving drafts:', error);
        }
      };

      saveDraftsToStorage();
    }
  }, [drafts]);

  const saveDraft = async (recipientId: string, content: string) => {
    if (!user) throw new Error('User must be authenticated');

    try {
      // Check if draft already exists for this recipient
      const existingDraftIndex = drafts.findIndex(
        (draft) => draft.recipientId === recipientId
      );

      const timestamp = new Date().toISOString();

      if (existingDraftIndex >= 0) {
        // Update existing draft
        const updatedDrafts = [...drafts];
        updatedDrafts[existingDraftIndex] = {
          ...updatedDrafts[existingDraftIndex],
          content,
          lastUpdated: timestamp,
        };
        setDrafts(updatedDrafts);
      } else {
        // Create new draft
        const newDraft: Draft = {
          id: Math.random().toString(36).substring(2, 15),
          recipientId,
          content,
          lastUpdated: timestamp,
        };
        setDrafts([...drafts, newDraft]);
      }

      // Sync draft to Firebase if not in anonymous mode
      if (!isAnonymousMode) {
        await firestore().collection('drafts').doc(user.uid + '_' + recipientId).set({
          senderId: user.uid,
          recipientId,
          content,
          lastUpdated: firestore.FieldValue.serverTimestamp(),
        });
      }
    } catch (error) {
      console.error('Error saving draft:', error);
      throw error;
    }
  };

  const sendMessage = async (recipientId: string, content: string, isEncrypted = false) => {
    if (!user) throw new Error('User must be authenticated');

    try {
      // Create new message in Firestore
      const messageRef = await firestore().collection('messages').add({
        senderId: user.uid,
        recipientId,
        content,
        timestamp: firestore.FieldValue.serverTimestamp(),
        status: 'sent',
        isEncrypted,
      });

      // Delete draft if it exists
      deleteDraft(recipientId);

      return messageRef.id;
    } catch (error) {
      console.error('Error sending message:', error);
      throw error;
    }
  };

  const markAsSeen = async (messageId: string) => {
    try {
      await firestore().collection('messages').doc(messageId).update({
        status: 'seen',
      });
    } catch (error) {
      console.error('Error marking message as seen:', error);
      throw error;
    }
  };

  const deleteDraft = async (draftId: string) => {
    try {
      // Remove from local state
      const updatedDrafts = drafts.filter((draft) => draft.id !== draftId);
      setDrafts(updatedDrafts);

      // Update encrypted storage
      await EncryptedStorage.setItem('message_drafts', JSON.stringify(updatedDrafts));

      // Remove from Firebase if not in anonymous mode
      if (user && !isAnonymousMode) {
        const draft = drafts.find((d) => d.id === draftId);
        if (draft) {
          await firestore().collection('drafts').doc(user.uid + '_' + draft.recipientId).delete();
        }
      }
    } catch (error) {
      console.error('Error deleting draft:', error);
      throw error;
    }
  };

  const deleteMessage = async (messageId: string) => {
    try {
      await firestore().collection('messages').doc(messageId).delete();
    } catch (error) {
      console.error('Error deleting message:', error);
      throw error;
    }
  };

  const value = {
    messages,
    drafts,
    unreadCount,
    unsendCount,
    saveDraft,
    sendMessage,
    markAsSeen,
    deleteDraft,
    deleteMessage,
  };

  return <MessageContext.Provider value={value}>{children}</MessageContext.Provider>;
};
