import React, { useMemo } from 'react';
import { Message } from '@/types';
import MessageBubble from './MessageBubble';
import { ChevronDown, ChevronUp, MessagesSquare } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface ThreadViewProps {
    messages: Message[];
    onReaction: (msgId: string, emoji: string) => void;
    onReply: (msg: Message) => void;
    onEdit: (msgId: string) => void;
    onDelete: (msgId: string) => void;
    onPin: (msg: Message) => void;
    reactionTarget: string | null;
    onSetReactionTarget: (id: string | null) => void;
    playingAudio: string | null;
    onToggleAudio: (id: string | null) => void;
    participantAvatar?: string;
    currentUserId?: string;
    showSenderName?: boolean;
}

interface ThreadNode {
    message: Message;
    children: ThreadNode[];
    depth: number;
}

const ThreadView: React.FC<ThreadViewProps> = ({
    messages,
    ...props
}) => {
    const buildTree = (msgs: Message[]): ThreadNode[] => {
        const map = new Map<string, ThreadNode>();
        const roots: ThreadNode[] = [];

        msgs.forEach(msg => {
            map.set(msg.id, { message: msg, children: [], depth: 0 });
        });

        map.forEach(node => {
            if (node.message.parentId) {
                const parent = map.get(node.message.parentId);
                if (parent) {
                    parent.children.push(node);
                    node.depth = parent.depth + 1;
                }
            } else if (!node.message.parentId) {
                roots.push(node);
            }
        });

        return roots;
    };

    const threads = useMemo(() => buildTree(messages.filter(m => m.threadId === messages[0]?.threadId)), [messages]);

    if (threads.length === 0) return null;

    const renderThread = (node: ThreadNode, index: number) => (
        <div key={node.message.id} className={`pl-${node.depth * 4}`}>
            <MessageBubble
                msg={node.message}
                isSent={node.message.senderId === props.currentUserId}
                participantAvatar={props.participantAvatar}
                onReaction={props.onReaction}
                onReply={props.onReply}
                onEdit={props.onEdit}
                onDelete={props.onDelete}
                onPin={props.onPin}
                reactionTarget={props.reactionTarget}
                onSetReactionTarget={props.onSetReactionTarget}
                playingAudio={props.playingAudio}
                onToggleAudio={props.onToggleAudio}
                showSenderName={props.showSenderName}
            />
            {node.children.length > 0 && (
                <div className="ml-8 border-l border-border/50 pl-4 py-2">
                    {node.children.map((child, i) => renderThread(child, i))}
                </div>
            )}
        </div>
    );

    return (
        <div className="space-y-3">
            {threads.map((thread, i) => (
                <div key={i} className="border rounded-2xl p-4 bg-secondary/50">
                    <div className="flex items-center gap-2 mb-3">
                        <MessagesSquare size={16} className="text-muted-foreground flex-shrink-0" />
                        <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Thread</span>
                    </div>
                    {renderThread(thread, 0)}
                </div>
            ))}
        </div>
    );
};

export default ThreadView;

