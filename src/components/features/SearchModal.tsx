import { Search, X, MessageSquare, Users, CreditCard, History, TrendingUp, Sparkles } from 'lucide-react';
import { useCallback, useState } from 'react';
import SearchResults from './SearchResults';
import { toast } from 'sonner';

interface SearchModalProps {
    isOpen: boolean;
    query: string;
    onQueryChange: (query: string) => void;
    onClose: () => void;
}

const QUICK_ACTIONS = [
    { icon: MessageSquare, label: 'New Chat', color: 'text-blue-500', bg: 'bg-blue-500/10' },
    { icon: Users, label: 'Create Group', color: 'text-green-500', bg: 'bg-green-500/10' },
    { icon: CreditCard, label: 'Send Money', color: 'text-purple-500', bg: 'bg-purple-500/10' },
];

const RECENT_SEARCHES = ['John Doe', 'Family Group', 'Lunch Payment', 'Design Team'];

const SearchModal = ({ isOpen, query, onQueryChange, onClose }: SearchModalProps) => {
    const [recentSearches, setRecentSearches] = useState(RECENT_SEARCHES);

    const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
        if (e.key === 'Escape') onClose();
    }, [onClose]);

    const removeRecent = (item: string) => {
        setRecentSearches(prev => prev.filter(i => i !== item));
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 backdrop-blur-sm p-4 pt-[10vh]" onClick={onClose}>
            <div 
                className="glass rounded-[32px] w-full max-w-xl overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200" 
                onClick={e => e.stopPropagation()}
            >
                {/* Search Input Area */}
                <div className="p-5 border-b border-border/50">
                    <div className="relative">
                        <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" />
                        <input
                            value={query}
                            onChange={e => onQueryChange(e.target.value)}
                            autoFocus
                            placeholder="Search chats, people, groups..."
                            className="w-full bg-secondary/50 border border-border/50 rounded-2xl pl-12 pr-12 py-4 text-base text-foreground placeholder-muted-foreground outline-none focus:border-primary/50 focus:bg-secondary transition-all shadow-inner"
                            onKeyDown={handleKeyDown}
                        />
                        {query ? (
                            <button 
                                onClick={() => onQueryChange('')}
                                className="absolute right-4 top-1/2 -translate-y-1/2 p-1 rounded-lg hover:bg-border/50 transition-colors"
                            >
                                <X size={16} className="text-muted-foreground" />
                            </button>
                        ) : (
                            <div className="absolute right-4 top-1/2 -translate-y-1/2 flex items-center gap-1 px-1.5 py-1 rounded-md border border-border bg-background/50 text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
                                <span>Esc</span>
                            </div>
                        )}
                    </div>
                </div>

                <div className="max-h-[60vh] overflow-y-auto scrollbar-none p-5 pt-2">
                    {query ? (
                        <div className="animate-in fade-in slide-in-from-top-2 duration-300">
                            <SearchResults query={query} />
                        </div>
                    ) : (
                        <div className="space-y-8 py-2 animate-in fade-in duration-500">
                            {/* Quick Actions */}
                            <section className="space-y-3">
                                <h3 className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest px-1 flex items-center gap-2">
                                    <Sparkles size={12} className="text-brand-green" />
                                    Quick Actions
                                </h3>
                                <div className="grid grid-cols-3 gap-3">
                                    {QUICK_ACTIONS.map((action) => (
                                        <button
                                            key={action.label}
                                            onClick={() => toast.info(`Action: ${action.label}`)}
                                            className="flex flex-col items-center gap-2 p-4 rounded-2xl bg-secondary/30 hover:bg-secondary transition-all border border-transparent hover:border-border group"
                                        >
                                            <div className={`p-3 rounded-xl ${action.bg} ${action.color} group-hover:scale-110 transition-transform`}>
                                                <action.icon size={20} />
                                            </div>
                                            <span className="text-xs font-medium text-foreground">{action.label}</span>
                                        </button>
                                    ))}
                                </div>
                            </section>

                            {/* Recent Searches */}
                            {recentSearches.length > 0 && (
                                <section className="space-y-3">
                                    <div className="flex items-center justify-between px-1">
                                        <h3 className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest flex items-center gap-2">
                                            <History size={12} />
                                            Recent Searches
                                        </h3>
                                        <button 
                                            onClick={() => setRecentSearches([])}
                                            className="text-[10px] font-bold text-primary uppercase tracking-widest hover:underline"
                                        >
                                            Clear All
                                        </button>
                                    </div>
                                    <div className="flex flex-wrap gap-2">
                                        {recentSearches.map((item) => (
                                            <div
                                                key={item}
                                                className="group flex items-center gap-2 px-3 py-1.5 bg-secondary/30 hover:bg-secondary border border-border/50 rounded-full transition-all cursor-pointer"
                                                onClick={() => onQueryChange(item)}
                                            >
                                                <span className="text-xs text-foreground">{item}</span>
                                                <button
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        removeRecent(item);
                                                    }}
                                                    className="opacity-0 group-hover:opacity-100 p-0.5 rounded-full hover:bg-border transition-all"
                                                >
                                                    <X size={10} className="text-muted-foreground" />
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                </section>
                            )}

                            {/* Trending/Suggestions */}
                            <section className="space-y-3">
                                <h3 className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest px-1 flex items-center gap-2">
                                    <TrendingUp size={12} />
                                    Popular Categories
                                </h3>
                                <div className="grid grid-cols-2 gap-2">
                                    {['Public Groups', 'Nearby People', 'Mini Apps', 'Saved Messages'].map((cat) => (
                                        <button
                                            key={cat}
                                            onClick={() => onQueryChange(cat)}
                                            className="flex items-center gap-3 p-3 rounded-xl bg-secondary/20 hover:bg-secondary/40 border border-border/20 text-left transition-all"
                                        >
                                            <div className="w-1.5 h-1.5 rounded-full bg-brand-green/40" />
                                            <span className="text-xs font-medium text-foreground">{cat}</span>
                                        </button>
                                    ))}
                                </div>
                            </section>
                        </div>
                    )}
                </div>

                {/* Footer Tip */}
                <div className="p-4 bg-secondary/10 border-t border-border/30 text-center">
                    <p className="text-[10px] text-muted-foreground italic">
                        Tip: Use <span className="font-bold text-foreground">@name</span> to search for people specifically
                    </p>
                </div>
            </div>
        </div>
    );
};

export default SearchModal;

