import { useAppStore } from '@/store';
import { toast } from 'sonner';
import { Transaction, WalletBalance, Currency } from '@/types';
import { EXCHANGE_RATES } from '@/constants/mockData';
import { useState } from 'react';

export const useWallet = () => {
    const { balances, transactions, addTransaction, updateBalance } = useAppStore();
    const [walletModal, setWalletModal] = useState<'topup' | 'send' | 'exchange' | 'withdraw' | null>(null);
    const [walletAmount, setWalletAmount] = useState('');
    const [walletFromCurrency, setWalletFromCurrency] = useState<Currency>('USD');
    const [walletToCurrency, setWalletToCurrency] = useState<Currency>('BDT');
    const [selectedCurrency, setSelectedCurrency] = useState<Currency>('BDT');
    const [walletRecipientId, setWalletRecipientId] = useState<string | null>(null);

    const selectedBalance = balances.find(b => b.currency === selectedCurrency);

    const exchangePreview = () => {
        const value = Number(walletAmount);
        if (!value || isNaN(value) || walletFromCurrency === walletToCurrency) return null;
        const rate = (EXCHANGE_RATES as any)[`${walletFromCurrency}_${walletToCurrency}`] ?? 0;
        return +(value * rate).toFixed(2);
    };

    const executeTransaction = async (type: Transaction['type'], amount: number, extra: Partial<Transaction> = {}) => {
        const sourceBalance = balances.find(b => b.currency === (type === 'exchange' ? walletFromCurrency : selectedCurrency));
        if (!sourceBalance || amount > sourceBalance.amount) {
            toast.error('Insufficient balance');
            return false;
        }

        // Update balances
        if (type === 'topup') {
            updateBalance(selectedCurrency, sourceBalance.amount, +amount);
        } else if (type === 'exchange') {
            const converted = +(amount * ((EXCHANGE_RATES as any)[`${walletFromCurrency}_${walletToCurrency}`] ?? 0)).toFixed(2);
            updateBalance(walletFromCurrency, sourceBalance.amount, -amount);
            const targetBalance = balances.find(b => b.currency === walletToCurrency);
            if (targetBalance) updateBalance(walletToCurrency, targetBalance.amount, +converted);
        } else {
            updateBalance(selectedCurrency, sourceBalance.amount, -amount);
        }

        // Add transaction
        const tx: Transaction = {
            id: `tx_${Date.now()}`,
            type,
            currency: type === 'exchange' ? walletFromCurrency : selectedCurrency,
            amount,
            status: 'completed',
            createdAt: new Date().toISOString(),
            description: extra.description || `${type} ${selectedCurrency}`,
            ...extra,
        };
        addTransaction(tx);
        toast.success(`Transaction completed: ${type}`);
        closeModal();
        return true;
    };

    const topUp = (amount: number) => executeTransaction('topup', amount, { description: `Top up ${selectedCurrency}` });
    const send = (amount: number, recipientId: string) => executeTransaction('send', amount, { description: `Sent to ${recipientId}` });
    const withdraw = (amount: number) => executeTransaction('withdraw', amount, { description: `Withdraw ${selectedCurrency}` });
    const exchange = (amount: number) => executeTransaction('exchange', amount, {
        targetCurrency: walletToCurrency,
        targetAmount: exchangePreview() || 0,
        description: `Exchanged ${walletFromCurrency} → ${walletToCurrency}`
    });

    const closeModal = () => {
        setWalletModal(null);
        setWalletAmount('');
        setWalletRecipientId(null);
    };

    return {
        balances,
        transactions,
        walletModal,
        walletAmount,
        setWalletAmount,
        walletFromCurrency,
        setWalletFromCurrency,
        walletToCurrency,
        setWalletToCurrency,
        selectedCurrency,
        setSelectedCurrency,
        walletRecipientId,
        setWalletRecipientId,
        selectedBalance,
        exchangePreview,
        setWalletModal,
        topUp,
        send,
        withdraw,
        exchange,
        closeModal,
    };
};
