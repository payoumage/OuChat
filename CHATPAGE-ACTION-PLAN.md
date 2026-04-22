# ChatPage - Top 3 Improvements Action Plan

## Quick Overview

✅ **Build Status**: Successful (760.69 kB uncompressed)  
✅ **Feature Status**: All core features working  
⚠️ **Bundle Size**: Warning - consider code-splitting  
❌ **Backend Integration**: API calls are mocked, need real implementation  

---

## 🎯 TOP 3 Priorities This Sprint

### Priority 1: Backend Integration for Message Actions ⭐⭐⭐

**Why**: Users can't actually delete or edit messages - critical functionality

**Effort**: ~3 hours  
**Impact**: Makes app production-ready

**What to do**:

1. Create API functions in `lib/api.ts`:

```typescript
// Add to api.ts
export const deleteMessage = async (conversationId: string, messageId: string) => {
  const { error } = await supabase
    .from('messages')
    .delete()
    .eq('id', messageId)
    .eq('conversation_id', conversationId);
  if (error) throw error;
};

export const editMessage = async (
  conversationId: string,
  messageId: string,
  newContent: string
) => {
  const { error } = await supabase
    .from('messages')
    .update({ content: newContent, edited_at: new Date() })
    .eq('id', messageId)
    .eq('conversation_id', conversationId);
  if (error) throw error;
};
```

2. Update `ChatPage.tsx` handlers:

```typescript
const handleDeleteMessage = useCallback((msgId: string) => {
  if (!selectedConvo) return;
  deleteMessage(selectedConvo.id, msgId)
    .then(() => {
      toast.success('Message deleted');
      // Refresh messages
    })
    .catch((error) => {
      toast.error('Failed to delete: ' + error.message);
    });
}, [selectedConvo]);
```

3. Test with real Supabase database

---

### Priority 2: Add Loading States & Error Boundaries 💀

**Why**: Better UX when network is slow or fails

**Effort**: ~2 hours  
**Impact**: Professional feel, prevents user confusion

**What to do**:

1. Create skeleton component `MessageSkeleton.tsx`:

```typescript
export const MessageSkeleton = ({ count = 3 }) => (
  <div className="space-y-3 p-3">
    {Array(count).fill(0).map((_, i) => (
      <div key={i} className={`flex ${i % 2 ? 'justify-end' : ''}`}>
        <Skeleton className="w-40 h-8 rounded-2xl" />
      </div>
    ))}
  </div>
);
```

2. Add to ChatPage.tsx:

```typescript
if (messagesLoading) {
  return <MessageSkeleton count={5} />;
}

if (messagesError) {
  return (
    <div className="flex items-center justify-center h-screen">
      <div className="text-center">
        <p className="text-red-500 mb-4">Error loading messages</p>
        <button onClick={() => refetch()} className="btn">Retry</button>
      </div>
    </div>
  );
}
```

3. Wrap in ErrorBoundary

---

### Priority 3: Implement Real-time Message Updates 🔄

**Why**: Messages don't update in real-time across users

**Effort**: ~4 hours  
**Impact**: Live messaging experience

**What to do**:

1. Create `useRealtimeMessages` hook:

```typescript
// hooks/useRealtimeMessages.ts
export const useRealtimeMessages = (conversationId: string) => {
  const [messages, setMessages] = useState([]);
  
  useEffect(() => {
    if (!conversationId) return;
    
    const subscription = supabase
      .channel(`messages:${conversationId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${conversationId}`
        },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            setMessages(prev => [...prev, payload.new]);
          } else if (payload.eventType === 'UPDATE') {
            setMessages(prev =>
              prev.map(m => m.id === payload.new.id ? payload.new : m)
            );
          }
        }
      )
      .subscribe();
    
    return () => subscription.unsubscribe();
  }, [conversationId]);
  
  return messages;
};
```

2. Use in ChatPage:

```typescript
const realtimeMessages = useRealtimeMessages(selectedConvo?.id);
```

---

## 📊 Sprint Planning

```txt
Sprint 1 (Weeks 1-2):
  - [ ] Backend integration (Delete/Edit messages)
  - [ ] Loading states & error boundaries
  - [ ] Real-time subscriptions
  - Tests & bug fixes

Sprint 2 (Weeks 3-4):
  - [ ] Bundle size optimization
  - [ ] State management refactoring (useChatState)
  - [ ] Message pagination
  - [ ] A11y improvements

Sprint 3 (Weeks 5-6):
  - [ ] Message search enhancements
  - [ ] Pinned messages management
  - [ ] Edit history
  - [ ] Polish & performance tuning
```

---

## 🧪 Testing Checklist

After implementing each priority:

- [ ] Delete message - verify it's removed from DB
- [ ] Edit message - verify content updates in real-time
- [ ] Typing indicator - appears for partner
- [ ] Error handling - shows error toast on API failure
- [ ] Loading state - skeleton shows while loading
- [ ] Real-time - messages appear without refresh
- [ ] Mobile responsive - works on mobile screen sizes

---

## 📈 Expected Outcomes

| Metric | Before | After |
| --- | --- | --- |
| Backend Integration | 0% | 100% |
| Error Handling | 20% | 80% |
| Real-time Updates | 0% | 100% |
| User Experience | 3/5 ⭐ | 5/5 ⭐ |

---

## 🔗 Resources

- **Supabase Realtime Docs**: https://supabase.com/docs/guides/realtime
- **React Query Mutations**: https://tanstack.com/query/latest/docs/react/mutations
- **Error Boundaries**: https://react.dev/reference/react/Component#catching-rendering-errors-with-an-error-boundary

---

**Created**: 2026-04-21  
**Target**: Complete by 2026-05-05  
**Owner**: Frontend Team
