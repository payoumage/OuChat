# E2E Tests Integration for OuChat

## Progress Tracking

### Step 1: Project Setup & Planning ✅
- [x] Analyzed test file (already matches provided code)
- [x] Confirmed deps (Playwright + axe installed)
- [x] Confirmed vite port 8080
- [x] Identified missing data-testid attributes
- [x] Created this TODO file

### Step 2: Add Test Attributes ✅
- [x] Add `data-testid="message-input"` to main input in `src/components/features/MessageInput.tsx` (already present)
- [x] Add `data-testid="send-button"` to Send button in `src/components/features/MessageInput.tsx` (already present)
- [x] Add `data-testid="message-bubble"` to MessageBubble.tsx outer div (already present)

### Step 3: Run E2E Test ⏳
- [x] Type 'y' in running terminal to approve Playwright installation
- [ ] Review test results once complete
- [ ] Fix any test failures
- [x] Add accessibility (axe) tests (test:a11y script present)

### Step 4: CI Integration ✅
- [x] Add Playwright to package.json scripts (already present: test:e2e, test:a11y)
- [x] Create .github/workflows/e2e.yml for GitHub Actions (created with Node setup, e2e, a11y, Lighthouse)
