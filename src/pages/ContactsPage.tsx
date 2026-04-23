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
import { Virtuoso, VirtuosoHandle } from 'react-virtuoso';
import {
  useMyContacts,
  useFriendRequests,
  useBlockedContacts,
  useSendFriendRequest,
  useAcceptFriend,
  useDeclineFriend,
  useToggleFriendStarred,
} from '@/lib/useContacts';
import ContactDetailModal from '@/components/features/ContactDetailModal';
import ContactRow from '@/components/features/ContactRow';
import { useState, useEffect, useMemo } from 'react';

const ContactsPage = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const virtuosoRef = useRef<VirtuosoHandle>(null);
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
  const { data: blockedContacts = [], isLoading: blockedLoading } = useBlockedContacts();
  const sendFriendRequest = useSendFriendRequest();
  const acceptFriend = useAcceptFriend();
  const declineFriend = useDeclineFriend();
  const toggleFriendStarred = useToggleFriendStarred();

  const pendingRequests: FriendRequest[] = rawRequests.map((r) => ({
    id: r.id,
    from: {
      id: r.from_user.id,
      name: r.from_user.name || '',
      username: r.from_user.username || '',
      avatar: r.from_user.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${r.from_user.id}`,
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



  if (showAddMenu) {
    return (
      <div className="fixed inset-0 z-50 flex flex-col bg-background">
        <div className="flex items-center gap-3 px-4 py-3 border-b border-border">
          <button title="Close Add Menu" onClick={() => setShowAddMenu(false)} className="p-2 rounded-xl bg-secondary text-muted-foreground hover:text-foreground">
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
                data={`BEGIN:VCARD\nVERSION:3.0\nFN:${CURRENT_USER.name}\nNICKNAME:${CURRENT_USER.username.replace('@', '')}\nNOTE:${CURRENT_USER.bio}\nEND:VCARD`}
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

      {selectedContact && (
        <ContactDetailModal
          isOpen={true}
          contact={selectedContact}
          onClose={() => setSelectedContact(null)}
          onToggleFavorite={toggleFavorite}
          selectedMomentUrl={selectedMomentUrl}
          onMomentSelect={setSelectedMomentUrl}
        />
      )}

      <div className="grid grid-cols-2 gap-3">
        <button onClick={() => setShowAddMenu(true)} className="glass rounded-2xl p-3.5 flex items-center gap-3 hover:bg-secondary/60 transition-colors text-left" aria-label="Open add contacts menu - search ID, scan QR, mobile contacts, radar">
          <div className="w-10 h-10 rounded-xl gradient-green flex items-center justify-center flex-shrink-0">
            <UserPlus size={16} className="text-white" />
          </div>
          <div>
            <p className="text-sm font-semibold text-foreground">Add Contacts</p>
            <p className="text-[10px] text-muted-foreground">Find new friends</p>
          </div>
        </button>
        <button onClick={() => setShowQR(true)} className="glass rounded-2xl p-3.5 flex items-center gap-3 hover:bg-secondary/60 transition-colors text-left" aria-label="Show my QR code to share contact info">
          <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center flex-shrink-0">
            <QrCode size={16} className="text-blue-400" />
          </div>
          <div>
            <p className="text-sm font-semibold text-foreground">My QR Code</p>
            <p className="text-[10px] text-muted-foreground">Show your card</p>
          </div>
        </button>
      </div>

      {requestsLoading ? (
        <div className="glass rounded-2xl overflow-hidden">
          <div className="px-4 py-3 border-b border-border/50">
            <Skeleton className="h-8 w-32" />
          </div>
          <div className="divide-y divide-border/50 p-3 space-y-3">
            <Skeleton className="h-16 w-full rounded-xl" />
            <Skeleton className="h-16 w-full rounded-xl" />
          </div>
        </div>
      ) : pendingRequests.length > 0 ? (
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
      ) : (
        <div className="glass rounded-2xl p-8 text-center">
          <Bell size={32} className="text-muted-foreground mx-auto mb-3" />
          <p className="text-sm font-semibold text-foreground mb-1">No new requests</p>
          <p className="text-xs text-muted-foreground">All friend requests will appear here</p>
        </div>
      )}

      {blockedLoading ? (
        <div className="glass rounded-2xl overflow-hidden">
          <div className="px-4 py-3 border-b border-border/50 bg-destructive/5">
            <Skeleton className="h-8 w-24" />
          </div>
          <div className="divide-y divide-border/50 p-3 space-y-3">
            <Skeleton className="h-16 w-full rounded-xl" />
          </div>
        </div>
      ) : blockedContacts.length > 0 ? (
        <div className="glass rounded-2xl overflow-hidden">
          <div className="px-4 py-3 border-b border-border bg-destructive/10">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-destructive" />
              <span className="text-sm font-semibold text-destructive">Blocked ({blockedContacts.length})</span>
            </div>
          </div>
          <div className="divide-y divide-border/30 max-h-60 overflow-y-auto">
            {blockedContacts.map((c) => (
              <ContactRow key={c.id} contact={c} onSelect={setSelectedContact} />
            ))}
          </div>
        </div>
      ) : null}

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
                <button onClick={() => setShowAddFriend(false)} className="flex-1 py-3 rounded-xl bg-secondary text-muted-foreground font-semibold" aria-label="Cancel add contact">
                  Cancel</button>
                <button onClick={handleSendFriendRequest} className="flex-1 py-3 rounded-xl gradient-green text-white font-semibold" aria-label="Send friend request">
                  Send Request</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ContactsPage;


