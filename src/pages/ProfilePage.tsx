import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import QRCodeGenerator from '@/components/ui/qr-code-generator';
import { Skeleton } from '@/components/ui/skeleton';
import { Transaction, Currency, Contact } from '@/types';

type WalletModal = 'topup' | 'send' | 'withdraw' | 'exchange';

import { useAuth } from '@/hooks/useAuth';
import { useLanguage } from '@/hooks/useLanguage';
import {
  useCurrentUser,
  useUserPosts,
  useTransactions,
  useContacts,
  useNotifications,
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useUpdateBalance,
  useAddTransaction,
  useUpdateProfile,
  useUploadFile,
  getCurrentUserId,
  useSettings,
  useUpdateSettings,
  useBalances
} from '@/lib/api';

import {
  MapPin, Calendar, Edit3, Users, Heart, Wallet, Grid, Bookmark,
  Share2, Settings, LogOut, Camera, QrCode, X, Copy, Shield,
  Bell, Lock, Globe, Moon, HelpCircle, ChevronRight, Star,
  Award, Zap, TrendingUp, Eye, EyeOff, Languages, UserCheck,
  Gift, Plus, ArrowDownLeft, ArrowUpRight, RefreshCw, CheckCircle,
  Clock, XCircle, Loader2, ArrowUp, Image as ImageIcon
} from 'lucide-react';
import FeedPost from '@/components/features/FeedPost';
import { toast } from 'sonner';

import { formatCurrency, formatChatTime, timeAgo, formatNumber } from '@/lib/utils';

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

const EXCHANGE_RATES: Record<string, number> = {
  'USD_BDT': 110.5,
  'BDT_USD': 1 / 110.5,
  'USD_CNY': 7.24,
  'CNY_USD': 1 / 7.24,
  'BDT_CNY': 7.24 / 110.5,
  'CNY_BDT': 110.5 / 7.24,
};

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

const TAB_CONFIG: { id: ProfileTab; label: string; icon: typeof Grid }[] = [
  { id: 'posts', label: 'Posts', icon: Grid },
  { id: 'media', label: 'Media', icon: ImageIcon },
  { id: 'saved', label: 'Saved', icon: Bookmark },
  { id: 'wallet', label: 'Wallet', icon: Wallet },
  { id: 'friends', label: 'Friends', icon: Users },
  { id: 'notifications', label: 'Alerts', icon: Bell },
];

const ProfilePage = () => {
  const [activeTab, setActiveTab] = useState<ProfileTab>('posts');
  const [showQR, setShowQR] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showEditProfile, setShowEditProfile] = useState(false);
  const [selectedMomentIndex, setSelectedMomentIndex] = useState<number | null>(null);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const coverInputRef = useRef<HTMLInputElement>(null);
  const mainRef = useRef<HTMLDivElement>(null);

  const { signOut } = useAuth();
  const { language, setLanguage } = useLanguage();
  const { data: currentUser, isLoading: userLoading } = useCurrentUser();
  const { data: userPosts = [], isLoading: postsLoading } = useUserPosts(currentUser?.id);
  const { data: contacts = [], isLoading: contactsLoading } = useContacts();
  const { data: balancesData, isLoading: balancesLoading } = useBalances();
  const { data: transactionsData = [], isLoading: transactionsLoading } = useTransactions();
  const balances = useMemo(() => balancesData || [], [balancesData]);
  const transactions = useMemo(() => transactionsData || [], [transactionsData]);
  const isLoading = userLoading || postsLoading || contactsLoading || balancesLoading || transactionsLoading;

  const updateBalance = useUpdateBalance();
  const addTransaction = useAddTransaction();
  const markNotificationRead = useMarkNotificationRead();
  const markAllNotificationsRead = useMarkAllNotificationsRead();
  const { data: notifications = [] } = useNotifications();

  const [activeSettingPanel, setActiveSettingPanel] = useState<string | null>(null);

  const defaultPrivacy = {
    showOnlineStatus: true,
    showLastSeen: true,
    allowFriendRequests: true,
    profileVisible: true,
  };
  const { data: privacySettings = defaultPrivacy } = useSettings('privacy_settings', defaultPrivacy);
  const updatePrivacySettings = useUpdateSettings('privacy_settings');

  const defaultNotifications = {
    pushEnabled: true,
    emailEnabled: true,
    messagePreview: true,
    soundEnabled: true,
  };
  const { data: notificationSettings = defaultNotifications } = useSettings('notification_settings', defaultNotifications);
  const updateNotificationSettings = useUpdateSettings('notification_settings');

  const defaultAppearance = {
    theme: 'dark' as const,
    compactMode: false,
    animationsEnabled: true,
    balanceVisible: true,
  };
  const { data: appearanceSettings = defaultAppearance } = useSettings('appearance_settings', defaultAppearance);
  const updateAppearanceSettings = useUpdateSettings('appearance_settings');
  const balanceVisible = appearanceSettings.balanceVisible;

  const toggleBalanceVisibility = useCallback(() => {
    updateAppearanceSettings.mutate({
      ...appearanceSettings,
      balanceVisible: !balanceVisible
    });
  }, [appearanceSettings, balanceVisible, updateAppearanceSettings]);

  const defaultPreferences = {
    primary_currency: 'BDT' as Currency,
    language: 'en' as const,
  };
  const { data: userPreferences = defaultPreferences } = useSettings('user_preferences', defaultPreferences);
  const updatePreferences = useUpdateSettings('user_preferences');
  const primaryCurrency = userPreferences.primary_currency;

  const defaultSecurity = {
    twoFactorEnabled: false,
    pinEnabled: false,
    biometricEnabled: false,
  };
  const { data: securitySettings = defaultSecurity } = useSettings('security_settings', defaultSecurity);
  const updateSecuritySettings = useUpdateSettings('security_settings');

  const [walletRecipient, setWalletRecipient] = useState<Contact | null>(null);

  const [profileName, setProfileName] = useState<string>('');
  const [profileBio, setProfileBio] = useState<string>('');
  const coverImage = currentUser?.cover_url;
  const [searchFriends, setSearchFriends] = useState('');

  const [walletAmount, setWalletAmount] = useState('');
  const [selectedCurrency, setSelectedCurrency] = useState<Currency>('USD');
  const [walletModal, setWalletModal] = useState<WalletModal | null>(null);
  const [walletFromCurrency, setWalletFromCurrency] = useState<Currency>('USD');
  const [walletToCurrency, setWalletToCurrency] = useState<Currency>('BDT');

  const closeWalletModal = useCallback(() => setWalletModal(null), []);

  // Scroll listener for back-to-top + sticky header
  useEffect(() => {
    const handleScroll = () => {
      setShowScrollTop(window.scrollY > 400);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    if (currentUser) {
      setProfileName(currentUser.name);
      setProfileBio(currentUser.bio);
    }
  }, [currentUser]);

  // Reset search when leaving friends tab
  useEffect(() => {
    if (activeTab !== 'friends') setSearchFriends('');
  }, [activeTab]);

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

  const handleMarkAllRead = () => {
    markAllNotificationsRead.mutate();
    toast.success('All notifications marked as read');
  };

  const filteredFriends = contacts.filter(c =>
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
  const walletExchangePreview = useMemo(() => {
    const value = Number(walletAmount);
    if (!value || isNaN(value) || walletFromCurrency === walletToCurrency) return null;
    const rate = EXCHANGE_RATES[`${walletFromCurrency}_${walletToCurrency}`] ?? 0;
    return +(value * rate).toFixed(2);
  }, [walletAmount, walletFromCurrency, walletToCurrency]);

  const postCount = userPosts.length;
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

    updateBalance.mutate({ currency: selectedCurrency, delta: amount });
    addTransaction.mutate({
      type: 'topup' as const,
      currency: selectedCurrency,
      amount,
      description: `Top up ${selectedCurrency} wallet`,
      status: 'completed' as const,
    });
    toast.success(`Added ${selectedCurrency} funds successfully`);
    closeWalletModal();
  }, [walletAmount, selectedCurrency, updateBalance, addTransaction, closeWalletModal]);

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
    updateBalance.mutate({ currency: selectedCurrency, delta: -amount });
    addTransaction.mutate({
      type: 'send' as const,
      currency: selectedCurrency,
      amount,
      description: `Sent to ${walletRecipient?.user?.name || 'contact'}`,
      status: 'completed' as const,
    });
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
    updateBalance.mutate({ currency: selectedCurrency, delta: -amount });
    addTransaction.mutate({
      type: 'withdraw' as const,
      currency: selectedCurrency,
      amount,
      description: `Withdrawn from ${selectedCurrency} wallet`,
      status: 'completed' as const,
    });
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

    updateBalance.mutate({ currency: walletFromCurrency, delta: -amount });
    const targetBalance = balances.find(b => b.currency === walletToCurrency);
    if (targetBalance) {
      updateBalance.mutate({ currency: walletToCurrency, delta: converted });
    }
    addTransaction.mutate({
      type: 'exchange' as const,
      currency: walletFromCurrency,
      amount,
      targetCurrency: walletToCurrency,
      targetAmount: converted,
      description: `Exchanged ${walletFromCurrency} → ${walletToCurrency}`,
      status: 'completed' as const,
    });
    toast.success(`Converted ${walletFromCurrency} to ${walletToCurrency}`);
    closeWalletModal();
  }, [walletAmount, walletFromCurrency, walletToCurrency, balances, updateBalance, addTransaction, closeWalletModal]);

  const handleShareProfile = async () => {
    const shareUrl = `https://ouchat.app/${currentUser?.username?.replace('@', '') || ''}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast.success('Profile link copied!');
    } catch {
      toast.error('Copy failed, please try again.');
    }
  };

  const updateProfileMutation = useUpdateProfile();
  const uploadFileMutation = useUploadFile();

  const handleCoverChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const path = `${currentUser?.id}/cover_${Date.now()}.png`;
      const url = await uploadFileMutation.mutateAsync({
        bucket: 'profiles',
        path,
        file
      });

      await updateProfileMutation.mutateAsync({ cover_url: url });
      toast.success('Cover photo updated!');
    } catch (error) {
      console.error('Upload error:', error);
      toast.error('Failed to upload image');
    }
  };

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const userId = await getCurrentUserId();
      const path = `${userId}/avatar_${Date.now()}.png`;
      const url = await uploadFileMutation.mutateAsync({
        bucket: 'avatars',
        path,
        file
      });

      await updateProfileMutation.mutateAsync({ avatar: url });
      toast.success('Avatar updated!');
    } catch (error) {
      console.error('Upload error:', error);
      toast.error('Failed to upload image');
    }
  };

  const handleSaveProfile = useCallback(async () => {
    try {
      await updateProfileMutation.mutateAsync({
        name: profileName,
        bio: profileBio,
        avatar: currentUser?.avatar,
      });
      setShowEditProfile(false);
      toast.success('Profile updated successfully!');
    } catch (error) {
      console.error('Error updating profile:', error);
      toast.error('Failed to update profile');
    }
  }, [profileName, profileBio, currentUser, updateProfileMutation]);

  const handleSignOut = useCallback(async () => {
    await signOut();
    toast.success('Logged out successfully!');
  }, [signOut]);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // ── Loading Skeleton ──────────────────────────────────────────
  if (isLoading && !currentUser) {
    return (
      <div className="space-y-5 pb-24" ref={mainRef}>
        <div className="glass rounded-2xl overflow-hidden">
          <Skeleton className="h-48 w-full rounded-none" />
          <div className="px-4 pb-4">
            <div className="flex items-end justify-between -mt-10 mb-3">
              <Skeleton className="w-20 h-20 rounded-2xl" />
            </div>
            <Skeleton className="h-6 w-40 mb-2" />
            <Skeleton className="h-4 w-24 mb-4" />
            <div className="grid grid-cols-4 gap-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-16 rounded-xl" />
              ))}
            </div>
          </div>
        </div>
        <div className="glass rounded-2xl p-4 space-y-3">
          <Skeleton className="h-5 w-32" />
          <div className="grid grid-cols-3 gap-2">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-20 rounded-xl" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  // ── Settings Panels ───────────────────────────────────────────
  const renderPrivacySettings = () => (
    <div className="space-y-4 animate-in slide-in-from-right duration-300">
      <div className="flex items-center gap-3 mb-2">
        <button onClick={() => setActiveSettingPanel(null)} className="p-2 rounded-xl bg-secondary text-muted-foreground hover:text-foreground" aria-label="Close privacy settings">
          <ChevronRight size={16} className="rotate-180" />
        </button>
        <h3 className="font-bold text-lg">Privacy Settings</h3>
      </div>
      <div className="glass rounded-2xl overflow-hidden divide-y divide-border/30">
        {[
          { key: 'showOnlineStatus', label: 'Show Online Status', desc: 'Let others see when you are active' },
          { key: 'showLastSeen', label: 'Show Last Seen', desc: 'Display your last active time' },
          { key: 'allowFriendRequests', label: 'Allow Friend Requests', desc: 'Receive requests from anyone' },
          { key: 'profileVisible', label: 'Profile Visibility', desc: 'Make your profile public' },
        ].map((item) => (
          <div key={item.key} className="flex items-center justify-between p-4">
            <div>
              <p className="text-sm font-medium">{item.label}</p>
              <p className="text-[11px] text-muted-foreground">{item.desc}</p>
            </div>
            <button
              onClick={() => updatePrivacySettings.mutate({ ...privacySettings, [item.key]: !privacySettings[item.key as keyof typeof privacySettings] })}
              className={`w-10 h-5 rounded-full relative transition-colors ${privacySettings[item.key as keyof typeof privacySettings] ? 'bg-primary' : 'bg-secondary'}`}
              aria-label={`Toggle ${item.label}`}
            >
              <div className={`absolute top-1 w-3 h-3 rounded-full bg-white transition-all ${privacySettings[item.key as keyof typeof privacySettings] ? 'left-6' : 'left-1'}`} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );

  const renderSecuritySettings = () => (
    <div className="space-y-4 animate-in slide-in-from-right duration-300">
      <div className="flex items-center gap-3 mb-2">
        <button onClick={() => setActiveSettingPanel(null)} className="p-2 rounded-xl bg-secondary text-muted-foreground hover:text-foreground" aria-label="Close security settings">
          <ChevronRight size={16} className="rotate-180" />
        </button>
        <h3 className="font-bold text-lg">Security Settings</h3>
      </div>
      <div className="glass rounded-2xl overflow-hidden divide-y divide-border/30">
        {[
          { key: 'twoFactorEnabled', label: 'Two-Factor Authentication', desc: 'Secure your account with 2FA' },
          { key: 'pinEnabled', label: 'App PIN Lock', desc: 'Require PIN to open the app' },
          { key: 'biometricEnabled', label: 'Biometric Unlock', desc: 'Use FaceID or Fingerprint' },
        ].map((item) => (
          <div key={item.key} className="flex items-center justify-between p-4">
            <div>
              <p className="text-sm font-medium">{item.label}</p>
              <p className="text-[11px] text-muted-foreground">{item.desc}</p>
            </div>
            <button
              onClick={() => updateSecuritySettings.mutate({ ...securitySettings, [item.key]: !securitySettings[item.key as keyof typeof securitySettings] })}
              className={`w-10 h-5 rounded-full relative transition-colors ${securitySettings[item.key as keyof typeof securitySettings] ? 'bg-primary' : 'bg-secondary'}`}
              aria-label={`Toggle ${item.label}`}
            >
              <div className={`absolute top-1 w-3 h-3 rounded-full bg-white transition-all ${securitySettings[item.key as keyof typeof securitySettings] ? 'left-6' : 'left-1'}`} />
            </button>
          </div>
        ))}
        <button className="w-full text-left p-4 hover:bg-secondary/40 transition-colors">
          <p className="text-sm font-medium text-red-400">Change Password</p>
          <p className="text-[11px] text-muted-foreground">Last changed 3 months ago</p>
        </button>
      </div>
    </div>
  );

  const renderNotificationSettings = () => (
    <div className="space-y-4 animate-in slide-in-from-right duration-300">
      <div className="flex items-center gap-3 mb-2">
        <button onClick={() => setActiveSettingPanel(null)} className="p-2 rounded-xl bg-secondary text-muted-foreground hover:text-foreground" aria-label="Close notification settings">
          <ChevronRight size={16} className="rotate-180" />
        </button>
        <h3 className="font-bold text-lg">Notifications</h3>
      </div>
      <div className="glass rounded-2xl overflow-hidden divide-y divide-border/30">
        {[
          { key: 'pushEnabled', label: 'Push Notifications', desc: 'Receive alerts on your device' },
          { key: 'emailEnabled', label: 'Email Alerts', desc: 'Get updates in your inbox' },
          { key: 'messagePreview', label: 'Message Preview', desc: 'Show content in notifications' },
          { key: 'soundEnabled', label: 'Notification Sound', desc: 'Play sound for new messages' },
        ].map((item) => (
          <div key={item.key} className="flex items-center justify-between p-4">
            <div>
              <p className="text-sm font-medium">{item.label}</p>
              <p className="text-[11px] text-muted-foreground">{item.desc}</p>
            </div>
            <button
              onClick={() => updateNotificationSettings.mutate({ ...notificationSettings, [item.key]: !notificationSettings[item.key as keyof typeof notificationSettings] })}
              className={`w-10 h-5 rounded-full relative transition-colors ${notificationSettings[item.key as keyof typeof notificationSettings] ? 'bg-primary' : 'bg-secondary'}`}
              aria-label={`Toggle ${item.label}`}
            >
              <div className={`absolute top-1 w-3 h-3 rounded-full bg-white transition-all ${notificationSettings[item.key as keyof typeof notificationSettings] ? 'left-6' : 'left-1'}`} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );

  const renderLanguageSettings = () => (
    <div className="space-y-4 animate-in slide-in-from-right duration-300">
      <div className="flex items-center gap-3 mb-2">
        <button onClick={() => setActiveSettingPanel(null)} className="p-2 rounded-xl bg-secondary text-muted-foreground hover:text-foreground" aria-label="Close language settings">
          <ChevronRight size={16} className="rotate-180" />
        </button>
        <h3 className="font-bold text-lg">Language & Region</h3>
      </div>
      <div className="glass rounded-2xl overflow-hidden divide-y divide-border/30">
        {(
          [
            { code: 'en', label: 'English', sub: 'United States' },
            { code: 'bn', label: 'Bengali', sub: 'Bangladesh' },
            { code: 'cn', label: 'Chinese', sub: 'China' },
          ] as const
        ).map((lang) => (
          <button
            key={lang.code}
            onClick={() => {
              setLanguage(lang.code);
              toast.success(`Language changed to ${lang.label}`);
            }}
            className="w-full flex items-center justify-between p-4 hover:bg-secondary/40 transition-colors"
          >
            <div>
              <p className="text-sm font-medium">{lang.label}</p>
              <p className="text-[11px] text-muted-foreground">{lang.sub}</p>
            </div>
            {language === lang.code && <CheckCircle size={16} className="text-primary" />}
          </button>
        ))}
      </div>
    </div>
  );

  const renderAppearanceSettings = () => (
    <div className="space-y-4 animate-in slide-in-from-right duration-300">
      <div className="flex items-center gap-3 mb-2">
        <button onClick={() => setActiveSettingPanel(null)} className="p-2 rounded-xl bg-secondary text-muted-foreground hover:text-foreground" aria-label="Close appearance settings">
          <ChevronRight size={16} className="rotate-180" />
        </button>
        <h3 className="font-bold text-lg">Appearance</h3>
      </div>
      <div className="glass rounded-2xl overflow-hidden divide-y divide-border/30">
        <div className="p-4">
          <p className="text-sm font-medium mb-3">Theme</p>
          <div className="grid grid-cols-3 gap-2">
            {(['light', 'dark', 'system'] as const).map((t) => (
              <button
                key={t}
                onClick={() => updateAppearanceSettings.mutate({ ...appearanceSettings, theme: t })}
                className={`py-2 rounded-xl border text-xs font-medium capitalize transition-all ${appearanceSettings.theme === t ? 'bg-primary border-primary text-white shadow-lg shadow-primary/20' : 'bg-secondary/50 border-border text-muted-foreground'}`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>
        <div className="flex items-center justify-between p-4">
          <div>
            <p className="text-sm font-medium">Compact Mode</p>
            <p className="text-[11px] text-muted-foreground">Show more content at once</p>
          </div>
          <button
            onClick={() => updateAppearanceSettings.mutate({ ...appearanceSettings, compactMode: !appearanceSettings.compactMode })}
            className={`w-10 h-5 rounded-full relative transition-colors ${appearanceSettings.compactMode ? 'bg-primary' : 'bg-secondary'}`}
          >
            <div className={`absolute top-1 w-3 h-3 rounded-full bg-white transition-all ${appearanceSettings.compactMode ? 'left-6' : 'left-1'}`} />
          </button>
        </div>
      </div>
    </div>
  );

  const renderCurrencySettings = () => (
    <div className="space-y-4 animate-in slide-in-from-right duration-300">
      <div className="flex items-center gap-3 mb-2">
        <button onClick={() => setActiveSettingPanel(null)} className="p-2 rounded-xl bg-secondary text-muted-foreground hover:text-foreground">
          <ChevronRight size={16} className="rotate-180" />
        </button>
        <h3 className="font-bold text-lg">Currency Display</h3>
      </div>
      <div className="glass rounded-2xl overflow-hidden divide-y divide-border/30">
        {(['USD', 'BDT', 'CNY'] as Currency[]).map((curr) => (
          <button
            key={curr}
            onClick={() => {
              updatePreferences.mutate({ ...userPreferences, primary_currency: curr });
              toast.success(`Primary currency set to ${curr}`);
            }}
            className="w-full flex items-center justify-between p-4 hover:bg-secondary/40 transition-colors"
          >
            <div>
              <p className="text-sm font-medium">{curr}</p>
              <p className="text-[11px] text-muted-foreground">{curr === 'BDT' ? 'Bangladeshi Taka' : curr === 'USD' ? 'US Dollar' : 'Chinese Yuan'}</p>
            </div>
            {primaryCurrency === curr && <CheckCircle size={16} className="text-primary" />}
          </button>
        ))}
      </div>
    </div>
  );

  const renderHelpCenter = () => (
    <div className="space-y-4 animate-in slide-in-from-right duration-300">
      <div className="flex items-center gap-3 mb-2">
        <button onClick={() => setActiveSettingPanel(null)} className="p-2 rounded-xl bg-secondary text-muted-foreground hover:text-foreground" aria-label="Close help center">
          <ChevronRight size={16} className="rotate-180" />
        </button>
        <h3 className="font-bold text-lg">Help Center</h3>
      </div>
      <div className="glass rounded-2xl overflow-hidden divide-y divide-border/30">
        {[
          { label: 'FAQs', sub: 'Frequently asked questions' },
          { label: 'Contact Support', sub: 'Talk to our team' },
          { label: 'Terms of Service', sub: 'Our legal agreement' },
          { label: 'Privacy Policy', sub: 'How we use your data' },
        ].map((item) => (
          <button key={item.label} className="w-full text-left p-4 hover:bg-secondary/40 transition-colors">
            <p className="text-sm font-medium">{item.label}</p>
            <p className="text-[11px] text-muted-foreground">{item.sub}</p>
          </button>
        ))}
      </div>
    </div>
  );

  const renderReferralProgram = () => (
    <div className="space-y-4 animate-in slide-in-from-right duration-300">
      <div className="flex items-center gap-3 mb-2">
        <button onClick={() => setActiveSettingPanel(null)} className="p-2 rounded-xl bg-secondary text-muted-foreground hover:text-foreground" aria-label="Close referral program">
          <ChevronRight size={16} className="rotate-180" />
        </button>
        <h3 className="font-bold text-lg">Referral Program</h3>
      </div>
      <div className="glass rounded-2xl p-6 text-center space-y-4 bg-gradient-to-br from-primary/10 to-blue-500/10 border-primary/20">
        <div className="w-16 h-16 rounded-2xl bg-primary/20 text-primary flex items-center justify-center mx-auto">
          <Gift size={32} />
        </div>
        <div>
          <h4 className="font-bold text-lg">Invite Friends & Earn</h4>
          <p className="text-xs text-muted-foreground max-w-[200px] mx-auto mt-1">Get ৳200 for every friend who joins and completes their first transfer.</p>
        </div>
        <div className="bg-secondary/50 rounded-xl p-3 flex items-center justify-between border border-border">
          <span className="text-sm font-mono font-bold text-primary uppercase">OUCHAT2024</span>
          <button onClick={() => { navigator.clipboard.writeText('OUCHAT2024'); toast.success('Code copied!'); }} className="p-1.5 rounded-lg bg-primary/20 text-primary hover:bg-primary/30 transition-colors" aria-label="Copy referral code">
            <Copy size={14} />
          </button>
        </div>
        <button className="w-full py-3 rounded-xl gradient-green text-white font-bold text-sm">Share Invite Link</button>
      </div>
    </div>
  );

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
          <img src={currentUser?.avatar || '/placeholder.svg'} alt={currentUser?.name || 'User'}
            className="w-16 h-16 rounded-2xl mx-auto object-cover border-2 border-border"
            referrerPolicy="no-referrer" />
          <div>
            <h2 className="font-bold text-foreground">{currentUser?.name || 'User'}</h2>
            <p className="text-xs text-muted-foreground">{currentUser?.username || 'user'}</p>
          </div>
          {/* QR Code */}
          <div className="bg-white rounded-2xl p-4 mx-auto">
            <QRCodeGenerator
              data={`ouchat://${currentUser?.username?.replace('@', '') || ''}`}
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
        {activeSettingPanel === 'Privacy Settings' ? renderPrivacySettings() :
          activeSettingPanel === 'Security' ? renderSecuritySettings() :
            activeSettingPanel === 'Notifications' ? renderNotificationSettings() :
              activeSettingPanel === 'Language & Region' ? renderLanguageSettings() :
                activeSettingPanel === 'Appearance' ? renderAppearanceSettings() :
                  activeSettingPanel === 'Currency Display' ? renderCurrencySettings() :
                    activeSettingPanel === 'Help Center' ? renderHelpCenter() :
                      activeSettingPanel === 'Referral Program' ? renderReferralProgram() : (
                        <>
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
                              src={currentUser?.avatar || '/placeholder.svg'}
                              alt={currentUser?.name || 'User'}
                              className="w-14 h-14 rounded-2xl object-cover border-2 border-border"
                              referrerPolicy="no-referrer"
                            />
                            <div>
                              <p className="font-bold text-foreground">{currentUser?.name || 'User'}</p>
                              <p className="text-sm text-muted-foreground">{currentUser?.username || 'user'}</p>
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
                                    onClick={() => {
                                      if (item.label === 'Edit Profile') setShowEditProfile(true);
                                      else setActiveSettingPanel(item.label);
                                    }}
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
                            onClick={async () => {
                              await signOut();
                              toast.success('Logged out successfully!');
                            }}
                            className="w-full py-3.5 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-400 font-semibold text-sm flex items-center justify-center gap-2 hover:bg-red-500/15 transition-colors"
                          >
                            <LogOut size={15} />
                            Sign Out
                          </button>

                          <p className="text-center text-[11px] text-muted-foreground">OuChat v1.0.0 • Made with ❤️</p>
                        </>
                      )}
      </div>
    );
  }

  // ── Main Profile ──────────────────────────────────────────────
  return (
    <div className="space-y-4">
      {showEditProfile && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="glass rounded-3xl w-full max-w-md p-6" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="text-lg font-semibold text-foreground">Edit Profile</p>
                <p className="text-xs text-muted-foreground">Update your photo, name and bio.</p>
              </div>
              <button onClick={() => setShowEditProfile(false)} className="p-2 rounded-xl bg-secondary text-muted-foreground hover:text-foreground transition-colors" title="Close" aria-label="Close edit profile modal">
                <X size={16} />
              </button>
            </div>

            <div className="flex flex-col items-center gap-4 mb-6">
              <div className="relative group">
                <img
                  src={currentUser?.avatar || '/placeholder.svg'}
                  alt="Profile"
                  className="w-24 h-24 rounded-[32px] object-cover border-4 border-background shadow-xl"
                />
                <label className="absolute inset-0 flex items-center justify-center bg-black/40 rounded-[32px] opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer">
                  <Camera size={24} className="text-white" />
                  <input type="file" className="hidden" accept="image/*" onChange={handleAvatarChange} disabled={uploadFileMutation.isPending} aria-label="Upload profile picture" />
                </label>
                {uploadFileMutation.isPending && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/40 rounded-[32px]">
                    <Loader2 size={24} className="text-white animate-spin" />
                  </div>
                )}
              </div>
              <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-widest">Tap to change photo</p>
            </div>

            <div className="space-y-4">
              <div>
                <label htmlFor="profile-name" className="sr-only">Profile name</label>
                <input
                  id="profile-name"
                  value={profileName}
                  onChange={e => setProfileName(e.target.value)}
                  placeholder="Name"
                  className="w-full bg-secondary border border-border rounded-2xl px-4 py-3 text-sm text-foreground outline-none focus:border-primary/50 transition-colors"
                />
              </div>
              <div>
                <label htmlFor="profile-bio" className="sr-only">Profile bio</label>
                <textarea
                  id="profile-bio"
                  value={profileBio}
                  onChange={e => setProfileBio(e.target.value)}
                  placeholder="Bio"
                  className="w-full bg-secondary border border-border rounded-2xl px-4 py-3 text-sm text-foreground outline-none focus:border-primary/50 transition-colors resize-none h-28"
                />
              </div>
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
          <input
            type="file"
            ref={coverInputRef}
            className="hidden"
            accept="image/*"
            onChange={handleCoverChange}
          />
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
                src={currentUser?.avatar || '/placeholder.svg'}
                alt={currentUser?.name || 'User'}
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
          <p className="text-sm text-muted-foreground">{currentUser?.username || 'user'}</p>
          <p className="text-sm text-foreground/80 leading-relaxed mt-1.5 mb-3">{profileBio}</p>

          <div className="flex flex-wrap gap-3 text-xs text-muted-foreground mb-4">
            <div className="flex items-center gap-1.5">
              <MapPin size={11} className="text-brand-green" />
              <span>Dhaka, Bangladesh</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Calendar size={11} className="text-brand-green" />
              <span>Joined {currentUser?.joinedAt ? new Date(currentUser.joinedAt).toLocaleDateString('en-US', { month: 'short', year: 'numeric' }) : 'Jan 2024'}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Globe size={11} className="text-brand-green" />
              <span>{(currentUser?.username || 'user').replace('@', '')}.ouchat.app</span>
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
              { label: 'Followers', value: formatNumber(currentUser?.followers || 0), icon: Users },
              { label: 'Following', value: formatNumber(currentUser?.following || 0), icon: Heart },
              { label: 'Wallet Value', value: balanceVisible ? formatCurrency(totalBalance, 'USD', true) : '••••', icon: Wallet, green: true },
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
              onClick={toggleBalanceVisibility}
              className="p-1.5 rounded-lg bg-secondary text-muted-foreground hover:text-foreground transition-colors"
              title="Toggle balance visibility"
              aria-label="Toggle balance visibility"
            >
              {balanceVisible ? <Eye size={13} /> : <EyeOff size={13} />}
            </button>
            <span className="text-xs text-brand-green font-medium font-mono">
              {balanceVisible ? `≈ ${formatCurrency(totalBalance, 'USD', true)}` : '≈ $•••••'}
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
                {balanceVisible ? formatCurrency(b.amount, b.currency, true) : `${b.symbol}•••`}
              </p>
              <p className="text-[10px] text-muted-foreground mt-0.5">{b.currency}</p>
            </button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-2">
          {[
            { label: 'Top Up', action: 'topup', icon: Plus, color: 'text-green-400' },
            { label: 'Send', action: 'send', icon: ArrowUpRight, color: 'text-blue-400' },
            { label: 'Exchange', action: 'exchange', icon: RefreshCw, color: 'text-yellow-400' },
            { label: 'Withdraw', action: 'withdraw', icon: ArrowUpRight, color: 'text-red-400' },
          ].map(item => (
            <button
              key={item.label}
              type="button"
              data-testid={`wallet-action-${item.action}`}
              onClick={() => {
                setWalletModal(item.action as WalletModal);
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
          <span className="text-xs text-brand-green">{contacts.length} contacts</span>
        </div>
        <div className="flex gap-3 overflow-x-auto scrollbar-thin">
          {contacts.slice(0, 8).map(c => (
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
          {contacts.length > 8 && (
            <button
              onClick={() => setActiveTab('friends')}
              className="flex flex-col items-center gap-1.5 flex-shrink-0"
              aria-label="View all friends"
            >
              <div className="w-12 h-12 rounded-full bg-secondary border-2 border-border flex items-center justify-center">
                <ChevronRight size={16} className="text-muted-foreground" />
              </div>
              <p className="text-[10px] text-muted-foreground">View All</p>
            </button>
          )}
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

      {/* ── Scrollable Tab Pills ── */}
      <div className="flex gap-2 overflow-x-auto scrollbar-thin pb-1" role="tablist">
        {TAB_CONFIG.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setActiveTab(id)}
            className={`flex-shrink-0 flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 ${activeTab === id ? 'gradient-green text-white shadow-lg shadow-primary/20' : 'bg-secondary border border-border text-muted-foreground hover:text-foreground hover:border-primary/30'}`}
            role="tab"
            aria-label={`Switch to ${label} tab`}
          >
            <Icon size={14} />
            {label}
          </button>
        ))}
      </div>

      {activeTab === 'posts' && (
        <div className="space-y-4">
          {userPosts.map(post => (
            <FeedPost key={post.id} post={post} />
          ))}
          {userPosts.length === 0 && (
            <div className="glass rounded-2xl p-10 text-center">
              <Grid size={36} className="text-muted-foreground mx-auto mb-3" />
              <p className="font-semibold text-foreground">No posts yet</p>
              <p className="text-sm text-muted-foreground mt-1">Start sharing your moments with the community</p>
            </div>
          )}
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
                    {balanceVisible ? formatCurrency(balance.amount, balance.currency, true) : `${balance.symbol}•••`}
                  </p>
                  <p className="text-[10px] text-muted-foreground mt-0.5">{balance.currency}</p>
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2">
              {[
                { label: 'Top Up', action: 'topup', icon: Plus, color: 'text-green-400' },
                { label: 'Send', action: 'send', icon: ArrowUpRight, color: 'text-blue-400' },
                { label: 'Exchange', action: 'exchange', icon: RefreshCw, color: 'text-yellow-400' },
                { label: 'Withdraw', action: 'withdraw', icon: ArrowUpRight, color: 'text-red-400' },
              ].map(item => (
                <button
                  key={item.label}
                  type="button"
                  data-testid={`wallet-action-${item.action}`}
                  onClick={() => {
                    setWalletModal(item.action as WalletModal);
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
                      <span>{formatChatTime(tx.createdAt)}</span>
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
                      {['topup', 'receive'].includes(tx.type) ? '+' : '-'}{formatCurrency(tx.amount, tx.currency, true)}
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
                onClick={handleMarkAllRead}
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
                    markNotificationRead.mutate(notif.id);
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
                      {timeAgo(notif.createdAt)}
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
                    {contacts.slice(0, 4).map(contact => (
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
                    data-testid="wallet-amount-input"
                    aria-label="Transaction amount"
                    className="w-full bg-secondary border border-border rounded-xl pl-10 pr-4 py-3.5 text-foreground text-xl font-mono outline-none focus:border-primary transition-colors"
                  />
                </div>
              </div>

              {walletModal === 'exchange' && walletExchangePreview !== null && (
                <div className="rounded-2xl border border-green-500/20 bg-green-500/5 p-3 text-sm text-foreground">
                  {`Receive approximately ${formatCurrency(walletExchangePreview || 0, walletToCurrency, true)}`}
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
                data-testid="wallet-confirm-action"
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
          onClick={handleSignOut}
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

      {/* Scroll to Top */}
      <button
        onClick={scrollToTop}
        className={`fixed bottom-20 right-4 z-40 p-3 rounded-full gradient-green text-white shadow-lg shadow-primary/30 transition-all duration-300 ${showScrollTop ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4 pointer-events-none'}`}
        aria-label="Scroll to top"
        title="Scroll to top"
      >
        <ArrowUp size={18} />
      </button>
    </div>
  );
};

export default ProfilePage;
