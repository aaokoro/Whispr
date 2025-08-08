import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import Icon from 'react-native-vector-icons/Ionicons';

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

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const AuthNavigator = () => {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="Register" component={RegisterScreen} />
    </Stack.Navigator>
  );
};

const HomeStack = () => {
  return (
    <Stack.Navigator>
      <Stack.Screen name="HomeScreen" component={HomeScreen} options={{ title: 'Home' }} />
      <Stack.Screen name="UserDetail" component={UserDetailScreen} options={{ title: 'User Profile' }} />
    </Stack.Navigator>
  );
};

const MessagesStack = () => {
  return (
    <Stack.Navigator>
      <Stack.Screen name="MessagesScreen" component={MessagesScreen} options={{ title: 'Messages' }} />
      <Stack.Screen name="MessageDetail" component={MessageDetailScreen} options={{ title: 'Message' }} />
    </Stack.Navigator>
  );
};

const DraftsStack = () => {
  return (
    <Stack.Navigator>
      <Stack.Screen name="DraftsScreen" component={DraftsScreen} options={{ title: 'Drafts' }} />
      <Stack.Screen name="DraftDetail" component={DraftDetailScreen} options={{ title: 'Draft' }} />
    </Stack.Navigator>
  );
};

const ProfileStack = () => {
  return (
    <Stack.Navigator>
      <Stack.Screen name="ProfileScreen" component={ProfileScreen} options={{ title: 'Profile' }} />
    </Stack.Navigator>
  );
};

const MainNavigator = () => {
  const { unreadCount, unsendCount } = useMessages();

  return (
    <Tab.Navigator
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
      <Tab.Screen name="Home" component={HomeStack} />
      <Tab.Screen
        name="Messages"
        component={MessagesStack}
        options={{
          tabBarBadge: unreadCount > 0 ? unreadCount : undefined
        }}
      />
      <Tab.Screen
        name="Drafts"
        component={DraftsStack}
        options={{
          tabBarBadge: unsendCount > 0 ? unsendCount : undefined
        }}
      />
      <Tab.Screen name="Profile" component={ProfileStack} />
    </Tab.Navigator>
  );
};

const AppNavigator = () => {
  const { user, loading } = useAuth();

  if (loading) {
    // You could return a loading screen here
    return null;
  }

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {user ? (
        <Stack.Screen name="Main" component={MainNavigator} />
      ) : (
        <Stack.Screen name="Auth" component={AuthNavigator} />
      )}
    </Stack.Navigator>
  );
};

export default AppNavigator;
