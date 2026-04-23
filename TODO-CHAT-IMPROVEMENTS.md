# ChatPage Improvements TODO

Tracking post-V1 polish & future features. Current status: 90% production-ready.

## ✅ Implemented in this session

- [x] Debounce global message search (200ms)
- [x] Optimize Zustand selectors w/ shallow
- [x] Enhanced skeletons/empty states
- [x] Input autosize in MessageInput
- [x] Image compression before send
- [x] Image compression before send
- [x] Accessibility: role=article on bubbles
- [x] data-message-id for tests
- [x] data-message-id for tests
- [x] State sharding in chatStore (UiSlice/DataSlice)

## 🔄 In Progress

## ⏳ Post-V1 (Future)

- [ ] End-to-end encryption indicator
- [ ] Global cross-chat search index (Supabase pgvector?)
- [ ] File compression/optimization
- [ ] Rich link previews
- [ ] Message forwarding
- [ ] Scheduled messages
- [ ] Export chat history
- [ ] Advanced search (date ranges, attachments)

## Testing

- [ ] E2E: New chat → voice → offline → sync
- [ ] Perf: 10k messages scroll
- [ ] a11y: Lighthouse 100

Updated: $(date)
