import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { CompositeScreenProps, NavigatorScreenParams } from '@react-navigation/native';

// Define navigation types
export type RootStackParamList = {
  Auth: undefined;
  Main: undefined;
};

export type AuthStackParamList = {
  Login: undefined;
  Register: undefined;
};

export type HomeStackParamList = {
  HomeScreen: undefined;
  UserDetail: { userId: string };
};

export type MessagesStackParamList = {
  MessagesScreen: undefined;
  MessageDetail: { messageId: string };
};

export type DraftsStackParamList = {
  DraftsScreen: undefined;
  DraftDetail: { draftId: string };
};

export type ProfileStackParamList = {
  ProfileScreen: undefined;
};

export type MainTabParamList = {
  Home: NavigatorScreenParams<HomeStackParamList>;
  Messages: NavigatorScreenParams<MessagesStackParamList>;
  Drafts: NavigatorScreenParams<DraftsStackParamList>;
  Profile: NavigatorScreenParams<ProfileStackParamList>;
};

// Screen props types
export type LoginScreenProps = NativeStackScreenProps<AuthStackParamList, 'Login'>;
export type RegisterScreenProps = NativeStackScreenProps<AuthStackParamList, 'Register'>;

export type HomeScreenProps = CompositeScreenProps<
  NativeStackScreenProps<HomeStackParamList, 'HomeScreen'>,
  BottomTabScreenProps<MainTabParamList>
>;

export type MessagesScreenProps = CompositeScreenProps<
  NativeStackScreenProps<MessagesStackParamList, 'MessagesScreen'>,
  BottomTabScreenProps<MainTabParamList>
>;

export type DraftsScreenProps = CompositeScreenProps<
  NativeStackScreenProps<DraftsStackParamList, 'DraftsScreen'>,
  BottomTabScreenProps<MainTabParamList>
>;

export type ProfileScreenProps = CompositeScreenProps<
  NativeStackScreenProps<ProfileStackParamList, 'ProfileScreen'>,
  BottomTabScreenProps<MainTabParamList>
>;

export type UserDetailScreenProps = NativeStackScreenProps<HomeStackParamList, 'UserDetail'>;
export type MessageDetailScreenProps = NativeStackScreenProps<MessagesStackParamList, 'MessageDetail'>;
export type DraftDetailScreenProps = NativeStackScreenProps<DraftsStackParamList, 'DraftDetail'>;
