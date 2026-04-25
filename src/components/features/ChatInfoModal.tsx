import React from 'react';
import { X, Users, CreditCard, Clock, Download } from 'lucide-react';
import { Conversation, Message } from '@/types';
import { formatChatTime, formatNumber } from '@/lib/utils';

interface ChatInfoModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedConvo: Conversation;
  messages: Message[];
}

const ChatInfoModal = ({ isOpen, onClose, selectedConvo, messages }: ChatInfoModalProps) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={onClose}>
      <div className="glass rounded-3xl w-full max-w-md p-5" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <div>
            <p className="text-lg font-semibold text-foreground">{selectedConvo.isGroup ? selectedConvo.groupName : selectedConvo.participant?.name}</p>
            <p className="text-xs text-muted-foreground">{selectedConvo.isGroup ? selectedConvo.groupDescription : selectedConvo.participant?.username || 'OuChat user'}</p>
          </div>
          <button onClick={onClose} className="p-2 rounded-xl bg-secondary text-muted-foreground hover:text-foreground transition-colors" aria-label="Close chat info" title="Close">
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
                  <p>{formatNumber(selectedConvo.members?.length || 0)} members</p>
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
            <span className="text-xs text-muted-foreground">{formatNumber(23)} photos, {formatNumber(5)} files</span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {['/photo1.jpg', '/photo2.jpg', '/photo3.jpg'].map((src, i) => (
              <div key={i} className="aspect-square rounded-lg bg-secondary overflow-hidden">
                <img src={src} alt="Shared media" className="w-full h-full object-cover" />
              </div>
            ))}
            <div className="aspect-square rounded-lg bg-secondary/50 flex items-center justify-center text-[10px] text-muted-foreground border-2 border-dashed border-border">
              +{formatNumber(12)} more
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
            <button
              className="w-full p-3 text-left text-xs text-muted-foreground hover:bg-secondary transition-colors rounded-lg flex items-center gap-2"
              onClick={() => {
                const data = {
                  chat: selectedConvo.isGroup ? selectedConvo.groupName : selectedConvo.participant?.name,
                  exportedAt: new Date().toISOString(),
                  messages: messages.map(m => ({
                    id: m.id,
                    sender: m.sender?.name || m.senderId,
                    content: m.content,
                    type: m.type,
                    createdAt: m.createdAt,
                  })),
                };
                const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `ouchat-export-${selectedConvo.id.slice(0, 8)}-${new Date().toISOString().slice(0, 10)}.json`;
                a.click();
                URL.revokeObjectURL(url);
              }}
            >
              <Download size={12} />
              Export Chat ({formatNumber(messages.length)} messages)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ChatInfoModal;
