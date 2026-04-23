import React from 'react';
import { X, MapPin, Users, Bookmark, MessageCircle, Phone, Video, Star, QrCode, Settings2, Check, ChevronRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Contact } from '@/types';
import { useToggleFriendStarred } from '@/lib/useContacts';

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
    const navigate = useNavigate();
    const toggleFriendStarred = useToggleFriendStarred();

    if (!isOpen || !contact) return null;

    const c = contact;

    const toggleFavorite = () => {
        onToggleFavorite(c.id);
        toggleFriendStarred.mutate(c.id);
    };

    return (
        <div className="fixed inset-0 z-50 flex flex-col bg-[hsl(220,30%,7%)]">
            {selectedMomentUrl && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={() => onMomentSelect(null)}>
                    <div className="glass rounded-3xl w-full max-w-lg overflow-hidden" onClick={e => e.stopPropagation()}>
                        <img
                            src={selectedMomentUrl}
                            alt="Moment"
                            className="w-full h-full object-cover max-h-[80vh]"
                            referrerPolicy="no-referrer"
                        />
                        <div className="p-4 text-left">
                            <p className="text-sm font-semibold text-foreground">Moment preview</p>
                            <p className="text-xs text-muted-foreground mt-1">Tap anywhere to close</p>
                        </div>
                    </div>
                </div>
            )}
            <div className="relative h-56 flex-shrink-0">
                {c.moments ? (
                    <img
                        src={c.moments}
                        alt="moments"
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                    />
                ) : (
                    <div className="w-full h-full bg-gradient-to-br from-green-900/80 via-blue-900/80 to-slate-900/80" />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-[hsl(220,30%,7%)] to-transparent" />
                <button
                    onClick={onClose}
                    title="Close contact details"
                    className="absolute top-4 left-4 w-10 h-10 rounded-full bg-black/40 backdrop-blur-sm flex items-center justify-center text-white"
                    aria-label="Close contact details"
                >
                    <X size={18} />
                </button>
                <div className="absolute bottom-4 left-4 flex items-end gap-3">
                    <div className="relative">
                        <img
                            src={c.user?.avatar || ''}
                            alt={c.user?.name || ''}
                            className="w-20 h-20 rounded-2xl border-3 border-background object-cover shadow-xl"
                            referrerPolicy="no-referrer"
                        />
                        {c.user?.isOnline && (
                            <div className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-green-500 border-2 border-background" />
                        )}
                    </div>
                    <div className="pb-1">
                        <h2 className="text-xl font-bold text-white">{c.nickname || c.user?.name || ''}</h2>
                        {c.nickname && <p className="text-xs text-white/60">{c.user?.name}</p>}
                        <p className="text-xs text-white/60">{c.user?.username}</p>
                    </div>
                </div>
            </div>

            <div className="flex-1 overflow-y-auto">
                <div className="px-4 py-4 space-y-4">
                    {c.user?.bio && (
                        <div className="glass rounded-2xl p-4">
                            <p className="text-sm text-foreground/80 leading-relaxed">{c.user.bio}</p>
                        </div>
                    )}

                    <div className="glass rounded-2xl divide-y divide-border/50">
                        <div className="flex items-center gap-3 px-4 py-3">
                            <MapPin size={15} className="text-muted-foreground flex-shrink-0" />
                            <span className="text-sm text-foreground">{c.region || 'Unknown'}</span>
                        </div>
                        <div className="flex items-center gap-3 px-4 py-3">
                            <Users size={15} className="text-muted-foreground flex-shrink-0" />
                            <span className="text-sm text-foreground">{(c.user?.followers || 0).toLocaleString()} followers</span>
                        </div>
                        <div className="flex items-center gap-3 px-4 py-3">
                            <Bookmark size={15} className="text-muted-foreground flex-shrink-0" />
                            <span className="text-sm text-foreground">Friends since {c.friendSince ? new Date(c.friendSince).toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) : 'Unknown'}</span>
                        </div>
                    </div>

                    <div className="grid grid-cols-3 gap-3">
                        <button
                            onClick={() => navigate('/chat', { state: { userId: c.user?.id || '', name: c.user?.name || '' } })}
                            className="flex flex-col items-center gap-2 p-4 glass rounded-2xl hover:bg-secondary/60 transition-colors"
                            aria-label="Message contact"
                        >
                            <div className="w-11 h-11 rounded-2xl gradient-green flex items-center justify-center">
                                <MessageCircle size={18} className="text-white" />
                            </div>
                            <span className="text-xs font-medium text-foreground">Message</span>
                        </button>
                        <button
                            onClick={() => { toast.success(`Calling ${c.user?.name || c.nickname || 'contact'}...`); onClose(); }}
                            className="flex flex-col items-center gap-2 p-4 glass rounded-2xl hover:bg-secondary/60 transition-colors"
                            aria-label="Call contact"
                        >
                            <div className="w-11 h-11 rounded-2xl bg-blue-500/20 border border-blue-500/30 flex items-center justify-center">
                                <Phone size={18} className="text-blue-400" />
                            </div>
                            <span className="text-xs font-medium text-foreground">Call</span>
                        </button>
                        <button
                            onClick={() => { toast.success(`Starting video call with ${c.user?.name || c.nickname || 'contact'}...`); onClose(); }}
                            className="flex flex-col items-center gap-2 p-4 glass rounded-2xl hover:bg-secondary/60 transition-colors"
                            aria-label="Video call contact"
                        >
                            <div className="w-11 h-11 rounded-2xl bg-purple-500/20 border border-purple-500/30 flex items-center justify-center">
                                <Video size={18} className="text-purple-400" />
                            </div>
                            <span className="text-xs font-medium text-foreground">Video</span>
                        </button>
                    </div>

                    <div className="glass rounded-2xl divide-y divide-border/50">
                        <button
                            onClick={toggleFavorite}
                            className="w-full flex items-center justify-between px-4 py-3.5 hover:bg-secondary/40 transition-colors"
                            aria-label="Toggle starred contact"
                        >
                            <div className="flex items-center gap-3">
                                <Star size={15} className={c.isFavorite ? 'text-yellow-400 fill-yellow-400' : 'text-muted-foreground'} />
                                <span className="text-sm text-foreground">Starred Contact</span>
                            </div>
                            <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors ${c.isFavorite ? 'border-green-500 bg-green-500' : 'border-border'}`}>
                                {c.isFavorite && <Check size={11} className="text-white" />}
                            </div>
                        </button>
                        <button
                            onClick={() => c.moments ? onMomentSelect(c.moments) : toast.info('No moments available')}
                            className="w-full flex items-center justify-between px-4 py-3.5 hover:bg-secondary/40 transition-colors"
                            aria-label="View moments"
                        >
                            <div className="flex items-center gap-3">
                                <QrCode size={15} className="text-muted-foreground" />
                                <span className="text-sm text-foreground">View Moments</span>
                            </div>
                            <ChevronRight size={14} className="text-muted-foreground" />
                        </button>
                        <button
                            onClick={() => { toast.info('Contact settings coming soon!'); onClose(); }}
                            className="w-full flex items-center justify-between px-4 py-3.5 hover:bg-secondary/40 transition-colors"
                            aria-label="Contact settings"
                        >
                            <div className="flex items-center gap-3">
                                <Settings2 size={15} className="text-muted-foreground" />
                                <span className="text-sm text-foreground">Contact Settings</span>
                            </div>
                            <ChevronRight size={14} className="text-muted-foreground" />
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ContactDetailModal;

