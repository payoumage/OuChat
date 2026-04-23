import React, { useEffect, useRef, useState, memo } from 'react';
import { Conversation, Message } from '@/types';
import GroupChatHeader from './GroupChatHeader';
import PinnedMessagesModal from './PinnedMessagesModal';
import VibeRoomHeader from './VibeRoomHeader';
import GroupStoriesBar from './GroupStoriesBar';
import ChatInfoModal from './ChatInfoModal';
import { usePinnedMessages } from '@/lib/api';
import { ArrowLeft, Phone, Video, MoreVertical, X, Pin, ChevronRight, Search, Users } from 'lucide-react';
import { toast } from 'sonner';
import { formatChatTime, REACTIONS } from '@/lib/utils';

interface ChatWindowProps {
  selectedConvo: Conversation;
  messages: Message[];
  filteredMessages: Message[];
  messageSearch: string;
  replyingTo: Message | null;
  imagePreview: string | null;
  isTyping: boolean;
  reactionTarget: string | null;
  showChatInfo: boolean;
  currentUserId?: string;
  onBack: () => void;
  onToggleChatInfo: () => void;
  onToggleMessageSearch: (search: string) => void;
  onCancelReply: () => void;
  onCancelImagePreview: () => void;
  onSetReactionTarget: (id: string | null) => void;
  onNavigateToMessage?: (messageId: string) => void;
  onAddMember?: (conversationId: string) => void;
  onRemoveMember?: (conversationId: string, userId: string) => void;
  onEditGroup?: (conversationId: string, updates: { name?: string; description?: string; avatar?: string }) => void;
  children?: React.ReactNode;
}

function ChatWindow({
  selectedConvo,
  messages,
  filteredMessages,
  messageSearch,
  replyingTo,
  imagePreview,
  isTyping,
  reactionTarget,
  showChatInfo,
  currentUserId = 'u1',
  onBack,
  onToggleChatInfo,
  onToggleMessageSearch,
  onCancelReply,
  onCancelImagePreview,
  onSetReactionTarget,
  onNavigateToMessage,
  onAddMember,
  onRemoveMember,
  onEditGroup,
  children
}: ChatWindowProps) {
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [filteredMessages]);

  const [showPinnedModal, setShowPinnedModal] = useState(false);
  const [showSearchInput, setShowSearchInput] = useState(false);
  const { data: pinnedMessages = [] } = usePinnedMessages(selectedConvo.id);

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Chat Info Modal */}
      <ChatInfoModal
        isOpen={showChatInfo}
        onClose={onToggleChatInfo}
        selectedConvo={selectedConvo}
        messages={messages}
      />

      {/* Pinned Messages Modal */}
      {showPinnedModal && (
        <PinnedMessagesModal
          conversationId={selectedConvo.id}
          onClose={() => setShowPinnedModal(false)}
          onNavigateToMessage={onNavigateToMessage}
        />
      )}

      {/* Vibe Room Header (Drop-in audio) */}
      {selectedConvo.isGroup && (
        <VibeRoomHeader conversationId={selectedConvo.id} />
      )}

      {/* Collaborative Shared Stories (24h memory) */}
      {selectedConvo.isGroup && (
        <GroupStoriesBar conversationId={selectedConvo.id} />
      )}

      {/* Header */}
      <div className="flex items-center gap-3 px-3 py-2 border-b border-border flex-shrink-0 bg-background/90">
        <button
          onClick={onBack}
          className="p-1.5 -ml-1 text-muted-foreground hover:text-foreground transition-colors min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg hover:bg-secondary"
          aria-label="Back to chats"
          title="Back to chats"
        >
          <ArrowLeft size={20} />
        </button>
        {selectedConvo.isGroup ? (
          <GroupChatHeader
            groupName={selectedConvo.groupName || selectedConvo.name || 'Group'}
            groupAvatar={selectedConvo.groupAvatar}
            members={selectedConvo.members || []}
            adminIds={selectedConvo.adminIds || []}
            currentUserId={currentUserId}
            onAddMember={() => onAddMember?.(selectedConvo.id)}
            onRemoveMember={(userId) => onRemoveMember?.(selectedConvo.id, userId)}
            onEditGroup={() => onEditGroup?.(selectedConvo.id, {})}
          />
        ) : (
          <>
            <div className="relative">
              <img
                src={selectedConvo.participant?.avatar || '/placeholder.svg'}
                alt={selectedConvo.participant?.name}
                className="w-10 h-10 rounded-full object-cover"
                referrerPolicy="no-referrer"
              />
              {selectedConvo.participant?.isOnline && <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-green-500 border-2 border-background" />}
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-sm text-foreground truncate">{selectedConvo.participant?.name}</p>
              <p className={`text-xs truncate transition-all ${isTyping ? 'text-brand-green' : selectedConvo.participant?.isOnline ? 'text-brand-green' : 'text-muted-foreground'}`}>
                {isTyping ? 'typing...' : selectedConvo.participant?.isOnline ? '● Online' : 'Last seen recently'}
              </p>
            </div>
          </>
        )}
        <div className="flex items-center gap-0.5">
          <button onClick={() => toast.success(`Calling ${selectedConvo.participant?.name || 'group'}...`)} className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary transition-all min-w-[36px] min-h-[36px] flex items-center justify-center" aria-label="Voice call" title="Voice call">
            <Phone size={16} />
          </button>
          <button onClick={() => toast.success(`Starting video call with ${selectedConvo.participant?.name || 'group'}...`)} className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary transition-all min-w-[36px] min-h-[36px] flex items-center justify-center" aria-label="Video call" title="Video call">
            <Video size={16} />
          </button>
          <button
            onClick={() => setShowSearchInput(!showSearchInput)}
            className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary transition-all min-w-[36px] min-h-[36px] flex items-center justify-center"
            aria-label="Toggle message search"
            title="Search messages"
          >
            <Search size={16} />
          </button>
          <button onClick={onToggleChatInfo} className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary transition-all min-w-[36px] min-h-[36px] flex items-center justify-center" aria-label="More options" title="More options">
            <MoreVertical size={16} />
          </button>
        </div>
      </div>

      {/* Pinned Message Banner */}
      {pinnedMessages.length > 0 && (
        <div
          className="flex items-center gap-3 px-4 py-2 bg-secondary/30 border-b border-border/50 cursor-pointer hover:bg-secondary/40 transition-colors"
          onClick={() => setShowPinnedModal(true)}
        >
          <Pin size={14} className="text-brand-green flex-shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-[10px] font-bold text-brand-green uppercase tracking-wider">Pinned Message</p>
            <p className="text-xs text-foreground truncate">{pinnedMessages[0].content || (pinnedMessages[0].type === 'image' ? 'Sent a photo' : 'Pinned message')}</p>
          </div>
          <div className="flex items-center gap-2 text-muted-foreground">
            {pinnedMessages.length > 1 && (
              <span className="text-[10px] font-medium bg-secondary px-1.5 py-0.5 rounded-full">+{pinnedMessages.length - 1}</span>
            )}
            <ChevronRight size={14} />
          </div>
        </div>
      )}

      {/* Message Search */}
      {showSearchInput && (
        <div className="px-4 py-2 border-b border-border/50 flex-shrink-0">
          <label className="sr-only">Search messages in chat</label>
          <div className="relative">
            <input
              type="text"
              placeholder="Search messages..."
              value={messageSearch}
              onChange={e => onToggleMessageSearch(e.target.value)}
              className="w-full bg-secondary border border-border rounded-xl pl-10 pr-10 py-2 text-xs text-foreground placeholder-muted-foreground outline-none focus:border-primary/50 transition-colors"
            />
            <button
              onClick={() => {
                setShowSearchInput(false);
                onToggleMessageSearch('');
              }}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-muted-foreground hover:text-foreground"
              aria-label="Close search"
            >
              <X size={14} />
            </button>
          </div>
        </div>
      )}

      {/* Messages Container */}
      <div className="flex-1 relative overflow-hidden" onClick={() => onSetReactionTarget(null)}>
        {React.Children.map(children, child => {
          if (React.isValidElement(child)) {
            return React.cloneElement(child as React.ReactElement<{ conversationId: string }>, {
              conversationId: selectedConvo.id
            });
          }
          return child;
        })}
      </div>
    </div>
  );
}

export default memo(ChatWindow);
