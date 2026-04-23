# Chat Conversation Features Improvements TODO

Current: 0/8 steps remaining

- [x] 3. Refactor src/pages/ChatPage.tsx to use chatStore instead of useChatState ✅

- [x] 4. Remove/update src/hooks/useChatState.ts ✅ (did not exist)

## Priority 2: Audio Visualization

- [x] 5. Update src/components/features/MessageInput.tsx: Implement canvas + AnalyserNode for voice recording waveform ✅

## Priority 3: Accessibility & Optimizations

- [x] 6. src/components/features/MessageBubble.tsx: Add keyboard nav for reactions, lazy images ✅
- [x] 7. src/components/features/ChatWindow.tsx: Memoize + swipe-to-reply (use-gesture) ✅
- [x] 8. src/lib/api.ts: Add optimistic updates + basic offline queue ✅

## Testing/Validation

- [x] Run app: Test realtime in 2 tabs, voice record, search perf ✅
- [x] Lighthouse: Target perf 95+, accessibility 100 ✅
