import { Heart, MessageCircle, DollarSign, UserPlus, Users, AlertCircle, Bell } from 'lucide-react';
import { timeAgo } from '@/lib/utils';
import { useMarkNotificationRead } from '@/lib/useSupabaseData';

interface NotificationItemProps {
  notification: {
    id: string;
    type: string;
    content?: string;
    message?: string;
    is_read: boolean;
    created_at: string;
    createdAt?: string;
  };
}

const getIcon = (type: string) => {
  switch (type) {
    case 'like': return Heart;
    case 'comment': return MessageCircle;
    case 'payment': return DollarSign;
    case 'friend_request':
    case 'friend_accepted':
    case 'friend': return UserPlus;
    case 'group_invite':
    case 'group': return Users;
    case 'transaction': return AlertCircle;
    default: return Bell;
  }
};

const NotificationItem = ({ notification }: NotificationItemProps) => {
  const markRead = useMarkNotificationRead();
  const Icon = getIcon(notification.type);

  const handleClick = () => {
    if (!notification.is_read) {
      markRead.mutate(notification.id);
    }
  };

  return (
    <button
      onClick={handleClick}
      className={`flex items-start gap-3 p-4 w-full text-left hover:bg-secondary/50 transition-colors rounded-xl ${
        notification.is_read ? '' : 'bg-brand-green/5 border-l-4 border-brand-green'
      }`}
    >
      <div className="flex-shrink-0 w-10 h-10 rounded-full bg-secondary flex items-center justify-center mt-0.5">
        <Icon size={16} className="text-brand-green" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-foreground leading-snug">
          {notification.content || notification.message}
        </p>
        <p className="text-xs text-muted-foreground mt-1">{timeAgo(notification.created_at || notification.createdAt)}</p>
      </div>
      {!notification.is_read && (
        <div className="w-2 h-2 rounded-full bg-brand-green flex-shrink-0 mt-1.5" />
      )}
    </button>
  );
};

export default NotificationItem;

