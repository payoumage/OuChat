import { useState } from 'react';
import { Search, Globe, Users, TrendingUp, Calendar, MapPin, ChevronRight, Star, Heart, MessageCircle, Share2, Plus, Clock, Info } from 'lucide-react';
import { useGroups } from '../../lib/useSupabaseData';
import { formatNumber } from '@/lib/utils';
import { toast } from 'sonner';

const DiscoverTab = () => {
  const [activeTab, setActiveTab] = useState<'communities' | 'events' | 'trending'>('communities');
  const [search, setSearch] = useState('');
  const { data: groups = [], isLoading } = useGroups();

  const filteredGroups = groups.filter(g =>
    (g.name?.toLowerCase().includes(search.toLowerCase())) ||
    (g.category?.toLowerCase().includes(search.toLowerCase()))
  );

  const MOCK_EVENTS = [
    {
      id: 'e1',
      title: 'Global Tech Meetup 2024',
      date: 'Tomorrow, 10:00 AM',
      location: 'Virtual Event',
      attendees: 1240,
      image: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=800&auto=format&fit=crop&q=60',
      category: 'Technology'
    },
    {
      id: 'e2',
      title: 'Street Food Festival',
      date: 'Sat, Apr 27 • 4:00 PM',
      location: 'Central Park',
      attendees: 850,
      image: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=800&auto=format&fit=crop&q=60',
      category: 'Lifestyle'
    }
  ];

  return (
    <div className="flex flex-col h-full bg-background animate-in fade-in duration-500">
      {/* Search Header */}
      <div className="p-4 space-y-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
          <input
            type="text"
            placeholder="Search communities, events..."
            className="w-full h-12 pl-10 pr-4 rounded-2xl bg-secondary/50 border border-border/50 focus:border-brand-green focus:ring-1 focus:ring-brand-green transition-all"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {/* Tab Switcher */}
        <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
          {[
            { id: 'communities', icon: Users, label: 'Groups' },
            { id: 'events', icon: Calendar, label: 'Events' },
            { id: 'trending', icon: TrendingUp, label: 'Trending' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition-all whitespace-nowrap ${activeTab === tab.id ? 'bg-brand-green text-white shadow-lg shadow-green-500/20' : 'bg-secondary text-muted-foreground hover:bg-secondary/80'}`}
            >
              <tab.icon size={16} />
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-4 pb-20 no-scrollbar">
        {activeTab === 'communities' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-lg">Recommended for you</h3>
              <button className="text-xs font-bold text-brand-green hover:underline">See All</button>
            </div>
            
            {isLoading ? (
              <div className="space-y-4">
                {[1, 2, 3].map(i => (
                  <div key={i} className="h-24 bg-secondary/50 rounded-2xl animate-pulse" />
                ))}
              </div>
            ) : (
              <div className="grid gap-4">
                {filteredGroups.map((group) => (
                  <div key={group.id} className="glass group p-4 rounded-3xl hover:bg-secondary/40 transition-all border border-border/50">
                    <div className="flex gap-4">
                      <div className="relative flex-shrink-0">
                        <img
                          src={group.avatar_url || group.avatar || `https://api.dicebear.com/7.x/identicon/svg?seed=${group.name}`}
                          alt={group.name}
                          className="w-16 h-16 rounded-2xl object-cover shadow-md"
                        />
                        {group.isJoined && (
                          <div className="absolute -top-1 -right-1 w-5 h-5 bg-brand-green rounded-full border-2 border-background flex items-center justify-center">
                            <Plus size={12} className="text-white rotate-45" />
                          </div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-1">
                          <h4 className="font-bold truncate group-hover:text-brand-green transition-colors">{group.name}</h4>
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-secondary text-muted-foreground font-bold uppercase tracking-wider">{group.category}</span>
                        </div>
                        <p className="text-xs text-muted-foreground line-clamp-2 mb-3 leading-relaxed">{group.description}</p>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3 text-[10px] text-muted-foreground font-bold">
                            <span className="flex items-center gap-1"><Users size={12} /> {formatNumber(group.memberCount || 0)} members</span>
                            <span className="flex items-center gap-1"><MessageCircle size={12} /> {formatNumber(group.posts || 0)} posts</span>
                          </div>
                          <button
                            onClick={() => toast.success(`Joined ${group.name}!`)}
                            className={`px-4 py-1.5 rounded-xl text-xs font-bold transition-all ${group.isJoined ? 'bg-secondary text-muted-foreground' : 'bg-brand-green/10 text-brand-green hover:bg-brand-green hover:text-white'}`}
                          >
                            {group.isJoined ? 'Joined' : 'Join'}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'events' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-lg">Upcoming Events</h3>
              <button className="text-xs font-bold text-brand-green hover:underline">Map View</button>
            </div>
            
            <div className="space-y-4">
              {MOCK_EVENTS.map(event => (
                <div key={event.id} className="glass overflow-hidden rounded-[32px] border border-border/50 group cursor-pointer">
                  <div className="relative h-48">
                    <img src={event.image} alt={event.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                    <div className="absolute top-4 left-4 px-3 py-1.5 rounded-xl bg-white/20 backdrop-blur-md border border-white/20 text-white text-[10px] font-bold uppercase tracking-wider">
                      {event.category}
                    </div>
                    <div className="absolute bottom-4 left-4 right-4">
                      <h4 className="text-white font-extrabold text-lg leading-tight mb-1">{event.title}</h4>
                      <div className="flex items-center gap-3 text-white/80 text-[11px] font-medium">
                        <span className="flex items-center gap-1"><Calendar size={12} /> {event.date}</span>
                        <span className="flex items-center gap-1"><MapPin size={12} /> {event.location}</span>
                      </div>
                    </div>
                  </div>
                  <div className="p-4 flex items-center justify-between bg-secondary/20">
                    <div className="flex -space-x-2">
                      {[1, 2, 3, 4].map(i => (
                        <img key={i} src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${i}`} className="w-7 h-7 rounded-full border-2 border-background" />
                      ))}
                      <div className="w-7 h-7 rounded-full bg-secondary border-2 border-background flex items-center justify-center text-[8px] font-bold">+{event.attendees - 4}</div>
                    </div>
                    <button onClick={() => toast.success('Interested!')} className="px-6 py-2 rounded-2xl bg-brand-green text-white text-xs font-bold shadow-lg shadow-green-500/20 active:scale-95 transition-all">
                      RSVP
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'trending' && (
          <div className="space-y-6">
            <h3 className="font-bold text-lg">Hot Topics</h3>
            <div className="grid gap-3">
              {['#OuChatUpdate', '#GlobalPayments', '#CryptoNews', '#TechMeetup', '#SummerFestival'].map((topic, i) => (
                <div key={topic} className="flex items-center justify-between p-4 rounded-2xl bg-secondary/30 hover:bg-secondary/50 transition-colors border border-border/30 cursor-pointer">
                  <div className="flex items-center gap-4">
                    <span className="text-lg font-black text-muted-foreground/30">0{i + 1}</span>
                    <div>
                      <p className="font-bold text-brand-green">{topic}</p>
                      <p className="text-[10px] text-muted-foreground font-medium">{formatNumber(Math.floor(Math.random() * 50000))} posts</p>
                    </div>
                  </div>
                  <TrendingUp size={16} className="text-brand-green" />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default DiscoverTab;
