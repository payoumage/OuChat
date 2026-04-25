export interface User {
  id: string;
  name: string;
  username: string;
  avatar: string;
  bio: string;
  followers: number;
  following: number;
  isOnline: boolean;
  joinedAt: string;
  region?: string;
  cover_url?: string;
}

export interface Post {
  id: string;
  authorId: string;
  author: User;
  content: string;
  commentCount: number;
  likes: number;
  shares: number;
  liked: boolean;
  comments?: Message[];
  image?: string;
  createdAt: string;
  groupId?: string;
  type?: 'text' | 'business' | 'poll' | 'event' | 'live';
  tags?: string[];
  views?: number;
  engagement?: number;
}

export interface Conversation {
  id: string;
  name?: string;
  groupName?: string;
  groupAvatar?: string;
  groupDescription?: string;
  participants: string[]; // user_ids
  isGroup: boolean;
  adminIds?: string[];
  muteNotifications?: boolean;
  participant?: User; // for 1:1 mock compat
  lastMessage: string;
  lastMessageTime: string;
  unreadCount: number;
  pinnedMessageIds?: string[];
  members?: User[];
}

export interface Message {
  id: string;
  senderId: string;
  receiverId: string;
  content: string;
  type?: MessageType;
  mediaUrl?: string;
  redPacketAmount?: number;
  redPacketCurrency?: string;
  reactions?: Record<string, string[]>;
  status: 'sending' | 'sent' | 'delivered' | 'read' | 'failed';
  deliveredAt?: string;
  readAt?: string;
  isPinned?: boolean;
  pinnedAt?: string;
  pinnedBy?: string;
  threadId?: string;
  parentId?: string;
  createdAt: string;
  updatedAt?: string;
  read: boolean;
  replyTo?: Message;
  editedAt?: string;
  isDeleted?: boolean;
  duration?: number;
  miniAppId?: string;
  miniAppData?: Record<string, string | number | boolean | null | object | string[]>;
  sender?: {
    name: string;
    avatar: string;
  };
}

export interface Group {
  id: string;
  name: string;
  description: string;
  avatar: string;
  memberCount: number;
  isJoined: boolean;
  category: string;
  posts: number;
}

export type Currency = 'BDT' | 'USD' | 'CNY';

export interface WalletBalance {
  currency: Currency;
  amount: number;
  symbol: string;
  flag: string;
  color: string;
}

export interface Transaction {
  id: string;
  type: 'topup' | 'receive' | 'send' | 'withdraw' | 'exchange';
  currency: Currency;
  amount: number;
  targetCurrency?: Currency;
  targetAmount?: number;
  description: string;
  status: 'completed' | 'pending' | 'failed';
  createdAt: string;
  miniAppId?: string;
  miniAppData?: Record<string, string | number | boolean | null | object | string[]>;
}

export interface Notification {
  id: string;
  type: 'like' | 'comment' | 'mention' | 'payment' | 'friend' | 'group' | 'transaction';
  from: Partial<User>;
  postId?: string;
  message: string;
  createdAt: string;
  read: boolean;
}

export interface VibeRoom {
  id: string;
  conversationId: string;
  creatorId: string;
  isActive: boolean;
  participants: string[];
  createdAt: string;
}

export interface GroupStory {
  id: string;
  conversationId: string;
  userId: string;
  mediaUrl: string;
  caption?: string;
  expiresAt: string;
  createdAt: string;
}

export interface MiniAppInstance {
  id: string;
  conversationId: string;
  type: 'poll' | 'todo' | 'chess' | 'game';
  data: Record<string, string | number | boolean | null | object>;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface DiscoverEvent {
  id: string;
  title: string;
  description: string;
  location: string;
  date: string;
  category: string;
  attendees: number;
  image: string;
}

export type MessageType = 'text' | 'image' | 'voice' | 'video' | 'file' | 'redpacket' | 'payment' | 'sticker' | 'miniapp';

export interface Contact {
  id: string;
  user?: User;
  nickname?: string;
  region?: string;
  isFavorite?: boolean;
  friendSince?: string;
  moments?: string;
  name?: string;
  username?: string;
  avatar?: string;
  bio?: string;
}

export interface FriendRequest {
  id: string;
  from: User;
  message: string;
  createdAt: string;
  status: 'pending' | 'accepted' | 'declined';
}

export interface Story {
  id: string;
  userId: string;
  user: User;
  image: string;
  caption?: string;
  viewed: boolean;
  createdAt: string;
}

export type TabView = 'chat' | 'contacts' | 'profile' | 'discover' | 'groups';
