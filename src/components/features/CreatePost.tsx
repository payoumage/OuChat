import { useEffect, useState } from 'react';
import type { Post } from '@/types';
import { Image, Smile, Globe, X } from 'lucide-react';
import { useCreatePost, useCurrentUser } from '@/lib/api';
import { toast } from 'sonner';
import FileUpload from '@/components/ui/file-upload';

interface CreatePostProps {
  onPost: (content: string, image?: File) => void;
}

const CreatePost = ({ onPost }: CreatePostProps) => {
  const createPostMutation = useCreatePost();
  const { data: currentUser } = useCurrentUser();
  const [content, setContent] = useState('');
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [showImageUpload, setShowImageUpload] = useState(false);

  const storageKey = 'ouchat-create-post-draft';

  useEffect(() => {
    try {
      const savedDraft = window.localStorage.getItem(storageKey);
      if (savedDraft) {
        setContent(savedDraft);
      }
    } catch (error) {
      // Silently fail for localStorage draft restore
    }
  }, [storageKey]);

  useEffect(() => {
    try {
      window.localStorage.setItem(storageKey, content);
    } catch (error) {
      // Silently fail for localStorage draft save
    }
  }, [storageKey, content]);

  const handleSubmit = () => {
    if (!content.trim() && !selectedImage) return;

    if (onPost) {
      onPost(content, selectedImage || undefined);
    } else {
      createPostMutation.mutate({
        postData: {
          content,
          type: 'text'
        },
        imageFile: selectedImage || undefined
      });
    }

    setContent('');
    setSelectedImage(null);
    setShowImageUpload(false);
    toast.success('Post shared successfully!');
  };

  const handleImageSelect = (file: File) => {
    setSelectedImage(file);
  };

  const removeImage = () => {
    setSelectedImage(null);
  };

  return (
    <div className="glass rounded-2xl p-4">
      <div className="flex gap-3">
        <img
          src={currentUser?.avatar || '/placeholder.svg'}
          alt={currentUser?.name || 'User'}
          className="w-10 h-10 rounded-full object-cover flex-shrink-0"
          referrerPolicy="no-referrer"
        />
        <div className="flex-1">
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="What's on your mind? Share with the world..."
            className="w-full bg-transparent text-sm text-foreground placeholder-muted-foreground resize-none outline-none leading-relaxed min-h-[60px]"
            rows={2}
          />

          {selectedImage && (
            <div className="mt-3 relative">
              <img
                src={URL.createObjectURL(selectedImage)}
                alt="Selected"
                className="w-full max-h-48 object-cover rounded-lg border border-border"
                referrerPolicy="no-referrer"
              />
              <button
                onClick={removeImage}
                className="absolute top-2 right-2 p-1 rounded-full bg-black/50 text-white hover:bg-black/70 transition-colors"
                aria-label="Remove image"
              >
                <X size={16} />
              </button>
            </div>
          )}

          {showImageUpload && !selectedImage && (
            <div className="mt-3">
              <FileUpload onFileSelect={handleImageSelect} />
            </div>
          )}

          <div className="flex items-center justify-between pt-3 border-t border-border mt-2">
            <div className="flex items-center gap-1">
              <button
                onClick={() => setShowImageUpload(!showImageUpload)}
                className="p-2 rounded-xl text-muted-foreground hover:text-brand-green hover:bg-green-500/10 transition-all duration-200 min-w-[44px] min-h-[44px] flex items-center justify-center"
                aria-label="Add photo"
                title="Add photo"
              >
                <Image size={18} />
              </button>
              <button
                className="p-2 rounded-xl text-muted-foreground hover:text-yellow-400 hover:bg-yellow-500/10 transition-all duration-200 min-w-[44px] min-h-[44px] flex items-center justify-center"
                aria-label="Add emoji"
                title="Add emoji"
              >
                <Smile size={18} />
              </button>
              <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-muted-foreground text-xs hover:bg-secondary transition-all duration-200" aria-label="Public post" title="Public post">
                <Globe size={14} />
                <span>Public</span>
              </button>
            </div>
            <button
              onClick={handleSubmit}
              disabled={!content.trim() && !selectedImage}
              className="px-5 py-2 rounded-xl text-sm font-semibold transition-all duration-200 disabled:opacity-40 disabled:cursor-not-allowed gradient-green text-white hover:opacity-90"
            >
              Post
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CreatePost;

