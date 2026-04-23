import React from 'react';
import { Star, ChevronRight, MapPin } from 'lucide-react';
import { Contact } from '@/types';

interface ContactRowProps {
    contact: Contact & { unreadCount?: number; lastMessage?: string; lastMessageTime?: string };
    onSelect: (c: Contact) => void;
}

const ContactRow: React.FC<ContactRowProps> = ({ contact: c, onSelect }) => (
    <button 
        onClick={() => onSelect(c)} 
        className="w-full flex items-center gap-3 px-4 py-3.5 hover:bg-secondary/40 transition-all text-left group" 
        aria-label={`View ${c.nickname || c.user?.name || 'contact'} details`}
    >
        <div className="relative flex-shrink-0">
            <img
                src={c.user?.avatar || c.avatar || ''}
                alt={c.user?.name || c.name || ''}
                className="w-12 h-12 rounded-2xl object-cover shadow-sm group-hover:shadow-md transition-shadow"
                referrerPolicy="no-referrer"
            />
            {c.user?.isOnline && (
                <div className="absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full bg-green-500 border-2 border-background shadow-sm" />
            )}
        </div>
        <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5">
                <p className="text-sm font-bold text-foreground truncate">{c.nickname || c.user?.name || c.name || ''}</p>
                {c.isFavorite && <Star size={12} className="text-yellow-400 fill-yellow-400 flex-shrink-0" />}
            </div>
            <div className="flex items-center gap-1 mt-0.5 text-muted-foreground">
                <MapPin size={10} className="flex-shrink-0" />
                <p className="text-[11px] truncate">
                    {c.region || 'OuChat user'}
                </p>
            </div>
        </div>
        <div className="flex items-center gap-2">
            {c.unreadCount && c.unreadCount > 0 && (
                <div className="px-1.5 py-0.5 min-w-[18px] h-[18px] rounded-full bg-primary text-[10px] text-white flex items-center justify-center font-bold shadow-sm">
                    {Math.min(c.unreadCount, 99)}
                </div>
            )}
            <ChevronRight size={14} className="text-muted-foreground/50 group-hover:text-foreground transition-colors" />
        </div>
    </button>
);

export default ContactRow;

