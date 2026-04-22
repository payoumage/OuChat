import { useState, useEffect, useRef } from 'react';
import type { User } from '@/types';
import { useCreatePost, usePosts, useStories, useTogglePostLike } from '@/lib/api';
import { Skeleton } from '@/components/ui/skeleton';
import FeedPost from '@/components/features/FeedPost';
import CreatePost from '@/components/features/CreatePost';
import StoriesBar from '@/components/features/StoriesBar';
import {
  TrendingUp, UserPlus, Flame, ChevronRight, Filter, Search,
  Briefcase, TrendingUp as TrendingIcon, Users, BarChart3,
  RefreshCw, Bell, Star, Zap, DollarSign, Globe, Target,
  Calendar, MessageSquare, Heart, Share2, Eye, Clock
} from 'lucide-react';
import { toast } from 'sonner';

import VirtualFeed from '@/components/features/VirtualFeed';

type FeedFilter = 'all' | 'following' | 'trending' | 'business' | 'local';
type SortBy = 'latest' | 'popular' | 'trending';

const FeedPage = () => {
  const { data: postsData, isLoading: postsLoading, error: postsError, refetch: refetchPosts } = usePosts();
  const { data: storiesData, isLoading: storiesLoading } = useStories();
  const posts = postsData || [];
  const stories = storiesData || [];
  const createPostMutation = useCreatePost();
  const toggleLikeMutation = useTogglePostLike();
  const [showSuggested, setShowSuggested] = useState(true);
  const [feedFilter, setFeedFilter] = useState<FeedFilter>('all');
  const [sortBy, setSortBy] = useState<SortBy>('latest');
  const [showFilters, setShowFilters] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showAnalytics, setShowAnalytics] = useState(false);
  const [lastRefresh, setLastRefresh] = useState(new Date());
  const refreshTimeoutRef = useRef<ReturnType<typeof setTimeout>>();
  
  const USERS: User[] = [
    {
      id: 'u2',
      name: 'Li Wei',
      username: '@li.wei',
      avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&h=150&fit=crop&crop=face',
      bio: 'Business analyst in Shanghai 📊',
      followers: 3201,
      following: 218,
      isOnline: true,
      joinedAt: '2024-02-01',
    },
    {
      id: 'u3',
      name: 'Sarah Johnson',
      username: '@sarah.j',
      avatar: 'https://images.unsplash.com/photo-1494790108755-2616b612b789?w=150&h=150&fit=crop&crop=face',
      bio: 'UX Designer | New York 🗽',
      followers: 5720,
      following: 431,
      isOnline: false,
      joinedAt: '2023-12-10',
    },
    {
      id: 'u4',
      name: 'Tanvir Hossain',
      username: '@tanvir.h',
      avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&h=150&fit=crop&crop=face',
      bio: 'Freelancer from Chittagong 💻',
      followers: 987,
      following: 654,
      isOnline: true,
      joinedAt: '2024-03-05',
    },
    {
      id: 'u5',
      name: 'Chen Fang',
      username: '@chen.fang',
      avatar: 'https://images.unsplash.com/photo-1488161628813-04466f872be2?w=150&h=150&fit=crop&crop=face',
      bio: 'Fintech enthusiast from Beijing 💰',
      followers: 2341,
      following: 178,
      isOnline: false,
      joinedAt: '2024-01-28',
    },
  ];

  // Enhanced post creation with more metadata
  const handleNewPost = (content: string, image?: File, postType: 'text' | 'business' | 'poll' | 'event' = 'text') => {
    const postData = {
      authorId: 'u1',
      author: {
        id: 'u1',
        name: 'Rafi Ahmed',
        username: '@rafi.ahmed',
        avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&h=150&fit=crop&crop=face',
        bio: '',
        followers: 1842,
        following: 392,
        isOnline: true,
        joinedAt: '2024-01-15',
      },
      content,
      image: image ? URL.createObjectURL(image) : undefined,
      type: postType,
      tags: postType === 'business' ? ['business', 'opportunity'] : [],
      views: 0,
      engagement: 0,
    };
    createPostMutation.mutate(postData);
  };

  // Pull to refresh functionality
  const handleRefresh = () => {
    setIsRefreshing(true);
    refetchPosts().then(() => {
      setLastRefresh(new Date());
      setIsRefreshing(false);
      toast.success('Feed refreshed!');
    }).catch(() => {
      setIsRefreshing(false);
      toast.error('Refresh failed');
    });
  };

  // Filter and sort posts
  const filteredAndSortedPosts = posts
    .filter(post => {
      if (searchQuery) {
        return post.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
               post.author.name.toLowerCase().includes(searchQuery.toLowerCase());
      }
      return true;
    })
    .filter(post => {
      switch (feedFilter) {
        case 'business': return post.type === 'business' || post.tags?.includes('business');
        case 'trending': return post.commentCount > 10 || post.commentCount > 5;
        case 'following': return true; // In real app, check if following
        case 'local': return post.tags?.includes('local');
        default: return true;
      }
    })
    .sort((a, b) => {
      switch (sortBy) {
        case 'popular': return (b.likes + b.commentCount + b.shares) - (a.likes + a.commentCount + a.shares);
        case 'trending': return (b.engagement ?? (b.likes + b.commentCount + b.shares * 2)) - (a.engagement ?? (a.likes + a.commentCount + a.shares * 2));
        default: return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
    });

  // Analytics data
  const analytics = {
    totalPosts: posts.length,
    totalEngagement: posts.reduce((acc, post) => acc + post.likes + post.commentCount + post.shares, 0),
    trendingTopics: ['#GlobalPayments', '#BDTExchange', '#CryptoAsia', '#BusinessOpportunities'],
    activeUsers: 1247,
    newPostsToday: posts.filter(p => new Date(p.createdAt).toDateString() === new Date().toDateString()).length,
  };

  if (postsLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-64" />
        <div className="space-y-4">
          <Skeleton className="h-64 w-full" />
          <Skeleton className="h-64 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      </div>
    );
  }

  if (postsError) {
    return (
      <div className="text-center py-12">
        <p className="text-destructive mb-4">Failed to load posts</p>
        <button onClick={() => refetchPosts()} className="px-4 py-2 rounded-xl bg-primary text-primary-foreground">
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Enhanced Header with Search and Controls */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <Globe size={20} className="text-brand-green" />
            <h1 className="text-lg font-bold text-foreground">Global Feed</h1>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowAnalytics(!showAnalytics)}
              className="p-2 rounded-xl bg-secondary hover:bg-secondary/70 transition-colors"
              title="Analytics"
            >
              <BarChart3 size={16} className="text-muted-foreground" />
            </button>
            <button
              onClick={handleRefresh}
              disabled={isRefreshing}
              className="p-2 rounded-xl bg-secondary hover:bg-secondary/70 transition-colors disabled:opacity-50"
              title="Refresh Feed"
            >
              <RefreshCw size={16} className={`text-muted-foreground ${isRefreshing ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search posts..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 pr-4 py-2 bg-secondary border border-border rounded-xl text-sm text-foreground placeholder-muted-foreground outline-none focus:border-primary/50 transition-colors w-48"
            />
          </div>
          <button
              onClick={() => setShowFilters(!showFilters)}
              className="p-2 rounded-xl bg-secondary hover:bg-secondary/70 transition-colors"
              title="Filters"
            >
              <Filter size={16} className="text-muted-foreground" />
            </button>
        </div>
      </div>

      {/* Analytics Dashboard */}
      {showAnalytics && (
        <div className="glass rounded-2xl p-4">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-foreground flex items-center gap-2">
              <BarChart3 size={16} className="text-brand-green" />
              Feed Analytics
            </h3>
            <button
              onClick={() => setShowAnalytics(false)}
              className="text-xs text-muted-foreground hover:text-foreground"
            >
              Hide
            </button>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-brand-green">{analytics.totalPosts}</div>
              <div className="text-xs text-muted-foreground">Total Posts</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-500">{analytics.totalEngagement}</div>
              <div className="text-xs text-muted-foreground">Engagements</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-purple-500">{analytics.activeUsers}</div>
              <div className="text-xs text-muted-foreground">Active Users</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-orange-500">{analytics.newPostsToday}</div>
              <div className="text-xs text-muted-foreground">New Today</div>
            </div>
          </div>
        </div>
      )}

      {/* Advanced Filters */}
      {showFilters && (
        <div className="glass rounded-2xl p-4">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-foreground flex items-center gap-2">
              <Filter size={16} className="text-brand-green" />
              Feed Filters
            </h3>
            <button
              onClick={() => setShowFilters(false)}
              className="text-xs text-muted-foreground hover:text-foreground"
            >
              Hide
            </button>
          </div>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium text-foreground mb-2 block">Content Type</label>
              <div className="flex flex-wrap gap-2">
                {[
                  { key: 'all', label: 'All Posts', icon: Globe },
                  { key: 'following', label: 'Following', icon: Users },
                  { key: 'trending', label: 'Trending', icon: TrendingIcon },
                  { key: 'business', label: 'Business', icon: Briefcase },
                  { key: 'local', label: 'Local', icon: Target },
                ].map(({ key, label, icon: Icon }) => (
                  <button
                    key={key}
                    onClick={() => setFeedFilter(key as FeedFilter)}
                    className={`flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium transition-colors ${
                      feedFilter === key
                        ? 'bg-brand-green text-white'
                        : 'bg-secondary text-muted-foreground hover:bg-secondary/70'
                    }`}
                  >
                    <Icon size={14} />
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="text-sm font-medium text-foreground mb-2 block">Sort By</label>
              <div className="flex gap-2">
                {[
                  { key: 'latest', label: 'Latest', icon: Clock },
                  { key: 'popular', label: 'Popular', icon: Heart },
                  { key: 'trending', label: 'Trending', icon: Zap },
                ].map(({ key, label, icon: Icon }) => (
                  <button
                    key={key}
                    onClick={() => setSortBy(key as SortBy)}
                    className={`flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium transition-colors ${
                      sortBy === key
                        ? 'bg-brand-green text-white'
                        : 'bg-secondary text-muted-foreground hover:bg-secondary/70'
                    }`}
                  >
                    <Icon size={14} />
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Stories */}
      <StoriesBar stories={stories} />

      {/* Enhanced Create Post with Quick Actions */}
      <div className="space-y-3">
        <CreatePost onPost={handleNewPost} />

        {/* Quick Post Actions */}
        <div className="flex gap-2 overflow-x-auto scrollbar-thin pb-1">
          <button
            onClick={() => toast.info('Business post composer opened')}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-secondary hover:bg-secondary/70 transition-colors flex-shrink-0"
          >
            <Briefcase size={16} className="text-blue-500" />
            <span className="text-sm font-medium text-foreground">Business</span>
          </button>
          <button
            onClick={() => toast.info('Poll creator opened')}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-secondary hover:bg-secondary/70 transition-colors flex-shrink-0"
          >
            <BarChart3 size={16} className="text-purple-500" />
            <span className="text-sm font-medium text-foreground">Poll</span>
          </button>
          <button
            onClick={() => toast.info('Event planner opened')}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-secondary hover:bg-secondary/70 transition-colors flex-shrink-0"
          >
            <Calendar size={16} className="text-green-500" />
            <span className="text-sm font-medium text-foreground">Event</span>
          </button>
          <button
            onClick={() => toast.info('Live discussion started')}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-secondary hover:bg-secondary/70 transition-colors flex-shrink-0"
          >
            <Zap size={16} className="text-orange-500" />
            <span className="text-sm font-medium text-foreground">Live</span>
          </button>
        </div>
      </div>

      {/* Enhanced Trending Topics with Categories */}
      <div className="space-y-3">
        <div className="flex items-center gap-2 overflow-x-auto scrollbar-thin pb-0.5">
          <div className="flex items-center gap-1.5 flex-shrink-0 text-xs text-muted-foreground px-1">
            <Flame size={12} className="text-brand-green" />
            <span>Trending:</span>
          </div>
          {analytics.trendingTopics.map(tag => (
            <button
              key={tag}
              onClick={() => toast.info(`Showing posts for ${tag}`)}
              className="flex-shrink-0 px-3 py-1.5 rounded-full bg-secondary border border-border text-xs font-medium text-brand-green hover:bg-green-500/10 hover:border-green-500/30 transition-colors"
            >
              {tag}
            </button>
          ))}
        </div>

        {/* Business Opportunities Section */}
        <div className="glass rounded-2xl p-4">
          <div className="flex items-center gap-2">
            <DollarSign size={16} className="text-green-500" />
            <h3 className="font-semibold text-sm text-foreground">Business Opportunities</h3>
          </div>
          <div className="space-y-3">
            <div className="flex items-center gap-3 p-3 rounded-xl bg-secondary/50 hover:bg-secondary/70 transition-colors cursor-pointer">
              <div className="w-10 h-10 rounded-xl bg-blue-500/20 flex items-center justify-center flex-shrink-0">
                <Briefcase size={16} className="text-blue-500" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-foreground">Freelance Web Developer Needed</p>
                <p className="text-xs text-muted-foreground">BDT 50,000 - 2 weeks project</p>
              </div>
              <ChevronRight size={16} className="text-muted-foreground" />
            </div>
            <div className="flex items-center gap-3 p-3 rounded-xl bg-secondary/50 hover:bg-secondary/70 transition-colors cursor-pointer">
              <div className="w-10 h-10 rounded-xl bg-purple-500/20 flex items-center justify-center flex-shrink-0">
                <Target size={16} className="text-purple-500" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-foreground">Investment Opportunity in Tech</p>
                <p className="text-xs text-muted-foreground">Seeking $10K investment for 20% equity</p>
              </div>
              <ChevronRight size={16} className="text-muted-foreground" />
            </div>
          </div>
        </div>
      </div>

      {/* Suggested People (dismissable) */}
      {showSuggested && (
        <div className="glass rounded-2xl p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <UserPlus size={14} className="text-brand-green" />
              <h3 className="font-semibold text-sm text-foreground">People you may know</h3>
            </div>
            <button
              onClick={() => setShowSuggested(false)}
              className="text-xs text-muted-foreground hover:text-foreground transition-colors"
            >
              Hide
            </button>
          </div>
          <div className="flex gap-3 overflow-x-auto scrollbar-thin pb-1">
            {USERS.map(user => (
              <div key={user.id} className="flex flex-col items-center gap-2 flex-shrink-0 w-20">
                <div className="relative">
                  <img 
                    src={user.avatar} 
                    alt={user.name} 
                    className="w-14 h-14 rounded-full object-cover border-2 border-border" 
                    referrerPolicy="no-referrer"
                  />
                  {user.isOnline && (
                    <div className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-green-500 border-2 border-background" />
                  )}
                </div>
                <p className="text-[11px] font-medium text-foreground text-center leading-tight truncate w-full">{user.name.split(' ')[0]}</p>
                <button
                  onClick={() => toast.success(`Following ${user.name}`)}
                  className="w-full px-2 py-1 rounded-lg gradient-green text-white text-[11px] font-semibold hover:opacity-90 transition-opacity"
                >
                  Follow
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Enhanced Feed Header with Stats */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <TrendingUp size={16} className="text-brand-green" />
          <div>
            <h2 className="text-sm font-bold text-foreground">
              {feedFilter === 'all' ? 'Global Feed' : `${feedFilter.charAt(0).toUpperCase() + feedFilter.slice(1)} Feed`}
            </h2>
            <p className="text-xs text-muted-foreground">
              {filteredAndSortedPosts.length} posts • Last updated {lastRefresh.toLocaleTimeString()}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setSortBy('trending' as const)}
            className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
          >
            <span>{sortBy === 'latest' ? 'Latest' : 'Popular'}</span>
            <ChevronRight size={12} />
          </button>
        </div>
      </div>

      {filteredAndSortedPosts.length === 0 ? (
        <div className="text-center py-12">
          <div className="w-16 h-16 rounded-full bg-secondary flex items-center justify-center mx-auto mb-4">
            <Search size={24} className="text-muted-foreground" />
          </div>
          <h3 className="text-lg font-semibold text-foreground mb-2">No posts found</h3>
          <p className="text-muted-foreground text-sm">
            {searchQuery ? `No posts match "${searchQuery}"` : `No ${feedFilter} posts available`}
          </p>
        </div>
      ) : (
        <VirtualFeed posts={filteredAndSortedPosts} />
      )}

      {/* Load More Button */}
      {filteredAndSortedPosts.length === 0 && (
        <div className="text-center py-4">
          <button
            onClick={() => toast.info('Loading more posts...')}
            className="px-6 py-3 rounded-xl bg-secondary hover:bg-secondary/70 transition-colors text-sm font-medium text-foreground"
          >
            Load More Posts
          </button>
        </div>
      )}
    </div>
  );
};

export default FeedPage;

