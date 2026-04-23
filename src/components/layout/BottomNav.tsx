import { TabView } from '@/types';
import { Home, MessageCircle, Users, User, BookUser, Compass } from 'lucide-react';
import { useConversations } from '@/lib/api';

interface BottomNavProps {
  activeTab: TabView;
  onTabChange: (tab: TabView) => void;
}

const navItems = [
  { id: 'feed' as TabView, icon: Home, label: 'Feed' },
  { id: 'chat' as TabView, icon: MessageCircle, label: 'Chats' },
  { id: 'discover' as TabView, icon: Compass, label: 'Discover' },
  { id: 'contacts' as TabView, icon: BookUser, label: 'Contacts' },
  { id: 'groups' as TabView, icon: Users, label: 'Groups' },
  { id: 'profile' as TabView, icon: User, label: 'Me' },
];

const BottomNav = ({ activeTab, onTabChange }: BottomNavProps) => {
  const { data: conversationsData } = useConversations();
  const conversations = conversationsData || [];
  const unreadMessages = conversations.reduce((acc, c) => acc + c.unreadCount, 0);

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 border-t border-border/80 safe-area-pb bg-background/95 backdrop-blur-xl">
      <div className="flex items-center justify-around px-1 py-1">
        {navItems.map(({ id, icon: Icon, label }) => {
          const isActive = activeTab === id;
          const badge = id === 'chat' ? unreadMessages : (id === 'contacts' ? 0 : 0); // contacts badge TBD

          return (
            <button
              key={id}
              onClick={() => onTabChange(id)}
              className="relative flex flex-col items-center justify-center gap-0.5 py-2 px-3 min-w-[56px] min-h-[56px] rounded-2xl transition-all duration-200 group"
              aria-label={`Navigate to ${label.toLowerCase()}`}
              title={label}
            >
              {/* Active pill background */}
              {isActive && (
                <span className="absolute inset-x-1.5 top-1 bottom-1 rounded-xl gradient-green opacity-15 pointer-events-none" />
              )}

              {/* Icon wrapper */}
              <span className="relative">
                <Icon
                  size={22}
                  strokeWidth={isActive ? 2.5 : 1.8}
                  className={`transition-all duration-200 ${isActive ? 'text-brand-green' : 'text-muted-foreground group-hover:text-foreground'}`}
                />
                {badge > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full gradient-green text-[9px] font-bold text-white flex items-center justify-center">
                    {badge}
                  </span>
                )}
              </span>

              <span
                className={`text-[10px] font-medium transition-all duration-200 leading-none ${isActive ? 'text-brand-green' : 'text-muted-foreground group-hover:text-foreground'
                  }`}
              >
                {label}
              </span>

              {/* Active dot */}
              {isActive && (
                <span className="absolute bottom-0.5 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-brand-green" />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
};

export default BottomNav;

