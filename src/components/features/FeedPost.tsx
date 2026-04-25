import { useState } from 'react';
import { Post } from '@/types';
import { Heart, MessageCircle, Share2, Bookmark, MoreHorizontal, Send } from 'lucide-react';
import { useAddComment, useTogglePostLike, useCurrentUser } from '@/lib/api';
import { toast } from 'sonner';
import { timeAgo, formatNumber } from '@/lib/utils';

interface FeedPostProps {
  post: Post;
}

const FeedPost = ({ post }: FeedPostProps) => {
  const toggleLikeMutation = useTogglePostLike();
  const { data: currentUser } = useCurrentUser();
  const [liked, setLiked] = useState(post.liked);
  const [likes, setLikes] = useState(post.likes);
  const [bookmarked, setBookmarked] = useState(false);
  const [showComment, setShowComment] = useState(false);
  const [commentInput, setCommentInput] = useState('');
  const [commentCount, setCommentCount] = useState(post.commentCount);
  const addCommentMutation = useAddComment();

  const handleLike = () => {
    toggleLikeMutation.mutate(post.id);
    setLiked(!liked);
    setLikes(prev => liked ? prev - 1 : prev + 1);
  };

  const handleComment = () => {
    if (!commentInput.trim()) return;
    const newCommentData = {
      senderId: currentUser?.id || '',
      receiverId: post.authorId,
      content: commentInput.trim(),
      read: true,
    };
    addCommentMutation.mutate([post.id, newCommentData]);
    setCommentCount(c => c + 1);
    setCommentInput('');
    setShowComment(false);
    toast.success('Comment posted!');
  };

  return (
    <article className="glass rounded-2xl overflow-hidden card-hover slide-up">
      {/* Header */}
      <div className="flex items-start justify-between px-4 pt-4 pb-3">
        <div className="flex items-center gap-3">
          <div className="relative">
            <img
              src={post.author.avatar}
              alt={post.author.name}
              className="w-11 h-11 rounded-full object-cover border-2 border-border"
              referrerPolicy="no-referrer"
            />
            {post.author.isOnline && (
              <div className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-green-500 border-2 border-background" />
            )}
          </div>
          <div>
            <p className="font-semibold text-sm text-foreground">{post.author.name}</p>
            <p className="text-xs text-muted-foreground">{post.author.username} · {timeAgo(post.createdAt)}</p>
          </div>
        </div>
        <button
          title="More options"
          aria-label="More options"
          className="text-muted-foreground hover:text-foreground transition-colors p-1 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl hover:bg-secondary"
        >
          <MoreHorizontal size={16} />
        </button>
      </div>

      {/* Content */}
      <p className="text-sm text-foreground leading-relaxed px-4 pb-3">{post.content}</p>

      {/* Image */}
      {post.image && (
        <div className="overflow-hidden mx-4 rounded-xl mb-3">
          <img
            src={post.image}
            alt="post"
            className="w-full object-cover max-h-72 hover:scale-105 transition-transform duration-500"
            referrerPolicy="no-referrer"
          />
        </div>
      )}

      {/* Like count preview */}
      {likes > 0 && (
        <div className="px-4 pb-2 flex items-center gap-1.5">
          <div className="flex -space-x-1">
            <div className="w-4 h-4 rounded-full bg-gradient-to-br from-red-400 to-rose-600 flex items-center justify-center">
              <Heart size={8} fill="white" className="text-white" />
            </div>
          </div>
          <span className="text-xs text-muted-foreground">{formatNumber(likes)} likes</span>
        </div>
      )}

      {/* Actions */}
      <div className="flex items-center justify-between px-3 py-2 border-t border-border/60">
        <div className="flex items-center gap-0.5">
          <button
            onClick={handleLike}
            aria-label={liked ? 'Unlike post' : 'Like post'}
            className={`flex items-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-medium transition-all duration-200 min-h-[44px] ${liked ? 'text-red-500 bg-red-500/10' : 'text-muted-foreground hover:text-red-400 hover:bg-red-500/5'
              }`}
          >
            <Heart size={15} fill={liked ? 'currentColor' : 'none'} />
            <span>{likes > 0 ? formatNumber(likes) : 'Like'}</span>
          </button>
          <button
            onClick={() => setShowComment(s => !s)}
            aria-label="Toggle comments"
            className="flex items-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-secondary transition-all duration-200 min-h-[44px]"
          >
            <MessageCircle size={15} />
            <span>{commentCount > 0 ? formatNumber(commentCount) : 'Comment'}</span>
          </button>
          <button
            onClick={() => toast.success('Link copied!')}
            aria-label="Share post"
            className="flex items-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-medium text-muted-foreground hover:text-brand-green hover:bg-green-500/5 transition-all duration-200 min-h-[44px]"
          >
            <Share2 size={15} />
            <span>{post.shares > 0 ? formatNumber(post.shares) : 'Share'}</span>
          </button>
        </div>
        <button
          onClick={() => { setBookmarked(!bookmarked); toast.success(bookmarked ? 'Removed from saved' : 'Saved!'); }}
          aria-label={bookmarked ? 'Remove bookmark' : 'Bookmark post'}
          className={`p-2.5 rounded-xl transition-all duration-200 min-w-[44px] min-h-[44px] flex items-center justify-center ${bookmarked ? 'text-yellow-400 bg-yellow-500/10' : 'text-muted-foreground hover:text-yellow-400 hover:bg-yellow-500/5'
            }`}
        >
          <Bookmark size={15} fill={bookmarked ? 'currentColor' : 'none'} />
        </button>
      </div>

      {/* Comment input (expandable) */}
      {showComment && (
        <div className="px-4 pb-4 pt-1 border-t border-border/60">
          <div className="flex items-center gap-2">
            <img
              src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&h=150&fit=crop&crop=face"
              alt="you"
              className="w-8 h-8 rounded-full object-cover flex-shrink-0"
              referrerPolicy="no-referrer"
            />
            <div className="flex-1 flex items-center gap-2">
              <input
                type="text"
                value={commentInput}
                onChange={e => setCommentInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleComment()}
                placeholder="Write a comment..."
                autoFocus
                className="flex-1 bg-secondary border border-border rounded-xl px-3 py-2 text-sm text-foreground placeholder-muted-foreground outline-none focus:border-primary/50 transition-colors"
              />
              <button
                onClick={handleComment}
                disabled={!commentInput.trim()}
                aria-label="Send comment"
                className="p-2 rounded-xl gradient-green text-white disabled:opacity-40 flex items-center justify-center min-w-[36px] min-h-[36px]"
              >
                <Send size={14} />
              </button>
            </div>
          </div>
        </div>
      )}
    </article>
  );
};

export default FeedPost;
