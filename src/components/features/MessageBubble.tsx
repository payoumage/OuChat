import React, { useState, useRef, useCallback, useEffect, memo } from 'react';
import { Message } from '@/types';
import { Clock, Check, CheckCheck, X, LayoutGrid, MessageSquare, Reply, DollarSign } from 'lucide-react';
import { toast } from 'sonner';
import MiniAppRenderer from './MiniAppRenderer';
import ThreadView from './ThreadView';

import { Button } from '@/components/ui/button';
import { useDrag } from '@use-gesture/react';

interface MessageBubbleProps {
  msg: Message;
  isSent: boolean;
  participantAvatar?: string;
  onReaction: (msgId: string, emoji: string) => void;
  onReply: (msg: Message) => void;
  onEdit: (msgId: string) => void;
  onDelete: (msgId: string) => void;
  onPin: (msg: Message) => void;
  reactionTarget: string | null;
  onSetReactionTarget: (id: string | null) => void;
  playingAudio: string | null;
  onToggleAudio: (id: string | null) => void;
  showSenderName?: boolean;
  isSearch?: boolean;
  searchQuery?: string;
  relatedMessages?: Message[];
}

const getStatusIcon = (status: string) => {
  switch (status) {
    case 'sending':
      return (
        <span title="Sending">
          <div
            className="w-[10px] h-[10px] border-2 border-yellow-400 border-t-transparent rounded-full animate-spin"
            aria-label="Sending message..."
          />
        </span>
      );
    case 'sent':
      return (
        <span title="Sent">
          <Check size={10} className="text-gray-400" aria-label="Message sent" />
        </span>
      );
    case 'delivered':
      return (
        <span title="Delivered">
          <CheckCheck size={10} className="text-green-400" aria-label="Message delivered" />
        </span>
      );
    case 'read':
      return (
        <span title="Read">
          <CheckCheck size={10} className="text-blue-400" aria-label="Message read" />
        </span>
      );
    default:
      return null;
  }
};

const REACTIONS = ['❤️', '😂', '😮', '😢', '😡', '👍'];

function MessageBubble({
  msg,
  isSent,
  participantAvatar,
  onReaction,
  onReply,
  onEdit,
  onDelete,
  onPin,
  reactionTarget,
  onSetReactionTarget,
  playingAudio,
  onToggleAudio,
  showSenderName,
  isSearch = false,
  searchQuery = '',
  relatedMessages = []
}: MessageBubbleProps) {
  const [longPressMenu, setLongPressMenu] = useState(false);
  const [reactionAnimation, setReactionAnimation] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const bubbleRef = useRef<HTMLDivElement>(null);

  const formatTime = (dateStr: string) => {
    return new Date(dateStr).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
  };

  const hasReactions = msg.reactions && Object.keys(msg.reactions).some(e => (msg.reactions![e] as string[]).length > 0);
  const hasReplies = relatedMessages.length > 0;
  const isThreadRoot = msg.threadId && !msg.parentId;

  const [swipeOffset, setSwipeOffset] = useState(0);

  const bind = useDrag(({ active, movement: [x], last }) => {
    if (active) {
      const offset = isSent ? Math.min(0, x) : Math.max(0, x);
      const absOffset = Math.abs(offset);
      if (absOffset > 50) {
        setSwipeOffset(offset > 0 ? 50 : -50);
      } else {
        setSwipeOffset(offset);
      }
    } else if (last) {
      if (Math.abs(x) > 50) {
        onReply(msg);
      }
      setSwipeOffset(0);
    }
  }, {
    axis: 'x',
    bounds: isSent ? { right: 0 } : { left: 0 },
    rubberband: true,
    enabled: !msg.isDeleted,
  });

  const handleLongPress = useCallback(() => {
    setLongPressMenu(true);
    setTimeout(() => setLongPressMenu(false), 3000);
  }, []);

  const handleReactionClick = useCallback((emoji: string) => {
    onReaction(msg.id, emoji);
    setReactionAnimation(emoji);
    setTimeout(() => setReactionAnimation(null), 500);
  }, [msg.id, onReaction]);

  const handleReactionKeyDown = useCallback((e: React.KeyboardEvent, index: number) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      const nextIndex = (index + 1) % REACTIONS.length;
      (e.currentTarget.parentElement?.children[nextIndex] as HTMLElement)?.focus();
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      const prevIndex = (index - 1 + REACTIONS.length) % REACTIONS.length;
      (e.currentTarget.parentElement?.children[prevIndex] as HTMLElement)?.focus();
    } else if (e.key === 'Escape') {
      onSetReactionTarget(null);
    }
  }, [onSetReactionTarget]);

  useEffect(() => {
    const handleTouchStart = () => {
      timerRef.current = setTimeout(handleLongPress, 500);
    };

    const handleTouchEnd = () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };

    const bubble = bubbleRef.current;
    if (bubble) {
      bubble.addEventListener('touchstart', handleTouchStart, { passive: true });
      bubble.addEventListener('touchend', handleTouchEnd, { passive: true });
      bubble.addEventListener('touchmove', handleTouchEnd, { passive: true });
      bubble.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        handleLongPress();
      });
    }

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      if (bubble) {
        bubble.removeEventListener('touchstart', handleTouchStart);
        bubble.removeEventListener('touchend', handleTouchEnd);
        bubble.removeEventListener('touchmove', handleTouchEnd);
        bubble.removeEventListener('contextmenu', handleLongPress);
      }
    };
  }, [handleLongPress]);

  const highlightContent = (content: string, query: string) => {
    if (!query) return content;
    const parts = content.split(new RegExp(`(${query})`, 'gi'));
    return parts.map((part, i) =>
      part.toLowerCase() === query.toLowerCase() ? (
        <mark key={i} className="bg-yellow-300 text-black px-1 rounded">{part}</mark>
      ) : part
    );
  };

  return (
    <div data-testid="message-bubble" className="flex items-end gap-2 group relative overflow-visible">
      {/* Swipe to reply icon indicator */}
      {!isSent && swipeOffset > 20 && (
        <div className="absolute left-[-30px] top-1/2 -translate-y-1/2 text-brand-green">
          <Reply size={20} className={swipeOffset > 45 ? 'scale-110 opacity-100' : 'opacity-50'} />
        </div>
      )}
      {isSent && swipeOffset < -20 && (
        <div className="absolute right-[-30px] top-1/2 -translate-y-1/2 text-brand-green">
          <Reply size={20} className={swipeOffset < -45 ? 'scale-110 opacity-100' : 'opacity-50'} />
        </div>
      )}

      {!isSent && (
        <img
          src={msg.sender?.avatar || participantAvatar || '/placeholder.svg'}
          alt={msg.sender?.name || ""}
          className="w-7 h-7 rounded-full object-cover flex-shrink-0 mb-1"
          referrerPolicy="no-referrer"
          loading="lazy"
        />
      )}
      <div
        className="max-w-[72%] relative touch-none"
        {...bind()}
      >
        <div
          style={{ transform: `translateX(${swipeOffset}px)` }}
        >
          {/* Sender name for groups */}
          {!isSent && showSenderName && msg.sender && (
            <p className="text-[10px] text-muted-foreground ml-1 mb-0.5">{msg.sender.name}</p>
          )}
          {/* Reaction picker */}
          {reactionTarget === msg.id && (
            <div className={`absolute ${isSent ? 'right-0' : 'left-0'} -top-10 z-20 flex gap-1 bg-secondary border border-border rounded-2xl px-2 py-1.5 shadow-xl`}>
              {REACTIONS.map((emoji, idx) => (
                <button
                  key={emoji}
                  onClick={() => handleReactionClick(emoji)}
                  onKeyDown={(e) => handleReactionKeyDown(e, idx)}
                  autoFocus={idx === 0}
                  className="text-base hover:scale-125 transition-transform focus:outline-none focus:scale-125"
                  aria-label={`React with ${emoji}`}
                >
                  {emoji}
                </button>
              ))}
              {isSent && (
                <>
                  <button
                    onClick={() => onEdit(msg.id)}
                    className="text-xs text-blue-400 hover:text-blue-300 px-1"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => onDelete(msg.id)}
                    className="text-xs text-red-400 hover:text-red-300 px-1"
                  >
                    Delete
                  </button>
                </>
              )}
            </div>
          )}

          {/* Reply preview */}
          {msg.replyTo && (
            <div className={`px-3 py-2 mb-2 rounded-lg border-l-2 border-brand-green ${isSent ? 'bg-green-500/20' : 'bg-secondary/50'} text-xs`}>
              <p className="text-[10px] text-muted-foreground mb-0.5">↳ You</p>
              <p className="text-foreground truncate">{msg.replyTo.content}</p>
            </div>
          )}

          {/* Message content */}
          {msg.type === 'redpacket' ? (
            <button
              onClick={() => { toast.success('Red packet opened! You received the full amount 🎉'); onPin(msg); }}
              className="flex items-center gap-3 px-4 py-3 rounded-2xl bg-gradient-to-br from-red-500 to-rose-600 text-white shadow-lg min-w-[160px]"
              aria-label="Open red packet"
            >
              <span className="text-2xl">🧧</span>
              <div className="text-left">
                <p className="text-xs font-bold">Red Packet</p>
                <p className="text-sm font-bold">{msg.redPacketCurrency} {msg.redPacketAmount?.toLocaleString()}</p>
                <p className="text-[10px] opacity-70 mt-0.5">Tap to open</p>
              </div>
            </button>
          ) : msg.type === 'payment' ? (
            <div
              className={`flex items-center gap-3 px-4 py-3 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-lg min-w-[180px] ${isSent ? 'rounded-br-sm' : 'rounded-bl-sm'}`}
            >
              <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center">
                <DollarSign size={20} className="text-white" />
              </div>
              <div className="text-left flex-1">
                <p className="text-[10px] font-bold uppercase tracking-wider opacity-80">Payment Received</p>
                <p className="text-sm font-bold truncate max-w-[120px]">{msg.content}</p>
                <div className="flex items-center justify-between mt-1">
                  <span className="text-[10px] opacity-70">{formatTime(msg.createdAt)}</span>
                  {isSent && getStatusIcon(msg.status)}
                </div>
              </div>
            </div>
          ) : msg.type === 'miniapp' ? (
            <div
              className={`rounded-2xl overflow-hidden ${isSent ? 'bg-gradient-to-br from-brand-green to-emerald-600' : 'bg-secondary'}`}
            >
              <MiniAppRenderer
                type={msg.content.replace('Launched ', '').toLowerCase()}
                data={msg.miniAppData}
                instanceId={msg.miniAppId || ''}
                isSent={isSent}
              />
              <div className={`px-4 pb-2 text-[10px] flex items-center justify-end gap-1 ${isSent ? 'text-green-100' : 'text-muted-foreground'}`}>
                <span>{formatTime(msg.createdAt)}</span>
                {isSent && getStatusIcon(msg.status)}
              </div>
            </div>
          ) : msg.type === 'image' ? (
            <div
              className={`rounded-2xl overflow-hidden cursor-pointer group/img ${isSent ? 'rounded-br-sm' : 'rounded-bl-sm'}`}
              onClick={() => onSetReactionTarget(reactionTarget === msg.id ? null : msg.id)}
              role="button"
              tabIndex={0}
              aria-label="View image"
            >
              <img
                src={msg.mediaUrl}
                alt="sent photo"
                className="max-w-xs h-auto rounded-2xl object-cover"
                referrerPolicy="no-referrer"
                loading="lazy"
              />
              <div className={`text-[10px] mt-1 flex items-center justify-end gap-1 ${isSent ? 'text-green-100' : 'text-muted-foreground'}`}>
                <span>{formatTime(msg.createdAt)}</span>
                {isSent && getStatusIcon(msg.status)}
              </div>
            </div>
          ) : msg.type === 'voice' ? (
            <div
              className={`px-4 py-3 rounded-2xl flex items-center gap-2 cursor-pointer select-none ${isSent ? 'bg-gradient-to-br from-green-500 to-emerald-600 text-white rounded-br-sm' : 'bg-secondary text-foreground rounded-bl-sm'}`}
              onClick={() => onSetReactionTarget(reactionTarget === msg.id ? null : msg.id)}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSetReactionTarget(reactionTarget === msg.id ? null : msg.id); } }}
              role="button"
              tabIndex={0}
              aria-label="Play voice message"
            >
              <button
                onClick={e => { e.stopPropagation(); onToggleAudio(playingAudio === msg.id ? null : msg.id); }}
                className="flex-shrink-0 hover:opacity-80 transition-opacity"
                aria-label={playingAudio === msg.id ? "Pause voice" : "Play voice"}
              >
                {playingAudio === msg.id ? '⏸' : '▶'}
              </button>
              <div className="flex-1">
                <p className="text-xs font-semibold">Voice message</p>
                <div className="w-full h-1 bg-white/20 rounded-full mt-1 relative overflow-hidden">
                  <div className="h-full bg-white/80 rounded-full w-[45%]" />
                </div>
              </div>
              <span className="text-[10px] flex-shrink-0 mr-1">0:15</span>
              {isSent && getStatusIcon(msg.status)}
            </div>
          ) : (
            <div
              className={`px-4 py-2.5 text-sm rounded-2xl cursor-pointer select-none ${isSent ? 'bg-gradient-to-br from-green-500 to-emerald-600 text-white rounded-br-sm' : 'bg-secondary text-foreground rounded-bl-sm'}`}
              onClick={() => onSetReactionTarget(reactionTarget === msg.id ? null : msg.id)}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSetReactionTarget(reactionTarget === msg.id ? null : msg.id); } }}
              role="button"
              tabIndex={0}
              aria-label="View message details"
            >
              <p className="leading-relaxed">
                {msg.isDeleted ? 'This message was deleted' : (
                  isSearch && searchQuery ? highlightContent(msg.content, searchQuery) : msg.content
                )}
              </p>
              <div className={`flex items-center justify-end gap-1 mt-1`}>
                <p className={`text-[10px] ${isSent ? 'text-green-100' : 'text-muted-foreground'} whitespace-nowrap`}>
                  {msg.editedAt && <span className="mr-1 opacity-70">(edited)</span>}
                  {formatTime(msg.createdAt)}
                </p>
                {isSent && getStatusIcon(msg.status)}
              </div>
            </div>
          )}

          {/* Reactions display */}
          {hasReactions && (
            <div className={`flex gap-0.5 mt-1 flex-wrap ${isSent ? 'justify-end' : 'justify-start'}`}>
              {Object.entries(msg.reactions || {}).filter(([, users]) => users.length > 0).map(([emoji, users]) => (
                <button
                  key={emoji}
                  onClick={() => handleReactionClick(emoji)}
                  className="flex items-center gap-0.5 bg-secondary border border-border rounded-full px-1.5 py-0.5 text-xs hover:bg-secondary/80 transition-colors"
                  aria-label={`Reacted with ${emoji} (${users.length} times)`}
                >
                  <span>{emoji}</span>
                  <span className="text-[10px] text-muted-foreground">{users.length}</span>
                </button>
              ))}
            </div>
          )}

          {reactionAnimation && (
            <div
              className="absolute inset-0 pointer-events-none flex items-center justify-center z-30 animate-ping animate-pulse"
            >
              <span className="text-2xl drop-shadow-lg">{reactionAnimation}</span>
            </div>
          )}

          {longPressMenu && (
            <div
              className="absolute -top-12 z-30 flex gap-1 bg-secondary border border-border rounded-2xl px-3 py-2 shadow-2xl"
            >
              <button
                onClick={() => {
                  onPin(msg);
                  setLongPressMenu(false);
                }}
                className={`px-2 py-1 rounded-lg text-xs transition-colors ${msg.isPinned ? 'text-brand-green bg-green-500/10' : 'text-muted-foreground hover:text-foreground hover:bg-accent'}`}
              >
                {msg.isPinned ? 'Unpin' : 'Pin'}
              </button>
              <button
                onClick={() => {
                  onReply(msg);
                  setLongPressMenu(false);
                }}
                className="px-2 py-1 rounded-lg text-xs text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
              >
                Reply
              </button>
              {isSent && (
                <>
                  <button
                    onClick={() => {
                      onEdit(msg.id);
                      setLongPressMenu(false);
                    }}
                    className="px-2 py-1 rounded-lg text-xs text-blue-400 hover:text-blue-300 hover:bg-blue-500/10 transition-colors"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => {
                      onDelete(msg.id);
                      setLongPressMenu(false);
                    }}
                    className="px-2 py-1 rounded-lg text-xs text-red-400 hover:text-red-300 hover:bg-red-500/10 transition-colors"
                  >
                    Delete
                  </button>
                </>
              )}
            </div>
          )}

          {/* Hover context menu */}
          <div className={`absolute -top-8 right-0 opacity-0 group-hover:opacity-100 transition-opacity flex gap-1 pointer-events-none group-hover:pointer-events-auto ${longPressMenu ? 'hidden' : ''}`}>
            <button
              onClick={() => onPin(msg)}
              className={`px-2 py-1 rounded-lg text-xs bg-secondary border border-border transition-colors ${msg.isPinned ? 'text-brand-green' : 'text-muted-foreground hover:text-foreground'}`}
              aria-label={msg.isPinned ? "Unpin message" : "Pin message"}
            >
              {msg.isPinned ? 'Unpin' : 'Pin'}
            </button>
            <button
              onClick={() => onReply(msg)}
              className="px-2 py-1 rounded-lg text-xs bg-secondary border border-border text-muted-foreground hover:text-foreground transition-colors"
              aria-label="Reply to this message"
            >
              Reply
            </button>
            {isSent && (
              <>
                <button
                  onClick={() => onEdit(msg.id)}
                  className="px-2 py-1 rounded-lg text-xs bg-secondary border border-border text-blue-400 hover:text-blue-300 transition-colors"
                  aria-label="Edit message"
                >
                  Edit
                </button>
                <button
                  onClick={() => onDelete(msg.id)}
                  className="px-2 py-1 rounded-lg text-xs bg-secondary border border-border text-red-400 hover:text-red-300 transition-colors"
                  aria-label="Delete message"
                >
                  Delete
                </button>
              </>
            )}
          </div>

          {/* Thread preview if has replies */}
          {hasReplies && isThreadRoot && (
            <div
              className="mt-2 p-3 bg-accent/30 rounded-xl border border-accent/50"
            >
              <div className="flex items-center gap-2 mb-2">
                <MessageSquare size={14} className="text-muted-foreground" />
                <span className="text-xs font-medium text-muted-foreground">Replies ({relatedMessages.length})</span>
              </div>
              <ThreadView
                messages={relatedMessages.slice(0, 3)} // Preview first 3
                onReaction={onReaction}
                onReply={onReply}
                onEdit={onEdit}
                onDelete={onDelete}
                onPin={onPin}
                reactionTarget={reactionTarget}
                onSetReactionTarget={onSetReactionTarget}
                playingAudio={playingAudio}
                onToggleAudio={onToggleAudio}
                participantAvatar={participantAvatar}
                currentUserId="u1"
                showSenderName={showSenderName}
              />
              {relatedMessages.length > 3 && (
                <Button variant="ghost" size="sm" className="text-xs mt-1 w-full justify-start">
                  View all {relatedMessages.length} replies
                </Button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default memo(MessageBubble);
