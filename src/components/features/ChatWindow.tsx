import React, { useEffect, useRef, useState, memo } from 'react';
import { Conversation, Message } from '@/types';
import GroupChatHeader from './GroupChatHeader';
import PinnedMessagesModal from './PinnedMessagesModal';
import VibeRoomHeader from './VibeRoomHeader';
import GroupStoriesBar from './GroupStoriesBar';
import { usePinnedMessages } from '@/lib/api';
import { ArrowLeft, Phone, Video, MoreVertical, X, Pin, ChevronRight, Search, Users } from 'lucide-react';
import { toast } from 'sonner';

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

  const formatTime = (dateStr: string) => {
    return new Date(dateStr).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
  };

  const REACTIONS = ['❤️', '😂', '😮', '😢', '😡', '👍'];

  const [showPinnedModal, setShowPinnedModal] = useState(false);
  const [showSearchInput, setShowSearchInput] = useState(false);
  const { data: pinnedMessages = [] } = usePinnedMessages(selectedConvo.id);

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Chat Info Modal */}
      {showChatInfo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={onToggleChatInfo}>
          <div className="glass rounded-3xl w-full max-w-md p-5" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="text-lg font-semibold text-foreground">{selectedConvo.isGroup ? selectedConvo.groupName : selectedConvo.participant?.name}</p>
                <p className="text-xs text-muted-foreground">{selectedConvo.isGroup ? selectedConvo.groupDescription : selectedConvo.participant?.username || 'OuChat user'}</p>
              </div>
              <button onClick={onToggleChatInfo} className="p-2 rounded-xl bg-secondary text-muted-foreground hover:text-foreground transition-colors" aria-label="Close chat info" title="Close">
                <X size={16} />
              </button>
            </div>
            {/* Chat Info Sections */}
            <div>
              {selectedConvo.isGroup ? (
                <div className="space-y-4">
                  <div>
                    <h4 className="text-sm font-semibold text-foreground mb-2 flex items-center gap-2">
                      <Users size={14} />
                      Group Info
                    </h4>
                    <div className="text-xs space-y-1 text-muted-foreground">
                      <p>{selectedConvo.groupDescription || 'No description'}</p>
                      <p>{selectedConvo.members?.length || 0} members</p>
                    </div>
                  </div>
                  <div className="flex gap-2 pt-2">
                    <button className="flex-1 px-3 py-2 rounded-xl bg-secondary/50 text-xs text-muted-foreground hover:bg-secondary transition-colors" onClick={() => { }}>
                      Edit Group
                    </button>
                    <button className="flex-1 px-3 py-2 rounded-xl bg-destructive/20 text-destructive text-xs font-medium hover:bg-destructive/30 transition-colors">
                      Leave Group
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center gap-3 p-3 bg-secondary/50 rounded-xl">
                    <img src={selectedConvo.participant?.avatar || '/placeholder.svg'} alt="Participant avatar" className="w-12 h-12 rounded-xl object-cover" />
                    <div>
                      <p className="font-semibold text-sm">{selectedConvo.participant?.name}</p>
                      <p className="text-xs text-muted-foreground">@{selectedConvo.participant?.username}</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="p-3 bg-secondary/30 rounded-lg">
                      <p className="font-mono text-[10px] text-muted-foreground">Status</p>
                      <p className="font-semibold">{selectedConvo.participant?.isOnline ? '● Online' : 'Offline'}</p>
                    </div>
                    <div className="p-3 bg-secondary/30 rounded-lg">
                      <p className="font-mono text-[10px] text-muted-foreground">Last Seen</p>
                      <p className="text-xs">Today</p>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <button className="w-full p-3 rounded-xl bg-secondary/50 text-muted-foreground hover:bg-secondary text-xs flex items-center gap-2 transition-colors">
                      📱 Save Contact
                    </button>
                    <button className="w-full p-3 rounded-xl bg-secondary/50 text-muted-foreground hover:bg-secondary text-xs flex items-center gap-2 transition-colors">
                      👤 View Profile
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Shared Media & Stats */}
            <div className="space-y-3 pt-4 border-t border-border/30">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-semibold text-foreground">Media & Files</h4>
                <span className="text-xs text-muted-foreground">23 photos, 5 files</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {['/photo1.jpg', '/photo2.jpg', '/photo3.jpg'].map((src, i) => (
                  <div key={i} className="aspect-square rounded-lg bg-secondary overflow-hidden">
                    <img src={src} alt="Shared media" className="w-full h-full object-cover" />
                  </div>
                ))}
                <div className="aspect-square rounded-lg bg-secondary/50 flex items-center justify-center text-[10px] text-muted-foreground border-2 border-dashed border-border">
                  +12 more
                </div>
              </div>
            </div>

            {/* Chat Settings */}
            <div className="space-y-3 pt-4 border-t border-border/30">
              <h4 className="text-sm font-semibold text-foreground flex items-center gap-2">
                Chat Settings
              </h4>
              <div className="space-y-3">
                <button className="w-full flex items-center justify-between p-3 rounded-xl bg-secondary/50 hover:bg-secondary text-xs transition-colors">
                  <span>Mute Notifications</span>
                  <div className="w-9 h-5 bg-input rounded-full relative">
                    <div className="w-3.5 h-3.5 bg-background rounded-full absolute transition-transform translate-x-0.5" />
                  </div>
                </button>
                <button className="w-full flex items-center justify-between p-3 rounded-xl bg-secondary/50 hover:bg-secondary text-xs transition-colors">
                  <span>Disappearing Messages</span>
                  <div className="w-9 h-5 bg-brand-green rounded-full relative">
                    <div className="w-3.5 h-3.5 bg-white rounded-full absolute transition-transform translate-x-3.5 shadow-sm" />
                  </div>
                </button>
                <button className="w-full p-3 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-xs hover:bg-destructive/20 transition-colors">
                  Clear Chat History
                </button>
              </div>
            </div>

            {/* Danger Zone */}
            <div className="pt-4 border-t border-border/30 space-y-2">
              <h5 className="text-xs font-semibold text-destructive uppercase tracking-wide flex items-center gap-1">
                Danger Zone
              </h5>
              <div className="space-y-1">
                <button className="w-full p-3 text-left text-xs text-destructive hover:bg-destructive/5 transition-colors rounded-lg">
                  Block {selectedConvo.isGroup ? 'Group' : selectedConvo.participant?.name}
                </button>
                <button className="w-full p-3 text-left text-xs text-destructive hover:bg-destructive/5 transition-colors rounded-lg">
                  Report {selectedConvo.isGroup ? 'Group' : 'User'}
                </button>
                <button className="w-full p-3 text-left text-xs text-muted-foreground hover:bg-secondary transition-colors rounded-lg">
                  Export Chat ({messages.length} messages)
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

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
