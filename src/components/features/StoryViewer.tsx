import { useEffect, useRef, useState, useCallback } from 'react';
import { Story } from '@/types';
import { X, ChevronLeft, ChevronRight, Volume2, VolumeX } from 'lucide-react';

interface StoryViewerProps {
  stories: Story[];
  startIndex: number;
  onClose: () => void;
  onViewed: (storyId: string) => void;
}

const STORY_DURATION = 5000;

const StoryViewer = ({ stories, startIndex, onClose, onViewed }: StoryViewerProps) => {
  const [currentIndex, setCurrentIndex] = useState(startIndex);
  const [progress, setProgress] = useState(0);
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(true);
  const [imgLoaded, setImgLoaded] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startTimeRef = useRef<number>(Date.now());
  const elapsedRef = useRef<number>(0);

  const currentStory = stories[currentIndex];

  const goNext = useCallback(() => {
    if (currentIndex < stories.length - 1) {
      setCurrentIndex(i => i + 1);
      setProgress(0);
      setImgLoaded(false);
      elapsedRef.current = 0;
    } else {
      onClose();
    }
  }, [currentIndex, stories.length, onClose]);

  const goPrev = useCallback(() => {
    if (currentIndex > 0) {
      setCurrentIndex(i => i - 1);
      setProgress(0);
      setImgLoaded(false);
      elapsedRef.current = 0;
    }
  }, [currentIndex]);

  // Mark story as viewed
  useEffect(() => {
    onViewed(currentStory.id);
  }, [currentIndex, currentStory.id, onViewed]);

  // Progress timer
  useEffect(() => {
    if (paused || !imgLoaded) return;

    startTimeRef.current = Date.now() - elapsedRef.current;

    intervalRef.current = setInterval(() => {
      const elapsed = Date.now() - startTimeRef.current;
      elapsedRef.current = elapsed;
      const pct = Math.min((elapsed / STORY_DURATION) * 100, 100);
      setProgress(pct);
      if (pct >= 100) {
        if (intervalRef.current) clearInterval(intervalRef.current);
        goNext();
      }
    }, 50);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [paused, imgLoaded, currentIndex, goNext]);

  // Keyboard navigation
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') goNext();
      if (e.key === 'ArrowLeft') goPrev();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose, goNext, goPrev]);

  const handleAreaClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    if (x < rect.width * 0.35) {
      goPrev();
    } else if (x > rect.width * 0.65) {
      goNext();
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black">
      {/* Story Container */}
      <div
        className="relative w-full max-w-sm h-full max-h-screen overflow-hidden select-none"
        onMouseDown={() => { setPaused(true); elapsedRef.current = Date.now() - startTimeRef.current; }}
        onMouseUp={() => setPaused(false)}
        onTouchStart={() => { setPaused(true); elapsedRef.current = Date.now() - startTimeRef.current; }}
        onTouchEnd={() => setPaused(false)}
        onClick={handleAreaClick}
      >
        {/* Background image */}
        <img
          key={currentStory.id}
          src={currentStory.image}
          alt=""
          className="absolute inset-0 w-full h-full object-cover"
          onLoad={() => setImgLoaded(true)}
          draggable={false}
          referrerPolicy="no-referrer"
        />

        {/* Gradient overlays */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-transparent to-black/70 pointer-events-none" />

        {/* Progress Bars */}
        <div className="absolute top-3 left-3 right-3 flex gap-1.5 z-10 pointer-events-none">
          {stories.map((s, i) => (
            <div key={s.id} className="flex-1 h-0.5 rounded-full bg-white/30 overflow-hidden">
              <div
                className="h-full bg-white rounded-full transition-none"
                style={{
                  width: i < currentIndex ? '100%' : i === currentIndex ? `${progress}%` : '0%',
                }}
              />
            </div>
          ))}
        </div>

        {/* Header */}
        <div className="absolute top-8 left-3 right-3 flex items-center gap-3 z-10 pointer-events-none">
          <div className="relative">
            <div className="w-9 h-9 rounded-full p-0.5 bg-gradient-to-br from-green-400 to-emerald-600">
              <img
                src={currentStory.user.avatar}
                alt={currentStory.user.name}
                className="w-full h-full rounded-full object-cover border-2 border-black"
                referrerPolicy="no-referrer"
              />
            </div>
          </div>
          <div className="flex-1">
            <p className="text-white font-semibold text-sm leading-tight">{currentStory.user.name}</p>
            <p className="text-white/60 text-xs">
              {new Date(currentStory.createdAt).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
            </p>
          </div>
          {/* Controls — pointer-events back on */}
          <div className="flex items-center gap-2 pointer-events-auto">
            <button
              onClick={e => { e.stopPropagation(); setMuted(m => !m); }}
              className="p-2 rounded-full bg-black/30 text-white hover:bg-black/50 transition-colors min-w-[36px] min-h-[36px] flex items-center justify-center"
            >
              {muted ? <VolumeX size={15} /> : <Volume2 size={15} />}
            </button>
            <button
              onClick={e => { e.stopPropagation(); onClose(); }}
              className="p-2 rounded-full bg-black/30 text-white hover:bg-black/50 transition-colors min-w-[36px] min-h-[36px] flex items-center justify-center"
            >
              <X size={15} />
            </button>
          </div>
        </div>

        {/* Caption */}
        {currentStory.caption && (
          <div className="absolute bottom-8 left-4 right-4 z-10 pointer-events-none">
            <p className="text-white text-sm font-medium drop-shadow-lg text-center bg-black/20 rounded-xl px-3 py-2 backdrop-blur-sm">
              {currentStory.caption}
            </p>
          </div>
        )}

        {/* Tap zones (visible hints on edges) */}
        <div className="absolute left-0 top-1/3 bottom-1/3 w-12 flex items-center justify-start pl-1 pointer-events-none">
          {currentIndex > 0 && (
            <div className="opacity-0 group-hover:opacity-100">
              <ChevronLeft size={28} className="text-white/50" />
            </div>
          )}
        </div>
        <div className="absolute right-0 top-1/3 bottom-1/3 w-12 flex items-center justify-end pr-1 pointer-events-none">
          {currentIndex < stories.length - 1 && (
            <div>
              <ChevronRight size={28} className="text-white/50" />
            </div>
          )}
        </div>
      </div>

      {/* Side nav buttons (desktop) */}
      {currentIndex > 0 && (
        <button
          onClick={goPrev}
          className="hidden lg:flex absolute left-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/15 backdrop-blur-sm text-white items-center justify-center hover:bg-white/25 transition-colors z-[101]"
        >
          <ChevronLeft size={22} />
        </button>
      )}
      {currentIndex < stories.length - 1 && (
        <button
          onClick={goNext}
          className="hidden lg:flex absolute right-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/15 backdrop-blur-sm text-white items-center justify-center hover:bg-white/25 transition-colors z-[101]"
        >
          <ChevronRight size={22} />
        </button>
      )}
    </div>
  );
};

export default StoryViewer;
