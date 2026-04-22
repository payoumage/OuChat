import { useState } from 'react';
import { Story } from '@/types';
import { Plus, Camera } from 'lucide-react';
import { CURRENT_USER } from '@/constants/mockData';
import { toast } from 'sonner';
import StoryViewer from './StoryViewer';

interface StoriesBarProps {
  stories: Story[];
}

const StoriesBar = ({ stories: initialStories }: StoriesBarProps) => {
  const [stories, setStories] = useState<Story[]>(initialStories);
  const [viewerOpen, setViewerOpen] = useState(false);
  const [viewerStart, setViewerStart] = useState(0);

  // Current user's story slot (always first)
  const myStory = stories.find(s => s.userId === 'u1');
  const otherStories = stories.filter(s => s.userId !== 'u1');

  const openViewer = (index: number) => {
    setViewerStart(index);
    setViewerOpen(true);
  };

  const handleViewed = (storyId: string) => {
    setStories(prev =>
      prev.map(s => (s.id === storyId ? { ...s, viewed: true } : s))
    );
  };

  // All stories in display order: mine first
  const allOrdered = myStory ? [myStory, ...otherStories] : otherStories;

  return (
    <>
      <div className="glass rounded-2xl p-4">
        <div className="flex items-center gap-3 overflow-x-auto scrollbar-thin pb-1 -mb-1">
          {/* Add Story (current user) */}
          <button
            onClick={() => {
              if (myStory) {
                openViewer(0);
                return;
              }
              const url = window.prompt('Add a story image URL');
              if (url && url.trim()) {
                const newStory: Story = {
                  id: `s_${Date.now()}`,
                  userId: 'u1',
                  user: CURRENT_USER,
                  image: url.trim(),
                  caption: 'Shared a new moment',
                  viewed: false,
                  createdAt: new Date().toISOString(),
                };
                setStories(prev => [newStory, ...prev]);
                openViewer(0);
              }
            }}
            className="flex flex-col items-center gap-2 flex-shrink-0 group"
          >
            <div className="relative">
              {/* Ring — gradient if has story, dashed if none */}
              <div
                className={`w-16 h-16 rounded-full p-0.5 flex items-center justify-center ${
                  myStory
                    ? 'bg-gradient-to-br from-green-400 via-emerald-500 to-teal-500'
                    : 'border-2 border-dashed border-border'
                }`}
              >
                <img
                  src={CURRENT_USER.avatar}
                  alt="Your story"
                  className="w-full h-full rounded-full object-cover border-2 border-background"
                  referrerPolicy="no-referrer"
                />
              </div>
              {/* Plus badge */}
              <div className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full gradient-green border-2 border-background flex items-center justify-center">
                {myStory ? (
                  <Camera size={9} className="text-white" />
                ) : (
                  <Plus size={10} className="text-white" />
                )}
              </div>
            </div>
            <span className="text-[11px] text-muted-foreground font-medium w-16 text-center truncate">
              Your story
            </span>
          </button>

          {/* Divider */}
          <div className="w-px h-14 bg-border flex-shrink-0" />

          {/* Other users' stories */}
          {otherStories.map(story => {
            const storyIndex = allOrdered.findIndex(s => s.id === story.id);
            return (
              <button
                key={story.id}
                onClick={() => openViewer(storyIndex)}
                className="flex flex-col items-center gap-2 flex-shrink-0 group"
              >
                <div className="relative">
                  <div
                    className={`w-16 h-16 rounded-full p-0.5 transition-all duration-200 ${
                      story.viewed
                        ? 'bg-muted'
                        : 'bg-gradient-to-br from-green-400 via-emerald-500 to-teal-400 group-hover:from-green-300 group-hover:to-teal-300'
                    }`}
                  >
                    <img
                      src={story.user.avatar}
                      alt={story.user.name}
                      className="w-full h-full rounded-full object-cover border-2 border-background"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                  {/* Online indicator */}
                  {story.user.isOnline && (
                    <div className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-green-500 border-2 border-background" />
                  )}
                </div>
                <span
                  className={`text-[11px] font-medium w-16 text-center truncate ${
                    story.viewed ? 'text-muted-foreground' : 'text-foreground'
                  }`}
                >
                  {story.user.name.split(' ')[0]}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Full-screen viewer */}
      {viewerOpen && (
        <StoryViewer
          stories={allOrdered}
          startIndex={viewerStart}
          onClose={() => setViewerOpen(false)}
          onViewed={handleViewed}
        />
      )}
    </>
  );
};

export default StoriesBar;
