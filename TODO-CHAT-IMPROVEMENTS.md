# Chat Conversation Features Improvements TODO

Current: 8/8 steps remaining

## Priority 1: State Refactoring (Zustand)\n- [x] 1. Install deps: `npm install zustand idb-keyval @use-gesture/react` ✅\n- [x] 2. Create src/store/chatStore.ts (global state for convo/messages/input/etc.) ✅\n- [ ] 3. Refactor src/pages/ChatPage.tsx to use chatStore instead of useChatState\n

- [ ] 4. Remove/update src/hooks/useChatState.ts

## Priority 2: Audio Visualization

- [ ] 5. Update src/components/features/MessageInput.tsx: Implement canvas + AnalyserNode for voice recording waveform

## Priority 3: Accessibility & Optimizations

- [ ] 6. src/components/features/MessageBubble.tsx: Add keyboard nav for reactions, lazy images
- [ ] 7. src/components/features/ChatWindow.tsx: Memoize + swipe-to-reply (use-gesture)
- [ ] 8. src/lib/api.ts: Add optimistic updates + basic offline queue

## Testing/Validation

- [ ] Run app: Test realtime in 2 tabs, voice record, search perf
- [ ] Lighthouse: Target perf 95+, accessibility 100
