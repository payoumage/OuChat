import { useState, useEffect, useRef, useCallback } from 'react';
import { useLocalStorage } from '@/hooks/use-local-storage';
import QRCodeGenerator from '@/components/ui/qr-code-generator';
import { Skeleton } from '@/components/ui/skeleton';
import { Post, User, Notification, Transaction, WalletBalance, Currency, Contact } from '@/types';
import {
  CURRENT_USER, POSTS, WALLET_BALANCES_ARRAY as WALLET_BALANCES, TRANSACTIONS, CONTACTS, EXCHANGE_RATES, NOTIFICATIONS
} from '@/constants/mockData';
import {
  MapPin, Calendar, Edit3, Users, Heart, Wallet, Grid, Bookmark,
  Share2, Settings, LogOut, Camera, QrCode, X, Copy, Shield,
  Bell, Lock, Globe, Moon, HelpCircle, ChevronRight, Star,
  Award, Zap, TrendingUp, Eye, EyeOff, Languages, UserCheck,
  Gift, Plus, ArrowDownLeft, ArrowUpRight, RefreshCw, CheckCircle,
  Clock, XCircle
} from 'lucide-react';
import FeedPost from '@/components/features/FeedPost';
import { toast } from 'sonner';
import { useAppStore } from '@/store';
import { useWallet } from '@/hooks/useWallet';

type ProfileTab = 'posts' | 'saved' | 'media' | 'wallet' | 'friends' | 'notifications';

const ACHIEVEMENTS = [
  { icon: '🌟', label: 'Early Adopter', desc: 'Joined in the first month', earned: true },
  { icon: '💸', label: 'First Transfer', desc: 'Completed first money transfer', earned: true },
  { icon: '🌍', label: 'Global Trader', desc: 'Traded in 3+ currencies', earned: true },
  { icon: '🤝', label: 'Social Butterfly', desc: 'Connected with 10+ friends', earned: false },
  { icon: '💎', label: 'Diamond Member', desc: 'Reach Gold status', earned: false },
  { icon: '🚀', label: 'Power User', desc: '100+ transactions completed', earned: false },
];

const MOMENT_IMAGES = [
  'https://images.unsplash.com/photo-1563986768609-322da13575f3?w=200&h=200&fit=crop',
  'https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?w=200&h=200&fit=crop',
  'https://images.unsplash.com/photo-1519389950473-47ba0277781c?w=200&h=200&fit=crop',
  'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=200&h=200&fit=crop',
  'https://images.unsplash.com/photo-1533073526757-2c8ca1df9f1c?w=200&h=200&fit=crop',
  'https://images.unsplash.com/photo-1614680376573-df3480f0c6ff?w=200&h=200&fit=crop',
];

const SETTINGS_SECTIONS = [
  {
    title: 'Account',
    items: [
      { icon: Edit3, label: 'Edit Profile', sub: 'Update your info', color: 'text-blue-400' },
      { icon: Shield, label: 'Privacy Settings', sub: 'Control who sees you', color: 'text-green-400' },
      { icon: Lock, label: 'Security', sub: '2FA, password & PIN', color: 'text-yellow-400' },
      { icon: UserCheck, label: 'Identity Verification', sub: 'KYC status: Verified', color: 'text-emerald-400' },
    ]
  },
  {
    title: 'Preferences',
    items: [
      { icon: Bell, label: 'Notifications', sub: 'Push & email alerts', color: 'text-purple-400' },
      { icon: Languages, label: 'Language & Region', sub: 'English (BD)', color: 'text-orange-400' },
      { icon: Moon, label: 'Appearance', sub: 'Dark mode', color: 'text-indigo-400' },
      { icon: Globe, label: 'Currency Display', sub: 'BDT as primary', color: 'text-teal-400' },
    ]
  },
  {
    title: 'Support',
    items: [
      { icon: HelpCircle, label: 'Help Center', sub: 'FAQs & guides', color: 'text-sky-400' },
      { icon: Gift, label: 'Referral Program', sub: 'Earn ৳200 per friend', color: 'text-pink-400' },
    ]
  }
];

const ProfilePage = () => {
  const [activeTab, setActiveTab] = useState<ProfileTab>('posts');
  const [showQR, setShowQR] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [balanceVisible, setBalanceVisible] = useState(true);
  const [showEditProfile, setShowEditProfile] = useState(false);
  const [selectedMomentIndex, setSelectedMomentIndex] = useState<number | null>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);

  const {
    balances,
    transactions,
    notifications,
    walletModal,
    walletAmount,
    selectedCurrency,
    walletFromCurrency,
    walletToCurrency,
    setWalletModal,
    setWalletAmount,
    setSelectedCurrency,
    setWalletFromCurrency,
    setWalletToCurrency,
    topUp,
    send,
    withdraw,
    exchange,
    closeModal: closeWalletModal,
    exchangePreview
  } = useWallet();

  const { addTransaction, updateBalance, markAllRead } = useAppStore();

  const [walletRecipient, setWalletRecipient] = useState<Contact | null>(null);

  const [profileName, setProfileName] = useLocalStorage('profile-name', CURRENT_USER.name);
  const [profileBio, setProfileBio] = useLocalStorage('profile-bio', CURRENT_USER.bio);
  const [coverImage, setCoverImage] = useLocalStorage('profile-cover', null as string | null);
  const [searchFriends, setSearchFriends] = useState('');

  // Loading states (removed fake loading since data is real)
  // Removed redundant isLoading

  const downloadTransactionsCSV = () => {
    const csvContent = 'Type,Currency,Amount,Description,Status,Date\n' +
      transactions.map(tx =>
        `"${tx.type}","${tx.currency}",${tx.amount},"${tx.description.replace(/"/g, '""')}",${tx.status},"${new Date(tx.createdAt).toLocaleString()}"`
      ).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ouchat-wallet-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Wallet history exported!');
  };

  const markAllNotificationsRead = () => {
    useAppStore.getState().markAllRead();
    toast.success('All notifications marked as read');
  };

  const filteredFriends = CONTACTS.filter(c =>
    c.user.name.toLowerCase().includes(searchFriends.toLowerCase()) ||
    c.nickname?.toLowerCase().includes(searchFriends.toLowerCase())
  );

  const totalBalance = balances.reduce((acc, b) => {
    if (b.currency === 'USD') return acc + b.amount;
    if (b.currency === 'BDT') return acc + b.amount / 110.5;
    if (b.currency === 'CNY') return acc + b.amount / 7.24;
    return acc;
  }, 0);

  const completedTx = transactions.filter(t => t.status === 'completed').length;
  const selectedWalletBalance = balances.find(b => b.currency === selectedCurrency) ?? balances[0];
  const walletExchangePreview = () => {
    const value = Number(walletAmount);
    if (!value || isNaN(value) || walletFromCurrency === walletToCurrency) return null;
    const rate = EXCHANGE_RATES[`${walletFromCurrency}_${walletToCurrency}`] ?? 0;
    return +(value * rate).toFixed(2);
  };

  const postCount = POSTS.length;
  const txCount = transactions.filter(t => t.status === 'completed').length;
  const xpPercent = Math.min(100, (txCount * 10 + postCount * 5) % 100);
  const level = Math.floor((txCount * 10 + postCount * 5) / 100) + 1;
  const earnedAchievements = ACHIEVEMENTS.filter(a => a.earned).length;

  const txIcon = (type: Transaction['type']) => {
    switch (type) {
      case 'topup': return <Plus size={12} className="text-green-400" />;
      case 'receive': return <ArrowDownLeft size={12} className="text-green-400" />;
      case 'send': return <ArrowUpRight size={12} className="text-red-400" />;
      case 'withdraw': return <ArrowUpRight size={12} className="text-red-400" />;
      case 'exchange': return <RefreshCw size={12} className="text-blue-400" />;
    }
  };

  const statusIcon = (status: Transaction['status']) => {
    if (status === 'completed') return <CheckCircle size={10} className="text-green-400" />;
    if (status === 'pending') return <Clock size={10} className="text-yellow-400" />;
    return <XCircle size={10} className="text-red-400" />;
  };

  const handleWalletTopUp = useCallback(() => {
    const amount = Number(walletAmount);
    if (!walletAmount || isNaN(amount) || amount <= 0) {
      toast.error('Enter a valid top up amount');
      return;
    }

    const currentBalance = balances.find(b => b.currency === selectedCurrency)?.amount ?? 0;
    updateBalance(selectedCurrency, currentBalance, amount);
    const tx = {
      id: `t_${Date.now()}`,
      type: 'topup' as const,
      currency: selectedCurrency,
      amount,
      description: `Top up ${selectedCurrency} wallet`,
      status: 'completed',
      createdAt: new Date().toISOString(),
    };
    addTransaction(tx);
    toast.success(`Added ${selectedCurrency} funds successfully`);
    closeWalletModal();
  }, [walletAmount, selectedCurrency, balances, updateBalance, addTransaction, closeWalletModal]);

  const handleWalletSend = useCallback(() => {
    const amount = Number(walletAmount);
    if (!walletRecipient) {
      toast.error('Choose a recipient');
      return;
    }
    if (!walletAmount || isNaN(amount) || amount <= 0) {
      toast.error('Enter a valid send amount');
      return;
    }
    const sourceBalance = balances.find(b => b.currency === selectedCurrency);
    if (!sourceBalance || amount > sourceBalance.amount) {
      toast.error('Insufficient balance');
      return;
    }

    const currentBalance = sourceBalance.amount;
    updateBalance(selectedCurrency, currentBalance, -amount);
    const tx = {
      id: `t_${Date.now()}`,
      type: 'send' as const,
      currency: selectedCurrency,
      amount,
      description: `Sent to ${walletRecipient?.user?.name || 'contact'}`,
      status: 'completed' as const,
      createdAt: new Date().toISOString(),
    };
    addTransaction(tx);
    toast.success(`Sent ${selectedCurrency} funds to ${walletRecipient?.user?.name || 'contact'}`);
    closeWalletModal();
  }, [walletAmount, walletRecipient, selectedCurrency, balances, updateBalance, addTransaction, closeWalletModal]);

  const handleWalletWithdraw = useCallback(() => {
    const amount = Number(walletAmount);
    if (!walletAmount || isNaN(amount) || amount <= 0) {
      toast.error('Enter a valid withdraw amount');
      return;
    }
    const sourceBalance = balances.find(b => b.currency === selectedCurrency);
    if (!sourceBalance || amount > sourceBalance.amount) {
      toast.error('Insufficient balance');
      return;
    }

    const currentBalance = sourceBalance.amount;
    updateBalance(selectedCurrency, currentBalance, -amount);
    const tx = {
      id: `t_${Date.now()}`,
      type: 'withdraw' as const,
      currency: selectedCurrency,
      amount,
      description: `Withdrawn from ${selectedCurrency} wallet`,
      status: 'completed' as const,
      createdAt: new Date().toISOString(),
    };
    addTransaction(tx);
    toast.success(`Withdrew ${selectedCurrency} funds successfully`);
    closeWalletModal();
  }, [walletAmount, selectedCurrency, balances, updateBalance, addTransaction, closeWalletModal]);

  const handleWalletExchange = useCallback(() => {
    const amount = Number(walletAmount);
    if (!walletAmount || isNaN(amount) || amount <= 0 || walletFromCurrency === walletToCurrency) {
      toast.error(walletFromCurrency === walletToCurrency ? 'Choose two different currencies' : 'Enter a valid amount');
      return;
    }
    const sourceBalance = balances.find(b => b.currency === walletFromCurrency);
    const rate = EXCHANGE_RATES[`${walletFromCurrency}_${walletToCurrency}`] ?? 0;
    if (!sourceBalance || amount > sourceBalance.amount) {
      toast.error('Insufficient balance for exchange');
      return;
    }
    const converted = +(amount * rate).toFixed(2);

    const currentFromBalance = sourceBalance.amount;
    updateBalance(walletFromCurrency, currentFromBalance, -amount);
    const targetBalance = balances.find(b => b.currency === walletToCurrency);
    if (targetBalance) {
      updateBalance(walletToCurrency, targetBalance.amount, converted);
    }
    const tx = {
      id: `t_${Date.now()}`,
      type: 'exchange' as const,
      currency: walletFromCurrency,
      amount,
      targetCurrency: walletToCurrency,
      targetAmount: converted,
      description: `Exchanged ${walletFromCurrency} → ${walletToCurrency}`,
      status: 'completed' as const,
      createdAt: new Date().toISOString(),
    };
    addTransaction(tx);
    toast.success(`Converted ${walletFromCurrency} to ${walletToCurrency}`);
    closeWalletModal();
  }, [walletAmount, walletFromCurrency, walletToCurrency, balances, updateBalance, addTransaction, closeWalletModal]);

  const handleShareProfile = async () => {
    const shareUrl = `https://ouchat.app/${CURRENT_USER.username.replace('@', '')}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast.success('Profile link copied!');
    } catch {
      toast.error('Copy failed, please try again.');
    }
  };

  const handleCoverUpload = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      setCoverImage(reader.result as string);
      toast.success('Cover photo updated!');
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProfile = useCallback(() => {
    // Persisted via useLocalStorage
    setShowEditProfile(false);
    toast.success('Profile updated & saved!');
  }, [setShowEditProfile]);

  // ── QR Modal ──────────────────────────────────────────────────
  if (showQR) {
    return (
      <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-background px-6">
        <button
          onClick={() => setShowQR(false)}
          className="absolute top-4 right-4 w-10 h-10 rounded-full bg-secondary flex items-center justify-center"
          title="Close QR code"
          aria-label="Close QR code modal"
        >
          <X size={18} className="text-foreground" />
        </button>
        <div className="glass rounded-3xl p-6 w-full max-w-xs text-center space-y-4">
          <img src={CURRENT_USER.avatar} alt={CURRENT_USER.name}
            className="w-16 h-16 rounded-2xl mx-auto object-cover border-2 border-border"
            referrerPolicy="no-referrer" />
          <div>
            <h2 className="font-bold text-foreground">{CURRENT_USER.name}</h2>
            <p className="text-xs text-muted-foreground">{CURRENT_USER.username}</p>
          </div>
          {/* QR Code */}
          <div className="bg-white rounded-2xl p-4 mx-auto">
            <QRCodeGenerator
              data={`ouchat://${CURRENT_USER.username.replace('@', '')}`}
              size={160}
            />
          </div>
          <p className="text-xs text-muted-foreground">Scan to add me on OuChat</p>
          <div className="flex gap-2">
            <button
              onClick={() => toast.success('QR code saved!')}
              className="flex-1 py-3 rounded-2xl gradient-green text-white text-sm font-semibold"
              title="Save QR code image"
              aria-label="Save QR code image"
            >Save QR</button>
            <button
              onClick={() => { toast.success('OuChat ID copied!'); }}
              className="flex-1 py-3 rounded-2xl bg-secondary border border-border text-sm font-semibold text-foreground flex items-center justify-center gap-1.5"
              aria-label="Copy OuChat ID"
            >
              <Copy size={14} /> Copy ID
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ── Settings Panel ────────────────────────────────────────────
  if (showSettings) {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowSettings(false)}
            className="p-2 rounded-xl bg-secondary text-muted-foreground hover:text-foreground transition-colors"
            title="Back"
            aria-label="Back to profile"
          >
            <ChevronRight size={16} className="rotate-180" />
          </button>
          <h2 className="font-bold text-lg text-foreground">Settings</h2>
        </div>

        {/* User summary */}
        <div className="glass rounded-2xl p-4 flex items-center gap-4">
          <img
            src={CURRENT_USER.avatar}
            alt={CURRENT_USER.name}
            className="w-14 h-14 rounded-2xl object-cover border-2 border-border"
            referrerPolicy="no-referrer"
          />
          <div>
            <p className="font-bold text-foreground">{CURRENT_USER.name}</p>
            <p className="text-sm text-muted-foreground">{CURRENT_USER.username}</p>
            <div className="flex items-center gap-1.5 mt-1">
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-green-500/10 text-green-400 border border-green-500/20 font-medium">
                ✓ KYC Verified
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20 font-medium">
                Gold Member
              </span>
            </div>
          </div>
        </div>

        {SETTINGS_SECTIONS.map(section => (
          <div key={section.title} className="glass rounded-2xl overflow-hidden">
            <div className="px-4 py-2.5 border-b border-border/50">
              <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">{section.title}</p>
            </div>
            <div className="divide-y divide-border/30">
              {section.items.map(item => (
                <button
                  key={item.label}
                  onClick={() => toast.info('Feature coming in v1.1')}
                  className="w-full flex items-center gap-3 px-4 py-3.5 hover:bg-secondary/40 transition-colors"
                >
                  <div className={`w-9 h-9 rounded-xl bg-secondary flex items-center justify-center flex-shrink-0 ${item.color}`}>
                    <item.icon size={15} />
                  </div>
                  <div className="flex-1 text-left">
                    <p className="text-sm font-medium text-foreground">{item.label}</p>
                    <p className="text-[11px] text-muted-foreground">{item.sub}</p>
                  </div>
                  <ChevronRight size={14} className="text-muted-foreground" />
                </button>
              ))}
            </div>
          </div>
        ))}

        {/* Sign out */}
        <button
          onClick={() => toast.success('Logged out successfully!')}
          className="w-full py-3.5 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-400 font-semibold text-sm flex items-center justify-center gap-2 hover:bg-red-500/15 transition-colors"
        >
          <LogOut size={15} />
          Sign Out
        </button>

        <p className="text-center text-[11px] text-muted-foreground">OuChat v1.0.0 • Made with ❤️</p>
      </div>
    );
  }

  // ── Main Profile ──────────────────────────────────────────────
  return (
    <div className="space-y-4">
      <input
        ref={coverInputRef}
        type="file"
        accept="image/*"
        aria-label="Cover image upload"
        className="hidden"
        onChange={e => {
          const file = e.target.files?.[0];
          if (file) handleCoverUpload(file);
          if (e.target) e.target.value = '';
        }}
      />

      {showEditProfile && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="glass rounded-3xl w-full max-w-md p-6" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="text-lg font-semibold text-foreground">Edit Profile</p>
                <p className="text-xs text-muted-foreground">Update your name and bio.</p>
              </div>
              <button onClick={() => setShowEditProfile(false)} className="p-2 rounded-xl bg-secondary text-muted-foreground hover:text-foreground transition-colors" title="Close" aria-label="Close edit profile modal">
                <X size={16} />
              </button>
            </div>
            <div className="space-y-4">
              <input
                value={profileName}
                onChange={e => setProfileName(e.target.value)}
                placeholder="Name"
                aria-label="Profile name"
                className="w-full bg-secondary border border-border rounded-2xl px-4 py-3 text-sm text-foreground outline-none focus:border-primary/50 transition-colors"
              />
              <textarea
                value={profileBio}
                onChange={e => setProfileBio(e.target.value)}
                placeholder="Bio"
                aria-label="Profile bio"
                className="w-full bg-secondary border border-border rounded-2xl px-4 py-3 text-sm text-foreground outline-none focus:border-primary/50 transition-colors resize-none h-28"
              />
              <button onClick={handleSaveProfile} className="w-full py-3 rounded-2xl gradient-green text-white font-semibold" aria-label="Save profile changes">Save Changes</button>
            </div>
          </div>
        </div>
      )}

      {selectedMomentIndex !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4" onClick={() => setSelectedMomentIndex(null)}>
          <div className="glass rounded-3xl overflow-hidden max-w-3xl w-full" onClick={e => e.stopPropagation()}>
            <img
              src={MOMENT_IMAGES[selectedMomentIndex]}
              alt="Moment"
              className="w-full h-full max-h-[80vh] object-cover"
              referrerPolicy="no-referrer"
            />
            <button onClick={() => setSelectedMomentIndex(null)} className="absolute top-4 right-4 p-2 rounded-full bg-black/40 text-white hover:bg-black/60 transition-colors" title="Close photo" aria-label="Close photo modal">
              <X size={18} />
            </button>
          </div>
        </div>
      )}

      {/* ── Cover + Avatar ── */}
      <div className="glass rounded-2xl overflow-hidden">
        <div className={`h-36 relative ${coverImage ? 'bg-cover bg-center' : 'bg-gradient-to-r from-emerald-900/90 via-blue-900/90 to-red-900/90'}`} style={{ backgroundImage: coverImage ? `url(${coverImage})` : 'none' }}>
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_50%,#22c55e_1px,transparent_1px),radial-gradient(circle_at_80%_20%,#ef4444_1px,transparent_1px)] bg-[size:36px_36px] opacity-20" />

          <button
            onClick={() => coverInputRef.current?.click()}
            className="absolute top-3 right-3 p-2 rounded-xl bg-black/30 text-white hover:bg-black/50 transition-colors backdrop-blur-sm"
            title="Upload cover photo"
            aria-label="Upload cover photo"
          >
            <Camera size={14} />
          </button>
          {/* Level badge */}
          <div className="absolute top-3 left-3 flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-black/30 backdrop-blur-sm">
            <Star size={11} className="text-yellow-400 fill-yellow-400" />
            <span className="text-xs font-bold text-white">{level >= 10 ? 'Gold' : level >= 5 ? 'Silver' : 'Bronze'} · Lv.{level}</span>
          </div>
        </div>

        <div className="px-4 pb-4">
          <div className="flex items-end justify-between -mt-10 mb-3">
            <div className="relative">
              <img
                src={CURRENT_USER.avatar}
                alt={CURRENT_USER.name}
                className="w-20 h-20 rounded-2xl border-4 border-background object-cover shadow-xl"
                referrerPolicy="no-referrer"
              />
              <div className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-green-500 border-2 border-background pulse-green" />
            </div>
            <div className="flex items-center gap-1.5 mb-1">
              <button
                onClick={() => setShowQR(true)}
                className="p-2 rounded-xl border border-border text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
                title="Show my QR code"
                aria-label="Show QR code"
              >
                <QrCode size={15} />
              </button>
              <button
                onClick={handleShareProfile}
                className="p-2 rounded-xl border border-border text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
                title="Share profile"
                aria-label="Share profile link"
              >
                <Share2 size={15} />
              </button>
              <button
                onClick={() => setShowEditProfile(true)}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-border text-sm font-medium text-foreground hover:bg-secondary transition-colors"
                aria-label="Edit profile information"
              >
                <Edit3 size={13} />
                Edit
              </button>
            </div>
          </div>

          <h1 className="text-xl font-bold text-foreground leading-tight">{profileName}</h1>
          <p className="text-sm text-muted-foreground">{CURRENT_USER.username}</p>
          <p className="text-sm text-foreground/80 leading-relaxed mt-1.5 mb-3">{profileBio}</p>

          <div className="flex flex-wrap gap-3 text-xs text-muted-foreground mb-4">
            <div className="flex items-center gap-1.5">
              <MapPin size={11} className="text-brand-green" />
              <span>Dhaka, Bangladesh</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Calendar size={11} className="text-brand-green" />
              <span>Joined Jan 2024</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Globe size={11} className="text-brand-green" />
              <span>rafi.ouchat.app</span>
            </div>
          </div>

          {/* XP Progress Bar */}
          <div className="mb-4">
            <div className="flex items-center justify-between mb-1.5">
              <div className="flex items-center gap-1.5">
                <Zap size={11} className="text-yellow-400" />
                <span className="text-xs text-muted-foreground">{level >= 10 ? 'Gold' : level >= 5 ? 'Silver' : 'Bronze'} Member · Lv.{level}</span>
              </div>
              <span className="text-xs text-brand-green font-medium">{xpPercent}% to Lv.{level + 1}</span>
            </div>
            <div className="w-full h-1.5 bg-secondary rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-700 bg-gradient-to-r from-emerald-500 to-emerald-600"
                style={{ width: `${xpPercent}%` }}
              />

            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-4 gap-2">
            {[
              { label: 'Followers', value: CURRENT_USER.followers.toLocaleString(), icon: Users },
              { label: 'Following', value: CURRENT_USER.following.toLocaleString(), icon: Heart },
              { label: 'Wallet Value', value: balanceVisible ? `$${totalBalance.toFixed(0)}` : '••••', icon: Wallet, green: true },
              { label: 'Transfers', value: completedTx.toString(), icon: TrendingUp },
            ].map(({ label, value, icon: Icon, green }) => (
              <div key={label} className="bg-secondary rounded-xl p-2.5 text-center">
                <Icon size={11} className={`mx-auto mb-1 ${green ? 'text-brand-green' : 'text-muted-foreground'}`} />
                <p className={`text-sm font-bold font-mono ${green ? 'text-brand-green' : 'text-foreground'}`}>{value}</p>
                <p className="text-[10px] text-muted-foreground mt-0.5 leading-tight">{label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Wallet Summary ── */}
      <div className="glass rounded-2xl p-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold text-sm text-foreground flex items-center gap-2">
            <Wallet size={14} className="text-brand-green" />
            Wallet Balance
          </h3>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setBalanceVisible(v => !v)}
              className="p-1.5 rounded-lg bg-secondary text-muted-foreground hover:text-foreground transition-colors"
              title="Toggle balance visibility"
              aria-label="Toggle balance visibility"
            >
              {balanceVisible ? <Eye size={13} /> : <EyeOff size={13} />}
            </button>
            <span className="text-xs text-brand-green font-medium font-mono">
              {balanceVisible ? `≈ $${totalBalance.toFixed(2)}` : '≈ $•••••'}
            </span>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-2 mb-3">
          {balances.map(b => (
            <button
              key={b.currency}
              type="button"
              onClick={() => setSelectedCurrency(b.currency)}
              className={`rounded-xl p-3 text-center transition-all border ${selectedCurrency === b.currency ? 'border-brand-green bg-green-500/10' : 'border-border bg-secondary hover:border-primary/30'}`}
              title={`Select ${b.currency} wallet`}
              aria-label={`Select ${b.currency}`}
            >
              <span className={`text-xl text-${b.color}-500`}>{b.flag}</span>
              <p className="font-bold text-sm font-mono mt-1">
                {balanceVisible ? `${b.symbol}${b.amount.toLocaleString('en', { maximumFractionDigits: 0 })}` : `${b.symbol}•••`}
              </p>
              <p className="text-[10px] text-muted-foreground mt-0.5">{b.currency}</p>
            </button>
          ))}
        </div>
        <div className="grid grid-cols-3 gap-2">
          {[
            { label: 'Top Up', action: 'topup', icon: Plus, color: 'text-green-400' },
            { label: 'Send', action: 'send', icon: ArrowUpRight, color: 'text-blue-400' },
            { label: 'Exchange', action: 'exchange', icon: RefreshCw, color: 'text-yellow-400' },
            { label: 'Withdraw', action: 'withdraw', icon: ArrowUpRight, color: 'text-red-400' },
          ].map(item => (
            <button
              key={item.label}
              type="button"
              onClick={() => {
                setWalletModal(item.action as 'topup' | 'send' | 'exchange' | 'withdraw');
                setWalletAmount('');
              }}
              className="flex items-center gap-3 rounded-2xl border border-border bg-secondary p-3 text-left hover:border-brand-green transition-colors"
            >
              <div className={`w-10 h-10 rounded-2xl bg-background/70 ${item.color} flex items-center justify-center`}>
                <item.icon size={18} />
              </div>
              <div>
                <p className="text-sm font-semibold text-foreground">{item.label}</p>
                <p className="text-[11px] text-muted-foreground mt-1">
                  {item.action === 'topup'
                    ? 'Add funds'
                    : item.action === 'send'
                      ? 'Transfer money'
                      : item.action === 'exchange'
                        ? 'Convert currency'
                        : 'Withdraw funds'}
                </p>
              </div>
            </button>
          ))}
        </div>
        <div className="mt-4 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('wallet')}
            className="flex-1 rounded-2xl border border-brand-green bg-brand-green/10 px-4 py-3 text-sm font-semibold text-brand-green hover:bg-brand-green/15 transition-colors"
            aria-label="View detailed wallet transactions"
          >
            Open wallet details
          </button>
          <span className="text-[11px] text-muted-foreground">Tap a currency to select it</span>
        </div>
      </div>

      {/* ── Friends Strip ── */}
      <div className="glass rounded-2xl p-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold text-sm text-foreground">Friends</h3>
          <span className="text-xs text-brand-green">{CONTACTS.length} contacts</span>
        </div>
        <div className="flex gap-3 overflow-x-auto scrollbar-thin">
          {CONTACTS.map(c => (
            <div key={c.id} className="flex flex-col items-center gap-1.5 flex-shrink-0">
              <div className="relative">
                <img
                  src={c.user.avatar}
                  alt={`${c.user.name}, friend`}
                  className="w-12 h-12 rounded-full object-cover border-2 border-border"
                  referrerPolicy="no-referrer"
                />
                {c.user.isOnline && <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-green-500 border-2 border-background" />}
              </div>
              <p className="text-[10px] text-muted-foreground">{(c.nickname || c.user.name).split(' ')[0]}</p>
            </div>
          ))}
        </div>
      </div>

      {/* ── Achievements ── */}
      <div className="glass rounded-2xl p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Award size={14} className="text-brand-green" />
            <h3 className="font-semibold text-sm text-foreground">Achievements</h3>
          </div>
          <span className="text-xs text-muted-foreground">
            {earnedAchievements}/{ACHIEVEMENTS.length} earned
            ({Math.round((earnedAchievements / ACHIEVEMENTS.length) * 100)}%)
          </span>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {ACHIEVEMENTS.map(a => (
            <div
              key={a.label}
              className={`rounded-xl p-3 text-center transition-all ${a.earned
                ? 'bg-gradient-to-b from-yellow-500/10 to-green-500/10 border border-yellow-500/20'
                : 'bg-secondary opacity-50 border border-border'
                }`}
              aria-label={`${a.label}: ${a.desc} ${a.earned ? 'earned' : 'locked'}`}
            >
              <span className="text-2xl">{a.earned ? a.icon : '🔒'}</span>
              <p className="text-[10px] font-semibold text-foreground mt-1 leading-tight">{a.label}</p>
              <p className="text-[9px] text-muted-foreground mt-0.5 leading-tight">{a.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* ── Referral Card ── */}
      <div
        className="rounded-2xl p-4 relative overflow-hidden"
        style={{ background: 'linear-gradient(135deg, hsl(142,60%,14%), hsl(200,60%,14%))' }}
      >
        <div className="absolute top-0 right-0 w-24 h-24 rounded-full opacity-20"
          style={{ background: 'radial-gradient(circle, #22c55e, transparent)', transform: 'translate(30%, -30%)' }} />
        <div className="relative z-10">
          <div className="flex items-center gap-2 mb-2">
            <Gift size={16} className="text-brand-green" />
            <h3 className="font-semibold text-sm text-white">Invite Friends, Earn Rewards</h3>
          </div>
          <p className="text-xs text-white/70 mb-3">Get ৳200 for every friend who joins OuChat and completes their first transfer.</p>
          <div className="flex gap-2">
            <div className="flex-1 bg-white/10 rounded-xl px-3 py-2 font-mono text-xs text-white/80">
              RAFI2024OC
            </div>
            <button
              onClick={() => toast.success('Referral code copied!')}
              className="px-3 py-2 rounded-xl bg-white/20 hover:bg-white/30 transition-colors"
              title="Copy referral code"
              aria-label="Copy RAFI2024OC"
            >
              <Copy size={13} className="text-white" />
            </button>
            <button
              onClick={() => toast.success('Invite link shared!')}
              className="px-4 py-2 rounded-xl gradient-green text-white text-xs font-semibold hover:opacity-90 transition-opacity"
              aria-label="Share invite link"
            >
              Invite
            </button>
          </div>
        </div>
      </div>

      {/* ── Posts / Saved / Media Tabs ── */}
      <div className="flex rounded-2xl overflow-hidden border border-border bg-secondary p-1 gap-1" role="tablist">

        {(['posts', 'media', 'saved', 'wallet', 'friends', 'notifications'] as ProfileTab[]).map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 capitalize ${activeTab === tab ? 'gradient-green text-white' : 'text-muted-foreground hover:text-foreground'
              }`}
            role="tab"
            aria-label={`Switch to ${tab} tab`}
          >
            {tab === 'posts' ? <Grid size={12} /> : tab === 'media' ? <Camera size={12} /> : tab === 'saved' ? <Bookmark size={12} /> : tab === 'wallet' ? <Wallet size={12} /> : tab === 'friends' ? <Users size={12} /> : <Bell size={12} />}
            {tab.charAt(0).toUpperCase() + tab.slice(1)}
          </button>
        ))}

      </div>

      {activeTab === 'posts' && (
        <div className="space-y-4">
POSTS.slice(0, 3).map(post => (
          <FeedPost key={post.id} post={post} />
          ))
        </div>
      )}

      {activeTab === 'media' && (
        <div className="glass rounded-2xl overflow-hidden p-1">
          <div className="grid grid-cols-3 gap-1">
            {MOMENT_IMAGES.map((img, i) => (
              <button
                key={i}
                onClick={() => setSelectedMomentIndex(i)}
                className="aspect-square overflow-hidden rounded-lg hover:opacity-80 transition-opacity"
                aria-label={`View profile moment photo ${i + 1}`}
              >
                <img
                  src={img}
                  alt={`Profile moment ${i + 1}`}
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
              </button>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'saved' && (
        <div className="glass rounded-2xl p-10 text-center">
          <Bookmark size={36} className="text-muted-foreground mx-auto mb-3" />
          <p className="font-semibold text-foreground">No saved posts</p>
          <p className="text-sm text-muted-foreground mt-1">Tap the bookmark icon on any post to save it here</p>
        </div>
      )}

      {activeTab === 'wallet' && (
        <div className="space-y-4">
          {/* Export Button */}
          <div className="flex gap-2">
            <button
              onClick={downloadTransactionsCSV}
              className="flex-1 py-3 rounded-2xl border border-brand-green bg-brand-green/10 text-sm font-semibold text-brand-green hover:bg-brand-green/20 transition-colors flex items-center justify-center gap-2"
            >
              <TrendingUp size={14} />
              Export History (CSV)
            </button>
            <button
              className="px-4 py-3 rounded-2xl bg-secondary border border-border text-sm hover:bg-accent transition-colors flex items-center gap-2"
              onClick={() => setActiveTab('friends')}
            >
              View Friends
            </button>
          </div>

          <div className="glass rounded-2xl p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Wallet size={14} className="text-brand-green" />
                <div>
                  <h3 className="font-semibold text-sm text-foreground">Wallet Overview</h3>
                  <p className="text-[11px] text-muted-foreground">Manage balances, transfers and currency conversions</p>
                </div>
              </div>
              <span className="text-xs text-muted-foreground">{balances.length} currencies</span>
            </div>

            <div className="grid grid-cols-3 gap-2 mb-4">
              {balances.map(balance => (
                <button
                  key={balance.currency}
                  type="button"
                  onClick={() => setSelectedCurrency(balance.currency)}
                  className={`rounded-xl p-3 text-center transition-all border ${selectedCurrency === balance.currency ? 'border-brand-green bg-green-500/10' : 'border-border bg-secondary hover:border-primary/30'}`}
                >
                  <span className="text-xl block mb-1">{balance.flag}</span>
                  <p className={`font-bold text-sm font-mono mt-1 text-${balance.color}-600`}>
                    {balanceVisible ? `${balance.symbol}${balance.amount.toLocaleString('en', { maximumFractionDigits: 0 })}` : `${balance.symbol}•••`}
                  </p>
                  <p className="text-[10px] text-muted-foreground mt-0.5">{balance.currency}</p>
                </button>
              ))}
            </div>

            <div className="grid grid-cols-3 gap-2">
              {[
                { label: 'Top Up', action: 'topup', icon: Plus, color: 'text-green-400' },
                { label: 'Send', action: 'send', icon: ArrowUpRight, color: 'text-blue-400' },
                { label: 'Exchange', action: 'exchange', icon: RefreshCw, color: 'text-yellow-400' },
                { label: 'Withdraw', action: 'withdraw', icon: ArrowUpRight, color: 'text-red-400' },
              ].map(item => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => {
                    setWalletModal(item.action as 'topup' | 'send' | 'exchange' | 'withdraw');
                    setWalletAmount('');
                  }}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-secondary p-4 text-left hover:border-brand-green transition-colors"
                >
                  <div className={`w-10 h-10 rounded-2xl bg-background/70 ${item.color} flex items-center justify-center`}>
                    <item.icon size={18} />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-foreground">{item.label}</p>
                    <p className="text-[11px] text-muted-foreground mt-1">
                      {item.action === 'topup'
                        ? 'Add funds'
                        : item.action === 'send'
                          ? 'Transfer to contacts'
                          : item.action === 'exchange'
                            ? 'Convert currencies'
                            : 'Withdraw funds'}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="glass rounded-2xl p-4">
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-sm font-semibold text-foreground">Recent Transactions</h4>
              <span className="text-xs text-muted-foreground">Latest 5 records</span>
            </div>
            <div className="space-y-3">
              {isLoading ? Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="flex items-center gap-3 p-3">
                  <Skeleton className="h-10 w-10 rounded-xl" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-48" />
                    <Skeleton className="h-3 w-32" />
                  </div>
                  <Skeleton className="h-8 w-20" />
                </div>
              )) : transactions.slice(0, 5).map(tx => (
                <div key={tx.id} className="flex items-center gap-3 p-3 rounded-xl border border-border bg-background/60">
                  <div className="w-10 h-10 rounded-xl bg-secondary flex items-center justify-center">
                    {txIcon(tx.type)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{tx.description}</p>
                    <div className="flex items-center gap-2 text-[10px] text-muted-foreground mt-1">
                      {statusIcon(tx.status)}
                      <span className="capitalize">{tx.status}</span>
                      <span>•</span>
                      <span>{new Date(tx.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
                      {tx.miniAppId && (
                        <>
                          <span>•</span>
                          <span className="text-brand-green font-medium">via Mini-App</span>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="text-right text-sm font-bold font-mono">
                    <span className={['topup', 'receive'].includes(tx.type) ? 'text-green-400' : 'text-foreground/80'}>
                      {['topup', 'receive'].includes(tx.type) ? '+' : '-'}{tx.currency === 'BDT' ? '৳' : tx.currency === 'USD' ? '$' : '¥'}{tx.amount.toLocaleString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'friends' && (
        <div className="space-y-4">
          <div className="glass rounded-2xl p-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-foreground">Friends ({filteredFriends.length})</h3>
              <div className="relative">
                <input
                  type="text"
                  placeholder="Search friends..."
                  value={searchFriends}
                  onChange={(e) => setSearchFriends(e.target.value)}
                  className="w-48 pl-9 pr-4 py-2 bg-secondary border border-border rounded-xl text-sm focus:border-primary/50 transition-colors"
                />
                <Users className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground h-4 w-4" />
              </div>
            </div>
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {filteredFriends.map((friend) => (
                <div key={friend.id} className="flex items-center gap-3 p-3 rounded-xl hover:bg-secondary transition-colors">
                  <img
                    src={friend.user.avatar}
                    alt={friend.user.name}
                    className="w-10 h-10 rounded-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm text-foreground truncate">{friend.user.name}</p>
                    <p className="text-xs text-muted-foreground truncate">{friend.user.bio || friend.region}</p>
                  </div>
                  {friend.user.isOnline && (
                    <div className="flex items-center gap-1 text-xs text-green-400">
                      <div className="w-2 h-2 bg-green-400 rounded-full" />
                      Online
                    </div>
                  )}
                  <button className="px-3 py-1.5 rounded-lg bg-brand-green/10 text-brand-green text-xs font-medium hover:bg-brand-green/20 transition-colors">
                    Message
                  </button>
                </div>
              ))}
              {filteredFriends.length === 0 && (
                <div className="text-center py-12 text-muted-foreground">
                  <Users className="mx-auto h-12 w-12 mb-2 text-muted-foreground/50" />
                  <p className="text-sm">No friends match your search</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'notifications' && (
        <div className="space-y-4">
          <div className="glass rounded-2xl p-4 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-foreground">
              Notifications ({notifications.filter(n => !n.read).length} new)
            </h3>
            {notifications.some(n => !n.read) && (
              <button
                onClick={markAllNotificationsRead}
                className="text-xs text-brand-green hover:underline font-medium"
              >
                Mark all read
              </button>
            )}
          </div>
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {notifications.map((notif) => (
              <div
                key={notif.id}
                className={`p-3 rounded-xl border transition-all ${notif.read ? 'border-border bg-background/50' : 'border-blue-400/20 bg-blue-500/5 shadow-sm'}`}
                onClick={() => {
                  if (!notif.read) {
                    useAppStore.getState().markNotificationRead(notif.id);
                  }
                }}
              >
                <div className="flex items-start gap-3">
                  <img
                    src={notif.from.avatar || '/default-avatar.png'}
                    alt={notif.from.name}
                    className="w-9 h-9 rounded-full object-cover mt-0.5 flex-shrink-0"
                    referrerPolicy="no-referrer"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">
                      {notif.from.name} {notif.message}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {new Date(notif.createdAt).toLocaleString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        hour: 'numeric',
                        minute: '2-digit'
                      })}
                    </p>
                  </div>
                  {!notif.read && (
                    <div className="w-2 h-2 bg-blue-400 rounded-full flex-shrink-0 mt-1.5" />
                  )}
                </div>
              </div>
            ))}
            {notifications.length === 0 && (
              <div className="text-center py-16 text-muted-foreground">
                <Bell className="mx-auto h-12 w-12 mb-3 text-muted-foreground/50" />
                <p className="text-sm">No notifications yet</p>
                <p className="text-xs mt-1">You'll see updates here</p>
              </div>
            )}
          </div>
        </div>
      )}

      {walletModal && (

        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 p-4" onClick={() => closeWalletModal()}>
          <div className="glass-strong rounded-t-3xl sm:rounded-3xl w-full max-w-md p-6" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="text-sm font-semibold text-foreground">
                  {walletModal === 'topup'
                    ? 'Top Up Wallet'
                    : walletModal === 'send'
                      ? 'Send Money'
                      : walletModal === 'exchange'
                        ? 'Exchange Currency'
                        : 'Withdraw Funds'}
                </p>
                <p className="text-xs text-muted-foreground">
                  {walletModal === 'topup'
                    ? 'Add funds to your selected wallet balance.'
                    : walletModal === 'send'
                      ? 'Send securely to a trusted contact.'
                      : walletModal === 'exchange'
                        ? 'Convert money between your supported wallets.'
                        : 'Withdraw money from your current balance.'}
                </p>
              </div>
              <button onClick={() => closeWalletModal()} className="p-2 rounded-xl bg-secondary text-muted-foreground hover:text-foreground transition-colors" title="Close" aria-label="Close wallet modal">
                <X size={16} />
              </button>
            </div>

            <div className="space-y-4">
              {walletModal !== 'exchange' && (
                <div>
                  <p className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground mb-2">Currency</p>
                  <div className="grid grid-cols-3 gap-2">
                    {balances.map(balance => (
                      <button
                        key={balance.currency}
                        onClick={() => setSelectedCurrency(balance.currency)}
                        className={`rounded-2xl border px-3 py-2 text-sm font-semibold transition-all ${selectedCurrency === balance.currency ? 'border-brand-green bg-green-500/10 text-foreground' : 'border-border bg-secondary text-muted-foreground hover:border-primary/30'}`}
                      >
                        {balance.currency}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {walletModal === 'exchange' && (
                <div className="space-y-3">
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground mb-2">From</p>
                    <div className="grid grid-cols-3 gap-2">
                      {(['BDT', 'USD', 'CNY'] as Currency[]).map(curr => (
                        <button
                          key={curr}
                          onClick={() => setWalletFromCurrency(curr)}
                          className={`rounded-2xl border px-3 py-2 text-sm font-semibold transition-all ${walletFromCurrency === curr ? 'border-brand-green bg-green-500/10 text-foreground' : 'border-border bg-secondary text-muted-foreground hover:border-primary/30'}`}
                        >
                          {curr}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground mb-2">To</p>
                    <div className="grid grid-cols-3 gap-2">
                      {(['BDT', 'USD', 'CNY'] as Currency[]).map(curr => (
                        <button
                          key={curr}
                          onClick={() => setWalletToCurrency(curr)}
                          className={`rounded-2xl border px-3 py-2 text-sm font-semibold transition-all ${walletToCurrency === curr ? 'border-brand-green bg-green-500/10 text-foreground' : 'border-border bg-secondary text-muted-foreground hover:border-primary/30'}`}
                        >
                          {curr}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {walletModal === 'send' && (
                <div>
                  <p className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground mb-2">Recipient</p>
                  <div className="grid grid-cols-2 gap-2">
                    {CONTACTS.slice(0, 4).map(contact => (
                      <button
                        key={contact.id}
                        onClick={() => setWalletRecipient(contact)}
                        className={`rounded-2xl border p-3 text-left transition-all ${walletRecipient?.id === contact.id ? 'border-brand-green bg-green-500/10' : 'border-border bg-secondary hover:border-primary/30'}`}
                      >
                        <p className="text-sm font-semibold text-foreground">{contact.nickname || contact.user?.name}</p>
                        <p className="text-[11px] text-muted-foreground">{contact.region}</p>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <label className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground mb-2 block">Amount</label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground font-bold">
                    {walletModal === 'exchange'
                      ? walletFromCurrency === 'BDT' ? '৳' : walletFromCurrency === 'USD' ? '$' : '¥'
                      : selectedCurrency === 'BDT' ? '৳' : selectedCurrency === 'USD' ? '$' : '¥'}
                  </span>
                  <input
                    type="number"
                    value={walletAmount}
                    onChange={e => setWalletAmount(e.target.value)}
                    placeholder="0.00"
                    step="0.01"
                    min="0"
                    aria-label="Transaction amount"
                    className="w-full bg-secondary border border-border rounded-xl pl-10 pr-4 py-3.5 text-foreground text-xl font-mono outline-none focus:border-primary transition-colors"
                  />
                </div>
              </div>

              {walletModal === 'exchange' && walletExchangePreview() !== null && (
                <div className="rounded-2xl border border-green-500/20 bg-green-500/5 p-3 text-sm text-foreground">
                  {`Receive approximately ${walletToCurrency === 'BDT' ? '৳' : walletToCurrency === 'USD' ? '$' : '¥'}${walletExchangePreview()}`}
                </div>
              )}

              <button
                onClick={walletModal === 'topup'
                  ? handleWalletTopUp
                  : walletModal === 'send'
                    ? handleWalletSend
                    : walletModal === 'withdraw'
                      ? handleWalletWithdraw
                      : handleWalletExchange}
                className="w-full py-3.5 rounded-xl gradient-green text-white font-semibold hover:opacity-90 transition-opacity"
              >
                {walletModal === 'topup'
                  ? 'Top Up Now'
                  : walletModal === 'send'
                    ? 'Send Now'
                    : walletModal === 'withdraw'
                      ? 'Withdraw Now'
                      : 'Exchange Now'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Settings & Logout ── */}
      <div className="grid grid-cols-2 gap-3">
        <button
          onClick={() => setShowSettings(true)}
          className="glass rounded-2xl p-4 flex items-center gap-3 card-hover hover:border-primary/20"
        >
          <div className="w-9 h-9 rounded-xl bg-secondary flex items-center justify-center">
            <Settings size={16} className="text-muted-foreground" />
          </div>
          <div className="text-left">
            <p className="text-sm font-medium text-foreground">Settings</p>
            <p className="text-xs text-muted-foreground">Account & privacy</p>
          </div>
        </button>
        <button
          onClick={() => toast.success('Logged out successfully!')}
          className="glass rounded-2xl p-4 flex items-center gap-3 card-hover hover:border-red-500/20"
        >
          <div className="w-9 h-9 rounded-xl bg-red-500/10 flex items-center justify-center">
            <LogOut size={16} className="text-red-400" />
          </div>
          <div className="text-left">
            <p className="text-sm font-medium text-foreground">Sign Out</p>
            <p className="text-xs text-muted-foreground">Log out securely</p>
          </div>
        </button>
      </div>
    </div>
  );
};

export default ProfilePage;
