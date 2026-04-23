# Accessibility & Lint Fixes TODO

## Steps to Complete (Approved Plan)

### 1. ✅ Create this TODO.md file (current step)

### 2. Fix TopHeader.tsx

- Enhance aria-label/title on Quick Actions Button (line ~88)
- Use edit_file on src/components/layout/TopHeader.tsx

### 3. Fix ContactsPage.tsx

- Remove duplicate `import ContactRow from '@/components/features/ContactRow';` at EOF
- Add aria-label to buttons: Add Contacts (~148), My QR Code (~213), modal Send Request/Cancel (~253)
- Use edit_file on src/pages/ContactsPage.tsx

### 4. Fix ContactDetailModal.tsx

- Replace inline style `background: 'hsl(220, 30%, 7%)'` (~line 38) with Tailwind class
- Replace inline `style={{ background: 'linear-gradient(135deg, hsl(142,60%,15%), hsl(200,60%,15%))' }}` (~64) with Tailwind gradient
- Use edit_file on src/components/features/ContactDetailModal.tsx

### 5. Fix qr-code-generator.tsx

- Replace `style={{ width: size, height: size }}` props (~35,42) with dynamic Tailwind classes `w-[${size}px] h-[${size}px]`
- Use edit_file on src/components/ui/qr-code-generator.tsx

### 6. Verify fixes

- Check TypeScript/lint errors gone
- Test buttons/modals for functionality
- Re-run accessibility scanner

### 7. Complete task

- Update this TODO with progress
- attempt_completion

**✅ COMPLETE - All fixes applied, including final TopHeader button accessible name via sr-only span.**
