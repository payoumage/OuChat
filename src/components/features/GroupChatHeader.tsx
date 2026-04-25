import React, { useState } from 'react';
import { User } from '@/types';
import { Plus, X, Settings } from 'lucide-react';
import { formatNumber } from '@/lib/utils';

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
          referrerPolicy="no-referrer"
        />
        <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-green-500 border border-background text-xs flex items-center justify-center text-white">
          {formatNumber(members.length)}
        </div>
      </div>

      <div className="flex-1">
        <h2 className="font-semibold text-sm text-foreground">{groupName}</h2>
        <p className="text-xs text-muted-foreground">{formatNumber(members.length)} members</p>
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
        <div className="absolute top-16 right-4 bg-secondary border border-border rounded-xl p-3 w-64 z-50 shadow-2xl">
          <p className="text-xs font-semibold text-muted-foreground mb-2">Members</p>
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {members.map(member => (
              <div
                key={member.id}
                className="flex items-center gap-2 p-2 rounded hover:bg-secondary/50 cursor-pointer"
              >
                <img
                  src={member.avatar}
                  alt={member.name}
                  className="w-8 h-8 rounded-full"
                  referrerPolicy="no-referrer"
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
                    className="text-red-400 hover:text-red-300 p-1 rounded"
                    aria-label="Remove member"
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
              className="w-full mt-3 py-2 rounded-lg bg-primary/20 text-primary text-xs font-medium hover:bg-primary/30 transition-colors"
            >
              + Add Member
            </button>
          )}
        </div>
      )}
    </div>
  );
}

