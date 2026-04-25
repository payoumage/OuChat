import { useState, useMemo } from 'react';
import { toast } from 'sonner';
import { User } from '@/types';
import { X, Camera, Search } from 'lucide-react';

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
  const [description, setDescription] = useState('');
  const [groupAvatar, setGroupAvatar] = useState<string | null>(null);
  const [selectedMembers, setSelectedMembers] = useState<string[]>([]);
  const [searchContacts, setSearchContacts] = useState('');

  const filteredContacts = useMemo(() =>
    availableContacts.filter(contact =>
      contact.name.toLowerCase().includes(searchContacts.toLowerCase()) ||
      contact.username.toLowerCase().includes(searchContacts.toLowerCase())
    ),
    [availableContacts, searchContacts]
  );

  const handleCreateGroup = () => {
    if (!groupName.trim()) {
      toast.error('Please enter a group name');
      return;
    }
    if (selectedMembers.length === 0) {
      toast.error('Please select at least one member');
      return;
    }

    // In a real app, we'd pass description and avatar too
    onCreateGroup(groupName.trim(), selectedMembers);
    toast.success(`Group "${groupName}" created successfully!`);
    onClose();
  };

  const toggleMember = (userId: string) => {
    setSelectedMembers(prev =>
      prev.includes(userId)
        ? prev.filter(id => id !== userId)
        : [...prev, userId]
    );
  };

  const selectAll = () => {
    if (selectedMembers.length === availableContacts.length) {
      setSelectedMembers([]);
    } else {
      setSelectedMembers(availableContacts.map(c => c.id));
    }
  };

  const handleAvatarClick = () => {
    // Mock avatar selection
    const mockAvatars = [
      'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=200&h=200&fit=crop',
      'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=200&h=200&fit=crop',
      'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?w=200&h=200&fit=crop'
    ];
    const randomAvatar = mockAvatars[Math.floor(Math.random() * mockAvatars.length)];
    setGroupAvatar(randomAvatar);
    toast.info('Group avatar updated');
  };

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-[100] p-4" onClick={onClose}>
      <div className="glass rounded-3xl w-full max-w-md overflow-hidden flex flex-col max-h-[90vh]" onClick={e => e.stopPropagation()}>
        <div className="p-6 border-b border-border/50 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-foreground">Create Group</h2>
            <p className="text-sm text-muted-foreground">Chat with multiple friends</p>
          </div>
          <button onClick={onClose} className="p-2 rounded-xl bg-secondary hover:bg-secondary/70 transition-colors" aria-label="Close modal">
            <X size={20} className="text-foreground" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-6 flex-1 scrollbar-thin">
          {/* Avatar & Basic Info */}
          <div className="flex gap-4 items-start">
            <button
              onClick={handleAvatarClick}
              className="relative w-20 h-20 rounded-3xl bg-secondary flex-shrink-0 flex items-center justify-center border-2 border-dashed border-border hover:border-primary/50 transition-all group overflow-hidden"
              title="Change group avatar"
            >
              {groupAvatar ? (
                <img src={groupAvatar} alt="Group avatar" className="w-full h-full object-cover" />
              ) : (
                <Camera size={24} className="text-muted-foreground group-hover:text-primary transition-colors" />
              )}
              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                <Camera size={20} className="text-white" />
              </div>
            </button>

            <div className="flex-1 space-y-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider ml-1">Group Name</label>
                <input
                  type="text"
                  placeholder="e.g. Finance Squad"
                  value={groupName}
                  onChange={e => setGroupName(e.target.value)}
                  className="w-full bg-secondary border border-border/50 rounded-2xl px-4 py-2.5 text-sm text-foreground outline-none focus:border-primary/50 transition-colors shadow-inner"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider ml-1">Description (Optional)</label>
                <textarea
                  placeholder="What's this group about?"
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  className="w-full bg-secondary border border-border/50 rounded-2xl px-4 py-2.5 text-sm text-foreground outline-none focus:border-primary/50 transition-colors resize-none h-16 shadow-inner"
                />
              </div>
            </div>
          </div>

          {/* Members Search & Selection */}
          <div className="space-y-4 pt-2">
            <div className="flex items-center justify-between px-1">
              <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
                Select Members {selectedMembers.length > 0 && <span className="text-primary">({selectedMembers.length})</span>}
              </label>
              <button
                onClick={selectAll}
                className="text-[10px] font-bold text-primary uppercase tracking-wider hover:underline"
              >
                {selectedMembers.length === availableContacts.length ? 'Deselect All' : 'Select All'}
              </button>
            </div>

            <div className="relative">
              <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search contacts..."
                value={searchContacts}
                onChange={e => setSearchContacts(e.target.value)}
                className="w-full bg-secondary border border-border/50 rounded-2xl px-10 py-2.5 text-sm text-foreground outline-none focus:border-primary/50 transition-colors shadow-inner"
              />
              {searchContacts && (
                <button
                  onClick={() => setSearchContacts('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            {/* Selected Members Chips */}
            {selectedMembers.length > 0 && (
              <div className="flex flex-wrap gap-2 pb-2">
                {selectedMembers.map(id => {
                  const member = availableContacts.find(c => c.id === id);
                  if (!member) return null;
                  return (
                    <div key={id} className="px-3 py-1.5 bg-primary/10 text-primary text-xs font-medium rounded-full flex items-center gap-2 border border-primary/20 animate-in fade-in zoom-in duration-200">
                      <img src={member.avatar} alt="" className="w-4 h-4 rounded-full object-cover" />
                      {member.name}
                      <button
                        onClick={() => toggleMember(id)}
                        className="ml-1 text-primary/70 hover:text-primary transition-colors"
                        aria-label="Remove"
                      >
                        <X size={12} />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Available Contacts List */}
            <div className="space-y-1">
              {filteredContacts.map(contact => (
                <button
                  key={contact.id}
                  onClick={() => toggleMember(contact.id)}
                  className={`w-full flex items-center gap-3 p-3 rounded-2xl transition-all ${selectedMembers.includes(contact.id)
                    ? 'bg-primary/10 border-primary/20'
                    : 'hover:bg-secondary border-transparent'
                    } border`}
                >
                  <div className="relative">
                    <img
                      src={contact.avatar}
                      alt={contact.name}
                      className="w-10 h-10 rounded-xl object-cover"
                      referrerPolicy="no-referrer"
                    />
                    {selectedMembers.includes(contact.id) && (
                      <div className="absolute -top-1 -right-1 w-4 h-4 bg-primary text-white rounded-full flex items-center justify-center border-2 border-background">
                        <div className="w-1.5 h-1.5 bg-white rounded-full" />
                      </div>
                    )}
                  </div>
                  <div className="flex-1 text-left min-w-0">
                    <p className="font-semibold text-sm text-foreground truncate">{contact.name}</p>
                    <p className="text-xs text-muted-foreground truncate">@{contact.username}</p>
                  </div>
                </button>
              ))}
              {filteredContacts.length === 0 && (
                <div className="text-center py-8">
                  <p className="text-sm text-muted-foreground">No contacts found</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-border/50 bg-secondary/30">
          <button
            onClick={handleCreateGroup}
            disabled={!groupName.trim() || selectedMembers.length === 0}
            className="w-full py-4 rounded-2xl bg-gradient-to-r from-primary to-primary-hover text-white font-bold shadow-lg hover:shadow-xl hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:scale-100"
          >
            Create Group
          </button>
        </div>
      </div>
    </div>
  );
}

