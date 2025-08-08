import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import Icon from 'react-native-vector-icons/Ionicons';
import { NavigationContainer } from '@react-navigation/native';

// Auth Screens
import LoginScreen from '../screens/auth/LoginScreen';
import RegisterScreen from '../screens/auth/RegisterScreen';

// Main Screens
import HomeScreen from '../screens/main/HomeScreen';
import MessagesScreen from '../screens/main/MessagesScreen';
import DraftsScreen from '../screens/main/DraftsScreen';
import ProfileScreen from '../screens/main/ProfileScreen';

// Detail Screens
import MessageDetailScreen from '../screens/details/MessageDetailScreen';
import DraftDetailScreen from '../screens/details/DraftDetailScreen';
import UserDetailScreen from '../screens/details/UserDetailScreen';

// Context
import { useAuth } from '../contexts/AuthContext';
import { useMessages } from '../contexts/MessageContext';

// Import navigation types
import {
  RootStackParamList,
  AuthStackParamList,
  HomeStackParamList,
  MessagesStackParamList,
  DraftsStackParamList,
  ProfileStackParamList,
  MainTabParamList
} from './types';

// Create navigators with proper typing
const RootStack = createNativeStackNavigator<RootStackParamList>();
const AuthStack = createNativeStackNavigator<AuthStackParamList>();
const HomeStack = createNativeStackNavigator<HomeStackParamList>();
const MessagesStack = createNativeStackNavigator<MessagesStackParamList>();
const DraftsStack = createNativeStackNavigator<DraftsStackParamList>();
const ProfileStack = createNativeStackNavigator<ProfileStackParamList>();
const MainTab = createBottomTabNavigator<MainTabParamList>();

const AuthNavigator = () => {
  return (
    <AuthStack.Navigator screenOptions={{ headerShown: false }}>
      <AuthStack.Screen name="Login" component={LoginScreen} />
      <AuthStack.Screen name="Register" component={RegisterScreen} />
    </AuthStack.Navigator>
  );
};

const HomeStackNavigator = () => {
  return (
    <HomeStack.Navigator>
      <HomeStack.Screen name="HomeScreen" component={HomeScreen} options={{ title: 'Home' }} />
      <HomeStack.Screen name="UserDetail" component={UserDetailScreen} options={{ title: 'User Profile' }} />
    </HomeStack.Navigator>
  );
};

const MessagesStackNavigator = () => {
  return (
    <MessagesStack.Navigator>
      <MessagesStack.Screen name="MessagesScreen" component={MessagesScreen} options={{ title: 'Messages' }} />
      <MessagesStack.Screen name="MessageDetail" component={MessageDetailScreen} options={{ title: 'Message' }} />
    </MessagesStack.Navigator>
  );
};

const DraftsStackNavigator = () => {
  return (
    <DraftsStack.Navigator>
      <DraftsStack.Screen name="DraftsScreen" component={DraftsScreen} options={{ title: 'Drafts' }} />
      <DraftsStack.Screen name="DraftDetail" component={DraftDetailScreen} options={{ title: 'Draft' }} />
    </DraftsStack.Navigator>
  );
};

const ProfileStackNavigator = () => {
  return (
    <ProfileStack.Navigator>
      <ProfileStack.Screen name="ProfileScreen" component={ProfileScreen} options={{ title: 'Profile' }} />
    </ProfileStack.Navigator>
  );
};

const MainNavigator = () => {
  const { unreadCount, unsendCount } = useMessages();

  return (
    <MainTab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName: string = 'circle'; // Default icon

          if (route.name === 'Home') {
            iconName = focused ? 'home' : 'home-outline';
          } else if (route.name === 'Messages') {
            iconName = focused ? 'chatbubble' : 'chatbubble-outline';
          } else if (route.name === 'Drafts') {
            iconName = focused ? 'document-text' : 'document-text-outline';
          } else if (route.name === 'Profile') {
            iconName = focused ? 'person' : 'person-outline';
          }

          return <Icon name={iconName} size={size} color={color} />;
        },
      })}
    >
      <MainTab.Screen name="Home" component={HomeStackNavigator} />
      <MainTab.Screen
        name="Messages"
        component={MessagesStackNavigator}
        options={{
          tabBarBadge: unreadCount > 0 ? unreadCount : undefined
        }}
      />
      <MainTab.Screen
        name="Drafts"
        component={DraftsStackNavigator}
        options={{
          tabBarBadge: unsendCount > 0 ? unsendCount : undefined
        }}
      />
      <MainTab.Screen name="Profile" component={ProfileStackNavigator} />
    </MainTab.Navigator>
  );
};

const AppNavigator = () => {
  const { user, loading } = useAuth();

  if (loading) {
    // You could return a loading screen here
    return null;
  }

  return (
    <NavigationContainer>
      <RootStack.Navigator screenOptions={{ headerShown: false }}>
        {user ? (
          <RootStack.Screen name="Main" component={MainNavigator} />
        ) : (
          <RootStack.Screen name="Auth" component={AuthNavigator} />
        )}
      </RootStack.Navigator>
    </NavigationContainer>
  );
};

export default AppNavigator;
