import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from './supabaseClient';
import type { Contact } from '@/types';

type FriendRow = {
  id: string;
  requester_id: string;
  target_id: string;
  status: string;
  starred: boolean;
  created_at: string;
};
type ProfileRow = {
  id: string;
  name: string | null;
  username: string | null;
  avatar_url: string | null;
  bio: string | null;
  followers: number | null;
  following: number | null;
  is_online: boolean | null;
  joined_at: string | null;
};
type FriendStatus = 'pending' | 'accepted' | 'declined' | 'blocked';

export const useMyContacts = () => useQuery<Contact[]>({
  queryKey: ['friends', 'contacts'],
  queryFn: async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return [];

    const { data: acceptedFriends, error } = await supabase
      .from('friends')
      .select(`
        *,
        target:target_id (
          id,
          name,
          username,
          avatar_url,
          bio,
          followers,
          following,
          is_online,
          joined_at
        ),
        requester:requester_id (
          id,
          name,
          username,
          avatar_url,
          bio,
          followers,
          following,
          is_online,
          joined_at
        )
      `)
      .eq('status', 'accepted')
      .or(`requester_id.eq.${user.id},target_id.eq.${user.id}`)
      .order('created_at', { ascending: false });

    if (error) throw error;

    return (acceptedFriends as any[])?.map((f) => {
      const isRequester = f.requester_id === user.id;
      const profile = isRequester ? f.target : f.requester;

      return {
        id: f.id,
        user: {
          id: profile.id,
          name: profile.name,
          username: profile.username || '',
          avatar: profile.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${profile.id}`,
          bio: profile.bio || '',
          followers: profile.followers || 0,
          following: profile.following || 0,
          isOnline: profile.is_online || false,
          joinedAt: profile.joined_at || '',
        },
        nickname: '',
        region: 'Unknown',
        isFavorite: f.starred || false,
        friendSince: f.created_at || '',
        moments: '',
      };
    }) || [];
  },
});

export const useFriendRequests = () => useQuery({
  queryKey: ['friends', 'requests'],
  queryFn: async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return [];

    const { data, error } = await supabase
      .from('friends')
      .select(`
        *,
        from_user:requester_id (
          id,
          name,
          username,
          avatar_url,
          bio
        )
      `)
      .eq('target_id', user.id)
      .eq('status', 'pending')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return (data as (FriendRow & { from_user: ProfileRow })[]) || [];
  },
});

export const useSendFriendRequest = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (targetUsername: string) => {
      // First get target user id from username
      const { data: target } = await supabase
        .from('profiles')
        .select('id')
        .eq('username', targetUsername.replace('@', ''))
        .single();

      if (!target) throw new Error('User not found');

      const { data, error } = await supabase
        .from('friends')
        .insert({
          requester_id: (await supabase.auth.getUser()).data.user?.id as string,
          target_id: target.id,
          status: 'pending' as FriendStatus,
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['friends'] });
    },
  });
};

export const useAcceptFriend = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (friendId: string) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { data: friendship, error } = await supabase
        .from('friends')
        .update({ status: 'accepted' as FriendStatus })
        .eq('id', friendId)
        .select()
        .single();

      if (error) throw error;

      // Create a conversation for the new friends
      await supabase.from('conversations').insert({
        participants: [friendship.requester_id, friendship.target_id],
        is_group: false,
        unread_count: 0,
      });

      return friendship;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['friends'] });
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
    },
  });
};

export const useDeclineFriend = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (friendId: string) => {
      const { error } = await supabase
        .from('friends')
        .update({ status: 'declined' as FriendStatus })
        .eq('id', friendId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['friends'] });
    },
  });
};

export const useToggleFriendStarred = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (friendId: string) => {
      const { data } = await supabase
        .from('friends')
        .select('starred')
        .eq('id', friendId)
        .single();

      const newStarred = !(data?.starred || false);

      const { error } = await supabase
        .from('friends')
        .update({ starred: newStarred })
        .eq('id', friendId);
      if (error) throw error;
      return newStarred;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['friends'] });
    },
  });
};

export const useBlockFriend = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (friendId: string) => {
      const { error } = await supabase
        .from('friends')
        .update({ status: 'blocked' as FriendStatus })
        .eq('id', friendId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['friends'] });
    },
  });
};

export const useDeleteFriend = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (friendId: string) => {
      const { error } = await supabase
        .from('friends')
        .delete()
        .eq('id', friendId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['friends'] });
    },
  });
};

export const useBlockedContacts = () => useQuery<Contact[]>({
  queryKey: ['friends', 'blocked'],
  queryFn: async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return [];

    const { data: blockedFriends, error } = await supabase
      .from('friends')
      .select(`
        *,
        target:target_id (
          id,
          name,
          username,
          avatar_url,
          bio,
          followers,
          following,
          is_online,
          joined_at
        ),
        requester:requester_id (
          id,
          name,
          username,
          avatar_url,
          bio,
          followers,
          following,
          is_online,
          joined_at
        )
      `)
      .eq('status', 'blocked')
      .or(`requester_id.eq.${user.id},target_id.eq.${user.id}`)
      .order('created_at', { ascending: false });

    if (error) throw error;

    return (blockedFriends as any[])?.map((f) => {
      const isRequester = f.requester_id === user.id;
      const profile = isRequester ? f.target : f.requester;

      return {
        id: f.id,
        user: {
          id: profile.id,
          name: profile.name,
          username: profile.username || '',
          avatar: profile.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${profile.id}`,
          bio: profile.bio || '',
          followers: profile.followers || 0,
          following: profile.following || 0,
          isOnline: profile.is_online || false,
          joinedAt: profile.joined_at || '',
        },
        nickname: '',
        region: 'Unknown',
        isFavorite: f.starred || false,
        friendSince: f.created_at || '',
        moments: '',
      };
    }) || [];
  },
});

