import { useState } from 'react';
import { CheckSquare, BarChart2, Hash, Play, Plus, Check, X, Edit3 } from 'lucide-react';
import { useUpdateMiniApp } from '@/lib/useSocialFeatures';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

interface MiniAppData {
    type: 'poll' | 'todo' | 'chess';
    data: PollData | TodoData | ChessData;
}

interface PollData {
    question: string;
    options: string[];
    votes: Record<string, number>;
}

interface TodoTask {
    text: string;
    completed: boolean;
}

interface TodoData {
    tasks: TodoTask[];
}

interface ChessData {
    fen: string;
    turn: 'w' | 'b';
}

interface MiniAppRendererProps {
    type: string;
    data?: unknown;
    instanceId: string;
    isSent: boolean;
}

const MiniAppRenderer = ({ type, data = {}, instanceId, isSent }: MiniAppRendererProps) => {
    const updateApp = useUpdateMiniApp();
    const [localData, setLocalData] = useState(data);

    // Poll handlers
    const handlePollVote = (option: string) => {
        const poll = localData as PollData;
        const votes = { ...(poll.votes || {}) };
        votes[option] = (votes[option] || 0) + 1;
        const newData = { ...poll, votes };
        setLocalData(newData);
        updateApp.mutate({ id: instanceId, data: newData });
    };

    // Todo handlers
    const [showAddInput, setShowAddInput] = useState(false);
    const [newTask, setNewTask] = useState('');

    const handleToggleTodo = (index: number) => {
        const todo = localData as TodoData;
        const tasks = [...(todo.tasks || [])];
        tasks[index] = { ...tasks[index], completed: !tasks[index].completed };
        const newData = { ...todo, tasks };
        setLocalData(newData);
        updateApp.mutate({ id: instanceId, data: newData });
    };

    const handleAddTodo = () => {
        if (!newTask.trim()) return;
        const todo = localData as TodoData;
        const tasks = [...(todo.tasks || []), { text: newTask.trim(), completed: false }];
        const newData = { ...todo, tasks };
        setLocalData(newData);
        updateApp.mutate({ id: instanceId, data: newData });
        setNewTask('');
        setShowAddInput(false);
        toast.success('Task added!');
    };

    const handleCancelAdd = () => {
        setNewTask('');
        setShowAddInput(false);
    };

    if (type === 'poll') {
        const poll = localData as PollData;
        return (
            <div className={`p-4 rounded-2xl min-w-[200px] ${isSent ? 'bg-white/10 text-white' : 'bg-secondary text-foreground'}`}>
                <div className="flex items-center gap-2 mb-3">
                    <BarChart2 size={16} className="text-blue-400" />
                    <span className="text-xs font-bold uppercase tracking-wider">Poll</span>
                </div>
                <h4 className="font-bold text-sm mb-3">{poll.question}</h4>
                <div className="space-y-2">
                    {poll.options?.map((opt: string, index: number) => {
                        const votes = ((poll.votes ?? {}) as Record<string, number>)[opt] ?? 0;
                        const voteList = Object.values(poll.votes ?? {}) as number[];
                        const total = voteList.reduce((a, b) => a + b, 0) || 1;
                        const pct = Math.round((votes / total) * 100);
                        return (
                            <button
                                key={`${opt}-${index}`}
                                onClick={() => handlePollVote(opt)}
                                className="w-full text-left group relative overflow-hidden rounded-xl border border-white/10 hover:border-white/20 transition-all p-2.5"
                                aria-label={`Vote for ${opt}`}
                            >
                                <div
                                    className="absolute inset-0 bg-blue-500/20 transition-all"
                                    style={{ width: `${pct}%` }}
                                />
                                <div className="relative flex justify-between items-center text-xs">
                                    <span className="font-medium">{opt}</span>
                                    <span className="opacity-60">{votes} ({pct}%)</span>
                                </div>
                            </button>
                        );
                    })}
                </div>
            </div>
        );
    }

    if (type === 'todo') {
        const todo = localData as TodoData;
        return (
            <div className={`p-4 rounded-2xl min-w-[200px] ${isSent ? 'bg-white/10 text-white' : 'bg-secondary text-foreground'}`}>
                <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                        <CheckSquare size={16} className="text-brand-green" />
                        <span className="text-xs font-bold uppercase tracking-wider">Shared To-Do</span>
                    </div>
                    <button
                        onClick={() => setShowAddInput(!showAddInput)}
                        className="p-1 hover:bg-white/10 rounded-lg transition-colors"
                        aria-label="Toggle add new task"
                    >
                        <Plus size={14} />
                    </button>
                </div>

                {/* Add new task input */}
                {showAddInput && (
                    <div className="flex items-center gap-2 mb-3 p-2 bg-white/5 rounded-xl border border-white/20">
                        <Input
                            value={newTask}
                            onChange={(e) => setNewTask(e.target.value)}
                            placeholder="New task..."
                            className="h-9 bg-transparent border-none text-xs flex-1"
                            autoFocus
                        />
                        <Button
                            size="sm"
                            onClick={handleAddTodo}
                            className="h-9 px-3 bg-brand-green hover:bg-brand-green/90 text-xs"
                            disabled={!newTask.trim()}
                        >
                            <Check size={14} />
                        </Button>
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={handleCancelAdd}
                            className="h-9 w-9 p-0"
                        >
                            <X size={14} />
                        </Button>
                    </div>
                )}

                <div className="space-y-1.5 max-h-40 overflow-y-auto">
                    {todo.tasks?.map((task: TodoTask, idx: number) => (
                        <button
                            key={idx}
                            onClick={() => handleToggleTodo(idx)}
                            className="w-full flex items-center gap-2 p-2 hover:bg-white/5 rounded-lg transition-colors text-left group"
                            aria-label={task.completed ? `Mark "${task.text}" incomplete` : `Mark "${task.text}" complete`}
                        >
                            <div className={`w-5 h-5 rounded border-2 flex items-center justify-center transition-all group-hover:scale-105 ${task.completed ? 'bg-brand-green border-brand-green shadow-sm' : 'border-white/30 hover:border-white/50'}`}>
                                {task.completed && <Check size={12} className="text-white" />}
                            </div>
                            <span className={`text-xs flex-1 ${task.completed ? 'line-through opacity-60' : 'font-medium'}`}>{task.text}</span>
                        </button>
                    )) || (
                            <p className="text-[10px] text-muted-foreground italic text-center py-3">No tasks yet – add one above!</p>
                        )}
                </div>
            </div>
        );
    }

    // Default fallback
    return (
        <div className={`p-4 rounded-2xl min-w-[200px] ${isSent ? 'bg-white/10 text-white' : 'bg-secondary text-foreground'}`}>
            <div className="flex items-center gap-2 mb-2">
                <Play size={16} className="text-orange-400" />
                <span className="text-xs font-bold uppercase tracking-wider">{type}</span>
            </div>
            <p className="text-xs opacity-70 italic">Interactive {type} coming soon</p>
        </div>
    );
};

export default MiniAppRenderer;

