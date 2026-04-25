import React, { useState, useRef, useCallback, useEffect, memo, useMemo } from 'react';
import { Message } from '@/types';
import { Check, CheckCheck, MessageSquare, Reply, DollarSign, MoreHorizontal, Pin, Trash2, Edit2, CornerUpLeft, Forward } from 'lucide-react';
import LinkPreview from './LinkPreview';
import { extractUrls } from '@/lib/url-utils';
import { toast } from 'sonner';
import MiniAppRenderer from './MiniAppRenderer';
import ThreadView from './ThreadView';
import { formatChatTime, REACTIONS, formatCurrency } from '@/lib/utils';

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
  onForward?: (msg: Message) => void;
  reactionTarget: string | null;
  onSetReactionTarget: (id: string | null) => void;
  playingAudio: string | null;
  onToggleAudio: (id: string | null) => void;
  showSenderName?: boolean;
  isSearch?: boolean;
  searchQuery?: string;
  relatedMessages?: Message[];
  currentUserId?: string;
}

const StatusIcon = memo(({ status }: { status: string }) => {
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
});

StatusIcon.displayName = 'StatusIcon';

const MessageBubble = memo(({
  msg,
  isSent,
  participantAvatar,
  onReaction,
  onReply,
  onEdit,
  onDelete,
  onPin,
  onForward,
  reactionTarget,
  onSetReactionTarget,
  playingAudio,
  onToggleAudio,
  showSenderName,
  isSearch = false,
  searchQuery = '',
  relatedMessages = [],
  currentUserId = ''
}: MessageBubbleProps) => {
  const [longPressMenu, setLongPressMenu] = useState(false);
  const [reactionAnimation, setReactionAnimation] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const bubbleRef = useRef<HTMLDivElement>(null);

  const hasReactions = useMemo(() =>
    msg.reactions && Object.keys(msg.reactions).some(e => (msg.reactions![e] as string[]).length > 0),
    [msg.reactions]
  );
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
    // Auto-close menu after 5s instead of 3s
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setLongPressMenu(false), 5000);
  }, []);

  const handleReactionClick = useCallback((emoji: string) => {
    onReaction(msg.id, emoji);
    setReactionAnimation(emoji);
    setTimeout(() => setReactionAnimation(null), 500);
    onSetReactionTarget(null); // Close picker after reaction
  }, [msg.id, onReaction, onSetReactionTarget]);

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
    const bubble = bubbleRef.current;
    if (!bubble) return;

    let pressTimer: ReturnType<typeof setTimeout>;

    const handleStart = () => {
      pressTimer = setTimeout(handleLongPress, 500);
    };

    const handleEnd = () => {
      clearTimeout(pressTimer);
    };

    bubble.addEventListener('touchstart', handleStart, { passive: true });
    bubble.addEventListener('touchend', handleEnd, { passive: true });
    bubble.addEventListener('touchmove', handleEnd, { passive: true });
    bubble.addEventListener('mousedown', handleStart);
    bubble.addEventListener('mouseup', handleEnd);
    bubble.addEventListener('mouseleave', handleEnd);
    bubble.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      handleLongPress();
    });

    return () => {
      bubble.removeEventListener('touchstart', handleStart);
      bubble.removeEventListener('touchend', handleEnd);
      bubble.removeEventListener('touchmove', handleEnd);
      bubble.removeEventListener('mousedown', handleStart);
      bubble.removeEventListener('mouseup', handleEnd);
      bubble.removeEventListener('mouseleave', handleEnd);
    };
  }, [handleLongPress]);

  const highlightContent = useCallback((content: string, query: string) => {
    if (!query) return content;
    const parts = content.split(new RegExp(`(${query})`, 'gi'));
    return parts.map((part, i) =>
      part.toLowerCase() === query.toLowerCase() ? (
        <mark key={i} className="bg-yellow-300 text-black px-1 rounded">{part}</mark>
      ) : part
    );
  }, []);

  const messageTime = useMemo(() => formatChatTime(msg.createdAt), [msg.createdAt]);

  return (
    <div
      ref={bubbleRef}
      data-testid="message-bubble" data-message-id={msg.id} role="article" aria-labelledby={`msg-${msg.id}`}
      className={`flex items-end gap-2 group relative overflow-visible transition-all duration-200 ${isSent ? 'flex-row-reverse' : 'flex-row'}`}
    >
      {/* Swipe to reply icon indicator */}
      {!isSent && swipeOffset > 20 && (
        <div className="absolute left-[-40px] top-1/2 -translate-y-1/2 text-brand-green animate-in slide-in-from-left-4 duration-200">
          <CornerUpLeft size={20} className={swipeOffset > 45 ? 'scale-110 opacity-100' : 'opacity-50'} />
        </div>
      )}
      {isSent && swipeOffset < -20 && (
        <div className="absolute right-[-40px] top-1/2 -translate-y-1/2 text-brand-green animate-in slide-in-from-right-4 duration-200">
          <CornerUpLeft size={20} className={swipeOffset < -45 ? 'scale-110 opacity-100' : 'opacity-50'} />
        </div>
      )}

      {!isSent && (
        <div className="flex-shrink-0 mb-1 active:scale-90 transition-transform cursor-pointer">
          <img
            src={msg.sender?.avatar || participantAvatar || '/placeholder.svg'}
            alt={msg.sender?.name || ""}
            className="w-8 h-8 rounded-2xl object-cover shadow-sm"
            referrerPolicy="no-referrer"
            loading="lazy"
          />
        </div>
      )}

      <div
        className={`max-w-[75%] relative touch-none select-none`}
        {...bind()}
      >
        <div
          style={{ transform: `translateX(${swipeOffset}px)` }}
          className="transition-transform duration-75"
        >
          {/* Sender name for groups */}
          {!isSent && showSenderName && msg.sender && (
            <p className="text-[10px] font-bold text-muted-foreground ml-2 mb-1 uppercase tracking-wider">{msg.sender.name}</p>
          )}

          {/* Reaction picker */}
          {reactionTarget === msg.id && (
            <div className={`absolute ${isSent ? 'right-0' : 'left-0'} -top-12 z-50 flex items-center gap-1.5 bg-background/95 backdrop-blur-md border border-border/50 rounded-2xl px-2.5 py-2 shadow-2xl animate-in zoom-in-90 slide-in-from-bottom-2 duration-200`}>
              {REACTIONS.map((emoji, idx) => (
                <button
                  key={emoji}
                  onClick={() => handleReactionClick(emoji)}
                  onKeyDown={(e) => handleReactionKeyDown(e, idx)}
                  autoFocus={idx === 0}
                  className="text-lg hover:scale-150 active:scale-125 transition-transform focus:outline-none focus:scale-150 p-0.5"
                  aria-label={`React with ${emoji}`}
                >
                  {emoji}
                </button>
              ))}
              <div className="w-px h-4 bg-border mx-1" />
              <button
                onClick={() => onSetReactionTarget(null)}
                className="p-1 hover:bg-secondary rounded-full transition-colors"
                aria-label="More reactions"
              >
                <MoreHorizontal size={14} className="text-muted-foreground" />
              </button>
            </div>
          )}

          {/* Reply preview */}
          {msg.replyTo && (
            <div className={`px-3 py-2 mb-1 rounded-2xl border-l-4 border-primary/40 ${isSent ? 'bg-primary/5 mr-1' : 'bg-secondary/40 ml-1'} text-xs animate-in fade-in slide-in-from-top-1 duration-200`}>
              <p className="text-[10px] font-bold text-primary/60 mb-0.5 flex items-center gap-1">
                <CornerUpLeft size={10} />
                {msg.replyTo.sender?.name || 'Original message'}
              </p>
              <p className="text-foreground/70 truncate leading-relaxed">{msg.replyTo.content}</p>
            </div>
          )}

          {/* Message content */}
          {msg.type === 'redpacket' ? (
            <button
              onClick={() => { toast.success('Red packet opened! You received the full amount 🎉'); onPin(msg); }}
              className={`flex items-center gap-3 px-5 py-4 rounded-3xl bg-gradient-to-br from-[#FF4D4D] to-[#E60000] text-white shadow-lg min-w-[180px] active:scale-95 transition-transform ${isSent ? 'rounded-br-sm' : 'rounded-bl-sm'}`}
              aria-label="Open red packet"
            >
              <div className="w-10 h-10 rounded-2xl bg-white/20 flex items-center justify-center shadow-inner">
                <span className="text-2xl">🧧</span>
              </div>
              <div className="text-left">
                <p className="text-[10px] font-bold uppercase tracking-widest opacity-80">Red Packet</p>
                <p className="text-base font-black">{formatCurrency(msg.redPacketAmount || 0, msg.redPacketCurrency, true)}</p>
                <p className="text-[10px] opacity-70 font-medium mt-0.5">Tap to open & claim</p>
              </div>
            </button>
          ) : msg.type === 'payment' ? (
            <div
              className={`flex items-center gap-3 px-5 py-4 rounded-3xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-lg min-w-[200px] ${isSent ? 'rounded-br-sm' : 'rounded-bl-sm'}`}
            >
              <div className="w-10 h-10 rounded-2xl bg-white/20 flex items-center justify-center shadow-inner">
                <DollarSign size={22} className="text-white" />
              </div>
              <div className="text-left flex-1">
                <p className="text-[10px] font-bold uppercase tracking-widest opacity-80">Payment Received</p>
                <p className="text-sm font-black truncate max-w-[140px]">{msg.content}</p>
                <div className="flex items-center justify-between mt-1.5">
                  <span className="text-[10px] font-bold opacity-70">{messageTime}</span>
                  {isSent && <StatusIcon status={msg.status} />}
                </div>
              </div>
            </div>
          ) : msg.type === 'miniapp' ? (
            <div
              className={`rounded-3xl overflow-hidden shadow-sm border border-border/10 ${isSent ? 'bg-gradient-to-br from-brand-green to-emerald-600' : 'bg-secondary'}`}
            >
              <MiniAppRenderer
                type={msg.content.replace('Launched ', '').toLowerCase()}
                data={msg.miniAppData}
                instanceId={msg.miniAppId || ''}
                isSent={isSent}
              />
              <div className={`px-4 pb-2.5 text-[10px] font-bold flex items-center justify-end gap-1.5 ${isSent ? 'text-green-100/70' : 'text-muted-foreground/70'}`}>
                <span>{messageTime}</span>
                {isSent && <StatusIcon status={msg.status} />}
              </div>
            </div>
          ) : msg.type === 'image' ? (
            <div
              className={`relative rounded-3xl overflow-hidden cursor-pointer group/img active:scale-[0.98] transition-all shadow-sm ${isSent ? 'rounded-br-sm' : 'rounded-bl-sm'}`}
              onClick={() => onSetReactionTarget(reactionTarget === msg.id ? null : msg.id)}
              role="button"
              tabIndex={0}
              aria-label="View image"
            >
              <img
                src={msg.mediaUrl}
                alt="sent photo"
                className="max-w-xs h-auto rounded-3xl object-cover"
                referrerPolicy="no-referrer"
                loading="lazy" />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/40 to-transparent p-2.5 flex items-center justify-end gap-1.5 opacity-0 group-hover/img:opacity-100 transition-opacity">
                <span className="text-[10px] font-bold text-white">{messageTime}</span>
                {isSent && <StatusIcon status={msg.status} />}
              </div>
            </div>
          ) : msg.type === 'voice' ? (
            <div
              className={`px-5 py-3.5 rounded-3xl flex items-center gap-3 cursor-pointer select-none shadow-sm active:scale-95 transition-all ${isSent ? 'bg-gradient-to-br from-green-500 to-emerald-600 text-white rounded-br-sm' : 'bg-secondary text-foreground rounded-bl-sm'}`}
              onClick={(e) => { e.stopPropagation(); onToggleAudio(playingAudio === msg.id ? null : msg.id); }}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onToggleAudio(playingAudio === msg.id ? null : msg.id); } }}
              role="button"
              tabIndex={0}
              aria-label={playingAudio === msg.id ? "Pause voice message" : "Play voice message"}
            >
              <span className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center shadow-inner" aria-hidden="true">
                {playingAudio === msg.id ? '⏸' : '▶'}
              </span>
              <div className="flex-1">
                <p className="text-xs font-black uppercase tracking-wider opacity-90">Voice Message</p>
                <div className="w-full h-1 bg-white/20 rounded-full mt-1.5 relative overflow-hidden shadow-inner">
                  <div className={`h-full bg-white/80 rounded-full transition-all duration-300 ${playingAudio === msg.id ? 'w-full animate-pulse' : 'w-[45%]'}`} />
                </div>
              </div>
              <div className="flex flex-col items-end gap-1">
                <span className="text-[10px] font-bold opacity-70">0:15</span>
                {isSent && <StatusIcon status={msg.status} />}
              </div>
            </div>
          ) : (
            <div
              className={`px-4 py-3 text-[13px] sm:text-sm rounded-2xl sm:rounded-3xl cursor-pointer select-none shadow-sm transition-all duration-200 active:scale-[0.98] ${isSent ? 'bg-gradient-to-br from-green-500 to-emerald-600 text-white rounded-br-sm' : 'bg-secondary text-foreground rounded-bl-sm hover:bg-secondary/80'}`}
              onClick={() => onSetReactionTarget(reactionTarget === msg.id ? null : msg.id)}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSetReactionTarget(reactionTarget === msg.id ? null : msg.id); } }}
              role="button"
              tabIndex={0}
              aria-label="View message details"
            >
              <p className="leading-relaxed font-medium">
                {msg.isDeleted ? (
                  <span className="italic opacity-60 flex items-center gap-1.5">
                    <Trash2 size={12} /> This message was deleted
                  </span>
                ) : (
                  isSearch && searchQuery ? highlightContent(msg.content, searchQuery) : msg.content
                )}
              </p>
              <div className={`flex items-center justify-end gap-1.5 mt-1.5`}>
                <p className={`text-[10px] font-bold ${isSent ? 'text-green-100/70' : 'text-muted-foreground/70'} whitespace-nowrap uppercase tracking-tight`}>
                  {msg.editedAt && <span className="mr-1 opacity-60">(edited)</span>}
                  {messageTime}
                </p>
                {isSent && <StatusIcon status={msg.status} />}
              </div>
            </div>
          )}
          {/* Link previews for text messages */}
          {msg.type === 'text' && !msg.isDeleted && extractUrls(msg.content).map(url => (
            <LinkPreview key={url} url={url} />
          ))}

          {/* Reactions display */}
          {hasReactions && (
            <div className={`flex gap-1 mt-1.5 flex-wrap animate-in fade-in slide-in-from-top-1 duration-300 ${isSent ? 'justify-end mr-1' : 'justify-start ml-1'}`}>
              {Object.entries(msg.reactions || {}).filter(([, users]) => (users as string[]).length > 0).map(([emoji, users]) => (
                <button
                  key={emoji}
                  onClick={() => handleReactionClick(emoji)}
                  className="flex items-center gap-1 bg-background/80 backdrop-blur-sm border border-border/50 rounded-full px-2 py-0.5 text-xs hover:bg-secondary transition-all shadow-sm active:scale-90"
                  aria-label={`Reacted with ${emoji} (${(users as string[]).length} times)`}
                >
                  <span className="scale-110">{emoji}</span>
                  <span className="text-[10px] font-bold text-muted-foreground">{(users as string[]).length}</span>
                </button>
              ))}
            </div>
          )}

          {reactionAnimation && (
            <div
              className="absolute inset-0 pointer-events-none flex items-center justify-center z-30 animate-ping animate-pulse"
            >
              <span className="text-3xl drop-shadow-2xl">{reactionAnimation}</span>
            </div>
          )}

          {/* Combined Menu (Long Press + Hover) */}
          {(longPressMenu || reactionTarget === msg.id) && (
            <div
              className={`absolute -top-12 z-50 flex gap-1.5 bg-background/95 backdrop-blur-md border border-border/50 rounded-2xl px-3 py-2 shadow-2xl animate-in zoom-in-95 slide-in-from-bottom-2 duration-200 ${isSent ? 'right-0' : 'left-0'}`}
            >
              <Button
                variant="ghost"
                size="sm"
                onClick={() => { onPin(msg); setLongPressMenu(false); }}
                className={`h-8 px-2 rounded-xl gap-1.5 transition-all ${msg.isPinned ? 'text-brand-green bg-green-500/10' : 'text-muted-foreground hover:text-foreground'}`}
              >
                <Pin size={14} className={msg.isPinned ? 'fill-current' : ''} />
                <span className="text-[11px] font-bold uppercase tracking-wider">{msg.isPinned ? 'Unpin' : 'Pin'}</span>
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => { onReply(msg); setLongPressMenu(false); }}
                className="h-8 px-2 rounded-xl gap-1.5 text-muted-foreground hover:text-foreground"
              >
                <Reply size={14} />
                <span className="text-[11px] font-bold uppercase tracking-wider">Reply</span>
              </Button>
              {onForward && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => { onForward(msg); setLongPressMenu(false); }}
                  className="h-8 px-2 rounded-xl gap-1.5 text-blue-500 hover:text-blue-600 hover:bg-blue-500/10"
                >
                  <Forward size={14} />
                  <span className="text-[11px] font-bold uppercase tracking-wider">Forward</span>
                </Button>
              )}
              {isSent && !msg.isDeleted && (
                <>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => { onEdit(msg.id); setLongPressMenu(false); }}
                    className="h-8 px-2 rounded-xl gap-1.5 text-blue-500 hover:text-blue-600 hover:bg-blue-500/10"
                  >
                    <Edit2 size={14} />
                    <span className="text-[11px] font-bold uppercase tracking-wider">Edit</span>
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => { onDelete(msg.id); setLongPressMenu(false); }}
                    className="h-8 px-2 rounded-xl gap-1.5 text-red-500 hover:text-red-600 hover:bg-red-500/10"
                  >
                    <Trash2 size={14} />
                    <span className="text-[11px] font-bold uppercase tracking-wider">Delete</span>
                  </Button>
                </>
              )}
            </div>
          )}
        </div>

        {/* Thread preview if has replies */}
        {hasReplies && isThreadRoot && (
          <div
            className={`mt-2 p-3 bg-secondary/30 rounded-2xl border border-border/50 backdrop-blur-sm transition-all hover:bg-secondary/50 cursor-pointer ${isSent ? 'mr-1' : 'ml-1'}`}
          >
            <div className="flex items-center gap-2 mb-2">
              <MessageSquare size={14} className="text-primary/60" />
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
              currentUserId={currentUserId}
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
    </div >
  );
});

MessageBubble.displayName = 'MessageBubble';

export default MessageBubble;
