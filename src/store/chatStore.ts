import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { devtools } from 'zustand/middleware';
import { produce } from 'immer';
import { useEffect } from 'react';

import { Message, Conversation } from '@/types';
import { subscribeToMessages, subscribeToTypingStatus, broadcastTyping, sendMessage, getCurrentUserId } from '@/lib/api';
import { useQueryClient } from '@tanstack/react-query';

interface ChatSlice {
    selectedConvo: Conversation | null;
    conversations: Conversation[];
    input: string;
    messageSearch: string;
    replyingTo: Message | null;
    imagePreview: string | null;
    showNewChat: boolean;
    showContactPicker: boolean;
    showCreateGroup: boolean;
    showQRScanner: boolean;
    showPaymentModal: boolean;
    showThread: boolean;
    threadParentId: string | null;
    reactionTarget: string | null;
    editingId: string | null;
    showExtras: boolean;
    showEmoji: boolean;
    showChatInfo: boolean;
    isTyping: boolean;
    isAddingMember: boolean;
    isRecording: boolean;
    recordingTime: number;
    playingAudio: string | null;
    offlineQueue: Array<{ convoId: string; message: Partial<Message> }>;
}

interface ChatActions {
    setSelectedConvo: (convo: Conversation | null) => void;
    setInput: (value: string) => void;
    setMessageSearch: (value: string) => void;
    setReplyingTo: (msg: Message | null) => void;
    setImagePreview: (url: string | null) => void;
    toggleNewChat: () => void;
    toggleContactPicker: () => void;
    toggleCreateGroup: () => void;
    toggleQRScanner: () => void;
    togglePaymentModal: () => void;
    toggleThread: (parentId?: string | null) => void;
    setReactionTarget: (id: string | null) => void;
    setEditingId: (id: string | null) => void;
    toggleExtras: () => void;
    toggleEmoji: () => void;
    toggleChatInfo: () => void;
    setIsTyping: (typing: boolean) => void;
    setIsAddingMember: (adding: boolean) => void;
    setIsRecording: (recording: boolean) => void;
    setRecordingTime: (time: number) => void;
    togglePlayingAudio: (id: string | null) => void;
    clearState: () => void;
    addToOfflineQueue: (convoId: string, message: Partial<Message>) => void;
    syncOfflineQueue: () => Promise<void>;
}

interface UiSlice {
    input: string;
    messageSearch: string;
    replyingTo: Message | null;
    imagePreview: string | null;
    showNewChat: boolean;
    showContactPicker: boolean;
    showCreateGroup: boolean;
    showQRScanner: boolean;
    showPaymentModal: boolean;
    showThread: boolean;
    threadParentId: string | null;
    reactionTarget: string | null;
    editingId: string | null;
    showExtras: boolean;
    showEmoji: boolean;
    showChatInfo: boolean;
    isTyping: boolean;
    isAddingMember: boolean;
    isRecording: boolean;
    recordingTime: number;
    playingAudio: string | null;
}

interface DataSlice {
    selectedConvo: Conversation | null;
    conversations: Conversation[];
    offlineQueue: Array<{ convoId: string; message: Partial<Message> }>;
}

type ChatStore = UiSlice & DataSlice & ChatActions;

export const useChatStore = create<ChatStore>()(
    devtools(
        persist(
            (set, get) => ({
                // Initial state
                selectedConvo: null,
                conversations: [],
                input: '',
                messageSearch: '',
                replyingTo: null,
                imagePreview: null,
                showNewChat: false,
                showContactPicker: false,
                showCreateGroup: false,
                showQRScanner: false,
                showPaymentModal: false,
                showThread: false,
                threadParentId: null,
                reactionTarget: null,
                editingId: null,
                showExtras: false,
                showEmoji: false,
                showChatInfo: false,
                isTyping: false,
                isAddingMember: false,
                isRecording: false,
                recordingTime: 0,
                playingAudio: null,
                offlineQueue: [] as Array<{ convoId: string; message: Partial<Message> }>, // DataSlice

                // Actions
                setSelectedConvo: (convo) => set({ selectedConvo: convo }),

                setInput: (value) => set({ input: value }),

                setMessageSearch: (value) => set({ messageSearch: value }),

                setReplyingTo: (msg) => set({ replyingTo: msg }),

                setImagePreview: (url) => set({ imagePreview: url }),

                toggleNewChat: () => set((state) => ({ showNewChat: !state.showNewChat })),

                toggleContactPicker: () => set((state) => ({ showContactPicker: !state.showContactPicker })),

                toggleCreateGroup: () => set((state) => ({ showCreateGroup: !state.showCreateGroup })),

                toggleQRScanner: () => set((state) => ({ showQRScanner: !state.showQRScanner })),

                togglePaymentModal: () => set((state) => ({ showPaymentModal: !state.showPaymentModal })),

                toggleThread: (parentId) => {
                    set((state) => ({
                        showThread: !state.showThread,
                        threadParentId: parentId || null
                    }));
                },

                setReactionTarget: (id) => set({ reactionTarget: id }),

                setEditingId: (id) => set({ editingId: id }),

                toggleExtras: () => set((state) => ({ showExtras: !state.showExtras })),

                toggleEmoji: () => set((state) => ({ showEmoji: !state.showEmoji })),

                toggleChatInfo: () => set((state) => ({ showChatInfo: !state.showChatInfo })),

                setIsTyping: (typing) => set({ isTyping: typing }),

                setIsAddingMember: (adding) => set({ isAddingMember: adding }),

                setIsRecording: (recording) => set({ isRecording: recording }),

                setRecordingTime: (time) => set({ recordingTime: time }),

                togglePlayingAudio: (id) => set({ playingAudio: get().playingAudio === id ? null : id }),

                addToOfflineQueue: (convoId: string, message: Partial<Message>) => {
                    set(produce((state: ChatStore) => {
                        state.offlineQueue.push({ convoId, message });
                    }));
                },

                syncOfflineQueue: async () => {
                    if (!navigator.onLine || get().offlineQueue.length === 0) return;

                    const queueCopy = [...get().offlineQueue];
                    set({ offlineQueue: [] as Array<{ convoId: string; message: Partial<Message> }> });

                    for (const item of queueCopy) {
                        try {
                            await sendMessage({
                                convoId: item.convoId,
                                content: item.message.content || '',
                                type: item.message.type || 'text',
                                replyToId: item.message.replyTo?.id,
                            });
                        } catch (error) {
                            // Put back if failed
                            set(produce((state: ChatStore) => {
                                state.offlineQueue.unshift({ convoId: item.convoId, message: item.message });
                            }));
                            break;
                        }
                    }
                },

                clearState: () => set({
                    input: '',
                    messageSearch: '',
                    replyingTo: null,
                    imagePreview: null,
                    showNewChat: false,
                    offlineQueue: [],
                }),
            }),
            {
                name: 'chat-store',
                storage: createJSONStorage(() => localStorage),
                partialize: (state) => ({
                    conversations: state.conversations,
                    selectedConvo: state.selectedConvo
                }), // Persist only non-ephemeral
            }
        ),
        { name: 'ChatStore' }
    )
);

// Custom hook for realtime subs
export const useChatRealtime = (convoId: string, currentUserId: string) => {
    const setIsTyping = useChatStore((s) => s.setIsTyping);
    const queryClient = useQueryClient();

    useEffect(() => {
        if (!convoId || !currentUserId) return;

        const msgSub = subscribeToMessages(convoId, (payload) => {
            if (payload.eventType === 'INSERT') {
                queryClient.invalidateQueries({ queryKey: ['messages', convoId] });
                queryClient.invalidateQueries({ queryKey: ['conversations'] });
            } else if (payload.eventType === 'UPDATE') {
                queryClient.setQueryData<Message[]>(['messages', convoId], (old) => {
                    if (!old) return old;
                    return old.map(m => m.id === payload.new.id ? { ...m, ...payload.new } : m);
                });
            } else if (payload.eventType === 'DELETE') {
                queryClient.invalidateQueries({ queryKey: ['messages', convoId] });
            }
        });

        const typingSub = subscribeToTypingStatus(convoId, (payload) => {
            if (payload.userId !== currentUserId) { // only for others
                setIsTyping(payload.isTyping);
            }
        });

        return () => {
            msgSub.unsubscribe();
            typingSub.unsubscribe();
        };
    }, [convoId, currentUserId, setIsTyping, queryClient]);
};

