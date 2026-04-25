import React, { useState, useEffect, useCallback } from 'react';
import { Message } from '@/types';
import { X, Pin } from 'lucide-react';
import { getPinnedMessages, unpinMessage, useCurrentUser } from '@/lib/api';
import { toast } from 'sonner';
import { timeAgo, formatNumber } from '@/lib/utils';

interface PinnedMessagesModalProps {
  conversationId: string;
  onClose: () => void;
  onNavigateToMessage?: (messageId: string) => void;
}

export default function PinnedMessagesModal({
  conversationId,
  onClose,
  onNavigateToMessage,
}: PinnedMessagesModalProps) {
  const { data: currentUser } = useCurrentUser();
  const [pinnedMessages, setPinnedMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchPinned = useCallback(async () => {
    try {
      const messages = await getPinnedMessages(conversationId);
      setPinnedMessages(messages);
    } catch (error) {
      // Silently fail for fetch pinned
    } finally {
      setLoading(false);
    }
  }, [conversationId]);

  useEffect(() => {
    fetchPinned();
  }, [fetchPinned]);

  const handleUnpin = async (e: React.MouseEvent, messageId: string) => {
    e.stopPropagation();
    try {
      await unpinMessage(conversationId, messageId);
      toast.success('Message unpinned');
      fetchPinned();
    } catch (error) {
      toast.error('Failed to unpin message');
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="bg-background rounded-2xl w-full max-w-md p-6 border border-border max-h-[80vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-foreground flex items-center gap-2">
            <Pin size={18} className="text-yellow-500" />
            Pinned Messages ({formatNumber(pinnedMessages.length)})
          </h2>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground p-1 rounded-lg" aria-label="Close pinned messages modal" title="Close">
            <X size={20} />
          </button>
        </div>

        {loading ? (
          <div className="space-y-2">
            <div className="h-16 bg-secondary rounded-lg animate-pulse" />
            <div className="h-16 bg-secondary rounded-lg animate-pulse" />
          </div>
        ) : pinnedMessages.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            <Pin className="mx-auto h-12 w-12 text-muted-foreground/50 mb-2" />
            <p className="text-sm">No pinned messages</p>
            <p className="text-xs">Pin important messages to access them quickly</p>
          </div>
        ) : (
          <div className="space-y-2">
            {pinnedMessages.map(msg => (
              <div
                key={msg.id}
                onClick={() => {
                  onNavigateToMessage?.(msg.id);
                  onClose();
                }}
                className="p-3 rounded-lg bg-secondary border border-border/50 cursor-pointer hover:border-primary transition-all hover:shadow-md group relative"
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-medium text-primary">{msg.senderId === currentUser?.id ? 'You' : 'Member'}</span>
                    <span className="text-xs text-muted-foreground">{timeAgo(msg.pinnedAt!)}</span>
                  </div>
                  <button
                    onClick={(e) => handleUnpin(e, msg.id)}
                    title="Unpin message"
                    className="p-1 rounded-md hover:bg-red-500/10 text-muted-foreground hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100"
                  >
                    <X size={14} />
                  </button>
                </div>
                <p className="text-sm line-clamp-3">{msg.content}</p>
                {msg.mediaUrl && (
                  <img
                    src={msg.mediaUrl}
                    alt=""
                    className="mt-2 w-full h-24 object-cover rounded-lg"
                    referrerPolicy="no-referrer"
                  />
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

