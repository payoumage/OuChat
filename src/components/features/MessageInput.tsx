import React, { useState, useRef } from 'react';
import { Message, MessageType } from '@/types';
import { Smile, Send, Mic, PlusCircle, Image as ImageIcon, Gift, ChevronDown, X, LayoutGrid } from 'lucide-react';
import { toast } from 'sonner';
import MiniAppPicker from './MiniAppPicker';

interface MessageInputProps {
  input: string;
  editingId: string | null;
  replyingTo: Message | null;
  imagePreview: string | null;
  showExtras: boolean;
  showEmoji: boolean;
  onInputChange: (value: string) => void;
  onSend: (content?: string, type?: MessageType) => void;
  onToggleExtras: () => void;
  onToggleEmoji: () => void;
  onCancelEdit: () => void;
  onCancelReply: () => void;
  photoInputRef: React.RefObject<HTMLInputElement>;
  currentUserId?: string;
  conversationId?: string;
}

export default function MessageInput({
  input,
  editingId,
  replyingTo,
  imagePreview,
  showExtras,
  showEmoji,
  onInputChange,
  onSend,
  onToggleExtras,
  onToggleEmoji,
  onCancelEdit,
  onCancelReply,
  photoInputRef,
  currentUserId = 'u1',
  conversationId
}: MessageInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [showMiniApps, setShowMiniApps] = useState(false);

  const handleSendVoice = () => {
    onSend('', 'voice');
  };

  const handleSendPhoto = () => {
    photoInputRef.current?.click();
  };

  return (
    <div className="p-2 border-t border-border flex-shrink-0 bg-[hsl(220_30%_8%)]">
      {/* Editing mode banner */}
      {editingId && (
        <div className="mb-2 px-3 py-2 rounded-lg bg-blue-500/20 border border-blue-500/30 flex items-center justify-between">
          <span className="text-xs text-blue-400">Editing message...</span>
          <button onClick={onCancelEdit} className="text-blue-400 hover:text-blue-300" aria-label="Cancel editing">
            <X size={14} />
          </button>
        </div>
      )}

      {/* Reply preview */}
      {replyingTo && (
        <div className="px-4 py-2 border-b border-border/50 bg-secondary/30 flex-shrink-0 flex items-center justify-between mb-2">
          <div className="flex-1 min-w-0">
            <p className="text-[10px] text-muted-foreground mb-0.5">Replying to {replyingTo.senderId === currentUserId ? 'You' : (replyingTo.sender?.name || 'Contact')}</p>
            <p className="text-xs text-foreground truncate">{replyingTo.content}</p>
          </div>
          <button onClick={onCancelReply} className="p-1 text-muted-foreground hover:text-foreground" aria-label="Cancel reply">
            <X size={14} />
          </button>
        </div>
      )}

      {/* Image Preview */}
      {imagePreview && (
        <div className="px-4 py-2 border-b border-border/50 bg-secondary/30 flex-shrink-0 mb-2">
          <p className="text-xs text-muted-foreground mb-1.5">Sending photo...</p>
          <img
            src={imagePreview}
            alt="preview"
            className="w-24 h-24 rounded-lg object-cover"
            referrerPolicy="no-referrer"
          />
        </div>
      )}

      {/* Extras panel */}
      {showExtras && (
        <div className="flex-shrink-0 border-t border-border px-3 py-2 grid grid-cols-4 gap-2 mb-2 bg-[hsl(220_30%_8%)]">
          {[
            { icon: ImageIcon, label: 'Photo', fn: handleSendPhoto },
            { icon: Gift, label: 'Red Packet', fn: () => onSend('🧧 Red Packet', 'redpacket') },
            { icon: LayoutGrid, label: 'Apps', fn: () => setShowMiniApps(!showMiniApps) },
            { icon: Mic, label: 'Voice', fn: handleSendVoice },
          ].map(({ icon: Icon, label, fn }) => (
            <button key={label} onClick={fn} className="flex flex-col items-center gap-1 p-2 rounded-xl hover:bg-secondary transition-colors" title={label}>
              <Icon size={18} className="text-muted-foreground hover:text-brand-green" />
              <span className="text-[10px] text-muted-foreground">{label}</span>
            </button>
          ))}
        </div>
      )}

      {/* Main input row */}
      <div className="flex items-center gap-2">
        <button
          onClick={onToggleExtras}
          className={`p-1.5 transition-colors min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg ${showExtras ? 'text-brand-green bg-green-500/10' : 'text-muted-foreground hover:text-foreground hover:bg-secondary'}`}
          aria-label="Quick actions"
          title="Quick actions"
        >
          <PlusCircle size={18} />
        </button>

        {showMiniApps && conversationId && (
          <MiniAppPicker
            conversationId={conversationId}
            onClose={() => setShowMiniApps(false)}
          />
        )}
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={e => onInputChange(e.target.value)}
          placeholder={editingId ? "Edit message..." : "Message..."}
          className="flex-1 bg-secondary border border-border rounded-xl px-3 py-1.5 text-sm text-foreground placeholder-muted-foreground outline-none focus:border-primary/50 transition-colors"
        />
        <button
          onClick={onToggleEmoji}
          className={`p-1.5 transition-colors min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg ${showEmoji ? 'text-yellow-400 bg-yellow-500/10' : 'text-muted-foreground hover:text-yellow-400 hover:bg-secondary'}`}
          aria-label="Emoji picker"
          title="Emoji & stickers"
        >
          <Smile size={18} />
        </button>
        {input.trim() ? (
          <button
            onClick={() => onSend()}
            className="w-9 h-9 rounded-xl gradient-green text-white flex items-center justify-center hover:opacity-90 transition-opacity flex-shrink-0"
            aria-label="Send message"
          >
            <Send size={15} />
          </button>
        ) : (
          <button
            onClick={handleSendVoice}
            className="w-11 h-11 rounded-2xl bg-secondary border border-border text-muted-foreground hover:text-brand-green hover:border-green-500/40 flex items-center justify-center transition-all flex-shrink-0"
            aria-label="Record voice message"
          >
            <Mic size={17} />
          </button>
        )}
      </div>

      {/* Emoji panel */}
      {showEmoji && (
        <div className="flex-shrink-0 border-t border-border p-3 grid grid-cols-6 gap-2 mt-2 bg-[hsl(220_30%_8%)]">
          {['😄', '🎉', '🔥', '💯', '🙈', '😎', '🥳', '💸', '🤝', '👋', '🫡', '❤️'].map(emoji => (
            <button
              key={emoji}
              onClick={() => onSend(emoji, 'sticker')}
              className="text-2xl h-11 flex items-center justify-center rounded-xl hover:bg-secondary transition-colors"
              aria-label={`Send ${emoji}`}
            >
              {emoji}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
