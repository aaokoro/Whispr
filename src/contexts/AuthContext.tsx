import React, { createContext, useState, useEffect, useContext } from 'react';
import auth from '@react-native-firebase/auth';
import firestore from '@react-native-firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface User {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
  isAnonymous: boolean;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, displayName: string) => Promise<void>;
  signOut: () => Promise<void>;
  toggleVisibility: () => Promise<void>;
  isAnonymousMode: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAnonymousMode, setIsAnonymousMode] = useState(false);

  useEffect(() => {
    // Load visibility preference
    const loadVisibilityPreference = async () => {
      try {
        const savedPreference = await AsyncStorage.getItem('isAnonymousMode');
        if (savedPreference !== null) {
          setIsAnonymousMode(JSON.parse(savedPreference));
        }
      } catch (error) {
        console.error('Error loading visibility preference:', error);
      }
    };

    loadVisibilityPreference();

    // Subscribe to auth state changes
    const unsubscribe = auth().onAuthStateChanged(async (firebaseUser) => {
      if (firebaseUser) {
        // User is signed in
        const userData: User = {
          uid: firebaseUser.uid,
          email: firebaseUser.email,
          displayName: firebaseUser.displayName,
          photoURL: firebaseUser.photoURL,
          isAnonymous: firebaseUser.isAnonymous,
        };
        setUser(userData);

        // Store user data in Firestore if it's a new user
        const userDoc = await firestore().collection('users').doc(firebaseUser.uid).get();
        if (!userDoc.exists) {
          await firestore().collection('users').doc(firebaseUser.uid).set({
            email: firebaseUser.email,
            displayName: firebaseUser.displayName,
            photoURL: firebaseUser.photoURL,
            createdAt: firestore.FieldValue.serverTimestamp(),
          });
        }
      } else {
        // User is signed out
        setUser(null);
      }
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  const signIn = async (email: string, password: string) => {
    try {
      await auth().signInWithEmailAndPassword(email, password);
    } catch (error) {
      throw error;
    }
  };

  const signUp = async (email: string, password: string, displayName: string) => {
    try {
      const userCredential = await auth().createUserWithEmailAndPassword(email, password);
      await userCredential.user.updateProfile({ displayName });
    } catch (error) {
      throw error;
    }
  };

  const signOut = async () => {
    try {
      await auth().signOut();
    } catch (error) {
      throw error;
    }
  };

  const toggleVisibility = async () => {
    try {
      const newMode = !isAnonymousMode;
      setIsAnonymousMode(newMode);
      await AsyncStorage.setItem('isAnonymousMode', JSON.stringify(newMode));
    } catch (error) {
      console.error('Error toggling visibility:', error);
      throw error;
    }
  };

  const value = {
    user,
    loading,
    signIn,
    signUp,
    signOut,
    toggleVisibility,
    isAnonymousMode,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
