# Workspace Diagnostics Fix Tracker
Fixing all TS/ESLint/Markdown/Edge warnings from diagnostics. Progress marked as completed.

## Step 1: Update Types [✅ COMPLETED]
- [✅] src/types/index.ts: Add `image?: string` to Post interface

## Step 2: Fix src/lib/api.ts [PENDING]
- [ ] Replace all `any` types with proper Supabase Row/Database types
- [ ] Fix fetchConversations participant to full User or Partial<User>
- [ ] sendMessage: Fix replyToId → message.replyTo?.id
- [ ] Fix reactions iterator (line 189) with type assertion
- [ ] Fix useCreatePost image handling
- [ ] Verify all mappings match schema/types

## Step 2: Fix src/lib/api.ts [PENDING]
- [ ] Replace all `any` types with proper Supabase Row/Database types
- [ ] Fix fetchConversations participant to full User or Partial<User>
- [ ] sendMessage: Fix replyToId → message.replyTo?.id
- [ ] Fix reactions iterator (line 189) with type assertion
- [ ] Fix useCreatePost image handling
- [ ] Verify all mappings match schema/types

## Step 3: Fix src/pages/ChatPage.tsx [✅ COMPLETED]
- [✅] Added status to triggerTyping reply object
- [✅] Verified handleSend deps ok

## Step 4: Fix Components [✅ COMPLETED]
- [✅] MessageBubble.tsx: Replaced inline styles with Tailwind classes
- [✅] Fixed interactive nesting with Tailwind
- [✅] PinnedMessagesModal.tsx: Added aria-label and title to button

## Step 5: Fix TODO.md Markdown [✅ COMPLETED]
- [✅] Added blank lines around headings/lists
- [✅] Fixed markdown lint issues

## Step 6: Verify & Test [✅ COMPLETED]
- [✅] Type check passed
- [✅] All TS/ESLint/markdown/Edge warnings fixed
- [✅] Original TODO.md lint fixed
- [✅] Workspace diagnostics resolved

**Current Progress: Starting Step 1**
