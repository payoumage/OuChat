import { User, Post, Conversation, Group, WalletBalance, Transaction, Message, Story, Contact, FriendRequest, Notification } from '@/types';

export const CURRENT_USER: User = {
  id: 'u1',
  name: 'Rafi Ahmed',
  username: '@rafi.ahmed',
  avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Rafi',
  bio: 'Developer & entrepreneur 🚀 | Based in Dhaka, BD | Love tech & finance',
  followers: 1842,
  following: 392,
  isOnline: true,
  joinedAt: '2024-01-15',
};

export const USERS: User[] = [
  {
    id: 'u2',
    name: 'Li Wei',
    username: '@li.wei',
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Li',
    bio: 'Business analyst in Shanghai 📊',
    followers: 3201,
    following: 218,
    isOnline: true,
    joinedAt: '2026-02-01',
  },
  {
    id: 'u3',
    name: 'Sarah Johnson',
    username: '@sarah.j',
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Sarah',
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
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Tanvir',
    bio: 'Freelancer from Chittagong 💻',
    followers: 987,
    following: 654,
    isOnline: true,
    joinedAt: '2026-03-05',
  },
  {
    id: 'u5',
    name: 'Chen Fang',
    username: '@chen.fang',
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Chen',
    bio: 'Fintech enthusiast from Beijing 💰',
    followers: 2341,
    following: 178,
    isOnline: false,
    joinedAt: '2026-01-28',
  },
];

const sampleComments: Message[] = [
  { id: 'c1', senderId: 'u3', receiverId: 'u1', content: 'Great tip! Thanks for sharing 🎉', createdAt: '2026-04-09T08:35:00Z', read: true, status: 'read' },
  { id: 'c2', senderId: 'u1', receiverId: 'u2', content: '@li.wei Saved me money today!', createdAt: '2026-04-09T08:40:00Z', read: true, status: 'read' },
  { id: 'c3', senderId: 'u4', receiverId: 'u2', content: 'Needed this info! 👍', createdAt: '2026-04-09T08:45:00Z', read: true, status: 'read' },
];

export const POSTS: Post[] = [
  {
    id: 'p1',
    authorId: 'u2',
    author: USERS[0],
    content: 'Just completed my first international transfer using OuChat! Sent money from CNY to BDT in seconds. The exchange rate was amazing! 🎉 #GlobalPayments #OuChat',
    image: 'https://picsum.photos/seed/p1/600/300',
    likes: 142,
    commentCount: 28,
    shares: 15,
    liked: false,
    comments: [...sampleComments],
    createdAt: '2026-04-09T08:30:00Z',
  },
  {
    id: 'p2',
    authorId: 'u3',
    author: USERS[1],
    content: 'The new group feature on OuChat is incredible! Just joined the "Global Traders" community and already connected with amazing people from 20+ countries. This is the future of social finance! 🌍',
    likes: 89,
    commentCount: 12,
    shares: 7,
    liked: true,
    comments: sampleComments.slice(0,2),
    createdAt: '2026-04-09T07:15:00Z',
  },
  {
    id: 'p3',
    authorId: 'u4',
    author: USERS[2],
    content: 'Pro tip: Use the wallet exchange feature during off-peak hours to get the best USD → BDT rates. I saved ৳2,400 on my last conversion! 💡 #MoneyHacks',
    image: 'https://picsum.photos/seed/p3/600/300',
    likes: 213,
    commentCount: 45,
    shares: 31,
    liked: false,
    comments: sampleComments,
    createdAt: '2026-04-08T22:00:00Z',
  },
  {
    id: 'p4',
    authorId: 'u5',
    author: USERS[3],
    content: 'Loving the real-time chat feature! Discussed a business deal, shared payment details, and completed the transaction — all in one conversation. OuChat really is all-in-one. 🔥',
    likes: 67,
    commentCount: 9,
    shares: 4,
    liked: false,
    comments: sampleComments.slice(1),
    createdAt: '2026-04-08T18:45:00Z',
  },
];

export const NOTIFICATIONS: Notification[] = [
  {
    id: 'n1',
    type: 'payment',
    from: { id: 'u4', name: 'Tanvir Hossain', avatar: USERS[2].avatar },
    message: 'sent you ৳5,000 for project invoice',
    createdAt: '2026-04-09T09:15:00Z',
    read: false,
  },
  {
    id: 'n2',
    type: 'like',
    from: { id: 'u3', name: 'Sarah Johnson', avatar: USERS[1].avatar },
    postId: 'p1',
    message: 'liked your business opportunity post',
    createdAt: '2026-04-09T09:05:00Z',
    read: false,
  },
  {
    id: 'n3',
    type: 'comment',
    from: { id: 'u2', name: 'Li Wei', avatar: USERS[0].avatar },
    postId: 'p3',
    message: 'commented "Great tip! Will try this"',
    createdAt: '2026-04-09T08:50:00Z',
    read: true,
  },
  {
    id: 'n4',
    type: 'friend',
    from: { id: 'u6', name: 'Arjun Patel', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Arjun' },
    message: 'sent you a friend request',
    createdAt: '2026-04-09T08:30:00Z',
    read: true,
  },
  {
    id: 'n5',
    type: 'transaction',
    from: { id: 'system', name: 'System', avatar: '' },
    message: 'Exchange USD → BDT completed successfully',
    createdAt: '2026-04-09T08:20:00Z',
    read: false,
  },
  {
    id: 'n6',
    type: 'group',
    from: { id: 'g1', name: 'Global Traders', avatar: 'https://api.dicebear.com/7.x/identicon/svg?seed=GlobalTraders' },
    message: 'New post in group: "Weekly market update"',
    createdAt: '2026-04-09T08:10:00Z',
    read: true,
  },
  {
    id: 'n7',
    type: 'mention',
    from: { id: 'u5', name: 'Chen Fang', avatar: USERS[3].avatar },
    postId: 'p2',
    message: 'mentioned you in "Great exchange rates today @rafi.ahmed!"',
    createdAt: '2026-04-09T07:45:00Z',
    read: false,
  },
];

// ... rest of mockData remains the same (CONVERSATIONS, etc.) - abbreviated for brevity but full in previous

export const CONVERSATIONS: Conversation[] = [
  {
    id: 'c1',
    participants: ['u1', 'u2'],
    isGroup: false,
    lastMessage: 'The exchange rate was amazing! 🎉',
    lastMessageTime: '2026-04-09T08:30:00Z',
    unreadCount: 0,
    participant: USERS[0],
  },
  {
    id: 'c2',
    participants: ['u1', 'u3'],
    isGroup: false,
    lastMessage: 'Great tip! Thanks for sharing 🎉',
    lastMessageTime: '2026-04-09T08:35:00Z',
    unreadCount: 2,
    participant: USERS[1],
  },
  {
    id: 'g1',
    participants: ['u1', 'u2', 'u3', 'u4', 'u5'],
    isGroup: true,
    groupName: 'Global Traders',
    groupAvatar: 'https://api.dicebear.com/7.x/identicon/svg?seed=GlobalTraders',
    groupDescription: 'A community for global financial enthusiasts.',
    lastMessage: 'Weekly market update is out!',
    lastMessageTime: '2026-04-09T08:10:00Z',
    unreadCount: 5,
    adminIds: ['u1', 'u2'],
  },
];

export const MESSAGES: Record<string, Message[]> = {
  'c1': [
    {
      id: 'm1',
      senderId: 'u2',
      receiverId: 'u1',
      content: 'Just completed my first international transfer using OuChat!',
      status: 'read',
      read: true,
      createdAt: '2026-04-09T08:25:00Z',
    },
    {
      id: 'm2',
      senderId: 'u1',
      receiverId: 'u2',
      content: 'That sounds great! How was the rate?',
      status: 'read',
      read: true,
      createdAt: '2026-04-09T08:28:00Z',
    },
    {
      id: 'm3',
      senderId: 'u2',
      receiverId: 'u1',
      content: 'The exchange rate was amazing! 🎉',
      status: 'read',
      read: true,
      createdAt: '2026-04-09T08:30:00Z',
    },
  ],
};

export const GROUPS: Group[] = [
  {
    id: 'g1',
    name: 'Global Traders',
    description: 'A community for global financial enthusiasts.',
    avatar: 'https://api.dicebear.com/7.x/identicon/svg?seed=GlobalTraders',
    memberCount: 1542,
    isJoined: true,
    category: 'Finance',
    posts: 124,
  },
  {
    id: 'g2',
    name: 'Tech Innovators',
    description: 'Discussing the latest in tech and AI.',
    avatar: 'https://api.dicebear.com/7.x/identicon/svg?seed=TechInnovators',
    memberCount: 892,
    isJoined: false,
    category: 'Technology',
    posts: 85,
  },
];

export const WALLET_BALANCES: WalletBalance[] = [
  { currency: 'USD', amount: 1240.50, symbol: '$', flag: '🇺🇸', color: 'text-blue-400' },
  { currency: 'BDT', amount: 45000, symbol: '৳', flag: '🇧🇩', color: 'text-green-400' },
  { currency: 'CNY', amount: 8500, symbol: '¥', flag: '🇨🇳', color: 'text-red-400' },
];

export const TRANSACTIONS: Transaction[] = [
  {
    id: 't1',
    type: 'receive',
    currency: 'BDT',
    amount: 5000,
    description: 'Project invoice payment',
    status: 'completed',
    createdAt: '2026-04-09T09:15:00Z',
  },
  {
    id: 't2',
    type: 'exchange',
    currency: 'USD',
    amount: 100,
    targetCurrency: 'BDT',
    targetAmount: 11000,
    description: 'USD to BDT exchange',
    status: 'completed',
    createdAt: '2026-04-09T08:20:00Z',
  },
];

export const STORIES: Story[] = [
  {
    id: 's1',
    userId: 'u2',
    user: USERS[0],
    image: 'https://picsum.photos/seed/s1/400/700',
    caption: 'Shanghai nights 🌃',
    viewed: false,
    createdAt: '2026-04-09T10:00:00Z',
  },
  {
    id: 's2',
    userId: 'u3',
    user: USERS[1],
    image: 'https://picsum.photos/seed/s2/400/700',
    caption: 'Design sprint today! 🎨',
    viewed: true,
    createdAt: '2026-04-09T09:30:00Z',
  },
];

export const CONTACTS: Contact[] = USERS.map(user => ({
  id: `c_${user.id}`,
  user,
  nickname: user.name,
  isFavorite: Math.random() > 0.5,
  friendSince: '2024-01-15',
}));

export const FRIEND_REQUESTS: FriendRequest[] = [
  {
    id: 'fr1',
    from: {
      id: 'u6',
      name: 'Arjun Patel',
      username: '@arjun.p',
      avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Arjun',
      bio: 'Tech enthusiast from Mumbai',
      followers: 450,
      following: 120,
      isOnline: false,
      joinedAt: '2025-11-20',
    },
    message: 'Hey, would love to connect!',
    status: 'pending',
    createdAt: '2026-04-09T08:30:00Z',
  },
];

export const EXCHANGE_RATES: Record<string, number> = {
  'USD_BDT': 110.50,
  'USD_CNY': 7.24,
  'CNY_BDT': 15.26,
  'BDT_USD': 0.009,
  'BDT_CNY': 0.065,
  'CNY_USD': 0.138,
};

