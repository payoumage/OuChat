import { WalletBalance, Message, Transaction, User, Post, Conversation, Group, Notification, Contact, Story } from '@/types';

export const CURRENT_USER: User = {
  id: 'current-user-id',
  name: 'Adint.',
  username: '@adint',
  avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=adint',
  bio: 'Building OuChat 🚀 | Full-stack dev passionate about real-time apps and social features.',
  followers: 1247,
  following: 89,
  isOnline: true,
  joinedAt: '2024-01-15T10:30:00Z',
};

export const USERS: User[] = [
  CURRENT_USER,
  {
    id: 'u2',
    name: 'Li Wei',
    username: '@li.wei',
    avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&h=150&fit=crop&crop=face',
    bio: 'Business analyst in Shanghai 📊',
    followers: 3201,
    following: 218,
    isOnline: true,
    joinedAt: '2024-02-01',
  },
  {
    id: 'u3',
    name: 'Sarah Johnson',
    username: '@sarah.j',
    avatar: 'https://images.unsplash.com/photo-1494790108755-2616b612b789?w=150&h=150&fit=crop&crop=face',
    bio: 'UX Designer | New York 🗽',
    followers: 5720,
    following: 431,
    isOnline: false,
    joinedAt: '2023-12-10',
  },
  {
    id: 'u4',
    name: 'Tanvir Hossain',
    username: '@tanvir.h',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&h=150&fit=crop&crop=face',
    bio: 'Freelancer from Chittagong 💻',
    followers: 987,
    following: 654,
    isOnline: true,
    joinedAt: '2024-03-05',
  },
  {
    id: 'u5',
    name: 'Chen Fang',
    username: '@chen.fang',
    avatar: 'https://images.unsplash.com/photo-1488161628813-04466f872be2?w=150&h=150&fit=crop&crop=face',
    bio: 'Fintech enthusiast from Beijing 💰',
    followers: 2341,
    following: 178,
    isOnline: false,
    joinedAt: '2024-01-28',
  },
];

export const WALLET_BALANCES = {
  USDT: 1245.50,
  ETH: 0.45,
  BTC: 0.012,
  USD: 56.78
};

export const WALLET_BALANCES_ARRAY: WalletBalance[] = [
  { currency: 'USD', amount: 56.78, symbol: '$', flag: '🇺🇸', color: 'blue' },
  { currency: 'BDT', amount: 12450.50, symbol: '৳', flag: '🇧🇩', color: 'green' },
  { currency: 'CNY', amount: 850.00, symbol: '¥', flag: '🇨🇳', color: 'red' },
];

export const POSTS: Post[] = [
  {
    id: 'p1',
    authorId: 'u2',
    author: USERS[1],
    content: 'Just explored the new financial district in Shanghai. The growth here is insane! 🏙️',
    commentCount: 45,
    likes: 892,
    shares: 124,
    liked: false,
    image: 'https://images.unsplash.com/photo-1548919973-5dea5846f669?w=800&fit=crop',
    createdAt: '2024-10-05T09:00:00Z',
    type: 'business',
    tags: ['Shanghai', 'Finance', 'Travel'],
    views: 12400,
  },
  {
    id: 'p2',
    authorId: 'u3',
    author: USERS[2],
    content: 'New UI kit for OuChat is almost ready. Focus on accessibility and clean glassmorphism. What do you think? ✨',
    commentCount: 156,
    likes: 2341,
    shares: 450,
    liked: true,
    createdAt: '2024-10-06T14:30:00Z',
    type: 'text',
    tags: ['UX', 'Design', 'OuChat'],
    views: 45000,
  }
];

export const CONVERSATIONS: Conversation[] = [
  {
    id: 'conv1',
    participants: ['current-user-id', 'u2'],
    isGroup: false,
    participant: USERS[1],
    lastMessage: 'The exchange rate looks good today!',
    lastMessageTime: '2024-10-06T16:45:00Z',
    unreadCount: 2,
  },
  {
    id: 'conv2',
    participants: ['current-user-id', 'u4'],
    isGroup: false,
    participant: USERS[3],
    lastMessage: 'Sent you the project files.',
    lastMessageTime: '2024-10-06T10:20:00Z',
    unreadCount: 0,
  },
  {
    id: 'conv3',
    name: 'Finance Squad',
    participants: ['current-user-id', 'u2', 'u5'],
    isGroup: true,
    groupName: 'Finance Squad',
    groupAvatar: 'https://images.unsplash.com/photo-1526303328184-97596f51a058?w=150&fit=crop',
    lastMessage: 'Li Wei: Check out the new rates',
    lastMessageTime: '2024-10-05T18:30:00Z',
    unreadCount: 5,
  }
];

export const MESSAGES: Record<string, Message[]> = {
  'conv1': [
    {
      id: 'm1',
      senderId: 'u2',
      receiverId: 'current-user-id',
      content: 'Hey Adint, how is the project going?',
      status: 'read',
      createdAt: '2024-10-06T16:40:00Z',
      read: true,
    },
    {
      id: 'm2',
      senderId: 'current-user-id',
      receiverId: 'u2',
      content: 'Going great! Working on the wallet integration.',
      status: 'read',
      createdAt: '2024-10-06T16:42:00Z',
      read: true,
    },
    {
      id: 'm3',
      senderId: 'u2',
      receiverId: 'current-user-id',
      content: 'The exchange rate looks good today!',
      status: 'delivered',
      createdAt: '2024-10-06T16:45:00Z',
      read: false,
    }
  ]
};

export const GROUPS: Group[] = [
  {
    id: 'g1',
    name: 'Finance Squad',
    description: 'Discussing the latest in fintech and global markets.',
    avatar: 'https://images.unsplash.com/photo-1526303328184-97596f51a058?w=150&fit=crop',
    memberCount: 156,
    isJoined: true,
    category: 'Finance',
    posts: 1240,
  },
  {
    id: 'g2',
    name: 'New York Designers',
    description: 'A community for creative minds in NYC.',
    avatar: 'https://images.unsplash.com/photo-1558591710-4b4a1ae0f04d?w=150&fit=crop',
    memberCount: 3201,
    isJoined: false,
    category: 'Design',
    posts: 8900,
  }
];

export const STORIES: Story[] = [
  {
    id: 's1',
    userId: 'u2',
    user: USERS[1],
    image: 'https://images.unsplash.com/photo-1514565131-fce0801e5785?w=400&h=700&fit=crop',
    caption: 'Shanghai nights ✨',
    viewed: false,
    createdAt: '2024-10-06T20:00:00Z',
  },
  {
    id: 's2',
    userId: 'u3',
    user: USERS[2],
    image: 'https://images.unsplash.com/photo-1496442226666-8d4d0e62e6e9?w=400&h=700&fit=crop',
    caption: 'Central Park morning walk 🌳',
    viewed: true,
    createdAt: '2024-10-06T08:30:00Z',
  }
];

export const TRANSACTIONS: Transaction[] = [
  {
    id: 'tx1',
    type: 'topup',
    currency: 'BDT',
    amount: 5000,
    description: 'Top up via bKash',
    status: 'completed',
    createdAt: '2024-10-01T10:30:00Z',
  },
  {
    id: 'tx2',
    type: 'send',
    currency: 'USD',
    amount: 25.50,
    description: 'Sent to @li.wei - Lunch money',
    status: 'completed',
    createdAt: '2024-10-02T14:22:00Z',
  },
  {
    id: 'tx3',
    type: 'exchange',
    currency: 'USD',
    amount: 10,
    targetCurrency: 'BDT',
    targetAmount: 1100,
    description: 'Exchanged USD → BDT',
    status: 'completed',
    createdAt: '2024-10-03T09:15:00Z',
  },
  {
    id: 'tx4',
    type: 'receive',
    currency: 'CNY',
    amount: 150,
    description: 'Received from @chen.fang - Red packet',
    status: 'completed',
    createdAt: '2024-10-04T18:45:00Z',
  },
  {
    id: 'tx5',
    type: 'withdraw',
    currency: 'BDT',
    amount: 2000,
    description: 'Withdraw to bank account',
    status: 'pending',
    createdAt: '2024-10-05T11:20:00Z',
  },
  {
    id: 'tx6',
    type: 'topup',
    currency: 'USD',
    amount: 100,
    description: 'Added via PayPal',
    status: 'completed',
    createdAt: '2024-10-06T16:10:00Z',
  },
];

export const NOTIFICATIONS: Notification[] = [
  {
    id: 'n1',
    type: 'payment',
    from: { name: 'Li Wei', avatar: USERS[1].avatar },
    message: 'sent you $25.50 via red packet',
    createdAt: '2024-10-05T14:22:00Z',
    read: false,
  },
  {
    id: 'n2',
    type: 'friend',
    from: { name: 'Sarah Johnson', avatar: USERS[2].avatar },
    message: 'accepted your friend request',
    createdAt: '2024-10-04T20:15:00Z',
    read: true,
  },
  {
    id: 'n3',
    type: 'transaction',
    from: { name: 'System', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=system' },
    message: 'Your withdrawal of ৳2000 is pending verification',
    createdAt: '2024-10-05T11:20:00Z',
    read: false,
  },
  {
    id: 'n4',
    type: 'like',
    from: { name: 'Tanvir Hossain', avatar: USERS[3].avatar },
    message: 'liked your business post',
    createdAt: '2024-10-03T09:30:00Z',
    read: true,
  },
  {
    id: 'n5',
    type: 'group',
    from: { name: 'Fintech Bangladesh', avatar: 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=150&fit=crop' },
    message: 'invited you to join the group',
    createdAt: '2024-10-02T17:45:00Z',
    read: false,
  },
];

export const CONTACTS: Contact[] = [
  {
    id: 'c1',
    user: USERS[1],
    nickname: 'Li Wei 🌟',
    region: 'Shanghai, CN',
    isFavorite: true,
    friendSince: '2024-02-01',
  },
  {
    id: 'c2',
    user: USERS[2],
    nickname: 'Sarah',
    region: 'New York, US',
    isFavorite: false,
    friendSince: '2023-12-10',
  },
  {
    id: 'c3',
    user: USERS[3],
    nickname: 'Tanvir bro',
    region: 'Chittagong, BD',
    isFavorite: true,
    friendSince: '2024-03-05',
  },
  {
    id: 'c4',
    user: USERS[4],
    nickname: 'Fang',
    region: 'Beijing, CN',
    isFavorite: false,
    friendSince: '2024-01-28',
  },
];

export const EXCHANGE_RATES: Record<string, number> = {
  'USD_BDT': 110.5,
  'BDT_USD': 1 / 110.5,
  'USD_CNY': 7.24,
  'CNY_USD': 1 / 7.24,
  'BDT_CNY': 7.24 / 110.5,
  'CNY_BDT': 110.5 / 7.24,
} as const;

export const FRIEND_REQUESTS = [];

