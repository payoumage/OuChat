# ChatPage Quick Actions Implementation Plan

## Status: Completed (7/7 steps complete) ✅

### Steps:
1. ✅ **Create this TODO file** - Track progress
2. ✅ **Read src/lib/api.ts** - Added createConversation + hook
3. ✅ **Implement New Chat** - API + ChatPage picker + Supabase create + auto-open ✅
4. ✅ **Implement Add Contacts** - Navigate to ContactsPage with 'add-new' state
5. ✅ **Create QRScannerModal.tsx** - Basic QR scanner UI + mock scan (add contact by code)
6. ✅ **Implement Send Money** - Create P2P transfer modal + mock wallet mutation
7. ✅ **Update ChatPage handlers** - Real actions, error handling, toasts + test all flows

### Testing
- Run `bun run dev`
- Chat tab → Green + → Test each action
- Verify: New convo appears in list, navigation, modals, no crashes

### Notes
- Use existing api patterns (useMutation from api.ts)
- Mock Supabase data for now
- Ensure responsive + accessible

**Next step after approval: Read api.ts for dependencies.**

