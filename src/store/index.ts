import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { Post, WalletBalance, Transaction, Contact, Conversation, Message, Group, Story, Notification as AppNotification } from '@/types';

interface AppState {
  posts: Post[];
  setPosts: (posts: Post[]) => void;
  addPost: (post: Post) => void;
  togglePostLike: (postId: string) => void;
  addComment: (postId: string, comment: Message) => void;

  balances: WalletBalance[];
  transactions: Transaction[];
  setBalances: (balances: WalletBalance[]) => void;
  setTransactions: (transactions: Transaction[]) => void;
  updateBalance: (currency: string, currentAmount: number, delta: number) => void;
  addTransaction: (tx: Transaction) => void;

  contacts: Contact[];
  setContacts: (contacts: Contact[]) => void;
  toggleFavorite: (id: string) => void;

  conversations: Conversation[];
  messages: Record<string, Message[]>;
  setConversations: (conversations: Conversation[]) => void;
  setMessages: (conversationId: string, messages: Message[]) => void;
  sendMessage: (convoId: string, msg: Message) => void;

  groups: Group[];
  setGroups: (groups: Group[]) => void;
  toggleJoinGroup: (id: string) => void;

  stories: Story[];
  setStories: (stories: Story[]) => void;

  notifications: AppNotification[];
  setNotifications: (notifications: AppNotification[]) => void;
  addNotification: (notif: AppNotification) => void;
  markNotificationRead: (id: string) => void;
  markAllRead: () => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      posts: [],
      setPosts: (posts) => set({ posts }),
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

      balances: [],
      transactions: [],
      setBalances: (balances) => set({ balances }),
      setTransactions: (transactions) => set({ transactions }),
      updateBalance: (currency, currentAmount, delta) => set((state) => ({
        balances: state.balances.map(b => b.currency === currency ? { ...b, amount: currentAmount + delta } : b)
      })),
      addTransaction: (tx) => set((state) => ({ transactions: [tx, ...state.transactions] })),

      contacts: [],
      setContacts: (contacts) => set({ contacts }),
      toggleFavorite: (id) => set((state) => ({
        contacts: state.contacts.map(c => c.id === id ? { ...c, isFavorite: !c.isFavorite } : c)
      })),

      conversations: [],
      messages: {},
      setConversations: (conversations) => set({ conversations }),
      setMessages: (conversationId, messages) => set((state) => ({
        messages: { ...state.messages, [conversationId]: messages }
      })),
      sendMessage: (convoId, msg) => set((state) => ({
        messages: {
          ...state.messages,
          [convoId]: [...(state.messages[convoId] || []), msg]
        }
      })),

      groups: [],
      setGroups: (groups) => set({ groups }),
      toggleJoinGroup: (id) => set((state) => ({
        groups: state.groups.map(g => g.id === id ? {
          ...g,
          isJoined: !g.isJoined,
          memberCount: g.isJoined ? g.memberCount - 1 : g.memberCount + 1
        } : g)
      })),

      stories: [],
      setStories: (stories) => set({ stories }),

      notifications: [],
      setNotifications: (notifications) => set({ notifications }),
      addNotification: (notif) => set((state) => ({ notifications: [notif, ...state.notifications] })),
      markNotificationRead: (id) => set((state) => ({
        notifications: state.notifications.map(n => n.id === id ? { ...n, read: true } : n)
      })),
      markAllRead: () => set((state) => ({
        notifications: state.notifications.map(n => ({ ...n, read: true }))
      })),
    }),
    {
      name: 'ouchat-storage',
    }
  )
);
