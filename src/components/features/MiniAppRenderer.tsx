import { useState, useEffect } from 'react';
import { CheckSquare, BarChart2, Hash, Play, Plus, Check, Trophy, Sword, DollarSign } from 'lucide-react';
import { useUpdateMiniApp, useMiniAppInstance } from '@/lib/useSocialFeatures';
import { toast } from 'sonner';
import { formatNumber } from '@/lib/utils';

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

interface ChessData {
  fen: string;
  turn: 'w' | 'b';
  lastMove?: string;
  winner?: string;
}

interface GameData {
  score?: number;
  highScore?: number;
  level?: number;
  status: 'playing' | 'paused' | 'finished';
}

const MiniAppRenderer = ({ type, data, instanceId, isSent }: MiniAppRendererProps) => {
  const updateApp = useUpdateMiniApp();
  const { data: remoteInstance } = useMiniAppInstance(instanceId, data);
  const [localData, setLocalData] = useState<unknown>(remoteInstance?.data || data || {});

  useEffect(() => {
    if (remoteInstance?.data) {
      setLocalData(remoteInstance.data);
    }
  }, [remoteInstance]);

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
    const task = prompt('New task:');
    if (!task) return;
    const tasks = [...(todo.tasks || []), { text: task, completed: false }];

    const newData = { ...todo, tasks };
    setLocalData(newData);
    updateApp.mutate({ id: instanceId, data: newData });
  };

  const handleLaunchGame = () => {
    toast.info(`Launching ${type}...`);
    // In a real app, this would open a full-screen view or a modal
  };

  if (type === 'poll') {
    const poll = localData as PollData;
    return (
      <div className="mini-app-renderer">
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
                  <span className="opacity-60">{formatNumber(votes)} ({pct}%)</span>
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
      <div className="mini-app-renderer">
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

  if (type === 'chess') {
    const chess = localData as ChessData;
    const isMyTurn = (chess.turn === 'w' && isSent) || (chess.turn === 'b' && !isSent);

    const handleMove = () => {
      const move = window.prompt('Enter move (e.g. e2e4):');
      if (!move) return;

      const nextTurn = chess.turn === 'w' ? 'b' : 'w';
      const newData = { ...chess, lastMove: move, turn: nextTurn };
      setLocalData(newData);
      updateApp.mutate({ id: instanceId, data: newData });
    };

    return (
      <div className="mini-app-renderer">
        <div className="flex items-center gap-2 mb-3">
          <Hash size={16} className="text-amber-500" />
          <span className="text-xs font-bold uppercase tracking-wider">Chess Duel</span>
        </div>
        <div className="bg-black/20 rounded-xl p-4 mb-3 flex items-center justify-center relative">
          <div className="grid grid-cols-4 grid-rows-4 gap-1 opacity-20">
            {Array.from({ length: 16 }).map((_, i) => (
              <div key={i} className={`w-6 h-6 rounded-sm ${(Math.floor(i / 4) + (i % 4)) % 2 === 0 ? 'bg-white' : 'bg-white/10'}`} />
            ))}
          </div>
          <div className="absolute flex flex-col items-center">
            <Trophy size={32} className={`${chess.winner ? 'text-amber-400 animate-bounce' : 'text-amber-400/40'} mb-1`} />
            <span className="text-[10px] font-bold">{chess.winner ? `Winner: ${chess.winner}` : 'Match in Progress'}</span>
          </div>
        </div>
        <div className="flex justify-between items-center text-xs mb-3">
          <div className="flex items-center gap-1.5">
            <div className={`w-2 h-2 rounded-full ${chess.turn === 'w' ? 'bg-white' : 'bg-black border border-white/20'}`} />
            <span className="opacity-70">{chess.turn === 'w' ? 'White' : 'Black'}'s Turn</span>
          </div>
          {chess.lastMove && <span className="text-[10px] opacity-50 italic">Last: {chess.lastMove}</span>}
        </div>
        <button
          onClick={isMyTurn ? handleMove : handleLaunchGame}
          disabled={!!chess.winner}
          className={`w-full py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${isMyTurn
            ? 'bg-amber-500 text-white hover:bg-amber-600'
            : 'bg-amber-500/20 text-amber-500 hover:bg-amber-500/30'
            }`}
        >
          {isMyTurn ? <Sword size={14} /> : <Play size={14} />}
          {isMyTurn ? 'Make Move' : 'View Match'}
        </button>
      </div>
    );
  }

  if (type === 'game') {
    const game = localData as GameData;
    const isFinished = game.status === 'finished';

    const handleUpdateScore = () => {
      const newScore = (game.score || 0) + Math.floor(Math.random() * 100);
      const isHighScore = newScore > (game.highScore || 0);
      const newData = {
        ...game,
        score: newScore,
        highScore: isHighScore ? newScore : game.highScore,
        status: newScore > 500 ? 'finished' : 'playing'
      };
      setLocalData(newData);
      updateApp.mutate({ id: instanceId, data: newData });

      if (newData.status === 'finished') {
        toast.success(`Game finished! Final score: ${newScore}`);
      }
    };

    return (
      <div className="mini-app-renderer">
        <div className="flex items-center gap-2 mb-3">
          <Sword size={16} className="text-red-400" />
          <span className="text-xs font-bold uppercase tracking-wider">Arena Mini-Game</span>
        </div>
        <div className="bg-red-500/10 rounded-xl p-4 mb-3">
          <div className="flex justify-between items-center mb-4">
            <div className="text-center">
              <div className="text-[10px] uppercase opacity-50 mb-0.5">Score</div>
              <div className="text-lg font-black text-red-500">{formatNumber(game.score || 0)}</div>
            </div>
            <div className="h-8 w-px bg-white/10" />
            <div className="text-center">
              <div className="text-[10px] uppercase opacity-50 mb-0.5">High Score</div>
              <div className="text-lg font-black text-amber-500">{formatNumber(game.highScore || 0)}</div>
            </div>
          </div>
          <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
            <div
              className="h-full bg-red-500 transition-all duration-500"
              style={{ width: `${Math.min(((game.score || 0) / 500) * 100, 100)}%` }}
            />
          </div>
          <div className="flex justify-between mt-1 text-[8px] uppercase font-bold opacity-40">
            <span>Start</span>
            <span>Target: 500</span>
          </div>
        </div>
        <button
          onClick={isFinished ? handleLaunchGame : handleUpdateScore}
          className={`w-full py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${isFinished
            ? 'bg-secondary text-muted-foreground'
            : 'bg-red-500 text-white hover:bg-red-600 shadow-lg shadow-red-500/20'
            }`}
        >
          {isFinished ? <Trophy size={14} /> : <Play size={14} />}
          {isFinished ? 'View Results' : 'Play Turn'}
        </button>
      </div>
    );
  }

  return (
    <div className="mini-app-renderer">
      <div className="flex items-center gap-2 mb-2">
        <Play size={16} className="text-orange-400" />
        <span className="text-xs font-bold uppercase tracking-wider">{type}</span>
      </div>
      <p className="text-xs opacity-70 italic">Interactive {type} instance</p>
      <button
        onClick={handleLaunchGame}
        className="mt-3 w-full py-2 rounded-xl bg-brand-green/20 text-brand-green text-xs font-bold hover:bg-brand-green/30 transition-colors"
      >
        Launch App
      </button>
    </div>
  );
};

export default MiniAppRenderer;
