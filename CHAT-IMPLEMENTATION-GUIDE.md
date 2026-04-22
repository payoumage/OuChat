# Chat Features Implementation Guide

**Quick Start**: Top 3 Features with Code Examples

---

## 🚀 Feature #1: Message Status Indicators

### Complexity: ⭐⭐ | Time: 3 hours | Impact: 🔥🔥🔥

Messages should show: Sending → Sent → Delivered → Read

### Step 1: Update Types

```typescript
// src/types/index.ts
export interface Message {
  id: string;
  senderId: string;
  receiverId: string;
  content: string;
  type?: MessageType;
  mediaUrl?: string;
  
  // NEW: Status tracking
  status: 'sending' | 'sent' | 'delivered' | 'read';
  deliveredAt?: string;
  readAt?: string;
  
  // ... rest of fields
}
```

### Step 2: Update API

```typescript
// src/lib/api.ts

export const trackMessageStatus = async (
  messageId: string,
  status: 'delivered' | 'read'
) => {
  const { error } = await supabase
    .from('messages')
    .update({
      status,
      [status === 'delivered' ? 'delivered_at' : 'read_at']: new Date(),
    })
    .eq('id', messageId);
  
  if (error) throw error;
};

// Mark all messages as read when viewing conversation
export const markConversationAsRead = async (conversationId: string) => {
  const { error } = await supabase
    .from('messages')
    .update({ status: 'read', read_at: new Date() })
    .eq('conversation_id', conversationId)
    .neq('status', 'read');
  
  if (error) throw error;
};
```

### Step 3: Update MessageBubble Component

```tsx
// src/components/features/MessageBubble.tsx

import { Clock, CheckCheck } from 'lucide-react';

// ... existing code ...

export default function MessageBubble({
  msg,
  isSent,
  // ... existing props ...
}: MessageBubbleProps) {
  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'sending':
        return <Clock size={10} className="text-yellow-400 animate-spin" />;
      case 'sent':
        return <CheckCheck size={10} className="text-gray-400" />;
      case 'delivered':
        return <CheckCheck size={10} className="text-green-400" />;
      case 'read':
        return <CheckCheck size={10} className="text-blue-400" />;
      default:
        return null;
    }
  };

  return (
    <div className={`flex ${isSent ? 'justify-end' : 'justify-start'} items-end gap-2`}>
      {/* ... existing message content ... */}
      
      {/* Status indicator */}
      {isSent && (
        <div className="flex items-center gap-1 text-xs">
          <span className="text-muted-foreground">{formatTime(msg.createdAt)}</span>
          {getStatusIcon(msg.status)}
        </div>
      )}
    </div>
  );
}
```

### Step 4: Handle Status Updates in ChatPage

```tsx
// src/pages/ChatPage.tsx

useEffect(() => {
  // Mark messages as delivered when loaded
  if (currentMessages.length > 0 && selectedConvo) {
    currentMessages.forEach(msg => {
      if (msg.senderId !== 'u1' && msg.status !== 'read') {
        trackMessageStatus(msg.id, 'delivered');
      }
    });
    
    // Mark all as read after 2 seconds
    const timer = setTimeout(() => {
      markConversationAsRead(selectedConvo.id);
    }, 2000);
    
    return () => clearTimeout(timer);
  }
}, [currentMessages, selectedConvo]);
```

### Step 5: Test

```bash
npm run dev
# 1. Send a message - should show clock icon
# 2. Wait 1s - should show sent (single checkmark)
# 3. Wait 1s - should show delivered (double checkmark)
# 4. Switch chat and back - should show read (blue checkmark)
```

---

## 🎯 Feature #2: Group Chat Support

### Complexity: ⭐⭐⭐⭐ | Time: 4 hours | Impact: 🔥🔥🔥🔥

Support conversations with 2+ members with group info, member management, and group-specific features.

### Step 1: Update Types

```typescript
// src/types/index.ts

export interface User {
  id: string;
  name: string;
  username: string;
  avatar: string;
  isOnline: boolean;
  role?: 'admin' | 'member'; // For groups
}

export interface Conversation {
  id: string;
  isGroup: boolean;
  
  // For 1-to-1
  participant?: User;
  
  // For groups
  groupName?: string;
  groupAvatar?: string;
  groupDescription?: string;
  members?: User[];
  adminIds?: string[]; // Which members are admins
  
  lastMessage: string;
  lastMessageTime: string;
  unreadCount: number;
  muteNotifications?: boolean;
  pinnedMessageIds?: string[];
}
```

### Step 2: Create Group Chat Header Component

```tsx
// src/components/features/GroupChatHeader.tsx

import React, { useState } from 'react';
import { User } from '@/types';
import { Plus, X, Settings } from 'lucide-react';

interface GroupChatHeaderProps {
  groupName: string;
  groupAvatar?: string;
  members: User[];
  adminIds: string[];
  currentUserId: string;
  onAddMember?: () => void;
  onRemoveMember?: (userId: string) => void;
  onEditGroup?: () => void;
}

export default function GroupChatHeader({
  groupName,
  groupAvatar,
  members,
  adminIds,
  currentUserId,
  onAddMember,
  onRemoveMember,
  onEditGroup,
}: GroupChatHeaderProps) {
  const [showMemberList, setShowMemberList] = useState(false);
  const isAdmin = adminIds.includes(currentUserId);

  return (
    <div className="flex items-center gap-3 px-4 py-3 border-b border-border">
      <div className="relative">
        <img
          src={groupAvatar || '/group-avatar.svg'}
          alt={groupName}
          className="w-10 h-10 rounded-full object-cover"
        />
        <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-green-500 border border-background text-xs flex items-center justify-center text-white">
          {members.length}
        </div>
      </div>

      <div className="flex-1">
        <h2 className="font-semibold text-sm text-foreground">{groupName}</h2>
        <p className="text-xs text-muted-foreground">{members.length} members</p>
      </div>

      {isAdmin && (
        <button
          onClick={onEditGroup}
          className="p-2 rounded-lg hover:bg-secondary transition-colors"
          aria-label="Group settings"
        >
          <Settings size={16} />
        </button>
      )}

      <button
        onClick={() => setShowMemberList(!showMemberList)}
        className="p-2 rounded-lg hover:bg-secondary transition-colors"
        aria-label="Show members"
      >
        {showMemberList ? <X size={16} /> : <Plus size={16} />}
      </button>

      {/* Member List Dropdown */}
      {showMemberList && (
        <div className="absolute top-16 right-4 bg-secondary border border-border rounded-xl p-3 w-64 z-50">
          <p className="text-xs font-semibold text-muted-foreground mb-2">Members</p>
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {members.map(member => (
              <div
                key={member.id}
                className="flex items-center gap-2 p-2 rounded hover:bg-secondary/50"
              >
                <img
                  src={member.avatar}
                  alt={member.name}
                  className="w-8 h-8 rounded-full"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium truncate">{member.name}</p>
                  {adminIds.includes(member.id) && (
                    <p className="text-[10px] text-blue-400">Admin</p>
                  )}
                </div>
                {isAdmin && member.id !== currentUserId && (
                  <button
                    onClick={() => onRemoveMember?.(member.id)}
                    className="text-red-400 hover:text-red-300"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
            ))}
          </div>
          {isAdmin && (
            <button
              onClick={onAddMember}
              className="w-full mt-3 py-2 rounded-lg bg-blue-500/20 text-blue-400 text-xs font-medium hover:bg-blue-500/30"
            >
              + Add Member
            </button>
          )}
        </div>
      )}
    </div>
  );
}
```

### Step 3: Update ChatWindow for Groups

```tsx
// src/components/features/ChatWindow.tsx (enhance existing)

import GroupChatHeader from './GroupChatHeader';

interface ChatWindowProps {
  selectedConvo: Conversation;
  // ... existing props ...
}

export default function ChatWindow({
  selectedConvo,
  // ... existing props ...
}: ChatWindowProps) {
  const isGroup = selectedConvo.isGroup;

  return (
    <div className="flex flex-col h-screen overflow-hidden">
      {/* Group Header OR 1-to-1 Header */}
      {isGroup ? (
        <GroupChatHeader
          groupName={selectedConvo.groupName!}
          groupAvatar={selectedConvo.groupAvatar}
          members={selectedConvo.members || []}
          adminIds={selectedConvo.adminIds || []}
          currentUserId="u1"
          onAddMember={() => {/* Handle add member */}}
          onRemoveMember={() => {/* Handle remove member */}}
          onEditGroup={() => {/* Handle edit group */}}
        />
      ) : (
        // Existing 1-to-1 header
        <div className="flex items-center gap-3 px-4 py-3 border-b border-border">
          {/* ... existing 1-to-1 header code ... */}
        </div>
      )}

      {/* Rest of chat window */}
      {/* ... existing code ... */}
    </div>
  );
}
```

### Step 4: Update ChatPage State

```tsx
// In ChatPage.tsx, update message sending for groups

const handleSend = useCallback((content?: string, type: Message['type'] = 'text') => {
  const text = content ?? input.trim();
  if (!text || !selectedConvo) return;

  const messageData = {
    senderId: 'u1',
    // For groups, receiverId could be 'group' or comma-separated IDs
    receiverId: selectedConvo.isGroup ? selectedConvo.id : selectedConvo.participant!.id,
    content: text,
    type,
    read: false,
    status: 'sending',
    replyTo: replyingTo || undefined,
  } as Omit<Message, 'id' | 'createdAt'>;

  sendMessageMutation([selectedConvo.id, messageData] as const);
  setInput('');
  // ... rest of handler
}, [/* deps */]);
```

### Step 5: Create "New Group" Modal

```tsx
// src/components/features/CreateGroupModal.tsx

import React, { useState } from 'react';
import { User } from '@/types';
import { X } from 'lucide-react';

interface CreateGroupModalProps {
  onClose: () => void;
  onCreateGroup: (name: string, members: string[]) => void;
  availableContacts: User[];
}

export default function CreateGroupModal({
  onClose,
  onCreateGroup,
  availableContacts,
}: CreateGroupModalProps) {
  const [groupName, setGroupName] = useState('');
  const [selectedMembers, setSelectedMembers] = useState<string[]>([]);

  const handleCreateGroup = () => {
    if (!groupName.trim() || selectedMembers.length < 1) {
      alert('Please enter group name and select at least one member');
      return;
    }

    onCreateGroup(groupName, selectedMembers);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-background rounded-2xl w-full max-w-md p-6 border border-border">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-foreground">Create Group</h2>
          <button onClick={onClose} className="text-muted-foreground">
            <X size={20} />
          </button>
        </div>

        {/* Group Name Input */}
        <input
          type="text"
          placeholder="Group name"
          value={groupName}
          onChange={e => setGroupName(e.target.value)}
          className="w-full bg-secondary border border-border rounded-lg px-4 py-2 mb-4 text-foreground outline-none focus:border-primary"
        />

        {/* Member Selection */}
        <p className="text-xs text-muted-foreground mb-2">Select members</p>
        <div className="space-y-2 max-h-48 overflow-y-auto mb-4">
          {availableContacts.map(contact => (
            <label key={contact.id} className="flex items-center gap-2 p-2 rounded hover:bg-secondary cursor-pointer">
              <input
                type="checkbox"
                checked={selectedMembers.includes(contact.id)}
                onChange={e => {
                  if (e.target.checked) {
                    setSelectedMembers([...selectedMembers, contact.id]);
                  } else {
                    setSelectedMembers(selectedMembers.filter(id => id !== contact.id));
                  }
                }}
              />
              <img src={contact.avatar} alt="" className="w-8 h-8 rounded-full" />
              <span className="text-sm">{contact.name}</span>
            </label>
          ))}
        </div>

        {/* Action Buttons */}
        <div className="flex gap-2">
          <button
            onClick={onClose}
            className="flex-1 py-2 rounded-lg border border-border text-foreground hover:bg-secondary"
          >
            Cancel
          </button>
          <button
            onClick={handleCreateGroup}
            disabled={!groupName.trim() || selectedMembers.length === 0}
            className="flex-1 py-2 rounded-lg bg-brand-green text-white font-medium disabled:opacity-50"
          >
            Create
          </button>
        </div>
      </div>
    </div>
  );
}
```

---

## 💬 Feature #3: Pinned Messages

### Complexity: ⭐⭐ | Time: 2 hours | Impact: 🔥🔥

Users can pin up to 5 important messages for quick reference.

### Step 1: Update Types

```typescript
// src/types/index.ts

export interface Message {
  // ... existing fields ...
  isPinned?: boolean;
  pinnedAt?: string;
  pinnedBy?: string; // user ID who pinned
}

export interface Conversation {
  // ... existing fields ...
  pinnedMessageIds?: string[];
}
```

### Step 2: Add API Functions

```typescript
// src/lib/api.ts

export const pinMessage = async (conversationId: string, messageId: string) => {
  const { error } = await supabase
    .from('messages')
    .update({
      is_pinned: true,
      pinned_at: new Date(),
      pinned_by: 'u1', // current user
    })
    .eq('id', messageId);

  if (error) throw error;
};

export const unpinMessage = async (messageId: string) => {
  const { error } = await supabase
    .from('messages')
    .update({
      is_pinned: false,
      pinned_at: null,
      pinned_by: null,
    })
    .eq('id', messageId);

  if (error) throw error;
};

export const getPinnedMessages = async (conversationId: string) => {
  const { data, error } = await supabase
    .from('messages')
    .select('*')
    .eq('conversation_id', conversationId)
    .eq('is_pinned', true)
    .order('pinned_at', { ascending: false });

  if (error) throw error;
  return data || [];
};
```

### Step 3: Create Pinned Messages Modal

```tsx
// src/components/features/PinnedMessagesModal.tsx

import React, { useState, useEffect } from 'react';
import { Message } from '@/types';
import { X, Pin } from 'lucide-react';

interface PinnedMessagesModalProps {
  conversationId: string;
  onClose: () => void;
  onNavigateToMessage?: (messageId: string) => void;
}

export default function PinnedMessagesModal({
  conversationId,
  onClose,
  onNavigateToMessage,
}: PinnedMessagesModalProps) {
  const [pinnedMessages, setPinnedMessages] = useState<Message[]>([]);

  useEffect(() => {
    // Fetch pinned messages
    const fetchPinned = async () => {
      const messages = await getPinnedMessages(conversationId);
      setPinnedMessages(messages);
    };
    fetchPinned();
  }, [conversationId]);

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-background rounded-2xl w-full max-w-md p-6 border border-border">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-foreground flex items-center gap-2">
            <Pin size={18} /> Pinned Messages ({pinnedMessages.length})
          </h2>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground">
            <X size={20} />
          </button>
        </div>

        {pinnedMessages.length === 0 ? (
          <p className="text-center text-muted-foreground py-8">No pinned messages</p>
        ) : (
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {pinnedMessages.map(msg => (
              <div
                key={msg.id}
                onClick={() => {
                  onNavigateToMessage?.(msg.id);
                  onClose();
                }}
                className="p-3 rounded-lg bg-secondary border border-border/50 cursor-pointer hover:border-brand-green transition-colors"
              >
                <p className="text-xs text-muted-foreground mb-1">{msg.senderId === 'u1' ? 'You' : 'Contact'}</p>
                <p className="text-sm text-foreground line-clamp-2">{msg.content}</p>
                <p className="text-xs text-muted-foreground mt-1">
                  {new Date(msg.createdAt).toLocaleDateString()}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
```

### Step 4: Add Pin Button to MessageBubble

```tsx
// src/components/features/MessageBubble.tsx (in context menu)

<div className="absolute -top-8 right-0 opacity-0 group-hover:opacity-100 transition-opacity">
  <button
    onClick={() => {
      if (msg.isPinned) {
        unpinMessage(msg.id);
      } else {
        pinMessage(selectedConvoId, msg.id);
      }
    }}
    className="px-2 py-1 rounded-lg text-xs bg-secondary border border-border text-muted-foreground hover:text-foreground"
  >
    {msg.isPinned ? 'Unpin' : 'Pin'}
  </button>
  {/* ... other buttons ... */}
</div>
```

### Step 5: Add Pinned Messages Section to ChatWindow

```tsx
// src/components/features/ChatWindow.tsx

{pinnedMessages.length > 0 && (
  <div className="px-4 py-2 bg-yellow-500/10 border-b border-yellow-500/20 flex items-center justify-between">
    <button
      onClick={() => setShowPinnedModal(true)}
      className="text-xs text-yellow-600 font-medium flex items-center gap-1 hover:underline"
    >
      <Pin size={12} />
      {pinnedMessages.length} Pinned Message{pinnedMessages.length > 1 ? 's' : ''}
    </button>
    <button
      onClick={() => {/* scroll to pinned message */}}
      className="text-xs text-muted-foreground hover:text-foreground"
    >
      View
    </button>
  </div>
)}
```

---

## ✅ Implementation Checklist

### Feature #1: Message Status

- [ ] Update Message interface with status fields
- [ ] Create trackMessageStatus API function
- [ ] Update ChatPage to track delivery/read
- [ ] Update MessageBubble UI with status icons
- [ ] Test on mobile & desktop
- [ ] Handle optimistic updates

### Feature #2: Group Chat

- [ ] Update Conversation interface with group fields
- [ ] Create GroupChatHeader component
- [ ] Create CreateGroupModal component
- [ ] Update ChatWindow for group display
- [ ] Implement add/remove member logic
- [ ] Update message sending for groups
- [ ] Test group message flow

### Feature #3: Pinned Messages

- [ ] Update Message interface with pin fields
- [ ] Create pin/unpin API functions
- [ ] Create PinnedMessagesModal component
- [ ] Add pin button to MessageBubble
- [ ] Add pinned section to ChatWindow
- [ ] Test pin/unpin workflow

---

## 🎯 Next Steps

1. **Start with Feature #1** (Message Status) - Easiest, immediate visual improvement
2. **Then Feature #3** (Pinned Messages) - Quick win, users love organizing
3. **Finally Feature #2** (Group Chat) - Most complex but highest value

Good luck implementing! Let me know if you need clarification on any part. 🚀
