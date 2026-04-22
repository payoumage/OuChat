import React, { useState } from 'react';
import { toast } from 'sonner';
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
  const [searchContacts, setSearchContacts] = useState('');

  const filteredContacts = availableContacts.filter(contact =>
    contact.name.toLowerCase().includes(searchContacts.toLowerCase()) ||
    contact.username.toLowerCase().includes(searchContacts.toLowerCase())
  );

  const handleCreateGroup = () => {
    if (!groupName.trim() || selectedMembers.length === 0) {
      toast.error('Please enter group name and select at least one member');
      return;
    }
    onCreateGroup(groupName.trim(), selectedMembers);
    onClose();
  };

  const toggleMember = (userId: string) => {
    setSelectedMembers(prev => 
      prev.includes(userId) 
        ? prev.filter(id => id !== userId)
        : [...prev, userId]
    );
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="bg-background rounded-2xl w-full max-w-md p-6 border border-border max-h-[80vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-semibold text-foreground">Create Group</h2>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-secondary" aria-label="Close modal">
            <X size={20} />
          </button>
        </div>

        {/* Group Name */}
        <div className="mb-4">
          <label className="block text-xs font-medium text-muted-foreground mb-1.5">Group Name</label>
          <input
            type="text"
            placeholder="Enter group name"
            value={groupName}
            onChange={e => setGroupName(e.target.value)}
            className="w-full px-3 py-2 bg-secondary border border-border rounded-xl text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
          />
        </div>

        {/* Members Search */}
        <div className="mb-4">
          <label className="block text-xs font-medium text-muted-foreground mb-1.5">Select Members (1+ required)</label>
          <input
            type="text"
            placeholder="Search contacts..."
            value={searchContacts}
            onChange={e => setSearchContacts(e.target.value)}
            className="w-full px-3 py-2 bg-secondary border border-border rounded-xl text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all mb-3"
          />
        </div>

        {/* Selected Members */}
        {selectedMembers.length > 0 && (
          <div className="mb-4">
            <p className="text-xs font-medium text-muted-foreground mb-2">Selected ({selectedMembers.length})</p>
            <div className="flex flex-wrap gap-2">
              {selectedMembers.map(id => {
                const member = availableContacts.find(c => c.id === id);
                if (!member) return null;
                return (
                  <div key={id} className="px-3 py-1.5 bg-primary/10 text-primary text-xs rounded-full flex items-center gap-1">
                    {member.name}
                    <button
                      onClick={() => toggleMember(id)}
                      className="ml-1 text-primary/70 hover:text-primary"
                      aria-label="Remove"
                    >
                      <X size={12} />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Available Contacts */}
        <div className="max-h-48 overflow-y-auto space-y-2 mb-6">
          {filteredContacts.map(contact => (
            <label key={contact.id} className="flex items-center gap-3 p-3 rounded-xl hover:bg-secondary cursor-pointer group">
              <input
                type="checkbox"
                checked={selectedMembers.includes(contact.id)}
                onChange={() => toggleMember(contact.id)}
                className="w-4 h-4 rounded accent-primary"
              />
              <img 
                src={contact.avatar} 
                alt={contact.name} 
                className="w-10 h-10 rounded-full object-cover flex-shrink-0" 
                referrerPolicy="no-referrer"
              />
              <div className="flex-1 min-w-0">
                <p className="font-medium text-sm truncate">{contact.name}</p>
                <p className="text-xs text-muted-foreground truncate">{contact.username}</p>
              </div>
            </label>
          ))}
        </div>

        {/* Buttons */}
        <div className="flex gap-3 pt-2">
          <button
            onClick={onClose}
            className="flex-1 py-3 px-4 rounded-xl border border-border text-sm font-medium hover:bg-secondary transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleCreateGroup}
            disabled={!groupName.trim() || selectedMembers.length === 0}
            className="flex-1 py-3 px-4 rounded-xl bg-primary text-white text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed hover:bg-primary/90 transition-colors"
          >
            Create Group
          </button>
        </div>
      </div>
    </div>
  );
}

