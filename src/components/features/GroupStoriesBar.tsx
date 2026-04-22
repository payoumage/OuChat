import { useState } from 'react';
import { Camera, Plus, History } from 'lucide-react';
import { useGroupStories, useAddGroupStory } from '@/lib/useSocialFeatures';
import { toast } from 'sonner';
import StoryViewer from './StoryViewer';

interface GroupStoriesBarProps {
  conversationId: string;
}

const GroupStoriesBar = ({ conversationId }: GroupStoriesBarProps) => {
  const { data: stories = [], isLoading } = useGroupStories(conversationId);
  const addStory = useAddGroupStory();
  
  const [viewerOpen, setViewerOpen] = useState(false);
  const [viewerStart, setViewerStart] = useState(0);

  const handleAddStory = () => {
    const url = window.prompt('Enter image URL for group story:');
    if (!url) return;
    
    const caption = window.prompt('Enter caption (optional):') || '';
    
    addStory.mutate({
      conversationId,
      mediaUrl: url,
      caption
    });
  };

  const openViewer = (index: number) => {
    setViewerStart(index);
    setViewerOpen(true);
  };

  if (isLoading) return null;

  // Transform group stories to standard Story type for StoryViewer
  const mappedStories = stories.map((s: { 
    id: string; 
    user_id: string; 
    media_url: string; 
    caption?: string; 
    created_at: string;
    user?: {
      name: string;
      avatar_url: string;
      username: string;
    }
  }) => ({
    id: s.id,
    userId: s.user_id,
    user: {
      id: s.user_id,
      name: s.user?.name || 'Member',
      avatar: s.user?.avatar_url || '/placeholder.svg',
      username: s.user?.username || 'member',
      bio: '',
      followers: 0,
      following: 0,
      posts: 0,
      isFollowing: false,
      isOnline: false,
      joinedAt: new Date().toISOString()
    },
    image: s.media_url,
    caption: s.caption,
    viewed: false,
    createdAt: s.created_at
  }));

  return (
    <div className="px-4 py-3 border-b border-border/40 bg-secondary/20 overflow-x-auto flex items-center gap-3 scrollbar-none">
      <div className="flex items-center gap-2 pr-3 border-r border-border/40">
        <History size={16} className="text-brand-green" />
        <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-widest">Shared Memory</span>
      </div>

      {/* Add Story Button */}
      <button 
        onClick={handleAddStory}
        className="flex flex-col items-center gap-1.5 flex-shrink-0"
      >
        <div className="w-12 h-12 rounded-full border-2 border-dashed border-brand-green/40 flex items-center justify-center bg-brand-green/5 text-brand-green hover:bg-brand-green/10 transition-colors">
          <Plus size={20} />
        </div>
        <span className="text-[10px] font-medium text-muted-foreground">Add</span>
      </button>

      {/* Group Stories */}
      {mappedStories.map((story, idx: number) => (
        <button 
          key={story.id}
          onClick={() => openViewer(idx)}
          className="flex flex-col items-center gap-1.5 flex-shrink-0"
        >
          <div className="w-12 h-12 rounded-full p-0.5 bg-gradient-to-tr from-brand-green to-emerald-400">
            <img 
              src={story.image} 
              alt="Group story" 
              className="w-full h-full rounded-full object-cover border-2 border-background"
              referrerPolicy="no-referrer"
            />
          </div>
          <span className="text-[10px] font-medium text-muted-foreground truncate w-12 text-center">
            {story.user.name.split(' ')[0]}
          </span>
        </button>
      ))}

      {mappedStories.length === 0 && (
        <p className="text-[10px] text-muted-foreground italic px-2">No memories shared today</p>
      )}

      {viewerOpen && (
        <StoryViewer 
          stories={mappedStories}
          startIndex={viewerStart}
          onClose={() => setViewerOpen(false)}
          onViewed={() => {}} // Could implement group-wide view tracking
        />
      )}
    </div>
  );
};

export default GroupStoriesBar;
