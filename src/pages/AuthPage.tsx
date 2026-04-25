import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useLanguage } from '@/hooks/useLanguage';
import { useNavigate } from 'react-router-dom';
import AuthModal from '@/components/auth/AuthModal';
import { Button } from '@/components/ui/button';
import { Loader2, LogIn } from 'lucide-react';
import { toast } from 'sonner';

export default function AuthPage() {
    const { loading, isAuthenticated } = useAuth();
    const { t } = useLanguage();
    const navigate = useNavigate();
    const [showModal, setShowModal] = useState(false);
    const [modalView, setModalView] = useState<'login' | 'signup'>('login');

    useEffect(() => {
        if (isAuthenticated && !loading) {
            navigate('/', { replace: true });
        }
    }, [isAuthenticated, loading, navigate]);

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-[#F4F4F4]">
                <div className="text-center space-y-4">
                    <Loader2 className="h-12 w-12 animate-spin mx-auto text-[#4A8B4F]" />
                    <p className="text-[#666666] font-medium">Loading OuChat...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[#F4F4F4] flex flex-col items-center justify-center p-6 font-sans">
            <div className="w-full max-w-md flex flex-col items-center text-center space-y-10 animate-in fade-in zoom-in duration-700">
                {/* Logo Section */}
                <div className="relative group">
                    <div className="absolute -inset-4 bg-white/40 rounded-full blur-2xl group-hover:blur-3xl transition-all duration-500 opacity-70"></div>
                    <div className="relative w-40 h-40 md:w-48 md:h-48 rounded-full bg-white shadow-[0_20px_50px_rgba(0,0,0,0.08)] flex items-center justify-center p-4 border border-white/50 overflow-hidden transition-transform duration-500 hover:scale-105">
                        <img
                            src="/logo.jpg"
                            alt="OuChat Logo"
                            className="w-full h-full object-contain"
                            onError={(e) => {
                                (e.target as HTMLImageElement).src = 'https://api.dicebear.com/7.x/initials/svg?seed=OuChat&backgroundColor=4A8B4F';
                            }}
                        />
                    </div>
                </div>

                {/* Text Content */}
                <div className="space-y-4">
                    <h1 className="text-4xl md:text-5xl font-extrabold text-[#111111] tracking-tight">
                        OuChat
                    </h1>
                    <p className="text-[#666666] text-lg md:text-xl leading-relaxed max-w-[320px] mx-auto font-medium opacity-90">
                        {t('connect')}
                    </p>
                </div>

                {/* Action Button */}
                <div className="pt-4 w-full flex justify-center">
                    <Button
                        size="lg"
                        className="h-14 px-8 rounded-2xl bg-[#4A8B4F] hover:bg-[#3D7241] text-white shadow-[0_10px_25px_rgba(74,139,79,0.25)] transition-all duration-300 active:scale-95 group font-bold text-lg"
                        onClick={() => {
                            setModalView('login');
                            setShowModal(true);
                        }}
                    >
                        <LogIn className="mr-3 h-5 w-5 transition-transform group-hover:translate-x-1" />
                        {t('signIn')}
                    </Button>
                </div>
            </div>

            {/* Footer Copyright */}
            <div className="absolute bottom-10 text-[#999999] text-sm font-medium">
                &copy; 2026 OuChat. All rights reserved.
            </div>

            {/* Auth Modal */}
            <AuthModal
                isOpen={showModal}
                onClose={() => setShowModal(false)}
                initialView={modalView}
                onAuthSuccess={() => {
                    toast.success('Welcome to OuChat!');
                    navigate('/', { replace: true });
                }}
            />
        </div>
    );
}


