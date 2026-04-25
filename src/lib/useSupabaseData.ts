import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from './supabaseClient';
import { toast } from 'sonner';

export interface Group {
  id: string;
  name: string;
  category: string;
  description: string;
  avatar: string;
  member_count: number;
  posts_count: number;
  creator_id: string;
  isJoined?: boolean;
  memberCount?: number;
  posts?: number;
  group_members?: { user_id: string }[];
}

// Notifications
export const useNotifications = () => {
  return useQuery({
    queryKey: ['notifications'],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return [];

      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data || [];
    },
  });
};

export const useInterestedInEvent = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (eventId: string) => {
      const { error } = await supabase.rpc('increment_event_attendees', { event_id: eventId });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['events'] });
      toast.success('Added to interested list!');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to update interest');
    }
  });
};

export const useMarkNotificationRead = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });
};

export const useMarkAllNotificationsRead = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { error } = await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('user_id', user.id)
        .eq('is_read', false);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });
};

// Groups
export const useGroups = () => {
  return useQuery({
    queryKey: ['groups'],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();

      const { data, error } = await supabase
        .from('groups')
        .select(`
          *,
          group_members (user_id)
        `);

      if (error) throw error;

      return data.map(group => ({
        ...group,
        memberCount: group.member_count || 0,
        posts: group.posts_count || 0,
        isJoined: group.group_members?.some((m: { user_id: string }) => m.user_id === user?.id) || false
      }));
    },
  });
};

export const useJoinGroup = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (groupId: string) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { error } = await supabase
        .from('group_members')
        .insert({ group_id: groupId, user_id: user.id });

      if (error) throw error;

      // Update conversation participants
      const { data: convo } = await supabase.from('conversations').select('participants').eq('id', groupId).single();
      if (convo) {
        const participants = [...new Set([...(convo.participants || []), user.id])];
        await supabase.from('conversations').update({ participants }).eq('id', groupId);
      }

      // Increment member count
      await supabase.rpc('increment_group_members', { group_id: groupId });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['groups'] });
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
      toast.success('Joined group successfully');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to join group');
    }
  });
};

export const useLeaveGroup = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (groupId: string) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { error } = await supabase
        .from('group_members')
        .delete()
        .eq('group_id', groupId)
        .eq('user_id', user.id);

      if (error) throw error;

      // Update conversation participants
      const { data: convo } = await supabase.from('conversations').select('participants').eq('id', groupId).single();
      if (convo) {
        const participants = (convo.participants || []).filter((id: string) => id !== user.id);
        await supabase.from('conversations').update({ participants }).eq('id', groupId);
      }

      // Decrement member count
      await supabase.rpc('decrement_group_members', { group_id: groupId });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['groups'] });
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
      toast.success('Left group');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to leave group');
    }
  });
};

export const useCreateGroup = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (newGroup: { name: string; category: string; description: string; avatar?: string }) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { data, error } = await supabase
        .from('groups')
        .insert({
          name: newGroup.name,
          category: newGroup.category,
          description: newGroup.description,
          creator_id: user.id,
          member_count: 1,
          posts_count: 0,
          avatar_url: newGroup.avatar || `https://api.dicebear.com/7.x/identicon/svg?seed=${newGroup.name}`
        })
        .select()
        .single();

      if (error) throw error;

      // Automatically join the creator to the group
      await supabase
        .from('group_members')
        .insert({ group_id: data.id, user_id: user.id });

      // Create a conversation for this group
      await supabase.from('conversations').insert({
        id: data.id, // Use same ID for group and its conversation
        name: newGroup.name,
        participants: [user.id],
        is_group: true,
        admin_ids: [user.id],
        avatar_url: data.avatar_url,
        description: newGroup.description
      });

      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['groups'] });
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
      toast.success('Group created successfully!');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to create group');
    }
  });
};

// Events
export const useEvents = () => {
  return useQuery({
    queryKey: ['events'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('events')
        .select('*')
        .order('date', { ascending: true });

      if (error) throw error;
      return data || [];
    },
  });
};
