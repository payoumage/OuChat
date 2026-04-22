import { Search, X } from 'lucide-react';
import { useCallback } from 'react';
import SearchResults from './SearchResults';

interface SearchModalProps {
    isOpen: boolean;
    query: string;
    onQueryChange: (query: string) => void;
    onClose: () => void;
}

const SearchModal = ({ isOpen, query, onQueryChange, onClose }: SearchModalProps) => {
    const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
        if (e.key === 'Escape') onClose();
    }, [onClose]);

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 p-4" onClick={onClose}>
            <div className="glass rounded-3xl w-full max-w-xl p-5" onClick={e => e.stopPropagation()}>
                <div className="flex items-center justify-between gap-3 mb-4">
                    <div>
                        <p className="text-sm font-semibold text-foreground">Search OuChat</p>
                        <p className="text-[11px] text-muted-foreground">Quickly find chats, contacts, groups, or payments</p>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-2 rounded-xl bg-secondary text-muted-foreground hover:text-foreground transition-colors"
                        aria-label="Close search"
                    >
                        <X size={16} />
                    </button>
                </div>
                <div className="relative">
                    <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                    <input
                        value={query}
                        onChange={e => onQueryChange(e.target.value)}
                        autoFocus
                        placeholder="Search OuChat..."
                        className="w-full bg-secondary border border-border rounded-2xl pl-10 pr-4 py-3 text-sm text-foreground placeholder-muted-foreground outline-none focus:border-primary/50 transition-colors"
                        onKeyDown={handleKeyDown}
                    />
                </div>
                <div className="mt-4 space-y-2 text-sm text-muted-foreground">
                    <SearchResults query={query} />
                </div>
            </div>
        </div>
    );
};

export default SearchModal;

