import React, { useState, useEffect } from 'react';
import { useSettings, useUpdateSettings } from '@/lib/api';
import { LanguageContext } from './language-context';

type Language = 'en' | 'bn' | 'cn';

interface Translations {
  [key: string]: {
    en: string;
    bn: string;
    cn: string;
  };
}

const translations: Translations = {
  welcome: {
    en: 'Welcome to OuChat',
    bn: 'OuChat-এ স্বাগতম',
    cn: '欢迎来到 OuChat'
  },
  signIn: {
    en: 'Sign In',
    bn: 'সাইন ইন করুন',
    cn: '登录'
  },
  connect: {
    en: 'Connect with friends and family. Share moments. Stay close.',
    bn: 'বন্ধু এবং পরিবারের সাথে সংযোগ করুন। মুহূর্ত শেয়ার করুন। পাশে থাকুন।',
    cn: '与亲友联系。分享时刻。保持亲近。'
  },
  wallet: {
    en: 'Wallet',
    bn: 'ওয়ালেট',
    cn: '钱包'
  },
  chat: {
    en: 'Chat',
    bn: 'চ্যাট',
    cn: '聊天'
  },
  discover: {
    en: 'Discover',
    bn: 'ডিসকভার',
    cn: '发现'
  },
  profile: {
    en: 'Profile',
    bn: 'প্রোফাইল',
    cn: '个人资料'
  },
  feed: {
    en: 'Feed',
    bn: 'ফিড',
    cn: '动态'
  },
  chats: {
    en: 'Chats',
    bn: 'চ্যাটস',
    cn: '聊天'
  },
  contacts: {
    en: 'Contacts',
    bn: 'কন্টাক্টস',
    cn: '联系人'
  },
  groups: {
    en: 'Groups',
    bn: 'গ্রুপস',
    cn: '群组'
  },
  me: {
    en: 'Me',
    bn: 'আমি',
    cn: '我'
  }
};

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const defaultPreferences = { language: 'en' as Language };
  const { data: preferences = defaultPreferences } = useSettings('user_preferences', defaultPreferences);
  const updatePreferences = useUpdateSettings('user_preferences');

  const [language, setLanguageState] = useState<Language>(() => {
    return (localStorage.getItem('ouchat-language') as Language) || 'en';
  });

  // Sync state with backend preferences when they load
  useEffect(() => {
    if (preferences.language) {
      setLanguageState((prev) => {
        if (preferences.language !== prev) {
          return preferences.language as Language;
        }
        return prev;
      });
    }
  }, [preferences.language]);

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    localStorage.setItem('ouchat-language', lang);
    updatePreferences.mutate({ ...preferences, language: lang });
  };

  const t = (key: string): string => {
    const translationKey = key as keyof typeof translations;
    return (translations[translationKey]?.[language] || translations[translationKey]?.['en'] || key) as string;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};


