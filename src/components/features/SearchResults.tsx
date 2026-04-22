import { useMemo } from 'react';
import { User, Post, Contact } from '@/types';
import { USERS, POSTS, CONTACTS } from '@/constants/mockData';
import { MessageCircle, User as UserIcon, FileText, Users } from 'lucide-react';

interface SearchResultsProps {
  query: string;
}

interface SearchResult {
  type: 'user' | 'post' | 'contact';
  item: User | Post | Contact;
  relevance: number;
}

const SearchResults = ({ query }: SearchResultsProps) => {
  const results = useMemo(() => {
    if (!query.trim()) return [];

    const searchTerm = query.toLowerCase();
    const allResults: SearchResult[] = [];

    // Search users
    USERS.forEach(user => {
      const nameMatch = user.name.toLowerCase().includes(searchTerm);
      const usernameMatch = user.username.toLowerCase().includes(searchTerm);
      const bioMatch = user.bio.toLowerCase().includes(searchTerm);

      if (nameMatch || usernameMatch || bioMatch) {
        const relevance = (nameMatch ? 3 : 0) + (usernameMatch ? 2 : 0) + (bioMatch ? 1 : 0);
        allResults.push({ type: 'user', item: user, relevance });
      }
    });

    // Search posts
    POSTS.forEach(post => {
      const contentMatch = post.content.toLowerCase().includes(searchTerm);
      const authorMatch = post.author.name.toLowerCase().includes(searchTerm);

      if (contentMatch || authorMatch) {
        const relevance = (contentMatch ? 2 : 0) + (authorMatch ? 1 : 0);
        allResults.push({ type: 'post', item: post, relevance });
      }
    });

    // Search contacts
    CONTACTS.forEach(contact => {
      const nameMatch = contact.user.name.toLowerCase().includes(searchTerm);
      const nicknameMatch = contact.nickname?.toLowerCase().includes(searchTerm);

      if (nameMatch || nicknameMatch) {
        const relevance = (nameMatch ? 2 : 0) + (nicknameMatch ? 1 : 0);
        allResults.push({ type: 'contact', item: contact, relevance });
      }
    });

    // Sort by relevance
    return allResults.sort((a, b) => b.relevance - a.relevance).slice(0, 10);
  }, [query]);

  if (!query.trim()) {
    return (
      <div className="mt-4 space-y-2 text-sm text-muted-foreground">
        <p>Type a query to search across chats, contacts, groups, and wallet items.</p>
      </div>
    );
  }

  if (results.length === 0) {
    return (
      <div className="mt-4 space-y-2 text-sm text-muted-foreground">
        <p>No results found for "{query}"</p>
      </div>
    );
  }

  const getIcon = (type: string) => {
    switch (type) {
      case 'user': return <UserIcon size={16} className="text-blue-400" />;
      case 'post': return <FileText size={16} className="text-green-400" />;
      case 'contact': return <Users size={16} className="text-purple-400" />;
      default: return <MessageCircle size={16} className="text-gray-400" />;
    }
  };

  const renderResult = (result: SearchResult) => {
    switch (result.type) {
      case 'user': {
        const user = result.item as User;
        return (
          <div key={`${result.type}-${user.id}`} className="flex items-center gap-3 p-3 rounded-xl hover:bg-secondary/50 transition-colors cursor-pointer">
            <img 
              src={user.avatar} 
              alt={user.name} 
              className="w-10 h-10 rounded-full object-cover" 
              referrerPolicy="no-referrer"
            />
            <div className="flex-1 min-w-0">
              <p className="font-medium text-foreground truncate">{user.name}</p>
              <p className="text-sm text-muted-foreground truncate">{user.username}</p>
            </div>
            {getIcon(result.type)}
          </div>
        );
      }

      case 'post': {
        const post = result.item as Post;
        return (
          <div key={`${result.type}-${post.id}`} className="flex items-center gap-3 p-3 rounded-xl hover:bg-secondary/50 transition-colors cursor-pointer">
            <img src={post.author.avatar} alt={post.author.name} className="w-10 h-10 rounded-full object-cover" referrerPolicy="no-referrer" />
            <div className="flex-1 min-w-0">
              <p className="font-medium text-foreground truncate">{post.author.name}</p>
              <p className="text-sm text-muted-foreground truncate">{post.content.substring(0, 50)}...</p>
            </div>
            {getIcon(result.type)}
          </div>
        );
      }

      case 'contact': {
        const contact = result.item as Contact;
        return (
          <div key={`${result.type}-${contact.id}`} className="flex items-center gap-3 p-3 rounded-xl hover:bg-secondary/50 transition-colors cursor-pointer">
            <img src={contact.user.avatar} alt={contact.user.name} className="w-10 h-10 rounded-full object-cover" referrerPolicy="no-referrer" />
            <div className="flex-1 min-w-0">
              <p className="font-medium text-foreground truncate">{contact.user.name}</p>
              <p className="text-sm text-muted-foreground truncate">{contact.region}</p>
            </div>
            {getIcon(result.type)}
          </div>
        );
      }

      default:
        return null;
    }
  };

  return (
    <div className="mt-4 space-y-1">
      <p className="text-xs text-muted-foreground mb-2">Found {results.length} results</p>
      {results.map(renderResult)}
    </div>
  );
};

export default SearchResults;