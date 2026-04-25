import { useRef, useEffect, useMemo, useCallback, useState, startTransition } from 'react';
import { Virtuoso, VirtuosoHandle } from 'react-virtuoso';
import { useQueryClient } from '@tanstack/react-query';
import {
  useMessages,
  useSendMessage,
  trackMessageStatus,
  markConversationAsRead,
  useCreateConversation,
  useContacts,
  useCurrentUser,
  deleteMessage,
  editMessage,
  pinMessage,
  unpinMessage,
  addReaction,
  createGroupConversation,
  addGroupMember,
  removeGroupMember,
  updateGroupInfo,
  subscribeToMessages,
  broadcastTyping,
  subscribeToTypingStatus,
  useBalances
} from '@/lib/api';
import { supabase } from '@/lib/supabaseClient';
import { Message } from '@/types';
import {
  X, MessageSquare, UserPlus, Users, AlertCircle, RefreshCw, Search
} from 'lucide-react';
import { toast } from 'sonner';
import { ErrorBoundary } from '@/components/ui/error-boundary';
import { useChatStore, useChatRealtime } from '@/store/chatStore';
import ChatList from '@/components/features/ChatList';
import MessageInput from '@/components/features/MessageInput';
import MessageBubble from '@/components/features/MessageBubble';
import { MessageSkeleton } from '@/components/features/MessageSkeleton';

// Core features
import ChatWindow from '@/components/features/ChatWindow';
import ThreadView from '@/components/features/ThreadView';
import QRCodeScanner from '@/components/ui/qr-code-scanner';
import PaymentTransferModal from '@/components/features/PaymentTransferModal';
import CreateGroupModal from '@/components/features/CreateGroupModal';
import ForwardModal from '@/components/features/ForwardModal';

const ChatPage = () => {
  const queryClient = useQueryClient();
  const { data: currentUser } = useCurrentUser();
  const currentUserId = currentUser?.id || '';
  const { data: contactsData } = useContacts();
  const { data: balances = [] } = useBalances();
  const contacts = useMemo(() => contactsData || [], [contactsData]);
  const { mutate: createConvo } = useCreateConversation();

  // Zustand global state - consolidated, performant
  const {
    input,
    messageSearch,
    imagePreview,
    selectedConvo,
    replyingTo,
    playingAudio,
    isTyping,
    showExtras,
    showEmoji,
    showChatInfo,
    editingId,
    reactionTarget,
    showQRScanner,
    showPaymentModal,
    showNewChat,
    showContactPicker,
    showCreateGroup,
    isAddingMember,
    showThread,
    threadParentId,
    setInput,
    setMessageSearch,
    setImagePreview,
    setSelectedConvo,
    setReplyingTo,
    togglePlayingAudio,
    setReactionTarget,
    setEditingId,
    toggleExtras,
    toggleEmoji,
    toggleChatInfo,
    toggleQRScanner,
    togglePaymentModal,
    toggleNewChat,
    toggleContactPicker,
    toggleCreateGroup,
    setIsTyping,
    setIsAddingMember,
    toggleThread,
    addToOfflineQueue,
    syncOfflineQueue,
  } = useChatStore();

  // Removed unused local search state - using store.messageSearch

  // Forward modal state
  const [forwardMessage, setForwardMessage] = useState<Message | null>(null);

  // Chat window state
  const {
    data: messagesData,
    isLoading: messagesLoading,
    isError: messagesError,
    refetch: refetchMessages,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage
  } = useMessages(selectedConvo?.id || '');
  const { mutate: sendMessageMutation } = useSendMessage();

  const photoInputRef = useRef<HTMLInputElement>(null);
  const virtuosoRef = useRef<VirtuosoHandle>(null);
  const selectedConvoId = selectedConvo?.id || '';
  useChatRealtime(selectedConvoId, currentUserId);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastBroadcastRef = useRef<boolean>(false);

  const currentMessages = useMemo(() =>
    selectedConvo && messagesData?.pages
      ? messagesData.pages.flat() as Message[]
      : [],
    [selectedConvo, messagesData]
  );

  const handleStartReached = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) {
      fetchNextPage();
    }
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  // Auto-scroll to bottom
  useEffect(() => {
    if (virtuosoRef.current && currentMessages.length > 0) {
      virtuosoRef.current.scrollToIndex({
        index: currentMessages.length - 1,
        align: 'end'
      });
    }
  }, [currentMessages.length]);

  // Status tracking
  useEffect(() => {
    if (!selectedConvo || currentMessages.length === 0) return;

    // Mark incoming messages as delivered immediately
    const incomingMessages = currentMessages.filter(msg => msg.senderId !== currentUserId && msg.status !== 'read');
    incomingMessages.forEach(msg => {
      trackMessageStatus(msg.id, 'delivered');
    });

    // Mark as read after short delay
    const readTimer = setTimeout(() => {
      markConversationAsRead(selectedConvo.id);
    }, 1500);

    return () => clearTimeout(readTimer);
  }, [currentMessages, selectedConvo, currentUserId]);

  // Listen for global quick-action event to open new chat modal
  useEffect(() => {
    const handler = () => toggleNewChat();
    window.addEventListener('open-new-chat', handler as EventListener);
    return () => window.removeEventListener('open-new-chat', handler as EventListener);
  }, [toggleNewChat]);

  // Listen for external requests to start a chat with a specific user
  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<{ userId: string; name?: string }>).detail;
      if (detail?.userId) {
        createConvo([detail.userId], {
          onSuccess: (newConvo) => {
            setSelectedConvo(newConvo as any);
            toast.success(`Started chat with ${detail.name || 'contact'}`);
          },
          onError: () => toast.error('Failed to start chat'),
        });
      }
    };
    window.addEventListener('start-chat-with-user', handler);
    return () => window.removeEventListener('start-chat-with-user', handler);
  }, [createConvo, setSelectedConvo]);

  // Listen for external requests to open an existing conversation
  useEffect(() => {
    const handler = (e: Event) => {
      const convoId = (e as CustomEvent<string>).detail;
      if (convoId) {
        supabase.from('conversations').select('*').eq('id', convoId).single().then(({ data, error }) => {
          if (!error && data) {
            setSelectedConvo(data as any);
          } else {
            toast.error('Conversation not found');
          }
        });
      }
    };
    window.addEventListener('start-chat-with-convo', handler);
    return () => window.removeEventListener('start-chat-with-convo', handler);
  }, [setSelectedConvo]);

  // Sync offline queue on online
  useEffect(() => {
    const handleOnline = () => {
      syncOfflineQueue();
    };
    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, [syncOfflineQueue]);

  // Broadcast typing status with debounce
  useEffect(() => {
    if (!selectedConvo) return;

    // Clear existing timeout
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);

    const isTypingNow = input.trim().length > 0;

    // Only broadcast if status has changed
    if (isTypingNow !== lastBroadcastRef.current) {
      broadcastTyping(selectedConvo.id, isTypingNow);
      lastBroadcastRef.current = isTypingNow;
    }

    if (isTypingNow) {
      // Stop typing after 3 seconds of inactivity
      typingTimeoutRef.current = setTimeout(() => {
        broadcastTyping(selectedConvo.id, false);
        lastBroadcastRef.current = false;
      }, 3000);
    }

    return () => {
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    };
  }, [input, selectedConvo]);

  const filteredMessages = useMemo(() => {
    if (!messageSearch.trim()) return currentMessages;
    return currentMessages.filter((m: Message) =>
      m.content.toLowerCase().includes(messageSearch.toLowerCase())
    );
  }, [currentMessages, messageSearch]);

  const handleEditMessage = useCallback((msgId: string, newContent: string) => {
    editMessage(msgId, newContent)
      .then(() => {
        setEditingId(null);
        setInput('');
        toast.success('Message edited');
      })
      .catch(() => {
        toast.error('Failed to edit message');
      });
  }, [setEditingId, setInput]);

  const handleSend = useCallback((content?: string, type: Message['type'] = 'text') => {
    const text = content ?? input.trim();
    if (!text || !selectedConvo) return;

    if (editingId) {
      handleEditMessage(editingId, text);
      return;
    }

    const messageData = {
      senderId: currentUserId,
      receiverId: selectedConvo.isGroup ? selectedConvo.id : selectedConvo.participant!.id,
      content: text,
      type,
      status: 'sending' as const,
      read: false,
      replyTo: replyingTo || undefined,
    } as Partial<Message>;

    if (!navigator.onLine) {
      addToOfflineQueue(selectedConvo.id, messageData);
      toast.info('Added to offline queue');
      setInput('');
      setReplyingTo(null);
      if (showExtras) toggleExtras();
      if (showEmoji) toggleEmoji();
      return;
    }

    sendMessageMutation({
      convoId: selectedConvo.id,
      content: messageData.content!,
      type: messageData.type,
      replyToId: replyingTo?.id
    });
    setInput('');
    setReplyingTo(null);
    if (showExtras) toggleExtras();
    if (showEmoji) toggleEmoji();
  }, [input, selectedConvo, editingId, replyingTo, currentUserId, sendMessageMutation, handleEditMessage, setInput, setReplyingTo, toggleExtras, toggleEmoji, showExtras, showEmoji, addToOfflineQueue]);

  const handlePhotoSend = useCallback((file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      setImagePreview(result);
      setTimeout(() => {
        handleSend('Photo', 'image');
        setImagePreview(null);
      }, 1500);
    };
    reader.readAsDataURL(file);
  }, [handleSend, setImagePreview]);

  // Message actions
  const handleDeleteMessage = useCallback((msgId: string) => {
    if (!selectedConvo) return;
    deleteMessage(msgId)
      .then(() => {
        queryClient.invalidateQueries({ queryKey: ['messages', selectedConvo.id] });
        toast.success('Message deleted');
      })
      .catch(() => {
        toast.error('Failed to delete message');
      });
  }, [selectedConvo, queryClient]);

  const handleReaction = useCallback((msgId: string, emoji: string) => {
    addReaction(msgId, emoji)
      .then(() => {
        setReactionTarget(null);
        toast.success(`Reacted with ${emoji}`);
      })
      .catch(() => {
        toast.error('Failed to add reaction');
      });
  }, [setReactionTarget]);

  const handleReplyTo = useCallback((msg: Message) => {
    setReplyingTo(msg);
    setEditingId(null);
    setInput('');
  }, [setReplyingTo, setEditingId, setInput]);

  const handlePin = useCallback((msg: Message) => {
    if (!selectedConvo?.id) return;
    const action = msg.isPinned
      ? unpinMessage(selectedConvo.id, msg.id)
      : pinMessage(selectedConvo.id, msg.id);
    action
      .then(() => {
        queryClient.invalidateQueries({ queryKey: ['messages', selectedConvo.id] });
        queryClient.invalidateQueries({ queryKey: ['pinned-messages', selectedConvo.id] });
        toast.success(msg.isPinned ? 'Message unpinned' : 'Message pinned');
      })
      .catch(() => {
        toast.error(`Failed to ${msg.isPinned ? 'unpin' : 'pin'} message`);
      });
  }, [selectedConvo, queryClient]);

  const selectConversation = useCallback((convo: typeof selectedConvo) => {
    startTransition(() => setSelectedConvo(convo));
  }, [setSelectedConvo]);

  const handleCreateGroup = useCallback((name: string, members: string[]) => {
    createGroupConversation(name, members)
      .then((newGroup) => {
        queryClient.invalidateQueries({ queryKey: ['conversations'] });
        selectConversation(newGroup);
        toggleCreateGroup();
        toast.success(`Group "${name}" created!`);
      })
      .catch(() => {
        toast.error('Failed to create group');
      });
  }, [queryClient, selectConversation, toggleCreateGroup]);

  const handleAddMember = useCallback((_conversationId: string) => {
    setIsAddingMember(true);
    toggleContactPicker();
  }, [setIsAddingMember, toggleContactPicker]);

  const handleRemoveMember = useCallback((conversationId: string, userId: string) => {
    removeGroupMember(conversationId, userId)
      .then(() => {
        queryClient.invalidateQueries({ queryKey: ['conversations'] });
        toast.success('Member removed');
      })
      .catch(() => {
        toast.error('Failed to remove member');
      });
  }, [queryClient]);

  const handleEditGroup = useCallback((conversationId: string, updates: { name?: string; description?: string; avatar?: string }) => {
    updateGroupInfo(conversationId, updates)
      .then(() => {
        queryClient.invalidateQueries({ queryKey: ['conversations'] });
        toast.success('Group info updated');
      })
      .catch(() => {
        toast.error('Failed to update group info');
      });
  }, [queryClient]);

  const userContacts = useMemo(() => contacts.map(c => ({
    id: c.id,
    name: c.name || c.username || 'Unknown',
    username: c.username || 'user',
    avatar: c.avatar || '/placeholder.svg',
    bio: c.bio || '',
    followers: 0,
    following: 0,
    isOnline: true,
    joinedAt: new Date().toISOString(),
  })), [contacts]);

  // Render ChatList or ChatWindow
  return (
    <ErrorBoundary>
      <div className="flex flex-col h-screen overflow-hidden">
        {/* Hidden file input for photos */}
        <input
          ref={photoInputRef}
          type="file"
          accept="image/*"
          className="sr-only"
          title="Select photo to send"
          aria-label="Select photo to send"
          onChange={e => {
            const file = e.target.files?.[0];
            if (file) handlePhotoSend(file);
            e.target.value = '';
          }}
        />

        {!selectedConvo ? (
          <div className="flex flex-col h-full overflow-hidden">
            <ChatList
              search={messageSearch}
              onSearchChange={setMessageSearch}
              onSelectConvo={(convo) => startTransition(() => setSelectedConvo(convo))}
              onNewChat={() => toggleNewChat()}
            />

            {showNewChat && (
              <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 p-4" onClick={() => toggleNewChat()}>
                <div
                  className="glass rounded-t-3xl sm:rounded-3xl w-full max-w-md p-6 animate-in slide-in-from-bottom duration-300"
                  onClick={e => e.stopPropagation()}
                >
                  <div className="flex items-center justify-between mb-6">
                    <h3 className="text-xl font-bold text-foreground">New Chat</h3>
                    <button
                      onClick={() => toggleNewChat()}
                      title="Close"
                      aria-label="Close"
                      className="p-2 rounded-xl bg-secondary/50 text-muted-foreground hover:text-foreground transition-colors"
                    >
                      <X size={20} />
                    </button>
                  </div>

                  <div className="grid gap-3">
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        onClick={() => toggleContactPicker()}
                        title="Select contact"
                        aria-label="Select contact"
                        className="flex flex-col items-center gap-3 p-4 rounded-2xl bg-[#171717] text-white transition-colors border border-border/30"
                      >
                        <div className="w-12 h-12 rounded-2xl bg-blue-600/10 flex items-center justify-center flex-shrink-0">
                          <MessageSquare size={20} className="text-blue-400" />
                        </div>
                        <div>
                          <p className="text-sm font-semibold">New Chat</p>
                          <p className="text-[11px] text-muted-foreground mt-0.5">Start a fresh conversation</p>
                        </div>
                      </button>

                      <button
                        onClick={() => { toggleNewChat(); toggleCreateGroup(); }}
                        title="New Group"
                        aria-label="New Group"
                        className="w-full flex items-center gap-4 px-4 py-4 rounded-2xl bg-[#171717] text-white transition-colors text-left border border-border/30"
                      >
                        <div className="w-12 h-12 rounded-2xl bg-purple-600/10 flex items-center justify-center flex-shrink-0">
                          <Users size={20} className="text-purple-400" />
                        </div>
                        <div>
                          <p className="text-sm font-semibold">New Group</p>
                          <p className="text-[11px] text-muted-foreground mt-0.5">Create a group conversation</p>
                        </div>
                      </button>

                      <button
                        onClick={() => { toggleNewChat(); window.dispatchEvent(new CustomEvent('switch-tab', { detail: 'contacts' })); }}
                        title="Add contacts"
                        aria-label="Add contacts"
                        className="w-full flex items-center gap-4 px-4 py-4 rounded-2xl bg-[#171717] text-white transition-colors text-left border border-border/30"
                      >
                        <div className="w-12 h-12 rounded-2xl bg-green-600/10 flex items-center justify-center flex-shrink-0">
                          <UserPlus size={20} className="text-green-400" />
                        </div>
                        <div>
                          <p className="text-sm font-semibold">Add Contacts</p>
                          <p className="text-[11px] text-muted-foreground mt-0.5">Connect with new people</p>
                        </div>
                      </button>

                      <button
                        onClick={() => { toggleNewChat(); toggleQRScanner(); }}
                        title="Scan QR"
                        aria-label="Scan QR"
                        className="w-full flex items-center gap-4 px-4 py-4 rounded-2xl bg-[#171717] text-white transition-colors text-left border border-border/30"
                      >
                        <div className="w-12 h-12 rounded-2xl bg-[#9b9b9b]/10 flex items-center justify-center flex-shrink-0">
                          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-muted-foreground"><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /><path d="M21 7h-2a2 2 0 0 0-2 2v2" /><path d="M3 17h2a2 2 0 0 0 2-2v-2" /></svg>
                        </div>
                        <div>
                          <p className="text-sm font-semibold">Scan QR</p>
                          <p className="text-[11px] text-muted-foreground mt-0.5">Add someone by scanning their code</p>
                        </div>
                      </button>

                      <button
                        onClick={() => { toggleNewChat(); togglePaymentModal(); }}
                        title="Send money"
                        aria-label="Send money"
                        className="w-full flex items-center gap-4 px-4 py-4 rounded-2xl bg-[#171717] text-white transition-colors text-left border border-border/30"
                      >
                        <div className="w-12 h-12 rounded-2xl bg-yellow-600/10 flex items-center justify-center flex-shrink-0">
                          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-yellow-400"><path d="M12 1v22" /><path d="M17 5H9a3 3 0 0 0 0 6h6a3 3 0 0 1 0 6H7" /></svg>
                        </div>
                        <div>
                          <p className="text-sm font-semibold">Send Money</p>
                          <p className="text-[11px] text-muted-foreground mt-0.5">Quick transfer to contacts</p>
                        </div>
                      </button>
                      <button
                        onClick={() => {
                          toggleNewChat();
                          toast.info('Global search coming soon');
                        }}
                        title="Search all messages"
                        aria-label="Search all messages"
                        className="w-full flex items-center gap-4 px-4 py-4 rounded-2xl bg-[#171717] text-white transition-colors text-left border border-border/30"
                      >
                        <div className="w-12 h-12 rounded-2xl bg-blue-600/10 flex items-center justify-center flex-shrink-0">
                          <Search size="20" className="text-blue-400" />
                        </div>
                        <div>
                          <p className="text-sm font-semibold">Search Messages</p>
                          <p className="text-[11px] text-muted-foreground mt-0.5">Search across all conversations</p>
                        </div>
                      </button>
                    </div>
                  </div>

                  {showContactPicker && (
                    <div className="mt-6 pt-4 border-t border-border/50">
                      <div className="flex items-center justify-between mb-4 px-1">
                        <p className="text-sm font-semibold text-foreground">Select Contact</p>
                        <button
                          onClick={() => { toggleContactPicker(); setIsAddingMember(false); }}
                          title="Close contact picker"
                          aria-label="Close contact picker"
                          className="p-1.5 rounded-lg hover:bg-secondary text-muted-foreground hover:text-foreground"
                        >
                          <X size={16} />
                        </button>
                      </div>
                      <div className="space-y-2 max-h-48 overflow-y-auto pb-2">
                        {contacts.length === 0 ? (
                          <div className="text-center py-6">
                            <MessageSquare className="mx-auto mb-2 h-8 w-8 text-muted-foreground" />
                            <p className="text-sm text-muted-foreground mb-1">No contacts yet</p>
                            <button
                              onClick={() => {
                                toggleContactPicker();
                                toggleNewChat();
                                window.dispatchEvent(new CustomEvent('switch-tab', { detail: 'contacts' }));
                              }}
                              className="text-xs text-brand-green hover:underline"
                            >
                              Go to Contacts
                            </button>
                          </div>
                        ) : (
                          contacts.slice(0, 6).map((contact) => (
                            <button
                              key={contact.id || contact.username || Math.random()}
                              onClick={async () => {
                                if (isAddingMember && selectedConvo) {
                                  try {
                                    await addGroupMember(selectedConvo.id, contact.id);
                                    toast.success(`Added ${contact.name || contact.username} to group`);
                                    setIsAddingMember(false);
                                    toggleContactPicker();
                                    queryClient.invalidateQueries({ queryKey: ['conversations'] });
                                  } catch (err) {
                                    toast.error('Failed to add member');
                                  }
                                } else {
                                  createConvo([contact.id], {
                                    onSuccess: (newConvo) => {
                                      setSelectedConvo(newConvo as any);
                                      toast.success(`Started chat with ${contact.name || contact.username || 'contact'}`);
                                    },
                                    onError: () => toast.error('Failed to create chat'),
                                  });
                                  toggleContactPicker();
                                }
                              }}
                              className="w-full flex items-center gap-3 p-3.5 rounded-xl bg-secondary/50 hover:bg-secondary transition-all border border-border/30"
                            >
                              <img
                                src={contact.avatar || '/placeholder.svg'}
                                alt=""
                                className="w-10 h-10 rounded-full object-cover flex-shrink-0"
                                referrerPolicy="no-referrer"
                              />
                              <div className="flex-1 min-w-0">
                                <p className="font-medium text-sm truncate">{contact.name || contact.username || 'Unknown'}</p>
                                <p className="text-xs text-muted-foreground truncate">{contact.bio || 'Tap to start chat'}</p>
                              </div>
                              <MessageSquare size={16} className="text-muted-foreground ml-auto" />
                            </button>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="flex flex-col h-full overflow-hidden">
            <ChatWindow
              selectedConvo={selectedConvo}
              messages={currentMessages}
              filteredMessages={filteredMessages}
              messageSearch={messageSearch}
              replyingTo={replyingTo}
              imagePreview={imagePreview}
              isTyping={isTyping}
              reactionTarget={reactionTarget}
              showChatInfo={showChatInfo}
              onBack={() => setSelectedConvo(null)}
              onToggleChatInfo={toggleChatInfo}
              onToggleMessageSearch={setMessageSearch}
              onCancelReply={() => setReplyingTo(null)}
              onCancelImagePreview={() => setImagePreview(null)}
              onSetReactionTarget={setReactionTarget}
              onNavigateToMessage={(messageId) => {
                const index = filteredMessages.findIndex(m => m.id === messageId);
                if (index !== -1) {
                  virtuosoRef.current?.scrollToIndex({ index, align: 'center' });
                }
              }}
              onAddMember={handleAddMember}
              onRemoveMember={handleRemoveMember}
              onEditGroup={handleEditGroup}
            >
              <div className="flex-1 flex flex-col h-full bg-background/50 relative overflow-hidden">
                {messagesLoading ? (
                  <div className="flex-1 flex flex-col gap-4 p-4">
                    {[...Array(6)].map((_, i) => (
                      <MessageSkeleton key={i} />
                    ))}
                  </div>
                ) : messagesError ? (
                  <div className="flex-1 flex flex-col items-center justify-center p-8 text-center gap-4">
                    <AlertCircle size={48} className="text-muted-foreground opacity-50" />
                    <div className="space-y-1">
                      <p className="font-semibold text-foreground">Failed to load messages</p>
                      <p className="text-sm text-muted-foreground">There was an error fetching your conversation history</p>
                    </div>
                    <button
                      onClick={() => refetchMessages()}
                      className="flex items-center gap-2 px-4 py-2 rounded-xl bg-secondary hover:bg-secondary/80 transition-colors text-sm"
                    >
                      <RefreshCw size={16} />
                      Retry Loading
                    </button>
                  </div>
                ) : (
                  <Virtuoso
                    ref={virtuosoRef}
                    className="flex-1"
                    data={filteredMessages}
                    initialTopMostItemIndex={filteredMessages.length - 1}
                    startReached={handleStartReached}
                    followOutput="smooth"
                    components={{
                      Header: () => isFetchingNextPage ? (
                        <div className="py-4 text-center">
                          <div className="inline-block w-4 h-4 border-2 border-brand-green border-t-transparent rounded-full animate-spin" />
                          <p className="text-xs text-muted-foreground mt-1">Loading earlier messages...</p>
                        </div>
                      ) : null
                    }}
                    itemContent={(_, msg) => (
                      <div className="px-4 py-2">
                        <MessageBubble
                          msg={msg}
                          isSent={msg.senderId === currentUserId}
                          participantAvatar={selectedConvo?.participant?.avatar}
                          onReaction={handleReaction}
                          onReply={handleReplyTo}
                          onEdit={setEditingId}
                          onDelete={handleDeleteMessage}
                          onPin={handlePin}
                          onForward={setForwardMessage}
                          reactionTarget={reactionTarget}
                          onSetReactionTarget={setReactionTarget}
                          playingAudio={playingAudio}
                          onToggleAudio={togglePlayingAudio}
                          showSenderName={selectedConvo?.isGroup}
                          currentUserId={currentUserId}
                        />
                      </div>
                    )}
                  />
                )}
              </div>
            </ChatWindow>
            <MessageInput
              input={input}
              editingId={editingId}
              replyingTo={replyingTo}
              imagePreview={imagePreview}
              showExtras={showExtras}
              showEmoji={showEmoji}
              onInputChange={setInput}
              onSend={handleSend}
              onToggleExtras={toggleExtras}
              onToggleEmoji={toggleEmoji}
              onCancelEdit={() => {
                setEditingId(null);
                setInput('');
              }}
              onCancelReply={() => setReplyingTo(null)}
              photoInputRef={photoInputRef}
              currentUserId={currentUserId}
            />
          </div>
        )
        }

        {/* Global Modals */}
        {showQRScanner && (
          <QRCodeScanner
            onScan={(result) => {
              toggleQRScanner();
              if (result.type === 'contact') {
                createConvo([result.text], {
                  onSuccess: (newConvo) => {
                    setSelectedConvo(newConvo as any);
                    toast.success('Found contact: ' + result.text);
                  },
                  onError: () => toast.error('Failed to create chat'),
                });
              } else if (result.type === 'payment' || result.type === 'transfer') {
                toast.success(`Payment/Transfer initiated: ${result.text.slice(0, 30)}`);
              } else {
                toast.info(`Group joined: ${result.text.slice(0, 30)}`);
              }
            }}
            onClose={toggleQRScanner}
            title="Scan Contact/Payment QR"
          />
        )}
        {showPaymentModal && (
          <PaymentTransferModal
            onClose={togglePaymentModal}
            onSend={(transaction) => {
              if (selectedConvo) {
                const messageData = {
                  senderId: currentUserId,
                  receiverId: selectedConvo.isGroup ? selectedConvo.id : selectedConvo.participant!.id,
                  content: transaction.description || `Sent ${transaction.currency} ${transaction.amount}`,
                  type: 'payment',
                  status: 'sending' as const,
                  read: false,
                  miniAppId: transaction.miniAppId,
                  miniAppData: transaction.miniAppData,
                } as Partial<Message>;

                sendMessageMutation({
                  convoId: selectedConvo.id,
                  content: messageData.content!,
                  type: messageData.type,
                  replyToId: replyingTo?.id
                });
              }
              toast.success('Payment sent successfully!');
              togglePaymentModal();
            }}
            balances={balances}
          />
        )}
        {showCreateGroup && (
          <CreateGroupModal
            onClose={toggleCreateGroup}
            onCreateGroup={handleCreateGroup}
            availableContacts={userContacts}
          />
        )}
        {/* Forward Modal */}
        <ForwardModal
          isOpen={!!forwardMessage}
          onClose={() => setForwardMessage(null)}
          message={forwardMessage}
        />

        {showThread && threadParentId && selectedConvo && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-4" onClick={() => toggleThread(null)}>
            <div className="glass rounded-t-3xl sm:rounded-3xl w-full max-w-2xl max-h-[80vh] flex flex-col" onClick={e => e.stopPropagation()}>
              <div className="flex items-center justify-between px-6 py-4 border-b border-border/50">
                <h3 className="text-lg font-semibold text-foreground">Thread</h3>
                <button
                  onClick={() => toggleThread(null)}
                  aria-label="Close thread"
                  title="Close"
                  className="p-2 rounded-xl bg-secondary/50 text-muted-foreground hover:text-foreground transition-colors"
                >
                  <X size={18} />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto">
                <ThreadView
                  messages={currentMessages.filter(m => m.parentId === threadParentId || m.id === threadParentId)}
                  onReaction={handleReaction}
                  onReply={handleReplyTo}
                  onEdit={setEditingId}
                  onDelete={handleDeleteMessage}
                  onPin={handlePin}
                  reactionTarget={reactionTarget}
                  onSetReactionTarget={setReactionTarget}
                  playingAudio={playingAudio}
                  onToggleAudio={togglePlayingAudio}
                  participantAvatar={selectedConvo?.participant?.avatar}
                  currentUserId={currentUserId}
                  showSenderName={selectedConvo?.isGroup}
                />
              </div>
              <div className="px-6 py-4 border-t border-border/50 bg-background/40">
                <div className="text-xs text-muted-foreground mb-3">Reply in thread</div>
                <MessageInput
                  input={input}
                  editingId={editingId}
                  replyingTo={replyingTo}
                  imagePreview={imagePreview}
                  showExtras={showExtras}
                  showEmoji={showEmoji}
                  onInputChange={setInput}
                  onSend={(content, type) => {
                    if (content && selectedConvo) {
                      const threadMessage = {
                        senderId: currentUserId,
                        receiverId: selectedConvo.isGroup ? selectedConvo.id : selectedConvo.participant!.id,
                        content: content,
                        type: type || 'text',
                        parentId: threadParentId,
                        status: 'sending' as const,
                        read: false,
                      } as Partial<Message>;
                      sendMessageMutation({
                        convoId: selectedConvo.id!,
                        content: threadMessage.content!,
                        type: threadMessage.type,
                        replyToId: threadMessage.replyTo?.id
                      });
                      setInput('');
                      if (showExtras) toggleExtras();
                      if (showEmoji) toggleEmoji();
                    }
                  }}
                  onToggleExtras={toggleExtras}
                  onToggleEmoji={toggleEmoji}
                  onCancelEdit={() => {
                    setEditingId(null);
                    setInput('');
                  }}
                  onCancelReply={() => setReplyingTo(null)}
                  photoInputRef={photoInputRef}
                  currentUserId={currentUserId}
                  conversationId={selectedConvo?.id}
                />
              </div>
            </div>
          </div>
        )}
      </div >
    </ErrorBoundary >
  );
};

export default ChatPage;

