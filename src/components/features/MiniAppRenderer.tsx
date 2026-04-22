import { useState } from 'react';
import { CheckSquare, BarChart2, Hash, Play, Plus, Check } from 'lucide-react';
import { useUpdateMiniApp } from '@/lib/useSocialFeatures';
import { toast } from 'sonner';

interface MiniAppRendererProps {
  type: string;
  data: Record<string, string | number | boolean | null | object | string[]> | undefined;
  instanceId: string;
  isSent: boolean;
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

const MiniAppRenderer = ({ type, data, instanceId, isSent }: MiniAppRendererProps) => {
  const updateApp = useUpdateMiniApp();
  const [localData, setLocalData] = useState<unknown>(data || {});

  const handlePollVote = (option: string) => {
    const poll = localData as PollData;
    const votes = { ...(poll.votes || {}) };
    votes[option] = (votes[option] || 0) + 1;
    const newData = { ...poll, votes };
    setLocalData(newData);
    updateApp.mutate({ id: instanceId, data: newData });
  };

  const handleToggleTodo = (index: number) => {
    const todo = localData as TodoData;
    const tasks = [...(todo.tasks || [])];
    tasks[index] = { ...tasks[index], completed: !tasks[index].completed };
    const newData = { ...todo, tasks };
    setLocalData(newData);
    updateApp.mutate({ id: instanceId, data: newData });
  };

  const handleAddTodo = () => {
    const todo = localData as TodoData;
    const task = window.prompt('New task:');
    if (!task) return;
    const tasks = [...(todo.tasks || []), { text: task, completed: false }];
    const newData = { ...todo, tasks };
    setLocalData(newData);
    updateApp.mutate({ id: instanceId, data: newData });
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
          {poll.options?.map((opt: string) => {
            const votes = poll.votes?.[opt] || 0;
            const votesList = Object.values(poll.votes || {}) as number[];
            const total = votesList.reduce((a, b) => a + b, 0) || 1;
            const pct = Math.round((votes / total) * 100);
            return (
              <button
                key={opt}
                onClick={() => handlePollVote(opt)}
                className="w-full text-left group relative overflow-hidden rounded-xl border border-white/10 hover:border-white/20 transition-all p-2.5"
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
          <button onClick={handleAddTodo} className="p-1 hover:bg-white/10 rounded-lg" aria-label="Add new todo item">
            <Plus size={14} />
          </button>
        </div>
        <div className="space-y-1.5">
          {todo.tasks?.map((task: TodoTask, idx: number) => (
            <button
              key={idx}
              onClick={() => handleToggleTodo(idx)}
              className="w-full flex items-center gap-2 p-1.5 hover:bg-white/5 rounded-lg transition-colors text-left"
            >
              <div className={`w-4 h-4 rounded border flex items-center justify-center transition-colors ${task.completed ? 'bg-brand-green border-brand-green' : 'border-white/20'}`}>
                {task.completed && <Check size={10} className="text-white" />}
              </div>
              <span className={`text-xs ${task.completed ? 'line-through opacity-50' : ''}`}>{task.text}</span>
            </button>
          ))}
          {(!todo.tasks || todo.tasks.length === 0) && (
            <p className="text-[10px] text-muted-foreground italic text-center py-2">No tasks yet</p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={`p-4 rounded-2xl min-w-[200px] ${isSent ? 'bg-white/10 text-white' : 'bg-secondary text-foreground'}`}>
      <div className="flex items-center gap-2 mb-2">
        <Play size={16} className="text-orange-400" />
        <span className="text-xs font-bold uppercase tracking-wider">{type}</span>
      </div>
      <p className="text-xs opacity-70 italic">Interactive {type} instance</p>
      <button className="mt-3 w-full py-2 rounded-xl bg-brand-green/20 text-brand-green text-xs font-bold hover:bg-brand-green/30 transition-colors">
        Launch App
      </button>
    </div>
  );
};

export default MiniAppRenderer;
