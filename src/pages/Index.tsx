import { useState, useEffect, Suspense, lazy } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { TabView } from "@/types";
import TopHeader from "@/components/layout/TopHeader";
import BottomNav from "@/components/layout/BottomNav";
import { Skeleton } from "@/components/ui/skeleton";

const ChatPage = lazy(() => import("./ChatPage"));
const ContactsPage = lazy(() => import("./ContactsPage"));
const ProfilePage = lazy(() => import("./ProfilePage"));
const DiscoverTab = lazy(() => import("@/components/features/DiscoverTab"));

const TabSkeleton = () => (
  <div className="space-y-4 p-4">
    <Skeleton className="h-8 w-3/4" />
    <Skeleton className="h-32 w-full rounded-xl" />
    <Skeleton className="h-32 w-full rounded-xl" />
    <Skeleton className="h-32 w-full rounded-xl" />
  </div>
);

const Index = () => {
  const { isAuthenticated, loading } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<TabView>("chat");

  useEffect(() => {
    if (!loading && !isAuthenticated) {
      navigate("/auth", { replace: true });
    }
  }, [isAuthenticated, loading, navigate]);

  useEffect(() => {
    const handler = (e: Event) => {
      const tab = (e as CustomEvent<TabView>).detail;
      if (tab) setActiveTab(tab);
    };
    window.addEventListener("switch-tab", handler);
    return () => window.removeEventListener("switch-tab", handler);
  }, []);

  if (loading || !isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4" />
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  const renderPage = () => {
    switch (activeTab) {
      case "chat": return <ChatPage />;
      case "contacts": return <ContactsPage />;
      case "profile": return <ProfilePage />;
      case "discover": return <DiscoverTab />;
      default: return <ChatPage />;
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <TopHeader activeTab={activeTab} onTabChange={setActiveTab} />
      <main className="flex-1 pb-20 overflow-y-auto">
        <div className="max-w-2xl mx-auto px-4 py-4 lg:py-6">
          <Suspense fallback={<TabSkeleton />}>
            {renderPage()}
          </Suspense>
        </div>
      </main>
      <BottomNav activeTab={activeTab} onTabChange={setActiveTab} />
    </div>
  );
};

export default Index;
