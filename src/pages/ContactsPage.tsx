import { useState, useEffect, useMemo } from 'react';
import { CURRENT_USER } from '@/constants/mockData';
import { Contact, FriendRequest } from '@/types';
import {
  Search, Star, UserPlus, QrCode, Users, ChevronRight,
  Check, X, Phone, Video, MessageCircle, Bell,
  Bookmark, MapPin, Settings2, ArrowLeft, Users2, Globe, Radar
} from 'lucide-react';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabaseClient';
import QRCodeGenerator from '@/components/ui/qr-code-generator';
import QRCodeScanner from '@/components/ui/qr-code-scanner';
import { Skeleton } from '@/components/ui/skeleton';
import {
  useMyContacts,
  useFriendRequests,
  useSendFriendRequest,
  useAcceptFriend,
  useDeclineFriend,
  useToggleFriendStarred,
} from '@/lib/useContacts';
import type { FriendRow, ProfileRow } from '@/types/supabase-updated';

const ContactsPage = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);
  const [showQR, setShowQR] = useState(false);
  const [showQRScanner, setShowQRScanner] = useState(false);
  const [showAddFriend, setShowAddFriend] = useState(false);
  const [showAddMenu, setShowAddMenu] = useState(false);
  const [newFriendId, setNewFriendId] = useState('');
  const [addMenuMode, setAddMenuMode] = useState<'search' | 'scan' | 'mobile' | 'radar' | 'invite' | 'connectpay' | 'group' | 'qr'>('search');
  const [selectedMomentUrl, setSelectedMomentUrl] = useState<string | null>(null);

  // Real-time subscription
  useEffect(() => {
    const channel = supabase
      .channel('friends-changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'friends' },
        () => {
          queryClient.invalidateQueries({ queryKey: ['friends'] });
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'profiles' },
        () => {
          queryClient.invalidateQueries({ queryKey: ['friends'] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient]);

  const { data: contacts = [], isLoading: contactsLoading } = useMyContacts();
  const { data: rawRequests = [], isLoading: requestsLoading } = useFriendRequests();
  const sendFriendRequest = useSendFriendRequest();
  const acceptFriend = useAcceptFriend();
  const declineFriend = useDeclineFriend();
  const toggleFriendStarred = useToggleFriendStarred();

  const pendingRequests: FriendRequest[] = (rawRequests as (FriendRow & { from_user: ProfileRow })[]).map((r) => ({
    id: r.id,
    from: {
      id: r.from_user.id,
      name: r.from_user.name || '',
      username: r.from_user.username || '',
      avatar: r.from_user.avatar_url || 'https://source.boringavatars.com/beam/120/u1',
      bio: r.from_user.bio || '',
      followers: r.from_user.followers || 0,
      following: r.from_user.following || 0,
      isOnline: r.from_user.is_online || false,
      joinedAt: r.from_user.joined_at || '',
    },
    message: 'Let’s connect on OuChat!',
    createdAt: r.created_at,
    status: r.status as 'pending',
  }));

  const handleAccept = (id: string) => {
    acceptFriend.mutate(id, {
      onSuccess: () => toast.success('Friend request accepted!'),
    });
  };

  const handleDecline = (id: string) => {
    declineFriend.mutate(id, {
      onSuccess: () => toast.info('Request declined'),
    });
  };

  const handleSendFriendRequest = () => {
    if (!newFriendId.trim()) {
      toast.error('Enter an OuChat ID first');
      return;
    }
    sendFriendRequest.mutate(newFriendId, {
      onSuccess: () => {
        toast.success('Friend request sent!');
        setShowAddFriend(false);
        setNewFriendId('');
      },
      onError: (err: { message?: string }) => toast.error(err.message || 'Failed to send request'),
    });
  };

  const toggleFavorite = (id: string) => {
    toggleFriendStarred.mutate(id);
  };

  const filtered = useMemo(() => contacts.filter(c =>
    c.user.name.toLowerCase().includes(search.toLowerCase()) ||
    (c.nickname || '').toLowerCase().includes(search.toLowerCase()) ||
    c.user.username.toLowerCase().includes(search.toLowerCase())
  ), [contacts, search]);

  const favorites = filtered.filter(c => c.isFavorite);
  const others = filtered.filter(c => !c.isFavorite);

  // Group by first letter
  const grouped: Record<string, Contact[]> = {};
  others.forEach(c => {
    const letter = (c.nickname || c.user.name)[0].toUpperCase();
    if (!grouped[letter]) grouped[letter] = [];
    grouped[letter].push(c);
  });
  const sortedLetters = Object.keys(grouped).sort();

  // Contact Detail Modal
  if (selectedContact) {
    const c = selectedContact;
    return (
      <div className="fixed inset-0 z-50 flex flex-col" style={{ background: 'hsl(220, 30%, 7%)' }}>
        {selectedMomentUrl && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={() => setSelectedMomentUrl(null)}>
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
            <div className="w-full h-full" style={{ background: 'linear-gradient(135deg, hsl(142,60%,15%), hsl(200,60%,15%))' }} />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[hsl(220,30%,7%)] to-transparent" />
          <button
            onClick={() => setSelectedContact(null)}
            title="Close"
            className="absolute top-4 left-4 w-10 h-10 rounded-full bg-black/40 backdrop-blur-sm flex items-center justify-center text-white"
          >
            <X size={18} />
          </button>
          <div className="absolute bottom-4 left-4 flex items-end gap-3">
            <div className="relative">
              <img 
                src={c.user.avatar} 
                alt={c.user.name} 
                className="w-20 h-20 rounded-2xl border-3 border-background object-cover shadow-xl" 
                referrerPolicy="no-referrer"
              />
              {c.user.isOnline && (
                <div className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-green-500 border-2 border-background" />
              )}
            </div>
            <div className="pb-1">
              <h2 className="text-xl font-bold text-white">{c.nickname || c.user.name}</h2>
              {c.nickname && <p className="text-xs text-white/60">{c.user.name}</p>}
              <p className="text-xs text-white/60">{c.user.username}</p>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          <div className="px-4 py-4 space-y-4">
            {c.user.bio && (
              <div className="glass rounded-2xl p-4">
                <p className="text-sm text-foreground/80 leading-relaxed">{c.user.bio}</p>
              </div>
            )}

            <div className="glass rounded-2xl divide-y divide-border/50">
              <div className="flex items-center gap-3 px-4 py-3">
                <MapPin size={15} className="text-muted-foreground flex-shrink-0" />
                <span className="text-sm text-foreground">{c.region}</span>
              </div>
              <div className="flex items-center gap-3 px-4 py-3">
                <Users size={15} className="text-muted-foreground flex-shrink-0" />
                <span className="text-sm text-foreground">{c.user.followers.toLocaleString()} followers</span>
              </div>
              <div className="flex items-center gap-3 px-4 py-3">
                <Bookmark size={15} className="text-muted-foreground flex-shrink-0" />
                <span className="text-sm text-foreground">Friends since {new Date(c.friendSince).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <button
                onClick={() => navigate('/chat', { state: { userId: c.user.id, name: c.user.name } })}
                className="flex flex-col items-center gap-2 p-4 glass rounded-2xl hover:bg-secondary/60 transition-colors"
              >
                <div className="w-11 h-11 rounded-2xl gradient-green flex items-center justify-center">
                  <MessageCircle size={18} className="text-white" />
                </div>
                <span className="text-xs font-medium text-foreground">Message</span>
              </button>
              <button
                onClick={() => toast.success(`Calling ${c.user.name}...`)}
                className="flex flex-col items-center gap-2 p-4 glass rounded-2xl hover:bg-secondary/60 transition-colors"
              >
                <div className="w-11 h-11 rounded-2xl bg-blue-500/20 border border-blue-500/30 flex items-center justify-center">
                  <Phone size={18} className="text-blue-400" />
                </div>
                <span className="text-xs font-medium text-foreground">Call</span>
              </button>
              <button
                onClick={() => toast.success(`Starting video call with ${c.user.name}...`)}
                className="flex flex-col items-center gap-2 p-4 glass rounded-2xl hover:bg-secondary/60 transition-colors"
              >
                <div className="w-11 h-11 rounded-2xl bg-purple-500/20 border border-purple-500/30 flex items-center justify-center">
                  <Video size={18} className="text-purple-400" />
                </div>
                <span className="text-xs font-medium text-foreground">Video</span>
              </button>
            </div>

            <div className="glass rounded-2xl divide-y divide-border/50">
              <button
                onClick={() => toggleFavorite(c.id)}
                className="w-full flex items-center justify-between px-4 py-3.5 hover:bg-secondary/40 transition-colors"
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
                onClick={() => c.moments ? setSelectedMomentUrl(c.moments) : toast.info('No moments available')}
                className="w-full flex items-center justify-between px-4 py-3.5 hover:bg-secondary/40 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <QrCode size={15} className="text-muted-foreground" />
                  <span className="text-sm text-foreground">View Moments</span>
                </div>
                <ChevronRight size={14} className="text-muted-foreground" />
              </button>
              <button
                onClick={() => toast.info('Contact settings available soon')}
                className="w-full flex items-center justify-between px-4 py-3.5 hover:bg-secondary/40 transition-colors"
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
  }

  if (showAddMenu) {
    return (
      <div className="fixed inset-0 z-50 flex flex-col bg-background">
        <div className="flex items-center gap-3 px-4 py-3 border-b border-border">
          <button onClick={() => setShowAddMenu(false)} className="p-2 rounded-xl bg-secondary text-muted-foreground hover:text-foreground">
            <ArrowLeft size={16} />
          </button>
          <h2 className="text-sm font-bold text-foreground">Add Contacts</h2>
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          <div className="glass rounded-2xl overflow-hidden divide-y divide-border/50">
            <button onClick={() => { setAddMenuMode('search'); setShowAddFriend(true); }} className="w-full flex items-center gap-4 px-4 py-4 hover:bg-secondary/40">
              <div className="w-11 h-11 rounded-2xl bg-blue-500/10 flex items-center justify-center">
                <Search size={20} className="text-blue-400" />
              </div>
              <div className="text-left">
                <p className="text-sm font-semibold">Search by ID</p>
                <p className="text-xs text-muted-foreground">Add via OuChat ID or username</p>
              </div>
            </button>
            <button onClick={() => setShowQRScanner(true)} className="w-full flex items-center gap-4 px-4 py-4 hover:bg-secondary/40">
              <div className="w-11 h-11 rounded-2xl bg-green-500/10 flex items-center justify-center">
                <QrCode size={20} className="text-green-400" />
              </div>
              <div className="text-left">
                <p className="text-sm font-semibold">Scan QR Code</p>
                <p className="text-xs text-muted-foreground">Scan their contact card</p>
              </div>
            </button>
            <button onClick={() => setAddMenuMode('mobile')} className="w-full flex items-center gap-4 px-4 py-4 hover:bg-secondary/40">
              <div className="w-11 h-11 rounded-2xl bg-purple-500/10 flex items-center justify-center">
                <Phone size={20} className="text-purple-400" />
              </div>
              <div className="text-left">
                <p className="text-sm font-semibold">Mobile Contacts</p>
                <p className="text-xs text-muted-foreground">Sync your phone contacts</p>
              </div>
            </button>
          </div>

          <div className="glass rounded-2xl overflow-hidden divide-y divide-border/50">
            <button className="w-full flex items-center gap-4 px-4 py-4 hover:bg-secondary/40">
              <div className="w-11 h-11 rounded-2xl bg-orange-500/10 flex items-center justify-center">
                <Radar size={20} className="text-orange-400" />
              </div>
              <div className="text-left">
                <p className="text-sm font-semibold">Radar Add</p>
                <p className="text-xs text-muted-foreground">Find people nearby</p>
              </div>
            </button>
            <button className="w-full flex items-center gap-4 px-4 py-4 hover:bg-secondary/40">
              <div className="w-11 h-11 rounded-2xl bg-pink-500/10 flex items-center justify-center">
                <Users2 size={20} className="text-pink-400" />
              </div>
              <div className="text-left">
                <p className="text-sm font-semibold">Join Group</p>
                <p className="text-xs text-muted-foreground">Add people via group</p>
              </div>
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (showQR) {
    return (
      <div className="fixed inset-0 z-50 flex flex-col bg-[hsl(220,30%,7%)]">
        <div className="flex items-center justify-between p-4">
          <button onClick={() => setShowQR(false)} className="p-2 rounded-xl bg-white/10 text-white">
            <ArrowLeft size={20} />
          </button>
          <h2 className="text-white font-bold">My QR Code</h2>
          <button onClick={() => toast.success('Link copied!')} className="p-2 rounded-xl bg-white/10 text-white">
            <Globe size={20} />
          </button>
        </div>
        <div className="flex-1 flex flex-col items-center justify-center px-8 text-center space-y-8">
          <div className="glass-light p-8 rounded-[40px] space-y-6 w-full max-w-xs border border-white/20">
            <img 
              src={CURRENT_USER.avatar} 
              alt={CURRENT_USER.name} 
              className="w-20 h-20 rounded-2xl mx-auto border-2 border-white/20 shadow-xl" 
              referrerPolicy="no-referrer"
            />
            <div className="space-y-1">
              <h2 className="font-bold text-white text-lg">{CURRENT_USER.name}</h2>
              <p className="text-xs text-white/60">{CURRENT_USER.username}</p>
            </div>
            <div className="bg-white rounded-3xl p-5 mx-auto w-52 h-52 flex items-center justify-center shadow-inner">
              <QRCodeGenerator
                data={`BEGIN:VCARD\nVERSION:3.0\nFN:${CURRENT_USER.name}\nNICKNAME:${CURRENT_USER.username.replace('@','')}\nNOTE:${CURRENT_USER.bio}\nEND:VCARD`}
                size={180}
              />
            </div>
            <p className="text-[11px] text-white/50 leading-relaxed px-4">Scan this code to add me as a contact on OuChat</p>
          </div>
          <button onClick={() => toast.success('Saved to gallery!')} className="w-full max-w-xs py-4 rounded-2xl bg-white text-black font-bold text-sm shadow-lg active:scale-95 transition-transform">
            Save Image
          </button>
        </div>
      </div>
    );
  }

  if (showQRScanner) {
    return (
      <div className="fixed inset-0 z-50 flex flex-col bg-black">
        <div className="flex items-center justify-between p-4 border-b border-white/10">
          <button onClick={() => setShowQRScanner(false)} className="text-white p-2">
            <ArrowLeft size={24} />
          </button>
          <h2 className="text-white font-bold">Scan QR Code</h2>
          <div className="w-10" />
        </div>
        <div className="flex-1 flex items-center justify-center">
          <QRCodeScanner
            onScan={(result) => {
              setShowQRScanner(false);
              const data = result.text;
              if (data.includes('BEGIN:VCARD')) {
                const username = data.match(/NICKNAME:(.*)/)?.[1];
                if (username) {
                  setNewFriendId(username);
                  setShowAddFriend(true);
                } else {
                  toast.error('Invalid QR code');
                }
              } else {
                setNewFriendId(data);
                setShowAddFriend(true);
              }
            }}
            onClose={() => setShowQRScanner(false)}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 p-4 pb-20">
      <div className="relative">
        <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <input
          type="text"
          placeholder="Search contacts..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="w-full bg-secondary border border-border rounded-2xl pl-10 pr-4 py-3 text-sm text-foreground placeholder-muted-foreground outline-none focus:border-primary/50 transition-colors"
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <button onClick={() => setShowAddMenu(true)} className="glass rounded-2xl p-3.5 flex items-center gap-3 hover:bg-secondary/60 transition-colors text-left">
          <div className="w-10 h-10 rounded-xl gradient-green flex items-center justify-center flex-shrink-0">
            <UserPlus size={16} className="text-white" />
          </div>
          <div>
            <p className="text-sm font-semibold text-foreground">Add Contacts</p>
            <p className="text-[10px] text-muted-foreground">Find new friends</p>
          </div>
        </button>
        <button onClick={() => setShowQR(true)} className="glass rounded-2xl p-3.5 flex items-center gap-3 hover:bg-secondary/60 transition-colors text-left">
          <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center flex-shrink-0">
            <QrCode size={16} className="text-blue-400" />
          </div>
          <div>
            <p className="text-sm font-semibold text-foreground">My QR Code</p>
            <p className="text-[10px] text-muted-foreground">Show your card</p>
          </div>
        </button>
      </div>

      {pendingRequests.length > 0 && (
        <div className="glass rounded-2xl overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-border">
            <div className="flex items-center gap-2">
              <Bell size={14} className="text-brand-green" />
              <span className="text-sm font-semibold text-foreground">New Requests</span>
              <span className="w-5 h-5 rounded-full gradient-green text-[10px] font-bold text-white flex items-center justify-center">{pendingRequests.length}</span>
            </div>
          </div>
          <div className="divide-y divide-border/50">
            {pendingRequests.map((req) => (
              <div key={req.id} className="px-4 py-3 space-y-2">
                <div className="flex items-start gap-3">
                  <img 
                    src={req.from.avatar} 
                    alt={req.from.name} 
                    className="w-11 h-11 rounded-full object-cover" 
                    referrerPolicy="no-referrer"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-foreground">{req.from.name}</p>
                    <p className="text-xs text-muted-foreground">@{req.from.username}</p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => handleDecline(req.id)} className="flex-1 py-2 rounded-xl bg-secondary text-muted-foreground text-xs font-semibold border border-border">Decline</button>
                  <button onClick={() => handleAccept(req.id)} className="flex-1 py-2 rounded-xl gradient-green text-white text-xs font-semibold">Accept</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {contactsLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-40 w-full rounded-2xl" />
          <Skeleton className="h-40 w-full rounded-2xl" />
        </div>
      ) : (
        <>
          {favorites.length > 0 && (
            <div className="glass rounded-2xl overflow-hidden">
              <div className="px-4 py-2.5 border-b border-border/50 flex items-center gap-2">
                <Star size={12} className="text-yellow-400 fill-yellow-400" />
                <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Starred</p>
              </div>
              <div className="divide-y divide-border/30">
                {favorites.map(c => (
                  <ContactRow key={c.id} contact={c} onSelect={setSelectedContact} />
                ))}
              </div>
            </div>
          )}

          {sortedLetters.map(letter => (
            <div key={letter} className="glass rounded-2xl overflow-hidden">
              <div className="px-4 py-2 border-b border-border/50">
                <p className="text-[11px] font-bold text-muted-foreground">{letter}</p>
              </div>
              <div className="divide-y divide-border/30">
                {grouped[letter].map(c => (
                  <ContactRow key={c.id} contact={c} onSelect={setSelectedContact} />
                ))}
              </div>
            </div>
          ))}

          {filtered.length === 0 && (
            <div className="py-12 text-center glass rounded-2xl">
              <Users size={36} className="text-muted-foreground mx-auto mb-3" />
              <p className="font-semibold text-foreground">No contacts found</p>
            </div>
          )}
        </>
      )}

      {showAddFriend && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-4" onClick={() => setShowAddFriend(false)}>
          <div className="glass rounded-3xl w-full max-w-sm p-6" onClick={e => e.stopPropagation()}>
            <h3 className="text-lg font-bold text-foreground mb-4">Add Contact</h3>
            <div className="space-y-4">
              <input
                type="text"
                placeholder="Enter OuChat ID..."
                value={newFriendId}
                onChange={e => setNewFriendId(e.target.value)}
                className="w-full bg-secondary border border-border rounded-xl px-4 py-3 text-sm"
              />
              <div className="flex gap-2">
                <button onClick={() => setShowAddFriend(false)} className="flex-1 py-3 rounded-xl bg-secondary text-muted-foreground font-semibold">Cancel</button>
                <button onClick={handleSendFriendRequest} className="flex-1 py-3 rounded-xl gradient-green text-white font-semibold">Send Request</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const ContactRow = ({ contact: c, onSelect }: { contact: Contact; onSelect: (c: Contact) => void }) => (
  <button onClick={() => onSelect(c)} className="w-full flex items-center gap-3 px-4 py-3.5 hover:bg-secondary/40 transition-colors text-left">
    <div className="relative flex-shrink-0">
      <img 
        src={c.user.avatar} 
        alt={c.user.name} 
        className="w-11 h-11 rounded-full object-cover" 
        referrerPolicy="no-referrer"
      />
      {c.user.isOnline && <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-green-500 border-2 border-background" />}
    </div>
    <div className="flex-1 min-w-0">
      <p className="text-sm font-semibold text-foreground truncate">{c.nickname || c.user.name}</p>
      <p className="text-[11px] text-muted-foreground truncate">{c.region || 'OuChat user'}</p>
    </div>
    {c.isFavorite && <Star size={12} className="text-yellow-400 fill-yellow-400 flex-shrink-0" />}
    <ChevronRight size={14} className="text-muted-foreground flex-shrink-0" />
  </button>
);

export default ContactsPage;
