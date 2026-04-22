import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { POSTS, WALLET_BALANCES, TRANSACTIONS, CONTACTS, CONVERSATIONS, MESSAGES, GROUPS, STORIES, NOTIFICATIONS } from '@/constants/mockData';
import { Post, WalletBalance, Transaction, Contact, Conversation, Message, Group, Story, Notification } from '@/types';

interface AppState {
  // Posts/Feed
  posts: Post[];
  addPost: (post: Post) => void;
  togglePostLike: (postId: string) => void;
  addComment: (postId: string, comment: Message) => void;
  
  // Wallet
  balances: WalletBalance[];
  transactions: Transaction[];
  updateBalance: (currency: string, currentAmount: number, delta: number) => void;
  addTransaction: (tx: Transaction) => void;
  
  // Contacts
  contacts: Contact[];
  toggleFavorite: (id: string) => void;
  
  // Chat
  conversations: Conversation[];
  messages: Record<string, Message[]>;
  sendMessage: (convoId: string, msg: Message) => void;
  
  // Groups
  groups: Group[];
  toggleJoinGroup: (id: string) => void;
  
  // Stories
  stories: Story[];
  
  // Notifications
  notifications: Notification[];
  addNotification: (notif: Notification) => void;
  markNotificationRead: (id: string) => void;
  markAllRead: () => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      // Initialize with mocks
      posts: POSTS,
      addPost: (post) => set((state) => ({ posts: [post, ...state.posts] })),
      togglePostLike: (postId) => set((state) => ({
        posts: state.posts.map(p => p.id === postId ? {
          ...p,
          liked: !p.liked,
          likes: p.liked ? p.likes - 1 : p.likes + 1
        } : p)
      })),
      addComment: (postId, comment) => set((state) => ({
        posts: state.posts.map(p => p.id === postId ? {
          ...p,
          comments: [...(p.comments || []), comment],
          commentCount: (p.comments?.length || 0) + 1
        } : p)
      })),
      
      balances: WALLET_BALANCES,
      transactions: TRANSACTIONS,
      updateBalance: (currency, currentAmount, delta) => set((state) => ({
        balances: state.balances.map(b => b.currency === currency ? { ...b, amount: currentAmount + delta } : b)
      })),
      addTransaction: (tx) => set((state) => ({ transactions: [tx, ...state.transactions] })),
      
      contacts: CONTACTS,
      toggleFavorite: (id) => set((state) => ({
        contacts: state.contacts.map(c => c.id === id ? { ...c, isFavorite: !c.isFavorite } : c)
      })),
      
      conversations: CONVERSATIONS,
      messages: MESSAGES,
      sendMessage: (convoId, msg) => set((state) => ({
        messages: {
          ...state.messages,
          [convoId]: [...(state.messages[convoId] || []), msg]
        }
      })),
      
      groups: GROUPS,
      toggleJoinGroup: (id) => set((state) => ({
        groups: state.groups.map(g => g.id === id ? { 
          ...g, 
          isJoined: !g.isJoined, 
          memberCount: g.isJoined ? g.memberCount - 1 : g.memberCount + 1 
        } : g)
      })),
      
      stories: STORIES,
      
      notifications: NOTIFICATIONS,
      addNotification: (notif) => set((state) => ({ notifications: [notif, ...state.notifications] })),
      markNotificationRead: (id) => set((state) => ({
        notifications: state.notifications.map(n => n.id === id ? { ...n, read: true } : n)
      })),
      markAllRead: () => set((state) => ({
        notifications: state.notifications.map(n => ({ ...n, read: true }))
      })),
    }),
    {
      name: 'socialpay-storage',
      partialize: (state) => ({ 
        posts: state.posts, 
        balances: state.balances, 
        transactions: state.transactions,
        contacts: state.contacts,
        conversations: state.conversations,
        messages: state.messages,
        groups: state.groups,
        stories: state.stories,
        notifications: state.notifications
      }),
    }
  )
)
