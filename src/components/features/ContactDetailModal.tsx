import React from 'react';
import { X, MapPin, Users, Bookmark, MessageCircle, Phone, Video, Star, QrCode, Settings2, Check, ChevronRight, ShieldAlert, UserMinus } from 'lucide-react';
import { toast } from 'sonner';
import { Contact } from '@/types';
import { useToggleFriendStarred, useBlockFriend, useDeleteFriend } from '@/lib/useContacts';
import { formatDate, formatNumber } from '@/lib/utils';

interface ContactDetailModalProps {
    isOpen: boolean;
    contact: Contact | null;
    onClose: () => void;
    onToggleFavorite: (id: string) => void;
    selectedMomentUrl: string | null;
    onMomentSelect: (url: string | null) => void;
}

const ContactDetailModal: React.FC<ContactDetailModalProps> = ({
    isOpen,
    contact,
    onClose,
    onToggleFavorite,
    selectedMomentUrl,
    onMomentSelect,
}) => {
    const toggleFriendStarred = useToggleFriendStarred();
    const blockFriend = useBlockFriend();
    const deleteFriend = useDeleteFriend();

    if (!isOpen || !contact) return null;

    const c = contact;

    const toggleFavorite = () => {
        onToggleFavorite(c.id);
        toggleFriendStarred.mutate(c.id);
    };

    const handleBlock = () => {
        if (confirm(`Are you sure you want to block ${c.user?.name}?`)) {
            blockFriend.mutate(c.id, {
                onSuccess: () => {
                    toast.success('Contact blocked');
                    onClose();
                },
                onError: () => toast.error('Failed to block contact')
            });
        }
    };

    const handleDelete = () => {
        if (confirm(`Are you sure you want to delete ${c.user?.name} from your contacts?`)) {
            deleteFriend.mutate(c.id, {
                onSuccess: () => {
                    toast.success('Contact deleted');
                    onClose();
                },
                onError: () => toast.error('Failed to delete contact')
            });
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex flex-col bg-background/95 backdrop-blur-xl animate-in slide-in-from-right duration-300">
            {selectedMomentUrl && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4 animate-in fade-in duration-200" onClick={() => onMomentSelect(null)}>
                    <div className="glass rounded-3xl w-full max-w-lg overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200" onClick={e => e.stopPropagation()}>
                        <img
                            src={selectedMomentUrl}
                            alt="Moment"
                            className="w-full h-auto object-contain max-h-[80vh]"
                            referrerPolicy="no-referrer"
                        />
                        <div className="p-6 bg-secondary/30">
                            <p className="text-sm font-bold text-foreground">Moment preview</p>
                            <p className="text-xs text-muted-foreground mt-1">Tap anywhere to close</p>
                        </div>
                    </div>
                </div>
            )}
            <div className="relative h-64 flex-shrink-0">
                {c.moments ? (
                    <img
                        src={c.moments}
                        alt="moments"
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                    />
                ) : (
                    <div className="w-full h-full bg-gradient-to-br from-primary/80 via-blue-600/80 to-indigo-900/80" />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-background via-background/20 to-transparent" />
                <button
                    onClick={onClose}
                    title="Close contact details"
                    className="absolute top-6 left-6 w-10 h-10 rounded-xl bg-black/40 backdrop-blur-md flex items-center justify-center text-white hover:bg-black/60 transition-all active:scale-95 shadow-lg"
                    aria-label="Close contact details"
                >
                    <X size={20} />
                </button>
                <div className="absolute bottom-6 left-6 flex items-end gap-4">
                    <div className="relative group">
                        <img
                            src={c.user?.avatar || ''}
                            alt={c.user?.name || ''}
                            className="w-24 h-24 rounded-3xl border-4 border-background object-cover shadow-2xl transition-transform group-hover:scale-105"
                            referrerPolicy="no-referrer"
                        />
                        {c.user?.isOnline && (
                            <div className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-green-500 border-4 border-background shadow-lg" />
                        )}
                    </div>
                    <div className="pb-1">
                        <div className="flex items-center gap-2">
                            <h2 className="text-2xl font-bold text-foreground">{c.nickname || c.user?.name || ''}</h2>
                            {c.isFavorite && <Star size={16} className="text-yellow-400 fill-yellow-400" />}
                        </div>
                        {c.nickname && <p className="text-sm text-muted-foreground font-medium">{c.user?.name}</p>}
                        <p className="text-xs text-primary font-bold mt-0.5">@{c.user?.username}</p>
                    </div>
                </div>
            </div>

            <div className="flex-1 overflow-y-auto custom-scrollbar">
                <div className="px-6 py-6 space-y-6 max-w-2xl mx-auto">
                    {c.user?.bio && (
                        <div className="glass rounded-3xl p-5 border border-border/50">
                            <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest mb-3">About</p>
                            <p className="text-sm text-foreground/90 leading-relaxed font-medium">{c.user.bio}</p>
                        </div>
                    )}

                    <div className="glass rounded-3xl overflow-hidden border border-border/50 divide-y divide-border/50">
                        <div className="flex items-center gap-4 px-5 py-4 hover:bg-secondary/20 transition-colors">
                            <div className="w-8 h-8 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-500">
                                <MapPin size={16} />
                            </div>
                            <div>
                                <p className="text-[10px] font-bold text-muted-foreground uppercase">Region</p>
                                <p className="text-sm font-semibold text-foreground">{c.region || 'Unknown'}</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-4 px-5 py-4 hover:bg-secondary/20 transition-colors">
                            <div className="w-8 h-8 rounded-xl bg-purple-500/10 flex items-center justify-center text-purple-500">
                                <Users size={16} />
                            </div>
                            <div>
                                <p className="text-[10px] font-bold text-muted-foreground uppercase">Popularity</p>
                                <p className="text-sm font-semibold text-foreground">{formatNumber(c.user?.followers || 0)} followers</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-4 px-5 py-4 hover:bg-secondary/20 transition-colors">
                            <div className="w-8 h-8 rounded-xl bg-green-500/10 flex items-center justify-center text-green-500">
                                <Bookmark size={16} />
                            </div>
                            <div>
                                <p className="text-[10px] font-bold text-muted-foreground uppercase">Friendship</p>
                                <p className="text-sm font-semibold text-foreground">Since {c.friendSince ? formatDate(c.friendSince) : 'Unknown'}</p>
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-3 gap-4">
                        <button
                            onClick={() => {
                                window.dispatchEvent(new CustomEvent('switch-tab', { detail: 'chat' }));
                                window.dispatchEvent(new CustomEvent('start-chat-with-user', { detail: { userId: c.user?.id || '', name: c.user?.name || '' } }));
                                onClose();
                            }}
                            className="flex flex-col items-center gap-2 p-4 glass rounded-3xl hover:bg-secondary/60 transition-all active:scale-95 group border border-border/50"
                            aria-label="Message contact"
                        >
                            <div className="w-12 h-12 rounded-2xl bg-primary flex items-center justify-center text-white shadow-lg group-hover:shadow-primary/30 transition-all">
                                <MessageCircle size={20} />
                            </div>
                            <span className="text-xs font-bold text-foreground">Message</span>
                        </button>
                        <button
                            onClick={() => { toast.success(`Calling ${c.user?.name || c.nickname || 'contact'}...`); onClose(); }}
                            className="flex flex-col items-center gap-2 p-4 glass rounded-3xl hover:bg-secondary/60 transition-all active:scale-95 group border border-border/50"
                            aria-label="Call contact"
                        >
                            <div className="w-12 h-12 rounded-2xl bg-blue-500 flex items-center justify-center text-white shadow-lg group-hover:shadow-blue-500/30 transition-all">
                                <Phone size={20} />
                            </div>
                            <span className="text-xs font-bold text-foreground">Call</span>
                        </button>
                        <button
                            onClick={() => { toast.success(`Starting video call with ${c.user?.name || c.nickname || 'contact'}...`); onClose(); }}
                            className="flex flex-col items-center gap-2 p-4 glass rounded-3xl hover:bg-secondary/60 transition-all active:scale-95 group border border-border/50"
                            aria-label="Video call contact"
                        >
                            <div className="w-12 h-12 rounded-2xl bg-purple-500 flex items-center justify-center text-white shadow-lg group-hover:shadow-purple-500/30 transition-all">
                                <Video size={20} />
                            </div>
                            <span className="text-xs font-bold text-foreground">Video</span>
                        </button>
                    </div>

                    <div className="glass rounded-3xl overflow-hidden border border-border/50 divide-y divide-border/50 mb-8">
                        <button
                            onClick={toggleFavorite}
                            className="w-full flex items-center justify-between px-6 py-4 hover:bg-secondary/40 transition-colors group"
                            aria-label="Toggle starred contact"
                        >
                            <div className="flex items-center gap-4">
                                <div className={`w-8 h-8 rounded-xl flex items-center justify-center transition-colors ${c.isFavorite ? 'bg-yellow-400/10 text-yellow-400' : 'bg-secondary text-muted-foreground'}`}>
                                    <Star size={16} className={c.isFavorite ? 'fill-yellow-400' : ''} />
                                </div>
                                <span className="text-sm font-semibold text-foreground">Starred Contact</span>
                            </div>
                            <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all ${c.isFavorite ? 'border-primary bg-primary scale-110' : 'border-border'}`}>
                                {c.isFavorite && <Check size={12} className="text-white font-bold" />}
                            </div>
                        </button>
                        <button
                            onClick={() => c.moments ? onMomentSelect(c.moments) : toast.info('No moments available')}
                            className="w-full flex items-center justify-between px-6 py-4 hover:bg-secondary/40 transition-colors group"
                            aria-label="View moments"
                        >
                            <div className="flex items-center gap-4">
                                <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                                    <QrCode size={16} />
                                </div>
                                <span className="text-sm font-semibold text-foreground">View Moments</span>
                            </div>
                            <ChevronRight size={16} className="text-muted-foreground group-hover:text-foreground transition-colors" />
                        </button>
                        <button
                            onClick={() => { toast.info('Contact settings coming soon!'); onClose(); }}
                            className="w-full flex items-center justify-between px-6 py-4 hover:bg-secondary/40 transition-colors group"
                            aria-label="Contact settings"
                        >
                            <div className="flex items-center gap-4">
                                <div className="w-8 h-8 rounded-xl bg-secondary text-muted-foreground flex items-center justify-center">
                                    <Settings2 size={16} />
                                </div>
                                <span className="text-sm font-semibold text-foreground">Contact Settings</span>
                            </div>
                            <ChevronRight size={16} className="text-muted-foreground group-hover:text-foreground transition-colors" />
                        </button>
                    </div>

                    <div className="glass rounded-3xl overflow-hidden border border-red-500/20 divide-y divide-border/50 mb-8">
                        <button
                            onClick={handleBlock}
                            className="w-full flex items-center justify-between px-6 py-4 hover:bg-red-500/5 transition-colors group"
                            aria-label="Block contact"
                        >
                            <div className="flex items-center gap-4">
                                <div className="w-8 h-8 rounded-xl bg-red-500/10 text-red-500 flex items-center justify-center">
                                    <ShieldAlert size={16} />
                                </div>
                                <span className="text-sm font-semibold text-red-500">Block Contact</span>
                            </div>
                        </button>
                        <button
                            onClick={handleDelete}
                            className="w-full flex items-center justify-between px-6 py-4 hover:bg-red-500/5 transition-colors group"
                            aria-label="Delete contact"
                        >
                            <div className="flex items-center gap-4">
                                <div className="w-8 h-8 rounded-xl bg-red-500/10 text-red-500 flex items-center justify-center">
                                    <UserMinus size={16} />
                                </div>
                                <span className="text-sm font-semibold text-red-500">Delete Contact</span>
                            </div>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ContactDetailModal;

