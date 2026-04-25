import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from './supabaseClient';
import { Database } from '@/types/supabase';
import { Post, Conversation, Message, Contact, Group, Notification, Story, WalletBalance, Transaction } from '@/types';

type MsgRow = Database['public']['Tables']['messages']['Row'];
type PostRow = Database['public']['Tables']['posts']['Row'];
type ProfileRow = Database['public']['Tables']['profiles']['Row'];

// Message row with optional profiles relationship
type MsgRowWithProfile = MsgRow & {
  profiles?: ProfileRow | null;
};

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
  cover_url?: string;
};

// STORAGE HELPERS
export const uploadFile = async (bucket: string, path: string, file: File): Promise<string> => {
  const { data, error } = await supabase.storage.from(bucket).upload(path, file, {
    cacheControl: '3600',
    upsert: true
  });

  if (error) throw error;

  const { data: { publicUrl } } = supabase.storage.from(bucket).getPublicUrl(data.path);
  return publicUrl;
};

export const useUploadFile = () => {
  return useMutation({
    mutationFn: ({ bucket, path, file }: { bucket: string; path: string; file: File }) =>
      uploadFile(bucket, path, file),
  });
};

// CHAT (Supabase)
export const getCurrentUserId = async () => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');
  return user.id;
};

export const fetchCurrentUser = async (): Promise<User | null> => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single();

  if (error) {
    console.error('Error fetching current user:', error);
    // Return session user as fallback if profile fetch fails
    return {
      id: user.id,
      name: user.user_metadata?.full_name || 'User',
      username: user.user_metadata?.username || 'user',
      avatar: user.user_metadata?.avatar_url || '/placeholder.svg',
      bio: '',
      followers: 0,
      following: 0,
      isOnline: true,
      joinedAt: user.created_at,
    };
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
    cover_url: data.cover_url,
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
    return [];
  }

  return data?.map((row: { currency: string; amount: number }) => ({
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
    return [];
  }

  return data?.map((row: { id: string; user_id: string; type: string; amount: number; currency: string; description: string | null; status: string; created_at: string }) => ({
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
  const { data, error } = await supabase
    .from('conversations')
    .select('*, profiles!conversations_participants_fkey(*)')
    .contains('participants', [userId])
    .order('updated_at', { ascending: false });

  if (error) {
    console.error('Error fetching conversations:', error);
    return [];
  }

  return data?.map((row: { id: string; name: string | null; is_group: boolean; last_message: string | null; last_message_time: string | null; participants: string[]; unread_count: number; group_name: string | null; group_avatar: string | null; group_description: string | null; admin_ids: string[] | null; pinned_message_ids: string[] | null; profiles?: { id: string; name: string | null; avatar_url: string | null }[] }) => {
    const participantId = row.participants?.find((id: string) => id !== userId);
    const profile = row.profiles?.find((p: { id: string; name: string | null; avatar_url: string | null }) => p.id === participantId);

    return {
      id: row.id,
      name: row.name || profile?.name || 'Unknown',
      isGroup: row.is_group,
      participants: row.participants,
      lastMessage: row.last_message || '',
      lastMessageTime: row.last_message_time || '',
      unreadCount: row.unread_count || 0,
      groupName: row.group_name || undefined,
      groupAvatar: row.group_avatar || undefined,
      groupDescription: row.group_description || undefined,
      adminIds: row.admin_ids || undefined,
      pinnedMessageIds: row.pinned_message_ids || undefined,
      participant: profile ? {
        id: profile.id,
        name: profile.name || 'User',
        avatar: profile.avatar_url || '/placeholder.svg',
      } : undefined,
    } as Conversation;
  }) ?? [];
};

export const useConversations = () => useQuery<Conversation[]>({
  queryKey: ['conversations'],
  queryFn: fetchConversations,
  staleTime: 1000 * 30, // Refresh every 30s
});

export const fetchMessages = async (convoId: string, cursor?: string, limit: number = 20): Promise<Message[]> => {
  if (!convoId) return [];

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
    return [];
  }

  return data?.map((row: MsgRowWithProfile) => ({
    id: row.id,
    conversationId: row.conversation_id,
    senderId: row.user_id,
    content: row.content,
    createdAt: row.created_at,
    status: row.status as Message['status'],
    type: row.type as Message['type'],
    replyToId: row.reply_to_id || undefined,
    reactions: row.reactions as Record<string, string[]> || {},
    sender: {
      id: row.user_id,
      name: row.profiles?.name || 'User',
      avatar: row.profiles?.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${row.user_id}`,
    },
  })) || [];
};

export const useMessages = (convoId: string) => {
  return useInfiniteQuery({
    queryKey: ['messages', convoId],
    queryFn: ({ pageParam }) => fetchMessages(convoId, pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.length > 0 ? lastPage[lastPage.length - 1].createdAt : undefined,
    enabled: !!convoId,
  });
};

export const sendMessage = async ({ convoId, content, replyToId, type = 'text' }: { convoId: string; content: string; replyToId?: string; type?: Message['type'] }) => {
  const userId = await getCurrentUserId();
  const { data, error } = await supabase.from('messages').insert({
    conversation_id: convoId,
    user_id: userId,
    content,
    reply_to_id: replyToId,
    type,
    status: 'sent',
  }).select().single();
  if (error) throw error;
  return data;
};

export const useSendMessage = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ convoId, content, replyToId, type = 'text' }: { convoId: string; content: string; replyToId?: string; type?: Message['type'] }) => {
      const userId = await getCurrentUserId();
      const { data, error } = await supabase.from('messages').insert({
        conversation_id: convoId,
        user_id: userId,
        content,
        reply_to_id: replyToId,
        type,
        status: 'sent',
      }).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['messages', variables.convoId] });
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
    },
  });
};

export const trackMessageStatus = async (messageId: string, status: Message['status']) => {
  await supabase.from('messages').update({ status }).eq('id', messageId);
};

export const markConversationAsRead = async (convoId: string) => {
  const userId = await getCurrentUserId();
  await supabase.from('messages').update({ status: 'read' }).eq('conversation_id', convoId).neq('user_id', userId);
  await supabase.from('conversations').update({ unread_count: 0 }).eq('id', convoId);
};

export const useCreateConversation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (participantIds: string[]) => {
      const userId = await getCurrentUserId();
      const allParticipants = [...new Set([userId, ...participantIds])];
      const { data, error } = await supabase.from('conversations').insert({
        participants: allParticipants,
        is_group: allParticipants.length > 2,
        unread_count: 0,
      }).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
    },
  });
};

export const deleteMessage = async (messageId: string) => {
  const { error } = await supabase.from('messages').delete().eq('id', messageId);
  if (error) throw error;
};

export const editMessage = async (messageId: string, content: string) => {
  const { error } = await supabase.from('messages').update({ content, is_edited: true }).eq('id', messageId);
  if (error) throw error;
};

export const pinMessage = async (convoId: string, messageId: string) => {
  const { data: convo } = await supabase.from('conversations').select('pinned_message_ids').eq('id', convoId).single();
  const pinnedIds = (convo?.pinned_message_ids as string[] || []);
  if (!pinnedIds.includes(messageId)) {
    return supabase.from('conversations').update({ pinned_message_ids: [...pinnedIds, messageId] }).eq('id', convoId);
  }
  return Promise.resolve();
};

export const unpinMessage = async (convoId: string, messageId: string) => {
  const { data: convo } = await supabase.from('conversations').select('pinned_message_ids').eq('id', convoId).single();
  const pinnedIds = (convo?.pinned_message_ids as string[] || []);
  return supabase.from('conversations').update({ pinned_message_ids: pinnedIds.filter(id => id !== messageId) }).eq('id', convoId);
};

export const addReaction = async (messageId: string, emoji: string) => {
  const userId = await getCurrentUserId();
  const { data: msg } = await supabase.from('messages').select('reactions').eq('id', messageId).single();
  const reactions = (msg?.reactions as Record<string, string[]> || {});
  const users = reactions[emoji] || [];
  if (!users.includes(userId)) {
    reactions[emoji] = [...users, userId];
    await supabase.from('messages').update({ reactions }).eq('id', messageId);
  }
};

export const createGroupConversation = async (name: string, participantIds: string[]) => {
  const userId = await getCurrentUserId();
  const { data, error } = await supabase.from('conversations').insert({
    name,
    participants: [userId, ...participantIds],
    is_group: true,
    admin_ids: [userId],
    unread_count: 0,
  }).select().single();
  if (error) throw error;
  return data;
};

export const addGroupMember = async (convoId: string, userId: string) => {
  const { data: convo } = await supabase.from('conversations').select('participants').eq('id', convoId).single();
  const participants = (convo?.participants as string[] || []);
  if (!participants.includes(userId)) {
    await supabase.from('conversations').update({ participants: [...participants, userId] }).eq('id', convoId);
  }
};

export const removeGroupMember = async (convoId: string, userId: string) => {
  const { data: convo } = await supabase.from('conversations').select('participants').eq('id', convoId).single();
  const participants = (convo?.participants as string[] || []);
  await supabase.from('conversations').update({ participants: participants.filter(id => id !== userId) }).eq('id', convoId);
};

export const updateGroupInfo = async (convoId: string, updates: { name?: string; avatar_url?: string }) => {
  await supabase.from('conversations').update(updates).eq('id', convoId);
};

// FEED/POSTS (Supabase)
export const usePosts = () => useQuery<Post[]>({
  queryKey: ['posts'],
  queryFn: async () => {
    const userId = await getCurrentUserId();
    const { data, error } = await supabase
      .from('posts')
      .select('*, profiles:user_id(*)')
      .order('created_at', { ascending: false })
      .limit(20);

    if (error) {
      console.error('Error fetching posts:', error);
      return [];
    }

    return data.map((row: { id: string; user_id: string; content: string; image: string | null; likes: number; comment_count: number; shares: number; liked_by: string[] | null; created_at: string; group_id: string | null; profiles: { id: string; name: string | null; avatar_url: string | null; username: string | null; bio: string | null; followers: number | null; following: number | null; is_online: boolean | null; joined_at: string | null } }) => {
      const profile = row.profiles;
      return {
        id: row.id,
        authorId: row.user_id,
        author: {
          id: row.user_id,
          name: profile?.name || 'User',
          username: profile?.username || 'user',
          avatar: profile?.avatar_url || '/placeholder.svg',
          bio: profile?.bio || '',
          followers: profile?.followers || 0,
          following: profile?.following || 0,
          isOnline: profile?.is_online || false,
          joinedAt: profile?.joined_at || row.created_at,
        },
        content: row.content,
        image: row.image || undefined,
        likes: row.likes || 0,
        commentCount: row.comment_count || 0,
        shares: row.shares || 0,
        liked: (row.liked_by ?? []).includes(userId),
        createdAt: row.created_at,
        groupId: row.group_id || undefined,
      } as Post;
    });
  },
});

export const useCreatePost = () => {
  const queryClient = useQueryClient();
  const { data: currentUser } = useCurrentUser();

  return useMutation({
    mutationFn: async ({ postData, imageFile }: { postData: Partial<Post>; imageFile?: File }) => {
      const userId = await getCurrentUserId();

      let imageUrl = postData.image;
      if (imageFile) {
        imageUrl = await uploadFile('posts', `${userId}/post_${Date.now()}.png`, imageFile);
      }

      const { data, error } = await supabase.from('posts').insert({
        user_id: userId,
        content: postData.content,
        image: imageUrl,
        likes: 0,
        comment_count: 0,
        shares: 0,
      }).select().single();

      if (error) throw error;

      return {
        id: data!.id,
        authorId: userId,
        author: currentUser || {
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
        image: imageUrl,
        likes: 0,
        commentCount: 0,
        shares: 0,
        liked: false,
        createdAt: new Date().toISOString(),
      } as Post;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['posts'] });
    },
  });
};

export const fetchStories = async (): Promise<Story[]> => {
  const { data, error } = await supabase
    .from('stories')
    .select('*, profiles:user_id(*)')
    .gt('expires_at', new Date().toISOString())
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching stories:', error);
    return [];
  }

  return data.map((row: { id: string; user_id: string; image_url: string; caption: string | null; created_at: string; profiles: { id: string; name: string | null; avatar_url: string | null } }) => {
    const profile = row.profiles;
    return {
      id: row.id,
      userId: row.user_id,
      image: row.image_url,
      caption: row.caption || undefined,
      createdAt: row.created_at,
      user: {
        id: row.user_id,
        name: profile?.name || 'User',
        avatar: profile?.avatar_url || '/placeholder.svg',
      },
    } as Story;
  });
};

export const useStories = () => useQuery<Story[]>({
  queryKey: ['stories'],
  queryFn: fetchStories,
  staleTime: 1000 * 60 * 5,
});

export const createStory = async (imageUrl: string, caption?: string) => {
  const userId = await getCurrentUserId();
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

  const { data, error } = await supabase
    .from('stories')
    .insert({
      user_id: userId,
      image_url: imageUrl,
      caption,
      expires_at: expiresAt,
    })
    .select()
    .single();

  if (error) throw error;
  return data;
};

export const useCreateStory = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ imageUrl, caption }: { imageUrl: string; caption?: string }) =>
      createStory(imageUrl, caption),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stories'] });
    },
  });
};

export const useWallet = () => useQuery<{ balances: WalletBalance[]; transactions: Transaction[] }>({
  queryKey: ['wallet'],
  queryFn: async () => {
    const balances = await fetchBalances();
    const transactions = await fetchTransactions();
    return { balances, transactions };
  },
});

// WALLET MUTATIONS
export const useUpdateBalance = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ currency, delta }: { currency: string; delta: number }) => {
      const userId = await getCurrentUserId();
      const { data: current } = await supabase
        .from('wallet_balances')
        .select('amount')
        .eq('user_id', userId)
        .eq('currency', currency)
        .single();

      if (!current) {
        // Create initial balance if doesn't exist
        await supabase.from('wallet_balances').insert({
          user_id: userId,
          currency,
          amount: Math.max(0, delta),
        });
      } else {
        const newAmount = Math.max(0, current.amount + delta);
        const { error } = await supabase
          .from('wallet_balances')
          .update({ amount: newAmount })
          .eq('user_id', userId)
          .eq('currency', currency);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['balances'] });
      queryClient.invalidateQueries({ queryKey: ['wallet'] });
    },
  });
};

export const useAddTransaction = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (txData: Omit<Transaction, 'id' | 'createdAt'>) => {
      const userId = await getCurrentUserId();
      const { data, error } = await supabase
        .from('transactions')
        .insert({
          ...txData,
          user_id: userId,
          status: 'completed',
          created_at: new Date().toISOString(),
        })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['wallet'] });
    },
  });
};

export const useMarkNotificationRead = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (notificationId: string) => {
      const { error } = await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('id', notificationId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });
};

export const useTogglePostLike = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (postId: string) => {
      const userId = await getCurrentUserId();
      const { data: post } = await supabase
        .from('posts')
        .select('likes, liked_by')
        .eq('id', postId)
        .single();
      const likedBy = (post?.liked_by as string[]) || [];
      const isLiked = likedBy.includes(userId);
      const newLikedBy = isLiked
        ? likedBy.filter(id => id !== userId)
        : [...likedBy, userId];
      const { error } = await supabase
        .from('posts')
        .update({
          likes: (post?.likes || 0) + (isLiked ? -1 : 1),
          liked_by: newLikedBy,
        })
        .eq('id', postId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['posts'] });
    },
  });
};

export const useAddComment = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ([postId, commentData]: [string, { content: string; senderId: string }]) => {
      const { error } = await supabase
        .from('comments')
        .insert({
          post_id: postId,
          user_id: commentData.senderId,
          content: commentData.content,
        });
      if (error) throw error;
      await supabase.rpc('increment_post_comments', { post_id: postId });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['posts'] });
    },
  });
};

export const getPinnedMessages = async (conversationId: string): Promise<Message[]> => {
  const { data, error } = await supabase
    .from('messages')
    .select('*')
    .eq('conversation_id', conversationId)
    .eq('is_pinned', true)
    .order('created_at', { ascending: false });
  if (error) {
    console.error('Error fetching pinned messages:', error);
    return [];
  }
  return (data || []) as Message[];
};

export const usePinnedMessages = (conversationId: string) => useQuery<Message[]>({
  queryKey: ['pinned-messages', conversationId],
  queryFn: async () => {
    const { data, error } = await supabase
      .from('messages')
      .select('*')
      .eq('conversation_id', conversationId)
      .eq('is_pinned', true)
      .order('created_at', { ascending: false });
    if (error) {
      console.error('Error fetching pinned messages:', error);
      return [];
    }
    return (data || []) as Message[];
  },
  enabled: !!conversationId,
});

export const useMarkAllNotificationsRead = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const userId = await getCurrentUserId();
      const { error } = await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('user_id', userId)
        .eq('is_read', false);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });
};


export const useContacts = () => useQuery<Contact[]>({
  queryKey: ['contacts'],
  queryFn: async () => {
    const userId = await getCurrentUserId();
    const { data, error } = await supabase
      .from('contacts')
      .select('*, profiles:contact_id(*)')
      .eq('user_id', userId);

    if (error) {
      console.error('Error fetching contacts:', error);
      return [];
    }

    return data.map((row: { id: string; contact_id: string; nickname: string | null; region: string | null; is_favorite: boolean; created_at: string; profiles: { id: string; name: string | null; username: string | null; avatar_url: string | null; bio: string | null; followers: number | null; following: number | null; is_online: boolean | null; joined_at: string | null } }) => {
      const profile = row.profiles;
      return {
        id: row.id,
        user: {
          id: row.contact_id,
          name: profile?.name || 'User',
          username: profile?.username || 'user',
          avatar: profile?.avatar_url || '/placeholder.svg',
          bio: profile?.bio || '',
          followers: profile?.followers || 0,
          following: profile?.following || 0,
          isOnline: profile?.is_online || false,
          joinedAt: profile?.joined_at || row.created_at,
        },
        nickname: row.nickname,
        region: row.region,
        isFavorite: row.is_favorite,
      } as Contact;
    });
  },
});

export const useNotifications = () => useQuery<Notification[]>({
  queryKey: ['notifications'],
  queryFn: async () => {
    const userId = await getCurrentUserId();
    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching notifications:', error);
      return [];
    }

    return data.map((row: { id: string; type: string; message: string; created_at: string; read: boolean; actor_id: string | null }) => ({
      id: row.id,
      type: row.type as Notification['type'],
      message: row.message,
      createdAt: row.created_at,
      read: row.read || false,
      from: row.actor_id ? {
        id: row.actor_id,
        name: 'User',
        avatar: '/placeholder.svg'
      } : { name: 'System', avatar: '/placeholder.svg' }
    })) as Notification[];
  },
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

  return data?.map((row: { id: string; name: string | null; username: string | null; avatar_url: string | null; bio: string | null; followers: number | null; following: number | null; is_online: boolean | null; joined_at: string | null }) => ({
    id: row.id,
    name: row.name || 'Unknown',
    username: row.username || row.name || 'user',
    avatar: row.avatar_url || '/placeholder.svg',
    bio: row.bio || '',
    followers: row.followers || 0,
    following: row.following || 0,
    isOnline: row.is_online || false,
    joinedAt: row.joined_at || new Date().toISOString(),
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

  return data?.map((row: { id: string; name: string | null; description: string | null; category: string | null; avatar_url: string | null; is_private: boolean | null; created_at: string; group_members: { user_id: string }[] }) => ({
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

export const useUserPosts = (userId?: string) => useQuery<Post[]>({
  queryKey: ['posts', 'user', userId],
  queryFn: async () => {
    const uid = userId || await getCurrentUserId();
    const { data, error } = await supabase
      .from('posts')
      .select('*, profiles:user_id(*)')
      .eq('user_id', uid)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching user posts:', error);
      return [];
    }

    return data.map((row: { id: string; user_id: string; content: string; comment_count: number; likes_count: number; shares_count: number; created_at: string; image_url: string | null; type: string | null; profiles: { id: string; name: string | null; avatar_url: string | null; username: string | null; bio: string | null; followers: number | null; following: number | null; is_online: boolean | null; joined_at: string | null } }) => {
      const profile = row.profiles;
      return {
        id: row.id,
        authorId: row.user_id,
        author: {
          id: row.user_id,
          name: profile?.name || 'User',
          username: profile?.username || 'user',
          avatar: profile?.avatar_url || '/placeholder.svg',
          bio: profile?.bio || '',
          followers: profile?.followers || 0,
          following: profile?.following || 0,
          isOnline: profile?.is_online || false,
          joinedAt: profile?.joined_at || row.created_at,
        },
        content: row.content,
        commentCount: row.comment_count,
        likes: row.likes_count,
        shares: row.shares_count,
        liked: false, // In a real app, join with a post_likes table
        createdAt: row.created_at,
        image: row.image_url || undefined,
        type: row.type as Post['type'],
      } as Post;
    });
  },
  enabled: !!userId || true,
});

// Search messages
export const searchMessages = async (query: string): Promise<Message[]> => {
  const userId = await getCurrentUserId();
  const { data, error } = await supabase
    .from('messages')
    .select('*, profiles:user_id(*), conversations:conversation_id(*)')
    .ilike('content', `%${query}%`)
    .contains('conversations.participants', [userId])
    .order('created_at', { ascending: false })
    .limit(20);

  if (error) {
    console.error('Error searching messages:', error);
    return [];
  }

  return data?.map((row: { id: string; conversation_id: string; user_id: string; content: string; created_at: string; status: string; type: string; profiles?: { name: string | null; avatar_url: string | null } }) => ({
    id: row.id,
    conversationId: row.conversation_id,
    senderId: row.user_id,
    content: row.content,
    createdAt: row.created_at,
    status: row.status as Message['status'],
    type: row.type as Message['type'],
    sender: {
      id: row.user_id,
      name: row.profiles?.name || 'User',
      avatar: row.profiles?.avatar_url || '/placeholder.svg',
    },
  })) ?? [];
};

export const useSearchMessages = (query: string) => useQuery({
  queryKey: ['search', 'messages', query],
  queryFn: () => searchMessages(query),
  enabled: query.length >= 2,
  staleTime: 1000 * 60,
});

export const updateProfile = async (updates: Partial<User>) => {
  const userId = await getCurrentUserId();
  const { error } = await supabase
    .from('profiles')
    .update({
      name: updates.name,
      username: updates.username,
      bio: updates.bio,
      avatar_url: updates.avatar,
      cover_url: updates.cover_url,
    })
    .eq('id', userId);

  if (error) throw error;
};

export const useUpdateProfile = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateProfile,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['currentUser'] });
    },
  });
};

export const fetchSettings = async <T>(table: string): Promise<T | null> => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data, error } = await supabase
    .from(table)
    .select('*')
    .eq('user_id', user.id)
    .single();

  if (error && error.code !== 'PGRST116') { // PGRST116 is "no rows found"
    console.error(`Error fetching settings from ${table}:`, error);
    return null;
  }
  return data as T;
};

export const useSettings = <T>(table: string, defaultValue: T) => {
  return useQuery({
    queryKey: ['settings', table],
    queryFn: () => fetchSettings(table),
    select: (data) => (data || defaultValue) as T,
    staleTime: 1000 * 60 * 5,
  });
};

export const updateSettings = async <T extends Record<string, any>>(table: string, settings: T) => {
  const userId = await getCurrentUserId();
  const { error } = await supabase
    .from(table)
    .upsert({ user_id: userId, ...settings });
  if (error) throw error;
};

export const useUpdateSettings = <T extends Record<string, any>>(table: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (settings: T) => updateSettings(table, settings),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['settings', table] });
    },
  });
};

// REAL-TIME SUBSCRIPTIONS (Supabase PostgreSQL Changes)
export const subscribeToMessages = (conversationId: string, callback: (payload: { eventType: string; new: Message; old: Message }) => void) => {
  return supabase
    .channel(`messages:${conversationId}`)
    .on('postgres_changes', {
      event: '*',
      schema: 'public',
      table: 'messages',
      filter: `conversation_id=eq.${conversationId}`
    }, (payload: { eventType: string; new: Message; old: Message }) => {
      callback({
        eventType: payload.eventType,
        new: payload.new as Message,
        old: payload.old as Message
      });
    })
    .subscribe();
};

export const broadcastTyping = async (conversationId: string, isTyping: boolean) => {
  const userId = await getCurrentUserId();
  const channel = supabase.channel(`typing:${conversationId}`);
  await channel.subscribe(async (status: string) => {
    if (status === 'SUBSCRIBED') {
      await channel.send({
        type: 'broadcast',
        event: 'typing',
        payload: { userId, isTyping }
      });
    }
  });
};

export const subscribeToTypingStatus = (conversationId: string, callback: (payload: { userId: string; isTyping: boolean }) => void) => {
  const channel = supabase.channel(`typing:${conversationId}`);
  return channel
    .on('broadcast', { event: 'typing' }, ({ payload }) => {
      callback(payload);
    })
    .subscribe();
};
