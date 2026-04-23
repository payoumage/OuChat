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

// CHAT (Supabase)
export const fetchConversations = async (): Promise<Conversation[]> => {
  const { data, error } = await supabase.from('conversations').select('*').order('updated_at', { ascending: false });
  if (error) {
    await new Promise(r => setTimeout(r, API_DELAY));
    return CONVERSATIONS;
  }
  return data?.map((row: ConvRow) => {
    const participantId = row.participants.find((p: string) => p !== 'u1') || row.participants[0] || 'u2';
    return {
      id: row.id,
      name: row.is_group ? undefined : row.name ?? 'Contact',
      groupName: row.is_group ? row.name ?? 'Group Chat' : undefined,
      groupAvatar: row.is_group ? '/group-avatar.svg' : '/placeholder.svg',
      groupDescription: row.is_group ? 'Group conversation' : undefined,
      participants: row.participants as string[],
      isGroup: row.is_group,
      adminIds: row.is_group ? (row.admin_ids as string[] ?? ['u1']) : undefined,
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
  const { data, error } = await supabase
    .from('messages')
    .insert({
      conversation_id: convoId,
      user_id: 'u1',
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
    senderId: 'u1',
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
  const { error } = await supabase
    .from('messages')
    .update({ status: 'read', read_at: new Date().toISOString() })
    .eq('conversation_id', conversationId)
    .neq('status', 'read')
    .neq('user_id', 'u1'); // not own messages
  if (error) throw error;
};

// Pinning
export const pinMessage = async (conversationId: string, messageId: string) => {
  const { error } = await supabase
    .from('messages')
    .update({
      is_pinned: true,
      pinned_at: new Date().toISOString(),
      pinned_by: 'u1',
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
      user_id: 'u1',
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
    receiverId: 'u1',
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
  const { data, error } = await supabase
    .from('conversations')
    .insert({
      is_group: false,
      name: participantId, // Will update with real name later
      participants: ['u1', participantId],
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
  const { data, error } = await supabase
    .from('conversations')
    .insert({
      is_group: true,
      name,
      participants: ['u1', ...memberIds],
      admin_ids: ['u1'],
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
    adminIds: data.admin_ids as string[] ?? ['u1'],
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
    const { data, error } = await supabase.from('posts').select('*').order('created_at', { ascending: false }).limit(20);
    if (error) return POSTS;
    return data.map((row: PostRow) => ({
      id: row.id,
      authorId: row.user_id,
      author: {
        id: row.user_id,
        name: row.user_id === 'u1' ? 'You' : 'User',
        username: row.user_id === 'u1' ? 'you' : 'user',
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
      liked: (row.liked_by as string[] ?? []).includes('u1'),
      createdAt: row.created_at,
      groupId: row.group_id || undefined,
    } as Post));
  },
});

export const useCreatePost = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (postData: Partial<Post>) => {
      const { data, error } = await supabase.from('posts').insert({
        user_id: 'u1',
        content: postData.content,
        image: postData.image,
        likes: 0,
        comment_count: 0,
        shares: 0,
      }).select().single();
      if (error) throw error;
      return {
        id: data!.id,
        authorId: 'u1',
        author: {
          id: 'u1',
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
      const { data: post } = await supabase.from('posts').select('*').eq('id', postId).single();
      if (!post) throw new Error('Post not found');
      const currentLikedBy = post.liked_by as string[] || [];
      const isLiked = currentLikedBy.includes('u1');
      const newLikes = isLiked ? post.likes - 1 : post.likes + 1;
      const newLikedBy = isLiked
        ? currentLikedBy.filter(id => id !== 'u1')
        : [...currentLikedBy, 'u1'];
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
      const { data, error } = await supabase
        .from('posts_comments')
        .insert({
          post_id: postId,
          user_id: 'u1',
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

export const useStories = () => useQuery<Story[]>({
  queryKey: ['stories'],
  queryFn: () => STORIES,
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
  const channel = supabase.channel(`typing:${conversationId}`);
  await channel.send({
    type: 'broadcast',
    event: 'typing',
    payload: { userId: 'u1', isTyping },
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
