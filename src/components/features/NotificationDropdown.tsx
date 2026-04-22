import { useEffect } from 'react';
import { toast } from 'sonner';

interface Notification {
    id: string;
    icon: string;
    msg: string;
    time: string;
    unread: boolean;
}

interface NotificationDropdownProps {
    notifications: Notification[];
    isOpen: boolean;
    onClose: () => void;
    onMarkAllRead: () => void;
}

const NotificationDropdown = ({ notifications, isOpen, onClose, onMarkAllRead }: NotificationDropdownProps) => {
    useEffect(() => {
        const handleEscape = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
        };
        if (isOpen) document.addEventListener('keydown', handleEscape);
        return () => document.removeEventListener('keydown', handleEscape);
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    return (
        <>
            <div className="fixed inset-0 z-40" onClick={onClose} aria-hidden />
            <div
                className="absolute right-0 top-full mt-2 w-80 rounded-2xl border border-border shadow-2xl z-50 overflow-hidden"
                style={{ background: 'hsl(220, 30%, 9%)' }}
                role="menu"
                aria-label="Notifications"
            >
                <div className="flex items-center justify-between px-4 py-3 border-b border-border">
                    <h3 className="font-semibold text-sm text-foreground">Notifications</h3>
                    <button
                        onClick={onMarkAllRead}
                        className="text-xs text-brand-green hover:opacity-80 transition-opacity"
                        aria-label="Mark all notifications as read"
                    >
                        Mark all read
                    </button>
                </div>
                <div className="divide-y divide-border max-h-96 overflow-y-auto">
                    {notifications.map(n => (
                        <div
                            key={n.id}
                            className={`flex items-start gap-3 px-4 py-3 hover:bg-secondary/40 transition-colors cursor-pointer ${n.unread ? 'bg-green-500/5' : ''}`}
                            onClick={onClose}
                            role="menuitem"
                        >
                            <span className="text-xl flex-shrink-0 mt-0.5" aria-hidden>{n.icon}</span>
                            <div className="flex-1 min-w-0">
                                <p className={`text-sm leading-snug ${n.unread ? 'text-foreground font-medium' : 'text-muted-foreground'}`}>
                                    {n.msg}
                                </p>
                                <p className="text-xs text-muted-foreground mt-0.5">{n.time}</p>
                            </div>
                            {n.unread && <div className="w-2 h-2 rounded-full bg-brand-green flex-shrink-0 mt-1.5" aria-label="Unread" />}
                        </div>
                    ))}
                </div>
                <div className="px-4 py-3 border-t border-border text-center">
                    <button className="text-xs text-brand-green hover:opacity-80 transition-opacity">View all notifications</button>
                </div>
            </div>
        </>
    );
};

export default NotificationDropdown;

