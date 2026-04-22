import { useState } from 'react';
import { TabView } from '@/types';
import TopHeader from '@/components/layout/TopHeader';
import BottomNav from '@/components/layout/BottomNav';
import FeedPage from './FeedPage';
import ChatPage from './ChatPage';
import ContactsPage from './ContactsPage';
import GroupsPage from './GroupsPage';
import ProfilePage from './ProfilePage';
import DiscoverTab from '@/components/features/DiscoverTab';

const Index = () => {
  const [activeTab, setActiveTab] = useState<TabView>('feed');

  const renderPage = () => {
    switch (activeTab) {
      case 'feed': return <FeedPage />;
      case 'chat': return <ChatPage />;
      case 'contacts': return <ContactsPage />;
      case 'groups': return <GroupsPage />;
      case 'profile': return <ProfilePage />;
      case 'discover': return <DiscoverTab />;
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <TopHeader activeTab={activeTab} onTabChange={setActiveTab} />

      {/* Main Content */}
      <main className="flex-1 pb-20 overflow-y-auto">
        <div className="max-w-2xl mx-auto px-4 py-4 lg:py-6">
          {renderPage()}
        </div>
      </main>

      <BottomNav activeTab={activeTab} onTabChange={setActiveTab} />
    </div>
  );
};

export default Index;
