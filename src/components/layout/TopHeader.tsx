import { TabView } from '@/types';
import { Bell, Search, X, Plus, MessageCircle, QrCode, Send, UserPlus } from 'lucide-react';
import { useBalances, useNotifications, useMarkAllNotificationsRead } from '@/lib/api';
import { useState } from 'react';
import { toast } from 'sonner';
import SearchResults from '@/components/features/SearchResults';

import NotificationDropdown from '@/components/features/NotificationDropdown';
import QRCodeScanner from '@/components/ui/qr-code-scanner';
import PaymentTransferModal from '@/components/features/PaymentTransferModal';

interface TopHeaderProps {
  activeTab: TabView;
  onTabChange: (tab: TabView) => void;
}

const pageMeta: Record<TabView, { title: string; subtitle: string }> = {
  chat: { title: 'Chats', subtitle: 'Your conversations' },
  contacts: { title: 'Contacts', subtitle: 'Friends & groups' },
  profile: { title: 'Me', subtitle: 'Your account' },
  discover: { title: 'Discover', subtitle: 'Find communities & events' },
  groups: { title: 'Groups', subtitle: 'Your group chats' },
};

const APP_LOGO_SRC = '/logo.jpg';

const TopHeader = ({ activeTab, onTabChange }: TopHeaderProps) => {
  const { data: balances = [] } = useBalances();
  const [notifOpen, setNotifOpen] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [showQuickActions, setShowQuickActions] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const meta = pageMeta[activeTab] || { title: 'OuChat', subtitle: 'Global Platform' };
  const [showQRScanner, setShowQRScanner] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);

  const { data: notificationsData = [] } = useNotifications();
  const markAllRead = useMarkAllNotificationsRead();
  const notifications = notificationsData.map(n => ({
    id: n.id,
    icon: n.type === 'payment' ? '💸' : n.type === 'like' ? '❤️' : n.type === 'friend' ? '👥' : '🔄',
    msg: n.message,
    time: n.createdAt,
    unread: !n.read,
  }));
  const unreadCount = notifications.filter(n => n.unread).length;

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-border bg-[hsla(220,30%,6%,0.97)] backdrop-blur-xl">
        <div className="flex items-center justify-between px-4 py-3 gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => onTabChange('chat')}
              aria-label="Go to chats"
              title="OuChat Home"
              className="flex-shrink-0 w-9 h-9 rounded-xl overflow-hidden border border-border/60 bg-gradient-to-br from-[#22c55e20] via-[#ef444420] to-[#0ea5e920]"
            >
              <img src={APP_LOGO_SRC} alt="OuChat logo" className="w-full h-full object-cover rounded-full" referrerPolicy="no-referrer" />
            </button>
            <div className="min-w-0">
              <h1 className="font-bold text-base text-foreground leading-none truncate">
                {activeTab === 'chat' ? (
                  <>Ou<span className="text-brand-green">Chat</span></>
                ) : (
                  meta.title
                )}
              </h1>
              <p className="text-[11px] text-muted-foreground leading-none mt-0.5">{meta.subtitle}</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 flex-shrink-0">
            <button
              onClick={() => setShowSearch(true)}
              className="p-2.5 rounded-xl text-muted-foreground hover:text-foreground hover:bg-secondary transition-all min-w-[44px] min-h-[44px] flex items-center justify-center"
              title="Search"
              aria-label="Search"
            >
              <Search size={18} />
            </button>

            <div className="relative">
              <button
                onClick={() => setNotifOpen(o => !o)}
                className="relative p-2.5 rounded-xl text-muted-foreground hover:text-foreground hover:bg-secondary transition-all min-w-[44px] min-h-[44px] flex items-center justify-center"
                title="Notifications"
                aria-label={`Notifications, ${unreadCount} unread`}
              >
                <Bell size={18} />
                {unreadCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full gradient-green text-[9px] font-bold text-white flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>
              <NotificationDropdown
                notifications={notifications}
                isOpen={notifOpen}
                onClose={() => setNotifOpen(false)}
                onMarkAllRead={() => {
                  markAllRead.mutate();
                  toast.success('All marked as read');
                }}
              />
            </div>

            <div className="relative">
              <button
                onClick={() => setShowQuickActions(true)}
                className="ml-1 w-9 h-9 rounded-xl bg-brand-green/10 hover:bg-brand-green/20 text-brand-green flex items-center justify-center transition-all active:scale-90 group"
                title="Quick actions"
                aria-label="Quick actions"
              >
                <Plus size={18} className="group-hover:rotate-90 transition-transform duration-300" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Search Overlay */}
      {showSearch && (
        <div className="fixed inset-0 z-50 bg-background/98 backdrop-blur-xl animate-in fade-in duration-200">
          <div className="p-4 flex flex-col h-full max-w-2xl mx-auto">
            <div className="flex items-center gap-3 mb-6">
              <div className="relative flex-1">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" size={20} />
                <input
                  autoFocus
                  type="text"
                  placeholder="Search OuChat..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-secondary border-none rounded-2xl pl-12 pr-4 py-4 text-lg focus:ring-2 focus:ring-brand-green/20 outline-none transition-all"
                />
              </div>
              <button
                onClick={() => setShowSearch(false)}
                className="p-4 rounded-2xl bg-secondary hover:bg-secondary/80 transition-colors"
                aria-label="Close search"
              >
                <X size={20} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar">
              <SearchResults query={searchQuery} />
            </div>
          </div>
        </div>
      )}

      {/* Quick Actions Dropdown-style Modal */}
      {showQuickActions && (
        <div className="fixed inset-0 z-50 animate-in fade-in duration-200" onClick={() => setShowQuickActions(false)}>
          <div className="absolute top-16 right-4 w-56 bg-[hsla(220,30%,12%,0.98)] backdrop-blur-2xl border border-white/10 rounded-3xl shadow-2xl overflow-hidden animate-in slide-in-from-top-2 zoom-in-95 duration-200" onClick={e => e.stopPropagation()}>
            <div className="p-2 space-y-1">
              <div className="px-3 py-2 border-b border-white/5 mb-1">
                <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Quick Actions</p>
              </div>

              <button
                onClick={() => { onTabChange('chat'); setShowQuickActions(false); }}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-2xl hover:bg-white/5 transition-all group"
              >
                <div className="w-8 h-8 rounded-xl gradient-green flex items-center justify-center text-white">
                  <MessageCircle size={16} />
                </div>
                <span className="text-sm font-semibold text-white/90 group-hover:text-white">New Chat</span>
              </button>

              <button
                onClick={() => { setShowQRScanner(true); setShowQuickActions(false); }}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-2xl hover:bg-white/5 transition-all group"
              >
                <div className="w-8 h-8 rounded-xl bg-blue-500/20 text-blue-400 flex items-center justify-center">
                  <QrCode size={16} />
                </div>
                <span className="text-sm font-semibold text-white/90 group-hover:text-white">Scan QR</span>
              </button>

              <button
                onClick={() => { setShowPaymentModal(true); setShowQuickActions(false); }}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-2xl hover:bg-white/5 transition-all group"
              >
                <div className="w-8 h-8 rounded-xl bg-orange-500/20 text-orange-400 flex items-center justify-center">
                  <Send size={16} />
                </div>
                <span className="text-sm font-semibold text-white/90 group-hover:text-white">Transfer</span>
              </button>

              <button
                onClick={() => { onTabChange('contacts'); setShowQuickActions(false); }}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-2xl hover:bg-white/5 transition-all group"
              >
                <div className="w-8 h-8 rounded-xl bg-purple-500/20 text-purple-400 flex items-center justify-center">
                  <UserPlus size={16} />
                </div>
                <span className="text-sm font-semibold text-white/90 group-hover:text-white">Add Friend</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {showQRScanner && (
        <QRCodeScanner
          onScan={(data) => {
            setShowQRScanner(false);
            toast.success('Found contact: ' + data);
          }}
          onClose={() => setShowQRScanner(false)}
        />
      )}

      {showPaymentModal && (
        <PaymentTransferModal
          onClose={() => setShowPaymentModal(false)}
          onSend={(tx) => {
            toast.success('Payment sent!');
          }}
          balances={balances}
        />
      )}
    </>
  );
};

export default TopHeader;

