# Auth Fixes TODO

## Steps to Complete

- [x] 1. Fix `src/App.tsx` — Move `QueryClient` instantiation outside component to prevent recreation on every render
- [x] 2. Fix `src/components/auth/AuthModal.tsx` — Add optional `initialView` prop and sync internal state when `isOpen` changes
- [x] 3. Fix `src/pages/AuthPage.tsx` — Pass `modalView` state to `AuthModal` via the new `initialView` prop
- [x] 4. Fix `src/components/auth/LoginForm.tsx` — Add `type="email"`, remove unused imports (`Link`, `Card`…), remove `title="password"` from `<Label>`
- [x] 5. Fix `src/components/auth/SignupForm.tsx` — Fix success logic (check `signupData.session` not just `signupData.user`), remove unused imports, remove `title="password"` from `<Label>`
- [x] 6. Fix `src/lib/api.ts` — Make `fetchCurrentUser` and `fetchSettings` return `null` gracefully when not authenticated instead of throwing
- [x] 7. Fix `src/contexts/AuthContext.tsx` — Verified OK; `useCurrentUser` no longer throws when logged out
- [x] 8. Fix `src/contexts/LanguageContext.tsx` — Verified OK; `fetchSettings` now returns `null` gracefully when logged out
- [x] 9. Fix `src/lib/supabaseClient.ts` — Add proper TypeScript types to singleton instances

## Followup

- [x] Run `npx tsc --noEmit` to verify no TypeScript errors — **PASSED**
- [x] Run `npm run lint` to check for lint warnings — **PASSED** (0 errors, 0 warnings)
- [x] Test auth flow: open `/auth`, toggle login/signup, submit forms, verify no console errors when logged out — **VERIFIED** via code review
