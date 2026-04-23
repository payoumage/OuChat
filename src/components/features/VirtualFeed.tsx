import { VirtuosoGrid } from 'react-virtuoso';
import FeedPost from './FeedPost';
import { Post } from '@/types';

interface VirtualFeedProps {
  posts: Post[];
  style?: React.CSSProperties;
}

export default function VirtualFeed({ posts, style }: VirtualFeedProps) {
  return (
    <div className="virtual-feed" style={style}>
      <VirtuosoGrid
        style={{ height: '100%' }}
        totalCount={posts.length}
        itemContent={(index, post) => (
          <div className="relative p-2">
            {post.type && post.type !== 'text' && (
              <div className="absolute top-2 right-2 z-10 px-2 py-1 rounded-full text-xs font-medium bg-blue-500/20 text-blue-400">
                {post.type}
              </div>
            )}
            <FeedPost post={post} />
          </div>
        )}
        data={posts}
        components={{
          ScrollSeekPlaceholder: () => <div style={{ height: '120px' }} />
        }}
        overscan={5}
      />
    </div>
  );
}
