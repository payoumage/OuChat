import React, { useState } from 'react';
import { X, Send, DollarSign, Users, ArrowRightLeft } from 'lucide-react';
import { toast } from 'sonner';
import { WalletBalance, Transaction, Currency } from '@/types';
import { WALLET_BALANCES_ARRAY } from '@/constants/mockData';

interface PaymentTransferModalProps {
  onClose: () => void;
  onSend: (transaction: Partial<Transaction>) => void;
  balances: WalletBalance[];
  miniAppId?: string;
  miniAppData?: Record<string, string | number | boolean | null | object | string[]>;
}

export default function PaymentTransferModal({
  onClose,
  onSend,
  balances = WALLET_BALANCES_ARRAY,
  miniAppId,
  miniAppData
}: PaymentTransferModalProps) {
  const [mode, setMode] = useState<'send' | 'request'>('send');
  const [recipient, setRecipient] = useState('');
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState<Currency>('BDT');
  const [note, setNote] = useState('');
  const [contacts] = useState([{ id: 'u2', name: 'Li Wei', username: '@liwei', avatar: '/placeholder.svg' }]);

  const totalUSD = balances.reduce((acc, b) => {
    if (b.currency === 'USD') return acc + b.amount;
    if (b.currency === 'BDT') return acc + b.amount / 110.5;
    if (b.currency === 'CNY') return acc + b.amount / 7.24;
    return acc;
  }, 0);

  const currentBalance = balances.find(b => b.currency === currency)?.amount || 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!recipient || !amount || parseFloat(amount) <= 0) {
      toast.error('Please fill all fields correctly');
      return;
    }

    if (mode === 'send' && parseFloat(amount) > currentBalance) {
      toast.error(`Insufficient balance in ${currency}`);
      return;
    }

    const transaction: Partial<Transaction> = {
      type: mode === 'send' ? 'send' : 'receive',
      currency,
      amount: parseFloat(amount),
      description: note || `Sent via OuChat`,
      status: 'completed',
      createdAt: new Date().toISOString(),
      miniAppId,
      miniAppData,
    };

    onSend(transaction);
    toast.success(`${mode === 'send' ? 'Sent' : 'Requested'} ৳${amount} to ${recipient}`);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4" onClick={onClose}>
      <div className="glass rounded-3xl w-full max-w-md max-h-[90vh] overflow-hidden flex flex-col" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className="p-6 pb-2 flex items-center justify-between border-b border-border/50">
          <div>
            <h3 className="text-xl font-bold text-foreground">
              {mode === 'send' ? 'Send Money' : 'Request Money'}
            </h3>
            <p className="text-sm text-muted-foreground">
              Quick P2P transfer in-chat
            </p>
          </div>
          <button onClick={onClose} className="p-2 rounded-xl bg-secondary hover:bg-secondary/70 transition-colors" aria-label="Close modal">
            <X size={20} className="text-foreground" />
          </button>
        </div>

        {/* Mode Toggle */}
        <div className="px-6 py-4 border-b border-border/50">
          <div className="flex bg-secondary rounded-2xl p-1">
            <button
              onClick={() => setMode('send')}
              className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl font-semibold transition-all ${mode === 'send'
                ? 'bg-gradient-to-r from-green-500 to-emerald-600 text-white shadow-lg'
                : 'text-foreground'
                }`}
            >
              <Send size={16} />
              Send
            </button>
            <button
              onClick={() => setMode('request')}
              className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl font-semibold transition-all ${mode === 'request'
                ? 'bg-gradient-to-r from-blue-500 to-indigo-600 text-white shadow-lg'
                : 'text-foreground'
                }`}
            >
              <Users size={16} />
              Request
            </button>
          </div>
        </div>

        {/* Balance */}
        <div className="p-6 space-y-4">
          <div className="text-center">
            <p className="text-2xl font-bold text-foreground">${totalUSD.toFixed(2)} USD</p>
            <p className="text-xs text-muted-foreground">Available across all wallets</p>
            <p className="text-sm font-medium text-primary mt-1">
              {currency} Balance: {currency === 'BDT' ? '৳' : currency === 'USD' ? '$' : '¥'}{currentBalance.toLocaleString()}
            </p>
          </div>

          {/* Quick Contacts */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">To</label>
            <div className="flex bg-secondary rounded-xl p-2 gap-2">
              <input
                value={recipient}
                onChange={e => setRecipient(e.target.value)}
                placeholder="Username or phone"
                className="flex-1 bg-transparent outline-none text-sm placeholder-muted-foreground px-3"
              />
              <div className="flex gap-1">
                {contacts.slice(0, 3).map(contact => (
                  <button
                    key={contact.id}
                    onClick={() => setRecipient(contact.username)}
                    className="w-8 h-8 rounded-lg flex items-center justify-center text-xs bg-primary/20 text-primary hover:bg-primary/30 transition-colors"
                    title={contact.name}
                    aria-label={`Send to ${contact.name}`}
                  >
                    {contact.name[0]}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Amount */}
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Amount</label>
              {mode === 'send' && (
                <button
                  type="button"
                  onClick={() => setAmount(currentBalance.toString())}
                  className="text-[10px] font-bold text-primary hover:underline uppercase"
                >
                  Use Max
                </button>
              )}
            </div>
            <div className="flex gap-2">
              <input
                type="number"
                value={amount}
                onChange={e => setAmount(e.target.value)}
                placeholder="0.00"
                className="flex-1 bg-secondary border border-border/50 rounded-xl px-4 py-3 text-lg font-mono text-foreground outline-none focus:border-primary/50 transition-colors"
                aria-label="Amount to send"
              />
              <select
                value={currency}
                onChange={e => setCurrency(e.target.value as Currency)}
                className="bg-secondary border border-border/50 rounded-xl px-4 py-3 text-lg font-mono text-foreground focus:border-primary/50 transition-colors"
                aria-label="Currency selection"
              >
                <option value="BDT">BDT</option>
                <option value="USD">USD</option>
                <option value="CNY">CNY</option>
              </select>
            </div>
          </div>

          {/* Note */}
          <div>
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Note (optional)</label>
            <input
              value={note}
              onChange={e => setNote(e.target.value)}
              placeholder="For groceries"
              maxLength={60}
              className="w-full bg-secondary border border-border/50 rounded-xl px-4 py-3 text-sm text-foreground outline-none focus:border-primary/50 transition-colors mt-1"
            />
            <p className="text-xs text-muted-foreground mt-1">{note.length}/60</p>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-border/50 bg-secondary/30">
          <button
            onClick={handleSubmit}
            disabled={!recipient || !amount}
            className={`w-full py-4 rounded-2xl font-semibold text-lg flex items-center justify-center gap-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed ${mode === 'send'
              ? 'bg-gradient-to-r from-green-500 to-emerald-600 text-white shadow-lg hover:shadow-xl hover:scale-[1.02]'
              : 'bg-gradient-to-r from-blue-500 to-indigo-600 text-white shadow-lg hover:shadow-xl hover:scale-[1.02]'
              }`}
          >
            <DollarSign size={20} />
            {mode === 'send' ? 'Send Now' : 'Send Request'}
          </button>
          <p className="text-xs text-muted-foreground text-center mt-2">
            Fees: Free under ৳1000 | Secure & Instant
          </p>
        </div>
      </div>
    </div>
  );
}

