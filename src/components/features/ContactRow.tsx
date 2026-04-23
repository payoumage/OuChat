import React from 'react';
import { Star, ChevronRight } from 'lucide-react';
import { Contact } from '@/types';

interface ContactRowProps {
    contact: Contact & { unreadCount?: number; lastMessage?: string; lastMessageTime?: string };
    onSelect: (c: Contact) => void;
}

const ContactRow: React.FC<ContactRowProps> = ({ contact: c, onSelect }) => (
    <button onClick={() => onSelect(c)} className="w-full flex items-center gap-3 px-4 py-3.5 hover:bg-secondary/40 transition-colors text-left" aria-label={`View ${c.nickname || c.user?.name || 'contact'} details`}>
        <div className="relative flex-shrink-0">
            <img
                src={c.user?.avatar || c.avatar || ''}
                alt={c.user?.name || c.name || ''}
                className="w-11 h-11 rounded-full object-cover"
                referrerPolicy="no-referrer"
            />
            {c.user?.isOnline && <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-green-500 border-2 border-background" />}
        </div>
        <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-foreground truncate">{c.nickname || c.user?.name || c.name || ''}</p>
            <p className="text-[11px] text-muted-foreground truncate">
                {c.unreadCount && c.unreadCount > 0 ? `${c.lastMessage?.substring(0, 20)}...` : c.region || 'OuChat user'}
            </p>
            {c.unreadCount && c.unreadCount > 0 && (
                <div className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-destructive text-xs text-white flex items-center justify-center font-bold">
                    {Math.min(c.unreadCount, 99)}
                </div>
            )}
        </div>
        {c.isFavorite && <Star size={12} className="text-yellow-400 fill-yellow-400 flex-shrink-0" />}
        <ChevronRight size={14} className="text-muted-foreground flex-shrink-0" />
    </button>
);

export default ContactRow;

