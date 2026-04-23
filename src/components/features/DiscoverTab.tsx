import { useState, useMemo } from 'react';
import { Search, MapPin, Calendar, Users, TrendingUp, Sparkles, Filter, ChevronRight, Loader2 } from 'lucide-react';
import { useEvents, useGroups, useInterestedInEvent } from '../../lib/useSupabaseData';
import { formatNumber } from '@/lib/utils';

const DiscoverTab = () => {
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');
  const { data: events, isLoading: eventsLoading, error: eventsError } = useEvents();
  const { data: groups, isLoading: groupsLoading } = useGroups();
  const interestedInEvent = useInterestedInEvent();

  const categories = ['All', 'Technology', 'Business', 'Art', 'Social', 'Music'];

  const featuredGroup = useMemo(() => {
    if (!groups || groups.length === 0) return null;
    return [...groups].sort((a, b) => (b.memberCount || 0) - (a.memberCount || 0))[0];
  }, [groups]);

  const filteredEvents = useMemo(() => {
    if (!events) return [];
    return events.filter(event => {
      const matchesSearch = event.title.toLowerCase().includes(search.toLowerCase()) ||
        event.description.toLowerCase().includes(search.toLowerCase());
      const matchesCategory = activeCategory === 'All' || event.category === activeCategory;
      return matchesSearch && matchesCategory;
    });
  }, [events, search, activeCategory]);

  return (
    <div className="space-y-6">
      {/* Search & Location */}
      <div className="space-y-4">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
          <input
            type="text"
            placeholder="Search events or communities..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-secondary border border-border rounded-2xl pl-12 pr-4 py-3.5 text-sm focus:border-brand-green/50 outline-none transition-all"
          />
        </div>

        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2 text-xs text-muted-foreground font-medium">
            <MapPin size={14} className="text-brand-green" />
            <span>Dhaka, Bangladesh</span>
          </div>
          <button className="flex items-center gap-1.5 text-xs font-bold text-brand-green">
            <Filter size={14} />
            Filters
          </button>
        </div>
      </div>

      {/* Featured Community */}
      {groupsLoading ? (
        <div className="aspect-[16/9] rounded-3xl bg-secondary animate-pulse" />
      ) : featuredGroup && (
        <div className="relative rounded-3xl overflow-hidden aspect-[16/9] group cursor-pointer shadow-2xl">
          <img
            src={featuredGroup.avatar || "https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=800&q=80"}
            alt={featuredGroup.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
            referrerPolicy="no-referrer"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent p-6 flex flex-col justify-end">
            <div className="flex items-center gap-2 mb-2">
              <span className="px-2 py-1 rounded-md bg-brand-green text-[10px] font-bold text-white uppercase tracking-wider">Trending</span>
              <div className="flex -space-x-1.5">
                {featuredGroup.group_members?.slice(0, 3).map((m: { user_id: string }, i: number) => (
                  <div key={i} className="w-5 h-5 rounded-full border border-black bg-secondary flex items-center justify-center text-[8px] overflow-hidden">
                    <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${m.user_id}`} alt="user" className="w-full h-full" />
                  </div>
                ))}
                {(!featuredGroup.group_members || featuredGroup.group_members.length === 0) && [1, 2, 3].map(i => (
                  <div key={i} className="w-5 h-5 rounded-full border border-black bg-secondary flex items-center justify-center text-[8px] overflow-hidden">
                    <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${i}`} alt="user" className="w-full h-full" />
                  </div>
                ))}
              </div>
              <span className="text-[10px] text-white/80 font-medium">{formatNumber(featuredGroup.memberCount || 0)} people exploring</span>
            </div>
            <h3 className="text-xl font-bold text-white mb-1">{featuredGroup.name}</h3>
            <p className="text-xs text-white/70 line-clamp-1">{featuredGroup.description}</p>
          </div>
        </div>
      )}

      {/* Categories */}
      <div className="overflow-x-auto flex items-center gap-2 pb-2 scrollbar-none">
        {categories.map(cat => (
          <button
            key={cat}
            onClick={() => setActiveCategory(cat)}
            className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${activeCategory === cat
              ? 'bg-brand-green text-white shadow-lg shadow-brand-green/20'
              : 'bg-secondary text-muted-foreground hover:bg-secondary/80'
              }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Event Feed */}
      <div className="space-y-4 pb-20">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2">
            <Calendar size={18} className="text-brand-green" />
            <h3 className="font-bold text-foreground">Upcoming Events</h3>
          </div>
          <button className="text-xs font-bold text-brand-green flex items-center gap-1">
            See All <ChevronRight size={14} />
          </button>
        </div>

        {eventsLoading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <Loader2 size={32} className="text-brand-green animate-spin" />
            <p className="text-sm text-muted-foreground font-medium">Loading amazing events...</p>
          </div>
        ) : eventsError ? (
          <div className="glass rounded-3xl p-8 text-center">
            <p className="text-sm text-red-500 font-medium">Failed to load events. Please try again later.</p>
          </div>
        ) : filteredEvents.length === 0 ? (
          <div className="glass rounded-3xl p-8 text-center">
            <p className="text-sm text-muted-foreground font-medium">No events found matching your search.</p>
          </div>
        ) : (
          filteredEvents.map(event => (
            <div key={event.id} className="glass rounded-3xl p-4 flex gap-4 hover:border-brand-green/30 transition-colors cursor-pointer group">
              <div className="w-24 h-24 rounded-2xl overflow-hidden flex-shrink-0 shadow-lg">
                <img
                  src={event.image}
                  alt={event.title}
                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                  referrerPolicy="no-referrer"
                />
              </div>
              <div className="flex-1 min-w-0 flex flex-col justify-between py-1">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-[10px] font-bold text-brand-green uppercase tracking-widest">{event.category}</span>
                    <span className="w-1 h-1 rounded-full bg-muted-foreground/30" />
                    <span className="text-[10px] text-muted-foreground font-medium">{event.date}</span>
                  </div>
                  <h4 className="font-bold text-sm text-foreground line-clamp-1 group-hover:text-brand-green transition-colors">{event.title}</h4>
                  <p className="text-[11px] text-muted-foreground line-clamp-2 mt-1 leading-relaxed">{event.description}</p>
                </div>
                <div className="flex items-center justify-between mt-2">
                  <div className="flex items-center gap-1.5 text-[10px] font-bold text-muted-foreground">
                    <Users size={12} className="text-brand-green" />
                    {formatNumber(event.attendees)} interested
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      interestedInEvent.mutate(event.id);
                    }}
                    disabled={interestedInEvent.isPending}
                    className="px-3 py-1 rounded-lg bg-brand-green/10 text-brand-green text-[10px] font-bold hover:bg-brand-green/20 transition-colors disabled:opacity-50"
                  >
                    {interestedInEvent.isPending ? '...' : 'Interested'}
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default DiscoverTab;
