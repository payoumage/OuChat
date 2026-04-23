import { useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from './supabaseClient';
import { toast } from 'sonner';

// Vibe Rooms
export const useVibeRoom = (conversationId: string) => {
  return useQuery({
    queryKey: ['vibe-room', conversationId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('vibe_rooms')
        .select(`
          *,
          participants:vibe_room_participants(user_id)
        `)
        .eq('conversation_id', conversationId)
        .eq('is_active', true)
        .single();

      if (error && error.code !== 'PGRST116') throw error;
      return data;
    },
  });
};

export const useCreateVibeRoom = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (conversationId: string) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { data, error } = await supabase
        .from('vibe_rooms')
        .insert({ conversation_id: conversationId, creator_id: user.id })
        .select()
        .single();

      if (error) throw error;

      // Auto-join creator
      await supabase.from('vibe_room_participants').insert({ room_id: data.id, user_id: user.id });

      return data;
    },
    onSuccess: (_, conversationId) => {
      queryClient.invalidateQueries({ queryKey: ['vibe-room', conversationId] });
    },
  });
};

export const useJoinVibeRoom = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (roomId: string) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { error } = await supabase
        .from('vibe_room_participants')
        .insert({ room_id: roomId, user_id: user.id });

      if (error) throw error;
    },
    onSuccess: (_, roomId) => {
      // We need to invalidate by conversationId, so we might need a better way or just invalidate all rooms
      queryClient.invalidateQueries({ queryKey: ['vibe-room'] });
    },
  });
};

// Group Stories
export const useGroupStories = (conversationId: string) => {
  return useQuery({
    queryKey: ['group-stories', conversationId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('group_stories')
        .select(`
          *,
          user:profiles(*)
        `)
        .eq('conversation_id', conversationId)
        .gt('expires_at', new Date().toISOString())
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data;
    },
  });
};

export const useAddGroupStory = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ conversationId, mediaUrl, caption }: { conversationId: string; mediaUrl: string; caption?: string }) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { error } = await supabase
        .from('group_stories')
        .insert({ conversation_id: conversationId, user_id: user.id, media_url: mediaUrl, caption });

      if (error) throw error;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['group-stories', variables.conversationId] });
      toast.success('Story added to group!');
    },
  });
};

// Mini-Apps
export const useMiniApps = (conversationId: string) => {
  return useQuery({
    queryKey: ['miniapps', conversationId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('miniapp_instances')
        .select('*')
        .eq('conversation_id', conversationId)
        .order('updated_at', { ascending: false });

      if (error) throw error;
      return data;
    },
  });
};

export const useMiniAppInstance = (instanceId: string, initialData?: unknown) => {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ['miniapp-instance', instanceId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('miniapp_instances')
        .select('*')
        .eq('id', instanceId)
        .single();

      if (error) throw error;
      return data;
    },
    initialData: initialData ? { id: instanceId, data: initialData } : undefined,
    enabled: !!instanceId,
  });

  useEffect(() => {
    if (!instanceId) return;

    const channel = supabase
      .channel(`miniapp-instance-${instanceId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'miniapp_instances',
          filter: `id=eq.${instanceId}`,
        },
        (payload) => {
          queryClient.setQueryData(['miniapp-instance', instanceId], payload.new);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [instanceId, queryClient]);

  return query;
};

export const useUpdateMiniApp = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Record<string, string | number | boolean | null | object | string[]> }) => {
      const { error } = await supabase
        .from('miniapp_instances')
        .update({ data, updated_at: new Date().toISOString() })
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['miniapps'] });
    },
  });
};
