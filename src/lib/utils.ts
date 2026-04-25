import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export const timeAgo = (dateStr: string): string => {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const seconds = Math.floor(diffMs / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (seconds < 60) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};

export const formatChatTime = (dateStr: string): string => {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const day = 24 * 60 * 60 * 1000;

  if (diffMs < day && date.getDate() === now.getDate()) {
    return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
  } else if (diffMs < 7 * day) {
    return date.toLocaleDateString('en-US', { weekday: 'short' });
  } else {
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }
};

export const formatCurrency = (amount: number, currency: string = 'BDT', showSymbol: boolean = false): string => {
  const symbols: Record<string, string> = {
    'USD': '$',
    'BDT': '৳',
    'CNY': '¥'
  };
  const symbol = showSymbol ? (symbols[currency] || '') : '';

  let formatted;
  if (currency === 'BDT') {
    formatted = amount.toLocaleString('en-BD', { minimumFractionDigits: 2 });
  } else {
    formatted = amount.toLocaleString('en-US', { minimumFractionDigits: 2 });
  }

  return `${symbol}${formatted}`;
};

export const formatDate = (dateStr: string, options: Intl.DateTimeFormatOptions = { month: 'long', year: 'numeric' }): string => {
  if (!dateStr) return '';
  return new Date(dateStr).toLocaleDateString('en-US', options);
};

export const formatNumber = (num: number): string => {
  if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
  if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
  return num.toLocaleString();
};

export const calculateTotalBalance = (balances: { currency: string, amount: number }[], targetCurrency: string = 'USD'): number => {
  return balances.reduce((acc, b) => {
    // Basic exchange rates (mock)
    const rates: Record<string, number> = {
      'USD': 1,
      'BDT': 110.5,
      'CNY': 7.24
    };

    const amountInUSD = b.amount / (rates[b.currency] || 1);
    return acc + amountInUSD * (rates[targetCurrency] || 1);
  }, 0);
};

export const REACTIONS = ['❤️', '😂', '😮', '😢', '😡', '👍'];

