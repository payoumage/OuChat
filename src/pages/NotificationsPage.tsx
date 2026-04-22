import NotificationItem from '@/components/features/NotificationItem';
import { Bell, RefreshCw, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { useState, useEffect } from 'react';
import { useNotifications, useMarkAllNotificationsRead } from '@/lib/useSupabaseData';
import { supabase } from '@/lib/supabaseClient';
import { useQueryClient } from '@tanstack/react-query';

const NotificationsPage = () => {
  const queryClient = useQueryClient();
  const { data: notifications = [], isLoading } = useNotifications();
  const markAllRead = useMarkAllNotificationsRead();
  const [filter, setFilter] = useState<'all' | 'unread'>('all');

  // Real-time subscription
  useEffect(() => {
    const channel = supabase
      .channel('notifications-changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'notifications' },
        () => {
          queryClient.invalidateQueries({ queryKey: ['notifications'] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient]);

  const unread = notifications.filter(n => !n.is_read).length;

  const filteredNotifications = filter === 'unread' 
    ? notifications.filter(n => !n.is_read)
    : notifications;

  const handleMarkAllRead = () => {
    markAllRead.mutate(undefined, {
      onSuccess: () => toast.success('All notifications marked as read'),
    });
  };

  const handleRefresh = () => {
    queryClient.invalidateQueries({ queryKey: ['notifications'] });
    toast.success('Notifications refreshed');
  };

  return (
    <div className="space-y-4 p-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Bell className="text-brand-green" size={20} />
          <div>
            <h1 className="text-lg font-bold text-foreground">Notifications</h1>
            <p className="text-sm text-muted-foreground">
              {unread} unread • {notifications.length} total
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleMarkAllRead}
            className="flex items-center gap-1 px-3 py-1.5 text-sm text-brand-green rounded-xl hover:bg-green-500/5 transition-all"
          >
            Mark all read
          </button>
          <button 
            onClick={handleRefresh}
            title="Refresh" 
            className="p-2 rounded-xl text-muted-foreground hover:text-foreground transition-colors active:rotate-180"
          >
            <RefreshCw size={16} className={isLoading ? "animate-spin" : ""} />
          </button>
        </div>
      </div>

      {/* Filter tabs */}
      <div className="flex bg-secondary rounded-2xl p-1">
        {[
          { key: 'all' as const, label: 'All' },
          { key: 'unread' as const, label: 'Unread' },
        ].map(({ key, label }) => (
          <button
            key={key}
            onClick={() => setFilter(key)}
            className={`flex-1 py-2 px-3 text-sm rounded-xl font-medium transition-colors ${
              filter === key
                ? 'bg-brand-green text-white'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* List */}
      <div className="space-y-1 max-h-[70vh] overflow-y-auto custom-scrollbar">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <Loader2 className="animate-spin text-brand-green" size={32} />
            <p className="text-sm text-muted-foreground">Loading notifications...</p>
          </div>
        ) : filteredNotifications.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            <Bell size={48} className="mx-auto mb-4 opacity-25" />
            <p className="text-lg font-medium">No notifications</p>
            <p className="text-sm mt-1">Everything is up to date</p>
          </div>
        ) : (
          filteredNotifications.map((notif) => (
            <NotificationItem key={notif.id} notification={notif} />
          ))
        )}
      </div>
    </div>
  );
};

export default NotificationsPage;

