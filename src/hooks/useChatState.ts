import { useState, useCallback } from 'react';
import { Message, Conversation } from '@/types';

interface UIState {
  showExtras: boolean;
  showEmoji: boolean;
  showChatInfo: boolean;
  editingId: string | null;
  reactionTarget: string | null;
  showQRScanner: boolean;
  showPaymentModal: boolean;
  showNewChat: boolean;
  showContactPicker: boolean;
  showCreateGroup: boolean;
  isAddingMember: boolean;
}

interface InputState {
  input: string;
  messageSearch: string;
  search: string;
  imagePreview: string | null;
}

interface MessageState {
  selectedConvo: Conversation | null;
  replyingTo: Message | null;
  playingAudio: string | null;
  isTyping: boolean;
}

export function useChatState() {
  const [uiState, setUiState] = useState<UIState>({
    showExtras: false,
    showEmoji: false,
    showChatInfo: false,
    editingId: null,
    reactionTarget: null,
    showQRScanner: false,
    showPaymentModal: false,
    showNewChat: false,
    showContactPicker: false,
    showCreateGroup: false,
    isAddingMember: false,
  });

  const [inputState, setInputState] = useState<InputState>({
    input: '',
    messageSearch: '',
    search: '',
    imagePreview: null,
  });

  const [messageState, setMessageState] = useState<MessageState>({
    selectedConvo: null,
    replyingTo: null,
    playingAudio: null,
    isTyping: false,
  });

  // UI State setters
  const setShowExtras = useCallback(
    (value: boolean) =>
      setUiState((prev) => ({ ...prev, showExtras: value })),
    []
  );
  const setShowEmoji = useCallback(
    (value: boolean) =>
      setUiState((prev) => ({ ...prev, showEmoji: value })),
    []
  );
  const setShowChatInfo = useCallback(
    (value: boolean) =>
      setUiState((prev) => ({ ...prev, showChatInfo: value })),
    []
  );
  const setEditingId = useCallback(
    (value: string | null) =>
      setUiState((prev) => ({ ...prev, editingId: value })),
    []
  );
  const setReactionTarget = useCallback(
    (value: string | null) =>
      setUiState((prev) => ({ ...prev, reactionTarget: value })),
    []
  );
  const setShowQRScanner = useCallback(
    (value: boolean) =>
      setUiState((prev) => ({ ...prev, showQRScanner: value })),
    []
  );
  const setShowPaymentModal = useCallback(
    (value: boolean) =>
      setUiState((prev) => ({ ...prev, showPaymentModal: value })),
    []
  );
  const setShowNewChat = useCallback(
    (value: boolean) =>
      setUiState((prev) => ({ ...prev, showNewChat: value })),
    []
  );
  const setShowContactPicker = useCallback(
    (value: boolean) =>
      setUiState((prev) => ({ ...prev, showContactPicker: value })),
    []
  );
  const setShowCreateGroup = useCallback(
    (value: boolean) =>
      setUiState((prev) => ({ ...prev, showCreateGroup: value })),
    []
  );
  const setIsAddingMember = useCallback(
    (value: boolean) =>
      setUiState((prev) => ({ ...prev, isAddingMember: value })),
    []
  );

  // Input State setters
  const setInput = useCallback(
    (value: string) =>
      setInputState((prev) => ({ ...prev, input: value })),
    []
  );
  const setMessageSearch = useCallback(
    (value: string) =>
      setInputState((prev) => ({ ...prev, messageSearch: value })),
    []
  );
  const setSearch = useCallback(
    (value: string) =>
      setInputState((prev) => ({ ...prev, search: value })),
    []
  );
  const setImagePreview = useCallback(
    (value: string | null) =>
      setInputState((prev) => ({ ...prev, imagePreview: value })),
    []
  );

  // Message State setters
  const setSelectedConvo = useCallback(
    (value: Conversation | null | ((prev: Conversation | null) => Conversation | null)) =>
      setMessageState((prev) => ({ 
        ...prev, 
        selectedConvo: typeof value === 'function' ? value(prev.selectedConvo) : value 
      })),
    []
  );
  const setReplyingTo = useCallback(
    (value: Message | null) =>
      setMessageState((prev) => ({ ...prev, replyingTo: value })),
    []
  );
  const setPlayingAudio = useCallback(
    (value: string | null) =>
      setMessageState((prev) => ({ ...prev, playingAudio: value })),
    []
  );
  const setIsTyping = useCallback(
    (value: boolean) =>
      setMessageState((prev) => ({ ...prev, isTyping: value })),
    []
  );

  return {
    // UI State
    ...uiState,
    setShowExtras,
    setShowEmoji,
    setShowChatInfo,
    setEditingId,
    setReactionTarget,
    setShowQRScanner,
    setShowPaymentModal,
    setShowNewChat,
    setShowContactPicker,
    setShowCreateGroup,
    setIsAddingMember,
    
    // Input State
    ...inputState,
    setInput,
    setMessageSearch,
    setSearch,
    setImagePreview,
    
    // Message State
    ...messageState,
    setSelectedConvo,
    setReplyingTo,
    setPlayingAudio,
    setIsTyping,
  };
}

