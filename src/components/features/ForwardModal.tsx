import React, { useState } from 'react';
import { X, Search, Send, User, Users } from 'lucide-react';
import { Conversation, Message } from '@/types';
import { useConversations, useSendMessage } from '@/lib/api';
import { toast } from 'sonner';

interface ForwardModalProps {
    isOpen: boolean;
    onClose: () => void;
    message: Message | null;
}

const ForwardModal = ({ isOpen, onClose, message }: ForwardModalProps) => {
    const { data: conversations = [] } = useConversations();
    const sendMessageMutation = useSendMessage();
    const [search, setSearch] = useState('');
    const [sending, setSending] = useState<string | null>(null);

    if (!isOpen || !message) return null;

    const filtered = conversations.filter(c => {
        const name = c.isGroup ? (c.groupName || c.name) : (c.participant?.name || '');
        return name.toLowerCase().includes(search.toLowerCase());
    });

    const handleForward = async (convo: Conversation) => {
        setSending(convo.id);
        try {
            const prefix = message.content?.startsWith('Forwarded:') ? '' : 'Forwarded: ';
            let content = prefix;
            if (message.type === 'image') {
                content += '[Photo]';
            } else {
                content += message.content;
            }
            await sendMessageMutation.mutateAsync({
                convoId: convo.id,
                content,
                type: message.type,
            });
            toast.success(`Forwarded to ${convo.isGroup ? convo.groupName : convo.participant?.name}`);
            onClose();
        } catch {
            toast.error('Forward failed');
        } finally {
            setSending(null);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={onClose}>
            <div className="glass rounded-3xl w-full max-w-md p-5 max-h-[80vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
                <div className="flex items-center justify-between mb-4">
                    <div>
                        <p className="text-lg font-semibold text-foreground">Forward Message</p>
                        <p className="text-xs text-muted-foreground">Choose a chat to forward to</p>
                    </div>
                    <button onClick={onClose} className="p-2 rounded-xl bg-secondary text-muted-foreground hover:text-foreground transition-colors" aria-label="Close forward modal">
                        <X size={16} />
                    </button>
                </div>

                {/* Search */}
                <div className="relative mb-4">
                    <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                    <input
                        type="text"
                        placeholder="Search chats..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="w-full bg-secondary border border-border rounded-xl pl-9 pr-4 py-2.5 text-sm text-foreground outline-none focus:border-primary/50 transition-colors"
                        autoFocus
                    />
                </div>

                {/* Conversation list */}
                <div className="flex-1 overflow-y-auto space-y-1 pr-1">
                    {filtered.map((convo) => (
                        <button
                            key={convo.id}
                            onClick={() => handleForward(convo)}
                            disabled={sending === convo.id}
                            className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-secondary transition-colors text-left disabled:opacity-50"
                        >
                            <div className="relative flex-shrink-0">
                                {convo.isGroup ? (
                                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-green to-emerald-600 flex items-center justify-center">
                                        <Users size={18} className="text-white" />
                                    </div>
                                ) : (
                                    <img
                                        src={convo.participant?.avatar || '/placeholder.svg'}
                                        alt={convo.participant?.name || ''}
                                        className="w-10 h-10 rounded-xl object-cover"
                                        referrerPolicy="no-referrer"
                                    />
                                )}
                            </div>
                            <div className="flex-1 min-w-0">
                                <p className="text-sm font-semibold text-foreground truncate">
                                    {convo.isGroup ? convo.groupName || 'Group' : convo.participant?.name || 'User'}
                                </p>
                                <p className="text-[11px] text-muted-foreground truncate">
                                    {convo.isGroup ? `${convo.participants?.length || 0} members` : convo.participant?.username || ''}
                                </p>
                            </div>
                            {sending === convo.id ? (
                                <div className="w-5 h-5 border-2 border-brand-green border-t-transparent rounded-full animate-spin" />
                            ) : (
                                <Send size={16} className="text-brand-green" />
                            )}
                        </button>
                    ))}
                    {filtered.length === 0 && (
                        <div className="text-center py-8 text-muted-foreground">
                            <User size={32} className="mx-auto mb-2 opacity-40" />
                            <p className="text-sm">No chats found</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default React.memo(ForwardModal);

