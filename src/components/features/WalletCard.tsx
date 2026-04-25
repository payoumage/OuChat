import { WalletBalance } from '@/types';
import { TrendingUp } from 'lucide-react';
import { formatCurrency } from '@/lib/utils';

interface WalletCardProps {
  balance: WalletBalance;
  isSelected: boolean;
  onClick: () => void;
}

const WalletCard = ({ balance, isSelected, onClick }: WalletCardProps) => {
  return (
    <button
      onClick={onClick}
      className={`flex-1 min-w-0 p-4 rounded-2xl transition-all duration-200 text-left ${isSelected
          ? 'gradient-green shadow-lg scale-[1.02]'
          : 'glass card-hover hover:border-primary/20'
        }`}
    >
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className="text-xl">{balance.flag}</span>
          <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${isSelected ? 'bg-white/20 text-white' : 'bg-secondary text-muted-foreground'
            }`}>
            {balance.currency}
          </span>
        </div>
        <TrendingUp size={14} className={isSelected ? 'text-white/80' : 'text-brand-green'} />
      </div>
      <p className={`text-2xl font-bold font-mono ${isSelected ? 'text-white' : 'text-foreground'}`}>
        {formatCurrency(balance.amount, balance.currency, true)}
      </p>
      <p className={`text-xs mt-1 ${isSelected ? 'text-white/70' : 'text-muted-foreground'}`}>
        Available Balance
      </p>
    </button>
  );
};

export default WalletCard;
