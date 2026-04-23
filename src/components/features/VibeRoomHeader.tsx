import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Mic, MicOff, LogOut, Users, PlusCircle } from 'lucide-react';
import { useVibeRoom, useCreateVibeRoom, useJoinVibeRoom } from '@/lib/useSocialFeatures';
import { supabase } from '@/lib/supabaseClient';
import { toast } from 'sonner';
import { formatNumber } from '@/lib/utils';

interface VibeRoomHeaderProps {
  conversationId: string;
}

const VibeRoomHeader = ({ conversationId }: VibeRoomHeaderProps) => {
  const queryClient = useQueryClient();
  const { data: room, isLoading } = useVibeRoom(conversationId);
  const createRoom = useCreateVibeRoom();
  const joinRoom = useJoinVibeRoom();

  const [isMicOn, setIsMicOn] = useState(false);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setCurrentUserId(data.user?.id || null);
    });
  }, []);

  // Real-time subscription for vibe room changes
  useEffect(() => {
    const channel = supabase
      .channel(`vibe-room-${conversationId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'vibe_rooms', filter: `conversation_id=eq.${conversationId}` },
        () => {
          queryClient.invalidateQueries({ queryKey: ['vibe-room', conversationId] });
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'vibe_room_participants' },
        () => {
          queryClient.invalidateQueries({ queryKey: ['vibe-room', conversationId] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [conversationId, queryClient]);

  const handleStartRoom = () => {
    createRoom.mutate(conversationId, {
      onSuccess: () => {
        setIsMicOn(true);
        toast.success('Vibe room started! 🎤');
      }
    });
  };

  const handleJoin = () => {
    if (!room) return;
    joinRoom.mutate(room.id, {
      onSuccess: () => {
        setIsMicOn(true);
        toast.success('Joined the vibe! 🎶');
      }
    });
  };

  const handleLeave = async () => {
    if (!room || !currentUserId) return;

    const { error } = await supabase
      .from('vibe_room_participants')
      .delete()
      .eq('room_id', room.id)
      .eq('user_id', currentUserId);

    if (error) {
      toast.error('Failed to leave room');
      return;
    }

    setIsMicOn(false);
    queryClient.invalidateQueries({ queryKey: ['vibe-room', conversationId] });
    toast.info('Left the room');
  };

  if (isLoading) return null;

  if (!room) {
    return (
      <div className="px-4 py-2 border-b border-border/40 bg-brand-green/5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-muted animate-pulse" />
          <p className="text-xs font-medium text-muted-foreground">No active Vibe Room</p>
        </div>
        <button
          onClick={handleStartRoom}
          className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-green/10 text-brand-green hover:bg-brand-green/20 transition-colors text-[11px] font-bold"
        >
          <PlusCircle size={14} />
          Start Vibe
        </button>
      </div>
    );
  }

  const participants = room.participants || [];
  const isMeIn = participants.some((p: { user_id: string }) => p.user_id === currentUserId);

  return (
    <div className="px-4 py-2 border-b border-border/40 bg-brand-green/10 flex items-center justify-between">
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-brand-green animate-ping" />
          <p className="text-xs font-bold text-brand-green uppercase tracking-wider">Live Vibe Room</p>
        </div>

        {/* Participant Avatars (Mini) */}
        <div className="flex -space-x-2">
          {participants.slice(0, 3).map((p: { user_id: string }, idx: number) => (
            <div
              key={idx}
              className="w-6 h-6 rounded-full bg-secondary border-2 border-background flex items-center justify-center text-[10px] font-bold"
            >
              {idx === 0 ? '🎧' : '👤'}
            </div>
          ))}
          {participants.length > 3 && (
            <div className="w-6 h-6 rounded-full bg-brand-green text-white border-2 border-background flex items-center justify-center text-[8px] font-bold">
              +{formatNumber(participants.length - 3)}
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2">
        {isMeIn ? (
          <>
            <button
              onClick={() => setIsMicOn(!isMicOn)}
              className={`p-1.5 rounded-lg transition-colors ${isMicOn ? 'bg-brand-green text-white' : 'bg-red-500/10 text-red-500'}`}
            >
              {isMicOn ? <Mic size={14} /> : <MicOff size={14} />}
            </button>
            <button
              onClick={handleLeave}
              className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-500/10 text-red-500 hover:bg-red-500/20 transition-colors text-[11px] font-bold"
            >
              <LogOut size={14} />
              Leave
            </button>
          </>
        ) : (
          <button
            onClick={handleJoin}
            className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-green text-white hover:bg-brand-green/90 transition-colors text-[11px] font-bold shadow-sm"
          >
            <Users size={14} />
            Join In
          </button>
        )}
      </div>
    </div>
  );
};

export default VibeRoomHeader;
