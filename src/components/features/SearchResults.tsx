import { User, Post, Contact, Group, Transaction, Message } from '@/types';
import { useSearchUsers, useSearchPosts, useSearchGroups, useTransactions, useSearchMessages } from '@/lib/api';
import { useMyContacts } from '@/lib/useContacts';
import { MessageCircle, User as UserIcon, FileText, Users, CreditCard, Clock, MessageSquare } from 'lucide-react';
import { formatNumber, formatCurrency, formatChatTime } from '@/lib/utils';

interface SearchResultsProps {
  query: string;
}

interface SearchResult {
  type: 'user' | 'post' | 'contact' | 'group' | 'transaction' | 'message';
  item: User | Post | Contact | Group | Transaction | Message;
  relevance: number;
}

const SearchResults = ({ query }: SearchResultsProps) => {
  const { data: users = [] } = useSearchUsers(query);
  const { data: posts = [] } = useSearchPosts(query);
  const { data: groups = [] } = useSearchGroups(query);
  const { data: messages = [] } = useSearchMessages(query);
  const { data: transactions = [] } = useTransactions();
  const { data: contacts = [] } = useMyContacts();

  const results: SearchResult[] = [];

  if (!query.trim()) {
    return (
      <div className="mt-4 space-y-2 text-sm text-muted-foreground">
        <p>Type a query to search across chats, contacts, groups, and wallet items.</p>
      </div>
    );
  }

  const searchTerm = query.toLowerCase();

  users.forEach(user => {
    const nameMatch = user.name.toLowerCase().includes(searchTerm);
    const usernameMatch = user.username.toLowerCase().includes(searchTerm);
    const bioMatch = user.bio?.toLowerCase().includes(searchTerm);
    if (nameMatch || usernameMatch || bioMatch) {
      const relevance = (nameMatch ? 3 : 0) + (usernameMatch ? 2 : 0) + (bioMatch ? 1 : 0);
      results.push({ type: 'user', item: user, relevance });
    }
  });

  posts.forEach(post => {
    const contentMatch = post.content.toLowerCase().includes(searchTerm);
    const authorMatch = post.author.name.toLowerCase().includes(searchTerm);
    if (contentMatch || authorMatch) {
      const relevance = (contentMatch ? 2 : 0) + (authorMatch ? 1 : 0);
      results.push({ type: 'post', item: post, relevance });
    }
  });

  messages.forEach(msg => {
    const contentMatch = msg.content.toLowerCase().includes(searchTerm);
    if (contentMatch) {
      const relevance = 2;
      results.push({ type: 'message', item: msg, relevance });
    }
  });

  contacts.forEach(contact => {
    const nameMatch = contact.user.name.toLowerCase().includes(searchTerm);
    const nicknameMatch = contact.nickname?.toLowerCase().includes(searchTerm);
    if (nameMatch || nicknameMatch) {
      const relevance = (nameMatch ? 2 : 0) + (nicknameMatch ? 1 : 0);
      results.push({ type: 'contact', item: contact, relevance });
    }
  });

  groups.forEach(group => {
    const nameMatch = group.name.toLowerCase().includes(searchTerm);
    const descMatch = group.description?.toLowerCase().includes(searchTerm);
    if (nameMatch || descMatch) {
      const relevance = (nameMatch ? 3 : 0) + (descMatch ? 1 : 0);
      results.push({ type: 'group', item: group, relevance });
    }
  });

  transactions.forEach(tx => {
    const descMatch = tx.description.toLowerCase().includes(searchTerm);
    const typeMatch = tx.type.toLowerCase().includes(searchTerm);
    if (descMatch || typeMatch) {
      const relevance = (descMatch ? 2 : 0) + (typeMatch ? 1 : 0);
      results.push({ type: 'transaction', item: tx, relevance });
    }
  });

  const sortedResults = results.sort((a, b) => b.relevance - a.relevance).slice(0, 10);

  if (sortedResults.length === 0) {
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
      case 'group': return <Users size={16} className="text-orange-400" />;
      case 'transaction': return <CreditCard size={16} className="text-emerald-400" />;
      case 'message': return <MessageSquare size={16} className="text-pink-400" />;
      default: return <MessageCircle size={16} className="text-gray-400" />;
    }
  };

  const renderResult = (result: SearchResult) => {
    switch (result.type) {
      case 'user': {
        const user = result.item as User;
        return (
          <div key={`${result.type}-${user.id}`} className="flex items-center gap-3 p-3 rounded-2xl hover:bg-secondary/50 transition-colors cursor-pointer">
            <img
              src={user.avatar}
              alt={user.name}
              className="w-10 h-10 rounded-xl object-cover"
              referrerPolicy="no-referrer"
            />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-foreground truncate">{user.name}</p>
              <p className="text-xs text-muted-foreground truncate">{user.username}</p>
            </div>
            {getIcon(result.type)}
          </div>
        );
      }

      case 'message': {
        const msg = result.item as Message;
        return (
          <div key={`${result.type}-${msg.id}`} className="flex items-center gap-3 p-3 rounded-2xl hover:bg-secondary/50 transition-colors cursor-pointer">
            <div className="w-10 h-10 rounded-xl bg-pink-500/10 flex items-center justify-center text-pink-400">
              <MessageSquare size={20} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold truncate">{msg.content}</p>
              <p className="text-[10px] text-muted-foreground">{formatChatTime(msg.createdAt)}</p>
            </div>
            {getIcon(result.type)}
          </div>
        );
      }

      case 'post': {
        const post = result.item as Post;
        return (
          <div key={`${result.type}-${post.id}`} className="flex items-center gap-3 p-3 rounded-2xl hover:bg-secondary/50 transition-colors cursor-pointer">
            <div className="w-10 h-10 rounded-xl bg-green-500/10 flex items-center justify-center text-green-400">
              <FileText size={20} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold truncate">{post.content}</p>
              <p className="text-xs text-muted-foreground">by {post.author.name}</p>
            </div>
            {getIcon(result.type)}
          </div>
        );
      }

      case 'contact': {
        const contact = result.item as Contact;
        return (
          <div key={`${result.type}-${contact.id}`} className="flex items-center gap-3 p-3 rounded-2xl hover:bg-secondary/50 transition-colors cursor-pointer">
            <img src={contact.user.avatar} alt={contact.user.name} className="w-10 h-10 rounded-xl object-cover" referrerPolicy="no-referrer" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-foreground truncate">{contact.nickname || contact.user.name}</p>
              <p className="text-xs text-muted-foreground truncate">{contact.user.username}</p>
            </div>
            {getIcon(result.type)}
          </div>
        );
      }

      case 'group': {
        const group = result.item as Group;
        return (
          <div key={`${result.type}-${group.id}`} className="flex items-center gap-3 p-3 rounded-2xl hover:bg-secondary/50 transition-colors cursor-pointer">
            <img src={group.avatar} alt={group.name} className="w-10 h-10 rounded-xl object-cover" referrerPolicy="no-referrer" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-foreground truncate">{group.name}</p>
              <p className="text-xs text-muted-foreground truncate">{group.memberCount} members</p>
            </div>
            {getIcon(result.type)}
          </div>
        );
      }

      case 'transaction': {
        const tx = result.item as Transaction;
        return (
          <div key={`${result.type}-${tx.id}`} className="flex items-center gap-3 p-3 rounded-2xl hover:bg-secondary/50 transition-colors cursor-pointer">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-400">
              <CreditCard size={20} />
            </div>
            <div className="flex-1">
              <p className="text-sm font-semibold text-foreground truncate">{tx.description}</p>
              <p className="text-xs text-muted-foreground truncate">{formatCurrency(tx.amount, tx.currency)} • {formatChatTime(tx.createdAt)}</p>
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
      {sortedResults.map(result => renderResult(result))}
    </div>
  );
};

export default SearchResults;
