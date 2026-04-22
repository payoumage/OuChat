import { useRef, useEffect, useMemo, useCallback, lazy, Suspense } from 'react';
import { useNavigate } from 'react-router-dom';
import { Virtuoso, VirtuosoHandle } from 'react-virtuoso';
import { useQueryClient } from '@tanstack/react-query';
import {
  useMessages,
  useSendMessage,
  trackMessageStatus,
  markConversationAsRead,
  useCreateConversation,
  useContacts,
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
  subscribeToTypingStatus
} from '@/lib/api';
import { Message } from '@/types';
import {
  X, MessageSquare, UserPlus, Users, AlertCircle, RefreshCw
} from 'lucide-react';
import { toast } from 'sonner';
import { ErrorBoundary } from '@/components/ui/error-boundary';
import { useChatState } from '@/hooks/useChatState';
import ChatList from '@/components/features/ChatList';
import MessageInput from '@/components/features/MessageInput';
import MessageBubble from '@/components/features/MessageBubble';
import { MessageSkeleton } from '@/components/features/MessageSkeleton';
import { WALLET_BALANCES } from '@/constants/mockData';

// Lazy loaded components
const ChatWindow = lazy(() => import('@/components/features/ChatWindow'));
const QRCodeScanner = lazy(() => import('@/components/ui/qr-code-scanner'));
const PaymentTransferModal = lazy(() => import('@/components/features/PaymentTransferModal'));
const CreateGroupModal = lazy(() => import('@/components/features/CreateGroupModal'));

const ChatPage = () => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { data: contactsData } = useContacts();
  const contacts = useMemo(() => contactsData || [], [contactsData]);
  const { mutate: createConvo } = useCreateConversation();

  // Use consolidated state hook
  const {
    showExtras,
    setShowExtras,
    showEmoji,
    setShowEmoji,
    showChatInfo,
    setShowChatInfo,
    editingId,
    setEditingId,
    reactionTarget,
    setReactionTarget,
    showQRScanner,
    setShowQRScanner,
    showPaymentModal,
    setShowPaymentModal,
    showNewChat,
    setShowNewChat,
    showContactPicker,
    setShowContactPicker,
    showCreateGroup,
    setShowCreateGroup,
    isAddingMember,
    setIsAddingMember,
    input,
    setInput,
    messageSearch,
    setMessageSearch,
    search,
    setSearch,
    imagePreview,
    setImagePreview,
    selectedConvo,
    setSelectedConvo,
    replyingTo,
    setReplyingTo,
    playingAudio,
    setPlayingAudio,
    isTyping,
    setIsTyping,
  } = useChatState();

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

  useEffect(() => {
    if (!selectedConvo) return;

    const subscription = subscribeToMessages(selectedConvo.id, (payload) => {
      if (payload.eventType === 'INSERT') {
        queryClient.invalidateQueries({ queryKey: ['messages', selectedConvo.id] });
        queryClient.invalidateQueries({ queryKey: ['conversations'] });
      } else if (payload.eventType === 'UPDATE') {
        queryClient.setQueryData<Message[]>(['messages', selectedConvo.id], (old) => {
          if (!old) return old;
          return old.map(m => m.id === payload.new.id ? { ...m, ...payload.new } : m);
        });
      } else if (payload.eventType === 'DELETE') {
        queryClient.invalidateQueries({ queryKey: ['messages', selectedConvo.id] });
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [selectedConvo, queryClient]);

  // Real-time typing status
  useEffect(() => {
    if (!selectedConvo) return;

    const subscription = subscribeToTypingStatus(selectedConvo.id, (payload) => {
      if (payload.userId !== 'u1') {
        setIsTyping(payload.isTyping);
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [selectedConvo, setIsTyping]);

  // Message status tracking
  useEffect(() => {
    if (!selectedConvo || currentMessages.length === 0) return;

    // Mark incoming messages as delivered immediately
    const incomingMessages = currentMessages.filter(msg => msg.senderId !== 'u1' && msg.status !== 'read');
    incomingMessages.forEach(msg => {
      trackMessageStatus(msg.id, 'delivered');
    });

    // Mark as read after short delay
    const readTimer = setTimeout(() => {
      markConversationAsRead(selectedConvo.id);
    }, 1500);

    return () => clearTimeout(readTimer);
  }, [currentMessages, selectedConvo]);

  // Listen for global quick-action event to open new chat modal
  useEffect(() => {
    const handler = () => setShowNewChat(true);
    window.addEventListener('open-new-chat', handler as EventListener);
    return () => window.removeEventListener('open-new-chat', handler as EventListener);
  }, [setShowNewChat]);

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
      senderId: 'u1',
      receiverId: selectedConvo.isGroup ? selectedConvo.id : selectedConvo.participant!.id,
      content: text,
      type,
      status: 'sending' as const,
      read: false,
      replyTo: replyingTo || undefined,
    } as Partial<Message>;
    sendMessageMutation([selectedConvo.id!, messageData]);
    setInput('');
    setReplyingTo(null);
    setShowExtras(false);
    setShowEmoji(false);
  }, [input, selectedConvo, editingId, replyingTo, sendMessageMutation, handleEditMessage, setInput, setReplyingTo, setShowExtras, setShowEmoji]);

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
    setShowEmoji(false);
    setShowExtras(false);
  }, [setReplyingTo, setShowEmoji, setShowExtras]);

  const handlePin = useCallback((msg: Message) => {
    if (!selectedConvo) return;
    const action = msg.isPinned ? unpinMessage(msg.id) : pinMessage(selectedConvo.id, msg.id);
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

  const handleCreateGroup = useCallback((name: string, members: string[]) => {
    createGroupConversation(name, members)
      .then((newGroup) => {
        queryClient.invalidateQueries({ queryKey: ['conversations'] });
        setSelectedConvo(newGroup);
        setShowCreateGroup(false);
        toast.success(`Group "${name}" created!`);
      })
      .catch(() => {
        toast.error('Failed to create group');
      });
  }, [queryClient, setSelectedConvo, setShowCreateGroup]);

  const handleAddMember = useCallback((_conversationId: string) => {
    setIsAddingMember(true);
    setShowContactPicker(true);
  }, [setIsAddingMember, setShowContactPicker]);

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
              search={search}
              onSearchChange={setSearch}
              onSelectConvo={setSelectedConvo}
            />

            {showNewChat && (
              <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 p-4" onClick={() => setShowNewChat(false)}>
                <div className="glass rounded-t-3xl sm:rounded-3xl w-full max-w-sm p-6" onClick={e => e.stopPropagation()}>
                  <div className="flex items-center justify-between mb-6">
                    <div>
                      <p className="text-lg font-semibold text-foreground">Quick Actions</p>
                      <p className="text-xs text-muted-foreground">Start chatting or manage contacts</p>
                    </div>
                    <button onClick={() => setShowNewChat(false)} aria-label="Close new chat modal" title="Close" className="p-2 rounded-xl bg-secondary text-muted-foreground hover:text-foreground transition-colors">
                      <X size={16} />
                    </button>
                  </div>
                  <div className="space-y-3">
                    <button
                      onClick={() => setShowContactPicker(true)}
                      title="New Chat"
                      aria-label="New Chat"
                      className="w-full flex items-center gap-4 px-4 py-4 rounded-2xl bg-[#171717] text-white transition-colors text-left border border-border/30"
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
                      onClick={() => { setShowNewChat(false); setShowCreateGroup(true); }}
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
                      onClick={() => { setShowNewChat(false); navigate('/contacts', { state: { addNew: true } }); }}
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
                      onClick={() => { setShowNewChat(false); setShowQRScanner(true); }}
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
                      onClick={() => { setShowNewChat(false); setShowPaymentModal(true); }}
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
                  </div>

                  {showContactPicker && (
                    <div className="mt-6 pt-4 border-t border-border/50">
                      <div className="flex items-center justify-between mb-4 px-1">
                        <p className="text-sm font-semibold text-foreground">Select Contact</p>
                        <button
                          onClick={() => { setShowContactPicker(false); setIsAddingMember(false); }}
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
                                setShowContactPicker(false);
                                navigate('/contacts', { state: { addNew: true } });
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
                                    setShowContactPicker(false);
                                    queryClient.invalidateQueries({ queryKey: ['conversations'] });
                                  } catch (err) {
                                    toast.error('Failed to add member');
                                  }
                                } else {
                                  createConvo(contact.id || 'mock_' + Date.now(), {
                                    onSuccess: (newConvo) => {
                                      setSelectedConvo(newConvo);
                                      toast.success(`Started chat with ${contact.name || contact.username || 'contact'}`);
                                    },
                                    onError: () => toast.error('Failed to create chat'),
                                  });
                                  setShowContactPicker(false);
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
              onToggleChatInfo={() => setShowChatInfo(!showChatInfo)}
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
                          isSent={msg.senderId === 'u1'}
                          participantAvatar={selectedConvo?.participant?.avatar}
                          onReaction={handleReaction}
                          onReply={handleReplyTo}
                          onEdit={setEditingId}
                          onDelete={handleDeleteMessage}
                          onPin={handlePin}
                          reactionTarget={reactionTarget}
                          onSetReactionTarget={setReactionTarget}
                          playingAudio={playingAudio}
                          onToggleAudio={setPlayingAudio}
                          showSenderName={selectedConvo?.isGroup}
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
              onToggleExtras={() => setShowExtras(!showExtras)}
              onToggleEmoji={() => setShowEmoji(!showEmoji)}
              onCancelEdit={() => {
                setEditingId(null);
                setInput('');
              }}
              onCancelReply={() => setReplyingTo(null)}
              photoInputRef={photoInputRef}
              currentUserId="u1"
            />
          </div>
        )}

        {/* Global Modals */}
        <Suspense fallback={null}>
          {showQRScanner && (
            <QRCodeScanner
              onScan={(result) => {
                setShowQRScanner(false);
                if (result.type === 'contact') {
                  createConvo(result.text, {
                    onSuccess: (newConvo) => {
                      setSelectedConvo(newConvo);
                      toast.success(`Started conversation with ${result.text}`);
                    },
                    onError: () => {
                      toast.error('Failed to create conversation');
                    }
                  });
                } else if (result.type === 'payment' || result.type === 'transfer') {
                  toast.success(`Payment/Transfer initiated: ${result.text.slice(0, 30)}`);
                } else {
                  toast.info(`Group joined: ${result.text.slice(0, 30)}`);
                }
              }}
              onClose={() => setShowQRScanner(false)}
              title="Scan Contact/Payment QR"
            />
          )}
          {showPaymentModal && (
            <PaymentTransferModal
              onClose={() => setShowPaymentModal(false)}
              onSend={(_transaction) => {
                toast.success('Payment sent successfully!');
                setShowPaymentModal(false);
              }}
              balances={WALLET_BALANCES}
            />
          )}
          {showCreateGroup && (
            <CreateGroupModal
              onClose={() => setShowCreateGroup(false)}
              onCreateGroup={handleCreateGroup}
              availableContacts={userContacts}
            />
          )}
        </Suspense>
      </div>
    </ErrorBoundary>
  );
};

export default ChatPage;

