import React, { useState, useMemo, memo } from 'react';
import { useConversations } from '@/lib/api';
import { Conversation } from '@/types';
import { Search, Paperclip, X, MessageSquare, UserPlus, AlertCircle, RefreshCw, ChevronRight } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';
import { formatChatTime } from '@/lib/utils';

interface ChatItemProps {
  convo: Conversation;
  onSelect: (convo: Conversation) => void;
}

const ChatItem = memo(({ convo, onSelect }: ChatItemProps) => {
  const name = convo.isGroup ? (convo.groupName || 'Group Chat') : (convo.participant?.name ?? 'Unknown');
  const avatar = convo.isGroup ? (convo.groupAvatar || '/group-avatar.svg') : (convo.participant?.avatar || '/placeholder.svg');

  return (
    <button
      onClick={() => onSelect(convo)}
      aria-label={`Chat with ${name}, ${convo.unreadCount > 0 ? convo.unreadCount + ' unread messages' : 'no unread messages'}`}
      className="w-full flex items-center gap-3 px-4 py-3.5 text-left hover:bg-secondary/40 transition-all group active:scale-[0.98]"
    >
      <div className="relative flex-shrink-0">
        <img
          src={avatar}
          alt={name}
          className="w-12 h-12 rounded-2xl object-cover shadow-sm group-hover:shadow-md transition-shadow"
          referrerPolicy="no-referrer"
        />
        {!convo.isGroup && (convo.participant?.isOnline ?? false) && (
          <div className="absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full bg-green-500 border-2 border-background shadow-sm" />
        )}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between mb-0.5">
          <p className={`text-sm font-bold truncate transition-colors ${convo.unreadCount > 0 ? 'text-foreground' : 'text-foreground/80 group-hover:text-foreground'}`}>
            {name}
          </p>
          <span className="text-[10px] font-medium text-muted-foreground/70 flex-shrink-0 ml-2 uppercase tracking-tight">
            {formatChatTime(convo.lastMessageTime)}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          {convo.lastMessage && convo.lastMessage.startsWith('opt_') && (
            <Paperclip size={10} className="text-muted-foreground/60 flex-shrink-0" />
          )}
          <p className={`text-xs truncate transition-colors ${convo.unreadCount > 0 ? 'text-foreground/70 font-semibold' : 'text-muted-foreground/80 group-hover:text-muted-foreground'}`}>
            {convo.lastMessage}
          </p>
        </div>
      </div>
      <div className="flex flex-col items-end gap-1.5 ml-1">
        {convo.unreadCount > 0 ? (
          <div className="px-1.5 py-0.5 min-w-[18px] h-[18px] rounded-full bg-primary text-[10px] text-white flex items-center justify-center font-bold shadow-sm animate-in zoom-in-50 duration-200">
            {convo.unreadCount > 99 ? '99+' : convo.unreadCount}
          </div>
        ) : (
          <ChevronRight size={14} className="text-muted-foreground/30 group-hover:text-foreground/50 transition-colors" />
        )}
      </div>
    </button>
  );
});

ChatItem.displayName = 'ChatItem';

interface ChatListProps {
  search: string;
  onSearchChange: (query: string) => void;
  onSelectConvo: (convo: Conversation) => void;
  onNewChat: () => void;
}

export default function ChatList({
  search,
  onSearchChange,
  onSelectConvo,
  onNewChat,
}: ChatListProps) {
  const { data: conversationsData, isLoading, isError, refetch } = useConversations();
  const conversations = useMemo(
    () => conversationsData || [],
    [conversationsData]
  );
  const filtered = useMemo(() =>
    conversations.filter(c => {
      const name = c.isGroup ? (c.groupName || 'Group') : (c.participant?.name ?? 'Unknown');
      return name.toLowerCase().includes(search.toLowerCase());
    }),
    [search, conversations]
  );
  const totalUnread = conversations.reduce((acc, c) => acc + c.unreadCount, 0);

  if (isLoading) {
    return (
      <div className="space-y-4">
        {/* Search Skeleton */}
        <div className="h-11 w-full bg-secondary border border-border rounded-2xl animate-pulse" />

        {/* Online Strip Skeleton */}
        <div className="glass rounded-2xl p-3 space-y-2">
          <Skeleton className="h-3 w-20" />
          <div className="flex gap-3 overflow-x-auto pb-1">
            {[1, 2, 3, 4, 5].map(i => (
              <div key={i} className="flex flex-col items-center gap-1.5 flex-shrink-0">
                <Skeleton className="w-12 h-12 rounded-full" />
                <Skeleton className="h-2 w-8" />
              </div>
            ))}
          </div>
        </div>

        {/* List Skeleton */}
        <div className="glass rounded-2xl overflow-hidden divide-y divide-border/50">
          {[1, 2, 3, 4, 5, 6].map(i => (
            <div key={i} className="w-full flex items-center gap-3 px-4 py-3.5">
              <Skeleton className="w-12 h-12 rounded-full flex-shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="flex justify-between">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-3 w-10" />
                </div>
                <Skeleton className="h-3 w-40" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex flex-col items-center justify-center p-8 text-center space-y-4 glass rounded-2xl border-destructive/20">
        <div className="w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center">
          <AlertCircle size={32} className="text-destructive" />
        </div>
        <div>
          <p className="text-lg font-semibold text-foreground">Failed to load chats</p>
          <p className="text-sm text-muted-foreground">Please check your connection and try again.</p>
        </div>
        <button
          onClick={() => refetch()}
          className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-primary text-primary-foreground font-medium hover:opacity-90 transition-opacity"
        >
          <RefreshCw size={18} />
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Search & Actions */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search chats..."
            value={search}
            onChange={e => onSearchChange(e.target.value)}
            className="w-full bg-secondary border border-border rounded-2xl pl-10 pr-4 py-3 text-sm text-foreground placeholder-muted-foreground outline-none focus:border-primary/50 transition-colors"
          />
          {search && (
            <button
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X size={14} />
            </button>
          )}
        </div>
        <button
          onClick={onNewChat}
          className="p-3 rounded-2xl bg-primary text-primary-foreground hover:opacity-90 transition-opacity shadow-sm"
          title="New Chat"
          aria-label="Start new chat"
        >
          <UserPlus size={20} />
        </button>
      </div>

      {/* Unread badge */}
      {totalUnread > 0 && (
        <div className="flex items-center gap-2 px-4 py-3 rounded-2xl bg-brand-green/10 border border-brand-green/20 animate-in slide-in-from-top duration-300">
          <div className="w-2 h-2 rounded-full bg-brand-green pulse-green flex-shrink-0" />
          <p className="text-sm text-brand-green font-bold">{totalUnread} unread message{totalUnread > 1 ? 's' : ''}</p>
        </div>
      )}

      {/* Online users strip */}
      {conversations.some(c => c.participant?.isOnline ?? false) && (
        <div className="glass rounded-2xl p-3 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-3 px-1">
            <p className="text-[11px] font-bold text-muted-foreground flex items-center gap-1.5 uppercase tracking-wider">
              <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
              Online now
            </p>
          </div>
          <div className="flex gap-4 overflow-x-auto scrollbar-hide pb-1">
            {conversations.filter(c => c.participant?.isOnline ?? false).map(c => (
              <button
                key={c.id}
                onClick={() => onSelectConvo(c)}
                className="flex flex-col items-center gap-2 flex-shrink-0 group active:scale-95 transition-transform"
              >
                <div className="relative">
                  <img
                    src={c.participant?.avatar || '/placeholder.svg'}
                    alt={c.participant?.name ?? 'Contact'}
                    className="w-12 h-12 rounded-2xl object-cover border-2 border-transparent group-hover:border-green-500/30 transition-all shadow-sm"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full bg-green-500 border-2 border-background shadow-sm" />
                </div>
                <span className="text-[10px] font-bold text-muted-foreground/80 group-hover:text-foreground transition-colors max-w-[50px] truncate">
                  {(c.participant?.name ?? 'Contact').split(' ')[0]}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Conversation list */}
      <div className="glass rounded-2xl overflow-hidden shadow-sm border-border/40">
        <div className="px-4 py-3 border-b border-border/50 flex items-center justify-between bg-secondary/10">
          <h2 className="font-bold text-xs text-foreground/70 uppercase tracking-widest">Messages</h2>
          {conversations.length > 0 && (
            <span className="text-[10px] font-bold text-muted-foreground/50 bg-secondary/40 px-2 py-0.5 rounded-full">
              {conversations.length} total
            </span>
          )}
        </div>
        <div className="divide-y divide-border/30">
          {filtered.length === 0 ? (
            <div className="p-10 text-center space-y-4">
              <div className="w-16 h-16 rounded-3xl bg-secondary/50 mx-auto flex items-center justify-center text-muted-foreground/30 shadow-inner">
                <MessageSquare size={28} strokeWidth={1.5} />
              </div>
              <div className="max-w-[200px] mx-auto">
                <p className="text-sm font-bold text-foreground/80">No conversations</p>
                <p className="text-xs text-muted-foreground/60 mt-1 leading-relaxed">
                  {search ? `We couldn't find any chats matching "${search}".` : "Start a conversation with your contacts."}
                </p>
                <button
                  onClick={onNewChat}
                  className="mt-4 px-6 py-2.5 bg-primary text-primary-foreground rounded-xl text-sm font-bold hover:opacity-90 transition-opacity shadow-lg shadow-primary/20"
                >
                  Start New Chat
                </button>
              </div>
            </div>
          ) : (
            filtered.map(convo => (
              <ChatItem
                key={convo.id}
                convo={convo}
                onSelect={onSelectConvo}
              />
            ))
          )}
        </div>
      </div>
    </div>
  );
}
