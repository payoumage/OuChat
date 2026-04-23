import { useState, useEffect } from 'react';
import { Search, Users, Plus, Globe, TrendingUp, X, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { useGroups, useJoinGroup, useLeaveGroup, useCreateGroup, type Group } from '@/lib/useSupabaseData';
import { supabase } from '@/lib/supabaseClient';
import { useQueryClient } from '@tanstack/react-query';

const categoryColors: Record<string, string> = {
  Finance: 'text-green-400 bg-green-400/10 border-green-400/20',
  Technology: 'text-blue-400 bg-blue-400/10 border-blue-400/20',
  Crypto: 'text-yellow-400 bg-yellow-400/10 border-yellow-400/20',
  Work: 'text-purple-400 bg-purple-400/10 border-purple-400/20',
  Business: 'text-orange-400 bg-orange-400/10 border-orange-400/20',
};

const FILTERS = ['All', 'Finance', 'Technology', 'Crypto', 'Work', 'Business'] as const;

const GroupsPage = () => {
  const queryClient = useQueryClient();
  const { data: groups = [], isLoading } = useGroups();
  const joinGroup = useJoinGroup();
  const leaveGroup = useLeaveGroup();
  const createGroup = useCreateGroup();

  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState<'all' | 'joined'>('all');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [showCreateGroup, setShowCreateGroup] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [newCategory, setNewCategory] = useState<string>(FILTERS[1]);
  const [newDescription, setNewDescription] = useState('');

  // Real-time subscription
  useEffect(() => {
    const channel = supabase
      .channel('groups-changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'groups' },
        () => {
          queryClient.invalidateQueries({ queryKey: ['groups'] });
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'group_members' },
        () => {
          queryClient.invalidateQueries({ queryKey: ['groups'] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient]);

  const handleJoinToggle = (groupId: string, isJoined: boolean) => {
    if (isJoined) {
      leaveGroup.mutate(groupId);
    } else {
      joinGroup.mutate(groupId);
    }
  };

  const handleCreateGroup = () => {
    if (!newGroupName.trim() || !newDescription.trim()) {
      toast.error('Please fill in all fields');
      return;
    }

    createGroup.mutate({
      name: newGroupName,
      category: newCategory,
      description: newDescription,
    }, {
      onSuccess: () => {
        setShowCreateGroup(false);
        setNewGroupName('');
        setNewDescription('');
      }
    });
  };

  const filtered = groups.filter((g: Group) => {
    const matchSearch = g.name.toLowerCase().includes(search.toLowerCase()) || g.description.toLowerCase().includes(search.toLowerCase());
    const matchTab = activeFilter === 'all' || g.isJoined;
    const matchCat = categoryFilter === 'All' || g.category === categoryFilter;
    return matchSearch && matchTab && matchCat;
  });

  const joinedCount = groups.filter((g: Group) => g.isJoined).length;

  return (
    <div className="space-y-4">
      {/* Stats Banner */}
      <div className="grid grid-cols-3 gap-3">
        <div className="glass rounded-2xl p-3 text-center">
          <p className="text-lg font-bold text-brand-green">{joinedCount}</p>
          <p className="text-xs text-muted-foreground mt-0.5">Joined</p>
        </div>
        <div className="glass rounded-2xl p-3 text-center">
          <p className="text-lg font-bold text-foreground">{groups.length}</p>
          <p className="text-xs text-muted-foreground mt-0.5">Available</p>
        </div>
        <div className="glass rounded-2xl p-3 text-center">
          <p className="text-lg font-bold text-foreground">
            {(() => {
              const total = groups.reduce((a: number, g: Group) => a + (g.memberCount || 0), 0);
              return total >= 1000 ? `${(total / 1000).toFixed(1)}K` : total;
            })()}
          </p>
          <p className="text-xs text-muted-foreground mt-0.5">Members</p>
        </div>
      </div>

      {/* Search + Create */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search communities..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full bg-secondary border border-border rounded-2xl pl-10 pr-4 py-3 text-sm text-foreground placeholder-muted-foreground outline-none focus:border-primary/50 transition-colors"
          />
        </div>
        <button
          onClick={() => setShowCreateGroup(true)}
          className="flex items-center gap-2 px-4 py-3 rounded-2xl gradient-green text-white text-sm font-semibold hover:opacity-90 transition-opacity flex-shrink-0"
        >
          <Plus size={16} />
          <span className="hidden sm:inline">Create</span>
        </button>
      </div>

      {/* Tab Toggle */}
      <div className="flex rounded-2xl overflow-hidden border border-border bg-secondary p-1 gap-1">
        {(['all', 'joined'] as const).map(f => (
          <button
            key={f}
            onClick={() => setActiveFilter(f)}
            className={`flex-1 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 capitalize ${activeFilter === f ? 'gradient-green text-white shadow-sm' : 'text-muted-foreground hover:text-foreground'
              }`}
          >
            {f === 'joined' ? `Joined (${joinedCount})` : 'Discover'}
          </button>
        ))}
      </div>

      {/* Category chips */}
      <div className="flex gap-2 overflow-x-auto scrollbar-thin pb-0.5">
        {FILTERS.map(cat => (
          <button
            key={cat}
            onClick={() => setCategoryFilter(cat)}
            className={`flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-medium border transition-all duration-200 ${categoryFilter === cat
              ? 'gradient-green text-white border-transparent'
              : 'bg-secondary border-border text-muted-foreground hover:text-foreground hover:border-primary/30'
              }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Groups List */}
      <div className="space-y-3">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-12 glass rounded-2xl gap-3">
            <Loader2 size={32} className="text-brand-green animate-spin" />
            <p className="text-sm text-muted-foreground font-medium">Finding communities...</p>
          </div>
        ) : (
          <>
            {filtered.map((group: Group) => (
              <div key={group.id} className="glass rounded-2xl p-4 card-hover">
                <div className="flex gap-3">
                  <img
                    src={group.avatar}
                    alt={group.name}
                    className="w-14 h-14 rounded-2xl object-cover flex-shrink-0"
                    referrerPolicy="no-referrer"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <div className="min-w-0">
                        <h3 className="font-semibold text-foreground text-sm truncate">{group.name}</h3>
                        <span className={`inline-block text-[10px] px-2 py-0.5 rounded-full font-medium border mt-0.5 ${categoryColors[group.category] || 'text-muted-foreground bg-secondary border-border'}`}>
                          {group.category}
                        </span>
                      </div>
                      <button
                        onClick={() => handleJoinToggle(group.id, group.isJoined)}
                        className={`flex-shrink-0 px-4 py-2 rounded-xl text-xs font-semibold transition-all duration-200 min-h-[36px] ${group.isJoined
                          ? 'bg-secondary text-muted-foreground hover:bg-red-500/10 hover:text-red-400 border border-border'
                          : 'gradient-green text-white hover:opacity-90'
                          }`}
                      >
                        {group.isJoined ? 'Leave' : 'Join'}
                      </button>
                    </div>
                    <p className="text-xs text-muted-foreground line-clamp-2 mb-2">{group.description}</p>
                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Users size={11} />
                        <span>{group.memberCount.toLocaleString()}</span>
                      </div>
                      <div className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Globe size={11} />
                        <span>{group.posts.toLocaleString()} posts</span>
                      </div>
                      {group.isJoined && (
                        <div className="flex items-center gap-1 text-xs text-brand-green">
                          <TrendingUp size={11} />
                          <span>Member</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}

            {filtered.length === 0 && (
              <div className="text-center py-12 glass rounded-2xl">
                <Users size={36} className="text-muted-foreground mx-auto mb-3" />
                <p className="text-foreground font-medium">No communities found</p>
                <p className="text-sm text-muted-foreground mt-1">Try adjusting your search or filters</p>
              </div>
            )}
          </>
        )}
      </div>

      {showCreateGroup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="glass rounded-3xl w-full max-w-md p-6" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="text-lg font-semibold text-foreground">Create a new community</p>
                <p className="text-xs text-muted-foreground">Launch your own group in seconds.</p>
              </div>
              <button onClick={() => setShowCreateGroup(false)} aria-label="Close create group modal" title="Close" className="p-2 rounded-xl bg-secondary text-muted-foreground hover:text-foreground transition-colors">
                <X size={16} />
              </button>
            </div>
            <div className="space-y-4">
              <input
                value={newGroupName}
                onChange={e => setNewGroupName(e.target.value)}
                placeholder="Group name"
                className="w-full bg-secondary border border-border rounded-2xl px-4 py-3 text-sm text-foreground outline-none focus:border-primary/50 transition-colors"
              />
              <select
                value={newCategory}
                onChange={e => setNewCategory(e.target.value as typeof FILTERS[number])}
                aria-label="Category"
                className="w-full bg-secondary border border-border rounded-2xl px-4 py-3 text-sm text-foreground outline-none focus:border-primary/50 transition-colors"
              >
                {FILTERS.filter(f => f !== 'All').map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
              <textarea
                value={newDescription}
                onChange={e => setNewDescription(e.target.value)}
                placeholder="Short group description"
                className="w-full bg-secondary border border-border rounded-2xl px-4 py-3 text-sm text-foreground outline-none focus:border-primary/50 transition-colors resize-none h-24"
              />
              <button
                onClick={handleCreateGroup}
                disabled={createGroup.isPending}
                className="w-full py-3 rounded-2xl gradient-green text-white font-semibold flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {createGroup.isPending ? (
                  <>
                    <Loader2 size={18} className="animate-spin" />
                    Creating...
                  </>
                ) : (
                  'Create Group'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default GroupsPage;
