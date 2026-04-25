import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import LoginForm from './LoginForm';
import SignupForm from './SignupForm';

interface AuthModalProps {
    isOpen: boolean;
    onClose: () => void;
    onAuthSuccess: () => void;
    initialView?: 'login' | 'signup';
}

export default function AuthModal({ isOpen, onClose, onAuthSuccess, initialView = 'login' }: AuthModalProps) {
    const [view, setView] = useState<'login' | 'signup'>(initialView);

    // Sync view when modal opens with a different initialView
    useEffect(() => {
        if (isOpen) {
            setView(initialView);
        }
    }, [isOpen, initialView]);

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-[440px] p-0 border-none bg-white shadow-2xl rounded-[32px] overflow-hidden">
                <div className="p-8 space-y-8">
                    <div className="text-center space-y-2">
                        <h2 className="text-3xl font-extrabold text-[#111111] tracking-tight">
                            {view === 'login' ? 'Welcome Back' : 'Join OuChat'}
                        </h2>
                        <p className="text-[#666666] font-medium">
                            {view === 'login'
                                ? 'Sign in to stay connected'
                                : 'Create an account to start chatting'
                            }
                        </p>
                    </div>

                    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                        {view === 'login' ? (
                            <LoginForm onSuccess={() => { onAuthSuccess(); onClose(); }} />
                        ) : (
                            <SignupForm onSuccess={() => { onAuthSuccess(); onClose(); }} />
                        )}
                    </div>

                    <div className="space-y-6">
                        <div className="relative">
                            <div className="absolute inset-0 flex items-center">
                                <div className="w-full border-t border-border/60"></div>
                            </div>
                            <div className="relative flex justify-center text-xs uppercase">
                                <span className="bg-white px-4 text-[#999999] font-bold tracking-widest">OR</span>
                            </div>
                        </div>

                        <Button
                            variant="ghost"
                            className="w-full h-12 rounded-xl text-[#4A8B4F] font-bold hover:bg-[#4A8B4F]/5 transition-colors"
                            onClick={() => setView(view === 'login' ? 'signup' : 'login')}
                        >
                            {view === 'login' ? 'Create New Account' : 'Already have an account? Sign In'}
                        </Button>

                        <p className="text-center text-[11px] text-[#999999] leading-relaxed font-medium px-4">
                            By continuing, you agree to our <span className="text-[#666666] underline cursor-pointer">Terms of Service</span> and <span className="text-[#666666] underline cursor-pointer">Privacy Policy</span>.
                        </p>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}

