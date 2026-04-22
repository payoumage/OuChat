import React from 'react';
import { Message } from '@/types';
import { Clock, Check, CheckCheck, X, LayoutGrid } from 'lucide-react';
import { toast } from 'sonner';
import MiniAppRenderer from './MiniAppRenderer';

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

export default function MessageBubble({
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
  showSenderName
}: MessageBubbleProps) {
  const formatTime = (dateStr: string) => {
    return new Date(dateStr).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
  };

  const hasReactions = msg.reactions && Object.keys(msg.reactions).some(e => (msg.reactions![e] as string[]).length > 0);

  const handleReactionClick = (emoji: string) => {
    onReaction(msg.id, emoji);
  };

  return (
    <div className={`flex ${isSent ? 'justify-end' : 'justify-start'} items-end gap-2 group`}>
      {!isSent && (
        <img
          src={msg.sender?.avatar || participantAvatar || '/placeholder.svg'}
          alt={msg.sender?.name || ""}
          className="w-7 h-7 rounded-full object-cover flex-shrink-0 mb-1"
          referrerPolicy="no-referrer"
        />
      )}
      <div className="max-w-[72%] relative">
        {/* Sender name for groups */}
        {!isSent && showSenderName && msg.sender && (
          <p className="text-[10px] text-muted-foreground ml-1 mb-0.5">{msg.sender.name}</p>
        )}
        {/* Reaction picker */}
        {reactionTarget === msg.id && (
          <div className={`absolute ${isSent ? 'right-0' : 'left-0'} -top-10 z-20 flex gap-1 bg-secondary border border-border rounded-2xl px-2 py-1.5 shadow-xl`}>
            {REACTIONS.map(emoji => (
              <button
                key={emoji}
                onClick={() => handleReactionClick(emoji)}
                className="text-base hover:scale-125 transition-transform"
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
            onClick={() => toast.success(`Opened! +৳${msg.redPacketAmount} received 🎉`)}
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
            <p className="leading-relaxed">{msg.isDeleted ? 'This message was deleted' : msg.content}</p>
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

        {/* Context menu (hover) */}
        <div className="absolute -top-8 right-0 opacity-0 group-hover:opacity-100 transition-opacity flex gap-1 pointer-events-none group-hover:pointer-events-auto">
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
      </div>
    </div>
  );
}
