import { useInfiniteQuery, useMutation, useQuery, useQueryClient, QueryClient } from '@tanstack/react-query';
import { supabase } from './supabaseClient';
import { Database, Json } from '@/types/supabase';
import { toast } from 'sonner';

type ConvRow = Database['public']['Tables']['conversations']['Row'];
type MsgRow = Database['public']['Tables']['messages']['Row'];
type PostRow = Database['public']['Tables']['posts']['Row'];
type ProfileRow = Database['public']['Tables']['profiles']['Row'];

// Message row with optional profiles relationship
type MsgRowWithProfile = MsgRow & {
  profiles?: ProfileRow | null;
};

import { POSTS, CONVERSATIONS, MESSAGES, CONTACTS, GROUPS, NOTIFICATIONS, STORIES, WALLET_BALANCES_ARRAY, TRANSACTIONS } from '@/constants/mockData';
import { Post, Conversation, Message, Contact, Group, Notification, Story, WalletBalance, Transaction } from '@/types';

const API_DELAY = 500;

export type User = {
  id: string;
  name: string;
  username: string;
  avatar: string;
  bio: string;
  followers: number;
  following: number;
  isOnline: boolean;
  joinedAt: string;
};

// CHAT (Supabase)
export const getCurrentUserId = async () => {
  const { data: { user } } = await supabase.auth.getUser();
  return user?.id || 'u1';
};

export const fetchCurrentUser = async (): Promise<User | null> => {
  const userId = await getCurrentUserId();
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single();

  if (error) {
    console.error('Error fetching current user:', error);
    return null;
  }

  return {
    id: data.id,
    name: data.name,
    username: data.username || data.name,
    avatar: data.avatar_url || '/placeholder.svg',
    bio: data.bio || '',
    followers: data.followers || 0,
    following: data.following || 0,
    isOnline: data.is_online || false,
    joinedAt: data.joined_at,
  };
};

export const useCurrentUser = () => useQuery<User | null>({
  queryKey: ['currentUser'],
  queryFn: fetchCurrentUser,
  staleTime: 1000 * 60 * 5,
});

export const EXCHANGE_RATES: Record<string, number> = {
  'USD_BDT': 110.5,
  'BDT_USD': 1 / 110.5,
  'USD_CNY': 7.24,
  'CNY_USD': 1 / 7.24,
  'BDT_CNY': 7.24 / 110.5,
  'CNY_BDT': 110.5 / 7.24,
};

export const getExchangeRate = (from: string, to: string): number => {
  const key = `${from}_${to}`;
  return EXCHANGE_RATES[key] ?? 1;
};

export const convertCurrency = (amount: number, from: string, to: string): number => {
  if (from === to) return amount;
  return +(amount * getExchangeRate(from, to)).toFixed(2);
};

export const fetchBalances = async (): Promise<WalletBalance[]> => {
  const userId = await getCurrentUserId();
  const { data, error } = await supabase
    .from('wallet_balances')
    .select('*')
    .eq('user_id', userId);

  if (error) {
    console.error('Error fetching balances:', error);
    return WALLET_BALANCES_ARRAY;
  }

  return data?.map(row => ({
    currency: row.currency as WalletBalance['currency'],
    amount: row.amount,
  })) ?? [];
};

export const fetchTransactions = async (): Promise<Transaction[]> => {
  const userId = await getCurrentUserId();
  const { data, error } = await supabase
    .from('transactions')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(50);

  if (error) {
    console.error('Error fetching transactions:', error);
    return TRANSACTIONS;
  }

  return data?.map(row => ({
    id: row.id,
    type: row.type as Transaction['type'],
    currency: row.currency as Transaction['currency'],
    amount: row.amount,
    status: row.status as Transaction['status'],
    createdAt: row.created_at,
    description: row.description ?? '',
  })) ?? [];
};

export const useBalances = () => useQuery<WalletBalance[]>({
  queryKey: ['balances'],
  queryFn: fetchBalances,
  staleTime: 1000 * 60 * 2,
});

export const useTransactions = () => useQuery<Transaction[]>({
  queryKey: ['transactions'],
  queryFn: fetchTransactions,
  staleTime: 1000 * 60,
});

export const fetchConversations = async (): Promise<Conversation[]> => {
  const userId = await getCurrentUserId();
  const { data, error } = await supabase.from('conversations').select('*').contains('participants', [userId]).order('updated_at', { ascending: false });
  if (error) {
    await new Promise(r => setTimeout(r, API_DELAY));
    return CONVERSATIONS;
  }
  return data?.map((row: ConvRow) => {
    const participantId = row.participants.find((p: string) => p !== userId) || row.participants[0] || 'u2';
    return {
      id: row.id,
      name: row.is_group ? undefined : row.name ?? 'Contact',
      groupName: row.is_group ? row.name ?? 'Group Chat' : undefined,
      groupAvatar: row.is_group ? '/group-avatar.svg' : '/placeholder.svg',
      groupDescription: row.is_group ? 'Group conversation' : undefined,
      participants: row.participants as string[],
      isGroup: row.is_group,
      adminIds: row.is_group ? (row.admin_ids as string[] ?? [userId]) : undefined,
      muteNotifications: row.mute_notifications ?? false,
      lastMessage: row.last_message ?? '',
      lastMessageTime: row.updated_at,
      unreadCount: row.unread_count ?? 0,
      pinnedMessageIds: row.pinned_message_ids as string[] ?? [],
      participant: {
        id: participantId,
        name: row.name ?? 'Contact',
        username: row.name ?? 'user',
        avatar: '/placeholder.svg',
        bio: 'Default bio',
        followers: 0,
        following: 0,
        isOnline: true,
        joinedAt: row.created_at ?? new Date().toISOString(),
      },
    };
  }) || [];
};

export const fetchMessages = async (convoId: string, cursor?: string, limit: number = 20): Promise<Message[]> => {
  let query = supabase
    .from('messages')
    .select('*, profiles:user_id(*)')
    .eq('conversation_id', convoId)
    .order('created_at', { ascending: false }) // Fetch latest first for pagination
    .limit(limit);

  if (cursor) {
    query = query.lt('created_at', cursor);
  }

  const { data, error } = await query;

  if (error) {
    console.error('Error fetching messages:', error);
    await new Promise(r => setTimeout(r, API_DELAY));
    return MESSAGES[convoId] || [];
  }

  const messages = data?.map((row: MsgRowWithProfile) => {
    const profile = row.profiles as ProfileRow | null;
    return {
      id: row.id,
      senderId: row.user_id,
      receiverId: 'u1',
      content: row.content,
      type: (row.type as Message['type']) || 'text',
      mediaUrl: row.media_url || undefined,
      status: (row.status as Message['status']) || 'sent',
      deliveredAt: row.delivered_at || undefined,
      readAt: row.read_at || undefined,
      isPinned: row.is_pinned || false,
      pinnedAt: row.pinned_at || undefined,
      pinnedBy: row.pinned_by || undefined,
      threadId: row.thread_id,
      parentId: row.parent_id,
      replyTo: undefined,
      reactions: (row.reactions as Record<string, string[]>) || {},
      createdAt: row.created_at,
      updatedAt: row.updated_at || undefined,
      read: row.status === 'read',
      miniAppId: row.mini_app_id,
      miniAppData: row.mini_app_data as Record<string, string | number | boolean | null | object | string[]>,
      isDeleted: row.is_deleted || false,
      sender: profile ? {
        name: profile.name,
        avatar: profile.avatar_url || '/placeholder.svg'
      } : undefined
    };
  }) || [];

  return messages.reverse(); // Return in chronological order
};

export const sendMessage = async (variables: [string, Partial<Message>]): Promise<Message> => {
  const [convoId, message] = variables;
  const userId = await getCurrentUserId();
  const { data, error } = await supabase
    .from('messages')
    .insert({
      conversation_id: convoId,
      user_id: userId,
      content: message.content,
      type: message.type || 'text',
      status: 'sent',
      reply_to_id: message.replyTo?.id ?? null,
      reactions: {},
      media_url: message.mediaUrl,
      mini_app_id: message.miniAppId,
      mini_app_data: message.miniAppData as Json,
    })
    .select()
    .single();
  if (error) throw error;
  return {
    ...data,
    senderId: userId,
    receiverId: 'u2',
    status: (data.status as Message['status']) || 'sent',
    read: data.status === 'read',
    reactions: (data.reactions as Record<string, string[]>) || {},
    miniAppId: data.mini_app_id,
    miniAppData: data.mini_app_data as Record<string, string | number | boolean | null | object | string[]>,
  } as Message;
};

// Status tracking
export const trackMessageStatus = async (messageId: string, status: 'delivered' | 'read') => {
  const updates: Record<string, unknown> = {
    status,
  };
  if (status === 'delivered') {
    updates.delivered_at = new Date().toISOString();
  } else if (status === 'read') {
    updates.read_at = new Date().toISOString();
  }
  const { error } = await supabase
    .from('messages')
    .update(updates)
    .eq('id', messageId);
  if (error) throw error;
};

export const markConversationAsRead = async (conversationId: string) => {
  const userId = await getCurrentUserId();
  const { error } = await supabase
    .from('messages')
    .update({ status: 'read', read_at: new Date().toISOString() })
    .eq('conversation_id', conversationId)
    .neq('status', 'read')
    .neq('user_id', userId); // not own messages
  if (error) throw error;
};

// Pinning
export const pinMessage = async (conversationId: string, messageId: string) => {
  const userId = await getCurrentUserId();
  const { error } = await supabase
    .from('messages')
    .update({
      is_pinned: true,
      pinned_at: new Date().toISOString(),
      pinned_by: userId,
    })
    .eq('id', messageId);

  if (error) throw error;

  // Update conversation's pinnedMessageIds if we want to track it there too
  const { data: convo } = await supabase
    .from('conversations')
    .select('pinned_message_ids')
    .eq('id', conversationId)
    .single();

  const currentPinned = convo?.pinned_message_ids || [];
  if (!currentPinned.includes(messageId)) {
    await supabase
      .from('conversations')
      .update({ pinned_message_ids: [...currentPinned, messageId] })
      .eq('id', conversationId);
  }
};

export const unpinMessage = async (messageId: string) => {
  const { data: msg } = await supabase
    .from('messages')
    .select('conversation_id')
    .eq('id', messageId)
    .single();

  const { error } = await supabase
    .from('messages')
    .update({
      is_pinned: false,
      pinned_at: null,
      pinned_by: null,
    })
    .eq('id', messageId);

  if (error) throw error;

  if (msg?.conversation_id) {
    const { data: convo } = await supabase
      .from('conversations')
      .select('pinned_message_ids')
      .eq('id', msg.conversation_id)
      .single();

    const currentPinned = convo?.pinned_message_ids || [];
    await supabase
      .from('conversations')
      .update({ pinned_message_ids: currentPinned.filter((id: string) => id !== messageId) })
      .eq('id', msg.conversation_id);
  }
};

// Search messages in conversation (full-text)
export const searchMessages = async (convoId: string, query: string): Promise<Message[]> => {
  const { data, error } = await supabase
    .from('messages')
    .select('*, profiles:user_id(*)')
    .eq('conversation_id', convoId)
    .ilike('content', `%${query}%`)
    .order('created_at', { ascending: false })
    .limit(50);
  if (error) throw error;

  return (data as unknown as MsgRowWithProfile[])?.map((row: MsgRowWithProfile) => ({
    id: row.id,
    senderId: row.user_id,
    receiverId: 'u1',
    content: row.content,
    type: (row.type as Message['type']) || 'text',
    mediaUrl: row.media_url || undefined,
    status: (row.status as Message['status']) || 'sent',
    deliveredAt: row.delivered_at || undefined,
    readAt: row.read_at || undefined,
    isPinned: row.is_pinned || false,
    pinnedAt: row.pinned_at || undefined,
    pinnedBy: row.pinned_by || undefined,
    threadId: row.thread_id,
    parentId: row.parent_id,
    reactions: (row.reactions as Record<string, string[]>) || {},
    createdAt: row.created_at,
    updatedAt: row.updated_at || undefined,
    read: row.status === 'read',
    isDeleted: row.is_deleted || false,
    sender: row.profiles ? {
      name: row.profiles.name || 'Unknown',
      avatar: row.profiles.avatar_url || '/placeholder.svg'
    } : undefined
  })) || [];
};

// Forward message to another conversation
export const forwardMessage = async (messageId: string, targetConvoId: string): Promise<Message> => {
  const userId = await getCurrentUserId();
  const { data: originalMsg } = await supabase
    .from('messages')
    .select('*')
    .eq('id', messageId)
    .single();
  if (!originalMsg) throw new Error('Message not found');

  const { data, error } = await supabase
    .from('messages')
    .insert({
      conversation_id: targetConvoId,
      user_id: userId,
      content: `Forwarded: ${originalMsg.content.substring(0, 100)}${originalMsg.content.length > 100 ? '...' : ''}`,
      type: originalMsg.type || 'text',
      status: 'sent',
      reactions: {},
      media_url: originalMsg.media_url,
      reply_to_id: originalMsg.reply_to_id,
      thread_id: originalMsg.thread_id,
      parent_id: originalMsg.parent_id,
    })
    .select()
    .single();
  if (error) throw error;
  return data as unknown as Message;
};

export const getPinnedMessages = async (conversationId: string): Promise<Message[]> => {
  const userId = await getCurrentUserId();
  const { data, error } = await supabase
    .from('messages')
    .select('*')
    .eq('conversation_id', conversationId)
    .eq('is_pinned', true)
    .order('pinned_at', { ascending: false });
  if (error) throw error;

  return data?.map((row: MsgRow) => ({
    id: row.id,
    senderId: row.user_id,
    receiverId: userId,
    content: row.content,
    type: (row.type as 'text' | 'image' | 'voice' | 'redpacket' | 'payment' | 'sticker') || 'text',
    mediaUrl: row.media_url || undefined,
    status: (row.status as 'sent' | 'delivered' | 'read') || 'sent',
    deliveredAt: row.delivered_at || undefined,
    readAt: row.read_at || undefined,
    isPinned: row.is_pinned || false,
    pinnedAt: row.pinned_at || undefined,
    pinnedBy: row.pinned_by || undefined,
    replyTo: undefined,
    reactions: (row.reactions as Record<string, string[]>) || {},
    createdAt: row.created_at,
    updatedAt: row.updated_at || undefined,
    read: row.status === 'read',
  })) || [];
};

export const usePinnedMessages = (conversationId: string) => {
  return useQuery({
    queryKey: ['pinned-messages', conversationId],
    queryFn: () => getPinnedMessages(conversationId),
    enabled: !!conversationId,
  });
};

export const createConversation = async (participantId: string): Promise<Conversation> => {
  const userId = await getCurrentUserId();
  const { data, error } = await supabase
    .from('conversations')
    .insert({
      is_group: false,
      name: participantId, // Will update with real name later
      participants: [userId, participantId],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      unread_count: 0,
    })
    .select()
    .single();
  if (error) throw error;
  if (!data) throw new Error('Failed to create conversation');

  return {
    id: data.id,
    isGroup: false,
    participant: {
      id: participantId,
      name: participantId, // Mock, fetch real later
      avatar: '/placeholder.svg',
      isOnline: true,
    },
    lastMessage: '',
    lastMessageTime: data.created_at,
    unreadCount: 0,
  } as Conversation;
};

export const createGroupConversation = async (name: string, memberIds: string[]): Promise<Conversation> => {
  const userId = await getCurrentUserId();
  const { data, error } = await supabase
    .from('conversations')
    .insert({
      is_group: true,
      name,
      participants: [userId, ...memberIds],
      admin_ids: [userId],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      unread_count: 0,
    })
    .select()
    .single();
  if (error) throw error;
  if (!data) throw new Error('Failed to create group');

  return {
    id: data.id,
    isGroup: true,
    groupName: name,
    groupAvatar: '/group-avatar.svg',
    groupDescription: 'New group chat',
    participants: data.participants,
    adminIds: data.admin_ids as string[] ?? [userId],
    lastMessage: '',
    lastMessageTime: data.created_at,
    unreadCount: 0,
  } as Conversation;
};

export const addGroupMember = async (conversationId: string, userId: string) => {
  const { data: convo } = await supabase
    .from('conversations')
    .select('participants')
    .eq('id', conversationId)
    .single();

  if (!convo) return;

  const newParticipants = Array.from(new Set([...convo.participants, userId]));

  const { error } = await supabase
    .from('conversations')
    .update({ participants: newParticipants, updated_at: new Date().toISOString() })
    .eq('id', conversationId);

  if (error) throw error;
};

export const removeGroupMember = async (conversationId: string, userId: string) => {
  const { data: convo } = await supabase
    .from('conversations')
    .select('participants')
    .eq('id', conversationId)
    .single();

  if (!convo) return;

  const newParticipants = convo.participants.filter((id: string) => id !== userId);

  const { error } = await supabase
    .from('conversations')
    .update({ participants: newParticipants, updated_at: new Date().toISOString() })
    .eq('id', conversationId);

  if (error) throw error;
};

export const updateGroupInfo = async (conversationId: string, updates: { name?: string; description?: string; avatar?: string }) => {
  const { error } = await supabase
    .from('conversations')
    .update({
      name: updates.name,
      // Note: description and avatar might need corresponding columns in Supabase
      // Assuming they exist or using name for now
      updated_at: new Date().toISOString(),
    })
    .eq('id', conversationId);

  if (error) throw error;
};

// Mutations
export const useDeleteMessage = () => useMutation({
  mutationFn: async (id: string) => {
    const { error } = await supabase.from('messages').update({ is_deleted: true }).eq('id', id);
    if (error) throw error;
  }
});

// Payments
export const useSendPayment = () => useMutation({
  mutationFn: async (transaction: Partial<Transaction>) => {
    const { data, error } = await supabase
      .from('transactions')
      .insert({
        user_id: 'u1',
        type: transaction.type,
        currency: transaction.currency,
        amount: transaction.amount,
        description: transaction.description,
        status: 'completed',
      })
      .select()
      .single();
    if (error) throw error;
    return data as Transaction;
  },
  onSuccess: () => {
    toast.success('Payment sent!');
  },
});

export const useScanQRAddContact = () => useMutation({
  mutationFn: async (qrData: string) => {
    // Parse vCard or JSON QR
    if (qrData.includes('BEGIN:VCARD')) {
      // Mock add contact
      toast.success('Contact added from QR');
      return { success: true };
    }
    throw new Error('Invalid QR format');
  },
});

// Direct API functions for delete/edit (non-hook versions)
export const deleteMessage = async (messageId: string) => {
  const { error } = await supabase
    .from('messages')
    .update({ is_deleted: true, updated_at: new Date().toISOString() })
    .eq('id', messageId);
  if (error) throw error;
};

export const editMessage = async (messageId: string, content: string) => {
  const { error } = await supabase
    .from('messages')
    .update({ content, updated_at: new Date().toISOString() })
    .eq('id', messageId);
  if (error) throw error;
};

export const addReaction = async (messageId: string, emoji: string) => {
  // Get current reactions first
  const { data: message, error: fetchError } = await supabase
    .from('messages')
    .select('reactions')
    .eq('id', messageId)
    .single();

  if (fetchError) throw fetchError;

  const currentReactions = (message?.reactions as Record<string, string[]>) || {};

  // Remove user ID from all emoji lists to avoid duplicate reactions by same user
  const newReactions = { ...currentReactions };
  Object.keys(newReactions).forEach(e => {
    newReactions[e] = newReactions[e].filter(u => u !== 'u1');
  });

  // Add user ID to the selected emoji list
  if (!newReactions[emoji]) newReactions[emoji] = [];
  newReactions[emoji].push('u1');

  const { error: updateError } = await supabase
    .from('messages')
    .update({ reactions: newReactions as unknown as Json })
    .eq('id', messageId);

  if (updateError) throw updateError;
};

export const useUpdateMessage = () => useMutation({
  mutationFn: async ({ id, content }: { id: string; content: string }) => {
    const { error } = await supabase.from('messages').update({ content, updated_at: new Date().toISOString() }).eq('id', id);
    if (error) throw error;
  }
});

// Chat Hooks
export const useConversations = () => useQuery<Conversation[]>({
  queryKey: ['conversations'],
  queryFn: fetchConversations,
});

export const useMessages = (convoId: string) => {
  return useInfiniteQuery({
    queryKey: ['messages', convoId],
    queryFn: ({ pageParam }) => fetchMessages(convoId, pageParam as string | undefined),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => {
      if (lastPage.length < 20) return undefined;
      return lastPage[lastPage.length - 1]?.createdAt;
    },
    enabled: !!convoId,
  });
};

export const useCreateConversation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createConversation,
    onMutate: async (participantId: string) => {
      await queryClient.cancelQueries({ queryKey: ['conversations'] });
      const previous = queryClient.getQueryData<Conversation[]>(['conversations']);
      const optimistic = {
        id: `opt_conv_${Date.now()}`,
        isGroup: false,
        participant: {
          id: participantId,
          name: participantId,
          avatar: '/placeholder.svg',
          isOnline: true,
          username: participantId,
          bio: '',
          followers: 0,
          following: 0,
          joinedAt: new Date().toISOString(),
        },
        lastMessage: '',
        lastMessageTime: new Date().toISOString(),
        unreadCount: 0,
      } as Conversation;
      queryClient.setQueryData<Conversation[]>(['conversations'], (old) => [optimistic, ...(old || [])]);
      return { previous };
    },
    onSuccess: (newConvo) => {
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
    },
    onError: (err, participantId, context) => {
      queryClient.setQueryData(['conversations'], context?.previous);
    },
  });
};

const OFFLINE_QUEUE_KEY = 'ouchat_offline_queue';

const addToOfflineQueue = (mutation: { type: string; variables: unknown }) => {
  const queue = JSON.parse(localStorage.getItem(OFFLINE_QUEUE_KEY) || '[]');
  queue.push({ ...mutation, id: Date.now() });
  localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(queue));
};

export const processOfflineQueue = async () => {
  const queue = JSON.parse(localStorage.getItem(OFFLINE_QUEUE_KEY) || '[]');
  if (queue.length === 0) return;

  toast.info(`Processing ${queue.length} offline messages...`);

  const remainingQueue = [];
  for (const item of queue) {
    try {
      if (item.type === 'send_message') {
        await sendMessage(item.variables);
      }
      // Add more mutation types as needed
    } catch (error) {
      remainingQueue.push(item);
    }
  }

  localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(remainingQueue));
  if (remainingQueue.length === 0) {
    toast.success('Offline queue cleared!');
    queryClient.invalidateQueries({ queryKey: ['messages'] });
  }
};

if (typeof window !== 'undefined') {
  window.addEventListener('online', processOfflineQueue);
}

export const useSendMessage = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: sendMessage,
    onMutate: async (variables) => {
      const [convoId] = variables as [string, Partial<Message>];
      await queryClient.cancelQueries({ queryKey: ['messages', convoId] });
      const previous = queryClient.getQueryData<{ pages: Message[][]; pageParams: unknown[] }>(['messages', convoId]);

      const optimistic = {
        ...variables[1],
        id: `opt_${Date.now()}`,
        senderId: 'u1',
        receiverId: 'u2',
        status: 'sending',
        createdAt: new Date().toISOString(),
        read: false,
      } as Message;

      queryClient.setQueryData<{ pages: Message[][]; pageParams: unknown[] }>(['messages', convoId], (old) => {
        if (!old) return { pages: [[optimistic]], pageParams: [undefined] };
        const newPages = [...old.pages];
        newPages[0] = [...newPages[0], optimistic];
        return { ...old, pages: newPages };
      });

      return { previous, convoId };
    },
    onSuccess: (newMsg, variables, context) => {
      const { convoId } = context as { convoId: string };
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
      queryClient.setQueryData<{ pages: Message[][]; pageParams: unknown[] }>(['messages', convoId], (old) => {
        if (!old) return { pages: [[newMsg]], pageParams: [undefined] };
        const newPages = old.pages.map((page: Message[]) =>
          page.map(m => m.id.startsWith('opt_') ? newMsg : m)
        );
        return { ...old, pages: newPages };
      });
    },
    onError: (err, variables, context) => {
      const { convoId, previous } = context as { convoId: string; previous: { pages: Message[][]; pageParams: unknown[] } };
      queryClient.setQueryData(['messages', convoId], previous);

      if (!navigator.onLine) {
        addToOfflineQueue({ type: 'send_message', variables });
        toast.info('Message added to offline queue');
      } else {
        toast.error('Failed to send message');
      }
    },
  });
};

// FEED/POSTS (Supabase)
export const usePosts = () => useQuery<Post[]>({
  queryKey: ['posts'],
  queryFn: async () => {
    const userId = await getCurrentUserId();
    const { data, error } = await supabase.from('posts').select('*').order('created_at', { ascending: false }).limit(20);
    if (error) return POSTS;
    return data.map((row: PostRow) => ({
      id: row.id,
      authorId: row.user_id,
      author: {
        id: row.user_id,
        name: row.user_id === userId ? 'You' : 'User',
        username: row.user_id === userId ? 'you' : 'user',
        avatar: '/placeholder.svg',
        bio: '',
        followers: 0,
        following: 0,
        isOnline: true,
        joinedAt: new Date().toISOString()
      },
      content: row.content,
      image: row.image || undefined,
      commentCount: row.comment_count,
      shares: row.shares ?? 0,
      liked: (row.liked_by as string[] ?? []).includes(userId),
      createdAt: row.created_at,
      groupId: row.group_id || undefined,
    } as Post));
  },
});

export const useCreatePost = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (postData: Partial<Post>) => {
      const userId = await getCurrentUserId();
      const { data, error } = await supabase.from('posts').insert({
        user_id: userId,
        content: postData.content,
        image: postData.image,
        likes: 0,
        comment_count: 0,
        shares: 0,
      }).select().single();
      if (error) throw error;
      return {
        id: data!.id,
        authorId: userId,
        author: {
          id: userId,
          name: 'You',
          username: 'you',
          avatar: '/placeholder.svg',
          bio: '',
          followers: 0,
          following: 0,
          isOnline: true,
          joinedAt: new Date().toISOString()
        },
        content: postData.content!,
        likes: 0,
        commentCount: 0,
        shares: 0,
        liked: false,
        createdAt: new Date().toISOString(),
      } as Post;
    },
    onSuccess: (newPost) => {
      queryClient.invalidateQueries({ queryKey: ['posts'] });
    },
  });
};

export const useTogglePostLike = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (postId: string) => {
      const userId = await getCurrentUserId();
      const { data: post } = await supabase.from('posts').select('*').eq('id', postId).single();
      if (!post) throw new Error('Post not found');
      const currentLikedBy = post.liked_by as string[] || [];
      const isLiked = currentLikedBy.includes(userId);
      const newLikes = isLiked ? post.likes - 1 : post.likes + 1;
      const newLikedBy = isLiked
        ? currentLikedBy.filter(id => id !== userId)
        : [...currentLikedBy, userId];
      const { data: updatedPost } = await supabase
        .from('posts')
        .update({ likes: newLikes, liked_by: newLikedBy })
        .eq('id', postId)
        .select()
        .single();
      return updatedPost as PostRow;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['posts'] });
    },
  });
};

export const useAddComment = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ([postId, comment]: [string, Partial<Message>]) => {
      const userId = await getCurrentUserId();
      const { data, error } = await supabase
        .from('posts_comments')
        .insert({
          post_id: postId,
          user_id: userId,
          content: comment.content,
          type: comment.type || 'text',
        })
        .select()
        .single();
      if (error) throw error;
      // Update post comment_count
      await supabase.rpc('increment_post_comments', { postid: postId });
      return data as unknown as Message;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['posts'] });
    },
  });
};

export type StoryRow = Database['public']['Tables']['stories']['Row'];

export const fetchStories = async (): Promise<Story[]> => {
  const userId = await getCurrentUserId();
  const { data, error } = await supabase
    .from('stories')
    .select('*, profiles:user_id(*)')
    .gt('expires_at', new Date().toISOString())
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching stories:', error);
    await new Promise(r => setTimeout(r, API_DELAY));
    return STORIES;
  }

  return data?.map((row: StoryRow & { profiles?: ProfileRow }) => ({
    id: row.id,
    userId: row.user_id,
    user: row.profiles ? {
      id: row.profiles.id,
      name: row.profiles.name,
      username: row.profiles.username || row.profiles.name,
      avatar: row.profiles.avatar_url || '/placeholder.svg',
      bio: row.profiles.bio || '',
      followers: row.profiles.followers,
      following: row.profiles.following,
      isOnline: row.profiles.is_online,
      joinedAt: row.profiles.joined_at,
    } : { id: row.user_id, name: 'User', username: 'user', avatar: '/placeholder.svg', bio: '', followers: 0, following: 0, isOnline: true, joinedAt: new Date().toISOString() },
    image: row.image_url,
    caption: row.caption || '',
    viewed: false,
    createdAt: row.created_at,
  })) || [];
};

export const createStory = async (imageUrl: string, caption?: string): Promise<Story> => {
  const userId = await getCurrentUserId();
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

  const { data, error } = await supabase
    .from('stories')
    .insert({
      user_id: userId,
      image_url: imageUrl,
      caption: caption || 'Shared a new moment',
      expires_at: expiresAt,
    })
    .select('*, profiles:user_id(*)')
    .single();

  if (error) throw error;

  const row = data as StoryRow & { profiles?: ProfileRow };

  return {
    id: row.id,
    userId: row.user_id,
    user: row.profiles ? {
      id: row.profiles.id,
      name: row.profiles.name,
      username: row.profiles.username || row.profiles.name,
      avatar: row.profiles.avatar_url || '/placeholder.svg',
      bio: row.profiles.bio || '',
      followers: row.profiles.followers,
      following: row.profiles.following,
      isOnline: row.profiles.is_online,
      joinedAt: row.profiles.joined_at,
    } : { id: row.user_id, name: 'User', username: 'user', avatar: '/placeholder.svg', bio: '', followers: 0, following: 0, isOnline: true, joinedAt: new Date().toISOString() },
    image: row.image_url,
    caption: row.caption || '',
    viewed: false,
    createdAt: row.created_at,
  };
};

export const useStories = () => useQuery<Story[]>({
  queryKey: ['stories'],
  queryFn: fetchStories,
});

export const useCreateStory = () => useMutation({
  mutationFn: ({ imageUrl, caption }: { imageUrl: string; caption?: string }) =>
    createStory(imageUrl, caption),
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: ['stories'] });
  },
});

export const useWallet = () => useQuery<{ balances: WalletBalance[]; transactions: Transaction[] }>({
  queryKey: ['wallet'],
  queryFn: () => ({ balances: WALLET_BALANCES_ARRAY, transactions: TRANSACTIONS }),
});

export const useContacts = () => useQuery<Contact[]>({
  queryKey: ['contacts'],
  queryFn: () => CONTACTS,
});

export const useNotifications = () => useQuery<Notification[]>({
  queryKey: ['notifications'],
  queryFn: () => NOTIFICATIONS,
  refetchInterval: 30 * 1000,
});

// Search users
export const searchUsers = async (query: string): Promise<User[]> => {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .or(`name.ilike.%${query}%,username.ilike.%${query}%,bio.ilike.%${query}%`)
    .limit(10);

  if (error) {
    console.error('Error searching users:', error);
    return [];
  }

  return data?.map(row => ({
    id: row.id,
    name: row.name,
    username: row.username || row.name,
    avatar: row.avatar_url || '/placeholder.svg',
    bio: row.bio || '',
    followers: row.followers || 0,
    following: row.following || 0,
    isOnline: row.is_online || false,
    joinedAt: row.joined_at,
  })) ?? [];
};

// Search posts
export const searchPosts = async (query: string): Promise<Post[]> => {
  const { data, error } = await supabase
    .from('posts')
    .select('*, profiles:user_id(*)')
    .ilike('content', `%${query}%`)
    .limit(10);

  if (error) {
    console.error('Error searching posts:', error);
    return [];
  }

  return (data as unknown as (PostRow & { profiles: ProfileRow })[])?.map(row => ({
    id: row.id,
    authorId: row.user_id,
    content: row.content,
    author: {
      id: row.profiles?.id || '',
      name: row.profiles?.name || 'Unknown',
      username: row.profiles?.username || 'unknown',
      avatar: row.profiles?.avatar_url || '/placeholder.svg',
      bio: '',
      followers: 0,
      following: 0,
      isOnline: false,
      joinedAt: '',
    },
    likes: row.likes || 0,
    comments: [],
    commentCount: row.comment_count || 0,
    shares: row.shares || 0,
    liked: false,
    image: row.image || undefined,
    createdAt: row.created_at,
  })) ?? [];
};

// Search groups
export const searchGroups = async (query: string): Promise<Group[]> => {
  const { data, error } = await supabase
    .from('groups')
    .select('*, group_members (user_id)')
    .or(`name.ilike.%${query}%,description.ilike.%${query}%`)
    .limit(10);

  if (error) {
    console.error('Error searching groups:', error);
    return [];
  }

  return data?.map(row => ({
    id: row.id,
    name: row.name ?? 'Group',
    description: row.description ?? '',
    memberCount: row.group_members?.length || 0,
    category: row.category || 'General',
    avatar: row.avatar_url || '/group-avatar.svg',
    isJoined: false,
    isPrivate: row.is_private ?? false,
    createdAt: row.created_at,
  })) ?? [];
};

export const useSearchUsers = (query: string) => useQuery({
  queryKey: ['search', 'users', query],
  queryFn: () => searchUsers(query),
  enabled: query.length >= 2,
  staleTime: 1000 * 60,
});

export const useSearchPosts = (query: string) => useQuery({
  queryKey: ['search', 'posts', query],
  queryFn: () => searchPosts(query),
  enabled: query.length >= 2,
  staleTime: 1000 * 60,
});

export const useSearchGroups = (query: string) => useQuery({
  queryKey: ['search', 'groups', query],
  queryFn: () => searchGroups(query),
  enabled: query.length >= 2,
  staleTime: 1000 * 60,
});

// REAL-TIME SUBSCRIPTIONS (Supabase PostgreSQL Changes)
export const subscribeToMessages = (conversationId: string, callback: (payload: { eventType: string; new: Message; old: Message }) => void) => {
  return supabase
    .channel(`messages:${conversationId}`)
    .on('postgres_changes', {
      event: '*',
      schema: 'public',
      table: 'messages',
      filter: `conversation_id=eq.${conversationId}`
    }, (payload) => {
      callback(payload as unknown as { eventType: string; new: Message; old: Message });
    })
    .subscribe();
};

export const subscribeToTypingStatus = (conversationId: string, callback: (payload: { isTyping: boolean; userId: string }) => void) => {
  return supabase
    .channel(`typing:${conversationId}`)
    .on('broadcast', { event: 'typing' }, (payload) => {
      const data = payload as unknown as { payload: { isTyping: boolean; userId: string } };
      callback(data.payload);
    })
    .subscribe();
};

export const broadcastTyping = async (conversationId: string, isTyping: boolean) => {
  const userId = await getCurrentUserId();
  const channel = supabase.channel(`typing:${conversationId}`);
  await channel.send({
    type: 'broadcast',
    event: 'typing',
    payload: { userId, isTyping },
  });
};

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 3,
      staleTime: 5 * 60 * 1000,
      refetchOnWindowFocus: false,
    },
    mutations: {
      retry: 2,
    },
  },
});
