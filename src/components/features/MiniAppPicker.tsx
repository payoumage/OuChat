import { useState } from 'react';
import { LayoutGrid, CheckSquare, BarChart2, Hash, Play, X } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';
import { toast } from 'sonner';

interface MiniAppPickerProps {
  conversationId: string;
  onClose: () => void;
}

const MINI_APPS = [
  { id: 'poll', name: 'Quick Poll', icon: BarChart2, color: 'text-blue-500', bg: 'bg-blue-500/10' },
  { id: 'todo', name: 'Shared To-Do', icon: CheckSquare, color: 'text-brand-green', bg: 'bg-brand-green/10' },
  { id: 'chess', name: 'Chess Duel', icon: Hash, color: 'text-purple-500', bg: 'bg-purple-500/10' },
  { id: 'game', name: 'Mini Game', icon: Play, color: 'text-orange-500', bg: 'bg-orange-500/10' },
];

const MiniAppPicker = ({ conversationId, onClose }: MiniAppPickerProps) => {
  const [loading, setLoading] = useState<string | null>(null);

  const handleLaunch = async (type: string) => {
    setLoading(type);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Auth required');

      // Initialize app data based on type
      let initialData: Record<string, string | number | boolean | null | object | string[]> = {};
      if (type === 'poll') {
        const question = window.prompt('Enter poll question:') || 'What do you think?';
        const options = (window.prompt('Enter options (comma separated):') || 'Yes,No').split(',').map(o => o.trim());
        initialData = { question, options, votes: {} };
      } else if (type === 'todo') {
        initialData = { tasks: [] };
      } else if (type === 'chess') {
        initialData = { fen: 'start', turn: 'w', lastMove: '', winner: '' };
      } else if (type === 'game') {
        initialData = { score: 0, highScore: 0, level: 1, status: 'playing' };
      }

      const { data: newApp, error } = await supabase
        .from('miniapp_instances')
        .insert({
          conversation_id: conversationId,
          type,
          data: initialData,
          created_by: user.id
        })
        .select()
        .single();

      if (error) throw error;

      // Broadcast the mini-app to chat as a special message
      const { error: msgError } = await supabase
        .from('messages')
        .insert({
          conversation_id: conversationId,
          user_id: user.id,
          content: `Launched ${type}`,
          type: 'miniapp',
          mini_app_id: newApp.id,
          mini_app_data: initialData
        });

      if (msgError) throw msgError;

      toast.success(`${type} launched in chat!`);
      onClose();
    } catch (err) {
      toast.error('Failed to launch mini-app');
    } finally {
      setLoading(null);
    }
  };

  return (
    <div className="absolute bottom-full left-0 mb-2 w-72 bg-secondary border border-border rounded-2xl shadow-2xl z-[60] overflow-hidden">
      <div className="p-3 border-b border-border/40 flex items-center justify-between bg-secondary/50">
        <div className="flex items-center gap-2">
          <LayoutGrid size={16} className="text-brand-green" />
          <span className="text-xs font-bold uppercase tracking-wider">Mini-Apps</span>
        </div>
        <button onClick={onClose} className="p-1 hover:bg-secondary rounded-lg transition-colors" aria-label="Close mini apps">
          <X size={14} />
        </button>
      </div>
      <div className="p-2 grid grid-cols-2 gap-2">
        {MINI_APPS.map((app) => (
          <button
            key={app.id}
            onClick={() => handleLaunch(app.id)}
            disabled={loading !== null}
            className={`flex flex-col items-center gap-2 p-3 rounded-xl hover:bg-background/50 transition-all group ${loading === app.id ? 'opacity-50' : ''}`}
          >
            <div className={`w-10 h-10 rounded-xl ${app.bg} ${app.color} flex items-center justify-center group-hover:scale-110 transition-transform`}>
              <app.icon size={20} />
            </div>
            <span className="text-[11px] font-medium">{app.name}</span>
          </button>
        ))}
      </div>
    </div>
  );
};

export default MiniAppPicker;
