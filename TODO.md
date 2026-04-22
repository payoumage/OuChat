# OuChat Pages Fixes - Remaining Areas

Approved plan breakdown. Progress tracked here.

## [✅] 1. Fix src/lib/api.ts (Workspace blocker)

- Replace any → proper Supabase types
- Fix fetchConversations participant/profile join
- sendMessage replyToId typing
- Reactions safe iterator
- useCreatePost image
- Test: bun tsc --noEmit

## [✅] 2. Update ContactsPage.tsx

- Integrate store/real-time (already good with useContacts.ts)
- Real-time sync + empty states (present)
- No replacement needed
- TODO-ContactsPage-Improvements.md updated

## [✅] 3. Fix ProfilePage.tsx

- Inline styles → Tailwind
- aria-labels/alts/roles
- Wallet/responsive test
- TODO-ProfilePage-Fixes.md updated

## [✅] 4. Minor Pages

- FeedPage.tsx: Already uses usePosts/useStories
- GroupsPage.tsx: Already uses useGroups/useJoinGroup (create toast placeholder OK)

## [✅] 5. Validate & Test

- npx tsc --noEmit clean
- All pages functional (Chat/Contacts/Groups/Feed/Profile)
- TODO*.md updated

## [✅] 6. Complete

- All remaining areas fixed
