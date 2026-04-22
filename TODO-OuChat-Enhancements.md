# OuChat Enhancements TODO
Status: 12/25 ✅

## High Priority (Header/QR/Payments) - COMPLETE ✅
1. ✅ Install html5-qrcode for QR scanner (npm - html5-qrcode ok, types N/A)
2. ✅ Create src/components/ui/qr-code-scanner.tsx (scanner modal + multi-use parse)
3. ✅ Update ChatPage.tsx: QR scan → ScannerModal instead of toast
4. ✅ Update ContactsPage.tsx: Integrate scanner + multi-QR (add contact/group)
5. ✅ Create src/components/features/PaymentTransferModal.tsx (in-chat P2P + wallet)
6. ✅ Update ChatPage.tsx: Send Money → PaymentModal
7. ✅ Update TopHeader.tsx: Green + → Quick actions dropdown (QR/Pay/Transfer)
8. ✅ Update api.ts: add useSendPayment, useScanQRAddContact mutations

## Messaging Core
9. ✅ Enhance MessageBubble.tsx: Reactions backend persistence
10. [ ] MessageInput.tsx: Voice notes w/ speed control (0.5x/1x/1.5x/2x)
11. [ ] Add rich media (docs/GIFs) to MessageInput/send

## Groups/Controls
12. ✅ GroupChatHeader.tsx: Admin add/remove members (API implemented)
13. [ ] MessageInput.tsx: @mentions autocomplete
14. ✅ ChatPage.tsx: Edit/delete messages (15min window) + unsend

## UI/Polish
15. [ ] Add theme toggle (Dark/Light system)
16. [ ] Chat search: Cross-convo smart search
17. [ ] Infinite scroll polish + keyboard animations

## Privacy/Super (Phase 2)
18. [ ] Mock E2EE indicator
19. [ ] Disappearing messages timer
20. [ ] AI smart replies (heuristics)
21. [ ] Voice-to-text transcription mock

## Backend/Testing
22. ✅ Update supabase-schema.sql (payments, reactions - verified in supabase.ts)
23. [ ] Test all flows: `bun run dev`
24. [ ] Create TODO updates after each step
25. [ ] Commit to blackboxai/ouChat-enhancements branch

**Next: Step 8 - API mutations**


## Messaging Core
9. [ ] Enhance MessageBubble.tsx: Reactions backend persistence
10. [ ] MessageInput.tsx: Voice notes w/ speed control (0.5x/1x/1.5x/2x)
11. [ ] Add rich media (docs/GIFs) to MessageInput/send

## Groups/Controls
12. [ ] GroupChatHeader.tsx: Admin add/remove members
13. [ ] MessageInput.tsx: @mentions autocomplete
14. [ ] ChatPage.tsx: Edit/delete messages (15min window) + unsend

## UI/Polish
15. [ ] Add theme toggle (Dark/Light system)
16. [ ] Chat search: Cross-convo smart search
17. [ ] Infinite scroll polish + keyboard animations

## Privacy/Super (Phase 2)
18. [ ] Mock E2EE indicator
19. [ ] Disappearing messages timer
20. [ ] AI smart replies (heuristics)
21. [ ] Voice-to-text transcription mock

## Backend/Testing
22. [ ] Update supabase-schema.sql (payments, reactions)
23. [ ] Test all flows: `bun run dev`
24. [ ] Create TODO updates after each step
25. [ ] Commit to blackboxai/ouChat-enhancements branch

**Next: Step 7 - TopHeader quick actions**


## Messaging Core
9. [ ] Enhance MessageBubble.tsx: Reactions backend persistence
10. [ ] MessageInput.tsx: Voice notes w/ speed control (0.5x/1x/1.5x/2x)
11. [ ] Add rich media (docs/GIFs) to MessageInput/send

## Groups/Controls
12. [ ] GroupChatHeader.tsx: Admin add/remove members
13. [ ] MessageInput.tsx: @mentions autocomplete
14. [ ] ChatPage.tsx: Edit/delete messages (15min window) + unsend

## UI/Polish
15. [ ] Add theme toggle (Dark/Light system)
16. [ ] Chat search: Cross-convo smart search
17. [ ] Infinite scroll polish + keyboard animations

## Privacy/Super (Phase 2)
18. [ ] Mock E2EE indicator
19. [ ] Disappearing messages timer
20. [ ] AI smart replies (heuristics)
21. [ ] Voice-to-text transcription mock

## Backend/Testing
22. [ ] Update supabase-schema.sql (payments, reactions)
23. [ ] Test all flows: `bun run dev`
24. [ ] Create TODO updates after each step
25. [ ] Commit to blackboxai/ouChat-enhancements branch

**Next: Step 4 - ContactsPage QR integration**


## Messaging Core
9. [ ] Enhance MessageBubble.tsx: Reactions backend persistence
10. [ ] MessageInput.tsx: Voice notes w/ speed control (0.5x/1x/1.5x/2x)
11. [ ] Add rich media (docs/GIFs) to MessageInput/send

## Groups/Controls
12. [ ] GroupChatHeader.tsx: Admin add/remove members
13. [ ] MessageInput.tsx: @mentions autocomplete
14. [ ] ChatPage.tsx: Edit/delete messages (15min window) + unsend

## UI/Polish
15. [ ] Add theme toggle (Dark/Light system)
16. [ ] Chat search: Cross-convo smart search
17. [ ] Infinite scroll polish + keyboard animations

## Privacy/Super (Phase 2)
18. [ ] Mock E2EE indicator
19. [ ] Disappearing messages timer
20. [ ] AI smart replies (heuristics)
21. [ ] Voice-to-text transcription mock

## Backend/Testing
22. [ ] Update supabase-schema.sql (payments, reactions)
23. [ ] Test all flows: `bun run dev`
24. [ ] Create TODO updates after each step
25. [ ] Commit to blackboxai/ouChat-enhancements branch

**Next: Step 1 - Install QR deps**

