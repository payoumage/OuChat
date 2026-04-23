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
        )
      `)
      .or(`status.eq.accepted,requester_id.eq.${user.id}`)
      .order('created_at', { ascending: false });

    if (error) throw error;

    return (acceptedFriends as (FriendRow & { target: ProfileRow })[])?.map((f) => ({
      id: f.id,
      user: {
        id: f.target.id,
        name: f.target.name,
        username: f.target.username || '',
        avatar: f.target.avatar_url || 'https://source.boringavatars.com/beam/120/u1',
        bio: f.target.bio || '',
        followers: f.target.followers || 0,
        following: f.target.following || 0,
        isOnline: f.target.is_online || false,
        joinedAt: f.target.joined_at || '',
      },
      nickname: '',
      region: 'Unknown',
      isFavorite: f.starred || false,
      friendSince: f.created_at || '',
      moments: '',
    })) || [];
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
      const { data, error } = await supabase
        .from('friends')
        .update({ status: 'accepted' as FriendStatus })
        .eq('id', friendId)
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
        )
      `)
      .or(`status.eq.blocked,requester_id.eq.${user.id}`)
      .order('created_at', { ascending: false });

    if (error) throw error;

    return (blockedFriends as (FriendRow & { target: ProfileRow })[])?.map((f) => ({
      id: f.id,
      user: {
        id: f.target.id,
        name: f.target.name,
        username: f.target.username || '',
        avatar: f.target.avatar_url || 'https://source.boringavatars.com/beam/120/u1',
        bio: f.target.bio || '',
        followers: f.target.followers || 0,
        following: f.target.following || 0,
        isOnline: f.target.is_online || false,
        joinedAt: f.target.joined_at || '',
      },
      nickname: '',
      region: 'Unknown',
      isFavorite: f.starred || false,
      friendSince: f.created_at || '',
      moments: '',
    })) || [];
  },
});

