import React, { useState, useMemo } from 'react';
import { useConversations } from '@/lib/api';
import { Conversation } from '@/types';
import { Search, Paperclip, X, MessageSquare, UserPlus, AlertCircle, RefreshCw } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';

interface ChatListProps {
  search: string;
  onSearchChange: (query: string) => void;
  onSelectConvo: (convo: Conversation) => void;
}

export default function ChatList({
  search,
  onSearchChange,
  onSelectConvo,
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

  const formatTime = (dateStr: string) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const day = 24 * 60 * 60 * 1000;

    if (diff < day) {
      return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
    } else if (diff < 7 * day) {
      return date.toLocaleDateString('en-US', { weekday: 'short' });
    } else {
      return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    }
  };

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
      {/* Search */}
      <div className="relative">
        <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <input
          type="text"
          placeholder="Search messages..."
          value={search}
          onChange={e => onSearchChange(e.target.value)}
          className="w-full bg-secondary border border-border rounded-2xl pl-10 pr-4 py-3 text-sm text-foreground placeholder-muted-foreground outline-none focus:border-primary/50 transition-colors"
        />
      </div>

      {/* Unread badge */}
      {totalUnread > 0 && (
        <div className="flex items-center gap-2 px-4 py-3 rounded-2xl bg-green-500/10 border border-green-500/20">
          <div className="w-2 h-2 rounded-full bg-brand-green pulse-green flex-shrink-0" />
          <p className="text-sm text-brand-green font-medium">{totalUnread} unread message{totalUnread > 1 ? 's' : ''}</p>
        </div>
      )}

      {/* Online users strip */}
      {conversations.some(c => c.participant?.isOnline ?? false) && (
        <div className="glass rounded-2xl p-3">
          <p className="text-xs text-muted-foreground mb-2.5 px-1">Online now</p>
          <div className="flex gap-3 overflow-x-auto scrollbar-thin">
            {conversations.filter(c => c.participant?.isOnline ?? false).map(c => (
              <button key={c.id} onClick={() => onSelectConvo(c)} className="flex flex-col items-center gap-1.5 flex-shrink-0">
                <div className="relative">
                  <img
                    src={c.participant?.avatar || '/placeholder.svg'}
                    alt={c.participant?.name ?? 'Contact'}
                    className="w-12 h-12 rounded-full object-cover border-2 border-green-500/40"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-green-500 border-2 border-background" />
                </div>
                <span className="text-[10px] text-muted-foreground">{(c.participant?.name ?? 'Contact').split(' ')[0]}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Conversation list */}
      <div className="glass rounded-2xl overflow-hidden">
        <div className="px-4 py-3 border-b border-border flex items-center justify-between">
          <h2 className="font-semibold text-sm text-foreground">Messages</h2>
        </div>
        <div className="divide-y divide-border/50">
          {filtered.length === 0 ? (
            <div className="p-8 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-secondary mx-auto flex items-center justify-center text-muted-foreground">
                <MessageSquare size={20} />
              </div>
              <div>
                <p className="text-sm font-medium text-foreground">No conversations found</p>
                <p className="text-xs text-muted-foreground">Try a different search or start a new chat</p>
              </div>
            </div>
          ) : (
            filtered.map(convo => {
              const name = convo.isGroup ? (convo.groupName || 'Group Chat') : (convo.participant?.name ?? 'Unknown');
              const avatar = convo.isGroup ? (convo.groupAvatar || '/group-avatar.svg') : (convo.participant?.avatar || '/placeholder.svg');

              return (
                <button
                  key={convo.id}
                  onClick={() => onSelectConvo(convo)}
                  className="w-full flex items-center gap-3 px-4 py-3.5 text-left hover:bg-secondary/40 transition-colors"
                >
                  <div className="relative flex-shrink-0">
                    <img
                      src={avatar}
                      alt={name}
                      className="w-12 h-12 rounded-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                    {!convo.isGroup && (convo.participant?.isOnline ?? false) && (
                      <div className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-green-500 border-2 border-background" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-0.5">
                      <p className={`text-sm font-semibold truncate ${convo.unreadCount > 0 ? 'text-foreground' : 'text-foreground/80'}`}>
                        {name}
                      </p>
                      <span className="text-[11px] text-muted-foreground flex-shrink-0 ml-2">{formatTime(convo.lastMessageTime)}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {convo.lastMessage && convo.lastMessage.startsWith('opt_') && (
                        <Paperclip size={10} className="text-muted-foreground flex-shrink-0" />
                      )}
                      <p className={`text-xs truncate ${convo.unreadCount > 0 ? 'text-foreground/70 font-medium' : 'text-muted-foreground'}`}>
                        {convo.lastMessage}
                      </p>
                    </div>
                  </div>
                  {convo.unreadCount > 0 && (
                    <div className="flex-shrink-0 w-5 h-5 rounded-full gradient-green flex items-center justify-center">
                      <span className="text-[10px] font-bold text-white">{convo.unreadCount}</span>
                    </div>
                  )}
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Quick Actions modal moved to ChatPage */}
    </div>
  );
}
