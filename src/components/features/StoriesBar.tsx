import { useState } from 'react';
import { Story } from '@/types';
import { Plus, Camera } from 'lucide-react';
import { toast } from 'sonner';
import { useCreateStory, useStories, useCurrentUser } from '@/lib/api';
import { useQueryClient } from '@tanstack/react-query';
import StoryViewer from './StoryViewer';

const StoriesBar = () => {
  const { data: stories = [], isLoading } = useStories();
  const { data: currentUser } = useCurrentUser();
  const createStory = useCreateStory();
  const queryClient = useQueryClient();

  const [viewerOpen, setViewerOpen] = useState(false);
  const [viewerStart, setViewerStart] = useState(0);

  const myStory = stories.find(s => s.userId === currentUser?.id);
  const otherStories = stories.filter(s => s.userId !== currentUser?.id);

  const myAvatar = myStory?.user?.avatar || currentUser?.avatar || '/placeholder.svg';

  const openViewer = (index: number) => {
    setViewerStart(index);
    setViewerOpen(true);
  };

  const handleViewed = (storyId: string) => {
    queryClient?.invalidateQueries({ queryKey: ['stories'] });
  };

  const allOrdered = myStory ? [myStory, ...otherStories] : otherStories;

  const handleAddStory = () => {
    if (myStory) {
      openViewer(0);
      return;
    }
    const url = window.prompt('Add a story image URL');
    if (url && url.trim()) {
      createStory.mutate(
        { imageUrl: url.trim() },
        {
          onSuccess: (newStory) => {
            toast.success('Story added!');
            queryClient?.invalidateQueries({ queryKey: ['stories'] });
            openViewer(0);
          },
          onError: () => {
            toast.error('Failed to create story');
          },
        }
      );
    }
  };

  if (isLoading) {
    return (
      <div className="glass rounded-2xl p-4 animate-pulse">
        <div className="flex items-center gap-3">
          <div className="w-16 h-16 rounded-full bg-muted" />
          <div className="w-px h-14 bg-border" />
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="w-16 h-16 rounded-full bg-muted" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="glass rounded-2xl p-4">
        <div className="flex items-center gap-3 overflow-x-auto scrollbar-thin pb-1 -mb-1">
          <button
            onClick={handleAddStory}
            className="flex flex-col items-center gap-2 flex-shrink-0 group"
          >
            <div className="relative">
              <div
                className={`w-16 h-16 rounded-full p-0.5 flex items-center justify-center ${myStory
                  ? 'bg-gradient-to-br from-green-400 via-emerald-500 to-teal-500'
                  : 'border-2 border-dashed border-border'
                  }`}
              >
                <img
                  src={myAvatar}
                  alt="Your story"
                  className="w-full h-full rounded-full object-cover border-2 border-background"
                  referrerPolicy="no-referrer"
                />
              </div>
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

          <div className="w-px h-14 bg-border flex-shrink-0" />

          {otherStories.map(story => {
            const storyIndex = myStory
              ? allOrdered.findIndex(s => s.id === story.id) + 1
              : allOrdered.findIndex(s => s.id === story.id);
            return (
              <button
                key={story.id}
                onClick={() => openViewer(storyIndex)}
                className="flex flex-col items-center gap-2 flex-shrink-0 group"
              >
                <div className="relative">
                  <div
                    className={`w-16 h-16 rounded-full p-0.5 transition-all duration-200 ${story.viewed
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
                  {story.user.isOnline && (
                    <div className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-green-500 border-2 border-background" />
                  )}
                </div>
                <span
                  className={`text-[11px] font-medium w-16 text-center truncate ${story.viewed ? 'text-muted-foreground' : 'text-foreground'
                    }`}
                >
                  {story.user.name.split(' ')[0]}
                </span>
              </button>
            );
          })}
        </div>
      </div>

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
