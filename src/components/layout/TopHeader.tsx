import { TabView } from '@/types';
import { Bell, Search, X, Plus, MessageCircle, QrCode, Send, UserPlus } from 'lucide-react';
import { CURRENT_USER, WALLET_BALANCES } from '@/constants/mockData';
import { useState } from 'react';
import { toast } from 'sonner';
import SearchResults from '@/components/features/SearchResults';
import QRCodeScanner from '@/components/ui/qr-code-scanner';
import PaymentTransferModal from '@/components/features/PaymentTransferModal';

interface TopHeaderProps {
  activeTab: TabView;
  onTabChange: (tab: TabView) => void;
}

const pageMeta: Record<TabView, { title: string; subtitle: string }> = {
  feed:     { title: 'OuChat', subtitle: 'Global Platform' },
  chat:     { title: 'Chats', subtitle: 'Your conversations' },
  contacts: { title: 'Contacts', subtitle: 'Friends & connections' },
  groups:   { title: 'Groups', subtitle: 'Communities & discussions' },
  profile:  { title: 'Me', subtitle: 'Your account' },
  discover: { title: 'Discover', subtitle: 'Find communities & events' },
};

const APP_LOGO_SRC = '/logo.jpg';

const TopHeader = ({ activeTab, onTabChange }: TopHeaderProps) => {
  const [notifOpen, setNotifOpen] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [showQuickActions, setShowQuickActions] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const meta = pageMeta[activeTab] || { title: 'OuChat', subtitle: 'Global Platform' };
  const [showQRScanner, setShowQRScanner] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);

  const totalUSD = WALLET_BALANCES.reduce((acc, b) => {
    if (b.currency === 'USD') return acc + b.amount;
    if (b.currency === 'BDT') return acc + b.amount / 110.5;
    if (b.currency === 'CNY') return acc + b.amount / 7.24;
    return acc;
  }, 0);

  const notifications = [
    { id: 'n1', icon: '💸', msg: 'Li Wei sent you ৳5,000', time: '2m ago', unread: true },
    { id: 'n2', icon: '❤️', msg: 'Sarah liked your post', time: '10m ago', unread: true },
    { id: 'n3', icon: '👥', msg: 'Tanvir joined Global Traders', time: '1h ago', unread: false },
    { id: 'n4', icon: '🔄', msg: 'Exchange completed: USD → BDT', time: '2h ago', unread: false },
  ];
  const unreadCount = notifications.filter(n => n.unread).length;

  return (
    <header
      className="sticky top-0 z-40 border-b border-border"
      style={{ background: 'hsla(220, 30%, 6%, 0.97)', backdropFilter: 'blur(24px)' }}
    >
      <div className="flex items-center justify-between px-4 py-3 gap-3">
        {/* Left: Logo + Page Title */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={() => onTabChange('feed')}
            className="flex-shrink-0 w-9 h-9 rounded-xl overflow-hidden border border-border/60"
            style={{ background: 'linear-gradient(135deg, #22c55e20, #ef444420, #0ea5e920)' }}
          >
            <img
              src={APP_LOGO_SRC}
              alt="OuChat logo"
              className="w-full h-full object-cover rounded-full"
              referrerPolicy="no-referrer"
            />
          </button>
          <div className="min-w-0">
            <h1 className="font-bold text-base text-foreground leading-none truncate">
              {activeTab === 'feed' ? (
                <>Ou<span className="text-brand-green">Chat</span></>
              ) : (
                meta.title
              )}
            </h1>
            <p className="text-[11px] text-muted-foreground leading-none mt-0.5">{meta.subtitle}</p>
          </div>
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-1.5 flex-shrink-0">
          {/* Search */}
          <button
            onClick={() => setShowSearch(true)}
            className="p-2.5 rounded-xl text-muted-foreground hover:text-foreground hover:bg-secondary transition-all min-w-[44px] min-h-[44px] flex items-center justify-center"
          >
            <Search size={18} />
          </button>

          {/* Notifications */}
          <div className="relative">
            <button
              onClick={() => setNotifOpen(o => !o)}
              className="relative p-2.5 rounded-xl text-muted-foreground hover:text-foreground hover:bg-secondary transition-all min-w-[44px] min-h-[44px] flex items-center justify-center"
            >
              <Bell size={18} />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full gradient-green text-[9px] font-bold text-white flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </button>

            {/* Notification dropdown */}
            {notifOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setNotifOpen(false)} />
                <div
                  className="absolute right-0 top-full mt-2 w-80 rounded-2xl border border-border shadow-2xl z-50 overflow-hidden"
                  style={{ background: 'hsl(220, 30%, 9%)' }}
                >
                  <div className="flex items-center justify-between px-4 py-3 border-b border-border">
                    <h3 className="font-semibold text-sm text-foreground">Notifications</h3>
                    <button
                      onClick={() => toast.success('All marked as read')}
                      className="text-xs text-brand-green hover:opacity-80"
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="divide-y divide-border">
                    {notifications.map(n => (
                      <div
                        key={n.id}
                        className={`flex items-start gap-3 px-4 py-3 hover:bg-secondary/40 transition-colors cursor-pointer ${n.unread ? 'bg-green-500/5' : ''}`}
                      >
                        <span className="text-xl flex-shrink-0 mt-0.5">{n.icon}</span>
                        <div className="flex-1 min-w-0">
                          <p className={`text-sm leading-snug ${n.unread ? 'text-foreground font-medium' : 'text-muted-foreground'}`}>
                            {n.msg}
                          </p>
                          <p className="text-xs text-muted-foreground mt-0.5">{n.time}</p>
                        </div>
                        {n.unread && <div className="w-2 h-2 rounded-full bg-brand-green flex-shrink-0 mt-1.5" />}
                      </div>
                    ))}
                  </div>
                  <div className="px-4 py-3 border-t border-border text-center">
                    <button className="text-xs text-brand-green hover:opacity-80">View all notifications</button>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Avatar */}
          <button
            onClick={() => onTabChange('profile')}
            className="relative ml-1"
            title="Profile"
          >
            <img
              src={CURRENT_USER.avatar}
              alt={CURRENT_USER.name}
              className="w-9 h-9 rounded-full object-cover border-2 border-border hover:border-brand-green transition-colors"
              referrerPolicy="no-referrer"
            />
            <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-green-500 border-2 border-background" />
          </button>
          {/* Quick actions dropdown */}
          <div className="relative">
            <button
              onClick={() => setShowQuickActions(!showQuickActions)}
              title="Quick actions"
              aria-label="Quick actions"
              className="ml-2 p-2.5 w-10 h-10 rounded-full bg-green-100 hover:bg-green-200 flex items-center justify-center transition-all group"
            >
              <Plus size={18} className="text-brand-green group-hover:scale-110 transition-transform" />
            </button>
            {showQuickActions && (
              <div className="absolute right-0 top-full mt-2 w-64 bg-secondary border border-border rounded-2xl shadow-2xl z-50 overflow-hidden">
                <div className="p-4 border-b border-border/50">
                  <h3 className="font-semibold text-sm text-foreground">Quick Actions</h3>
                  <p className="text-xs text-muted-foreground">Essential tools at your fingertips</p>
                </div>
                <div className="grid grid-cols-2 gap-2 p-2">
                  <button
                    onClick={() => {
                      setShowQuickActions(false);
                      onTabChange('chat');
                      window.dispatchEvent(new CustomEvent('open-new-chat'));
                    }}
                    className="group flex flex-col items-center gap-2 p-3 rounded-xl hover:bg-secondary/50 transition-colors"
                  >
                    <div className="w-10 h-10 rounded-xl bg-blue-500/20 border border-blue-500/30 flex items-center justify-center group-hover:bg-blue-500/40">
                      <MessageCircle size={16} className="text-blue-400" />
                    </div>
                    <span className="text-xs font-medium text-foreground text-center">New Chat</span>
                  </button>
                  <button
                    onClick={() => {
                      setShowQuickActions(false);
                      setShowQRScanner(true);
                    }}
                    className="group flex flex-col items-center gap-2 p-3 rounded-xl hover:bg-secondary/50 transition-colors"
                  >
                    <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center group-hover:bg-emerald-500/40">
                      <QrCode size={16} className="text-emerald-400" />
                    </div>
                    <span className="text-xs font-medium text-foreground text-center">Scan QR</span>
                  </button>
                  <button
                    onClick={() => {
                      setShowQuickActions(false);
                      setShowPaymentModal(true);
                    }}
                    className="group flex flex-col items-center gap-2 p-3 rounded-xl hover:bg-secondary/50 transition-colors"
                  >
                    <div className="w-10 h-10 rounded-xl bg-green-500/20 border border-green-500/30 flex items-center justify-center group-hover:bg-green-500/40">
                      <Send size={16} className="text-green-400" />
                    </div>
                    <span className="text-xs font-medium text-foreground text-center">Send Money</span>
                  </button>
                  <button
                    onClick={() => {
                      setShowQuickActions(false);
                      onTabChange('contacts');
                    }}
                    className="group flex flex-col items-center gap-2 p-3 rounded-xl hover:bg-secondary/50 transition-colors"
                  >
                    <div className="w-10 h-10 rounded-xl bg-orange-500/20 border border-orange-500/30 flex items-center justify-center group-hover:bg-orange-500/40">
                      <UserPlus size={16} className="text-orange-400" />
                    </div>
                    <span className="text-xs font-medium text-foreground text-center">Add Contact</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {showSearch && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 p-4" onClick={() => setShowSearch(false)}>
          <div className="glass rounded-3xl w-full max-w-xl p-5" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between gap-3 mb-4">
              <div>
                <p className="text-sm font-semibold text-foreground">Search OuChat</p>
                <p className="text-[11px] text-muted-foreground">Quickly find chats, contacts, groups, or payments</p>
              </div>
              <button
                onClick={() => setShowSearch(false)}
                className="p-2 rounded-xl bg-secondary text-muted-foreground hover:text-foreground transition-colors"
              >
                <X size={16} />
              </button>
            </div>
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                autoFocus
                placeholder="Search OuChat..."
                className="w-full bg-secondary border border-border rounded-2xl pl-10 pr-4 py-3 text-sm text-foreground placeholder-muted-foreground outline-none focus:border-primary/50 transition-colors"
              />
            </div>
            <div className="mt-4 space-y-2 text-sm text-muted-foreground">
              <SearchResults query={searchQuery} />
            </div>
          </div>
        </div>
      )}
      {showQRScanner && (
        <QRCodeScanner
          onScan={(result) => {
            setShowQRScanner(false);
            toast.success(`QR scanned: ${result.type} - ${result.text.slice(0, 30)}`);
          }}
          onClose={() => setShowQRScanner(false)}
        />
      )}
      {showPaymentModal && (
        <PaymentTransferModal
          onClose={() => setShowPaymentModal(false)}
          onSend={(transaction) => {
            toast.success('Payment sent!');
            setShowPaymentModal(false);
          }}
          balances={WALLET_BALANCES}
        />
      )}
    </header>
  );
};

export default TopHeader;
