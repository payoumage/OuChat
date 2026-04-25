import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { supabase } from '@/lib/supabaseClient';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';
import { useState } from 'react';

const loginSchema = z.object({
    email: z.string().email('Invalid email').min(1),
    password: z.string().min(6, 'Password must be at least 6 characters'),
});

type LoginFormData = z.infer<typeof loginSchema>;

export default function LoginForm({ onSuccess }: { onSuccess?: () => void }) {
    const [loading, setLoading] = useState(false);
    const form = useForm<LoginFormData>({
        resolver: zodResolver(loginSchema),
        defaultValues: { email: '', password: '' },
    });

    const onSubmit = async (data: LoginFormData) => {
        setLoading(true);
        const { error } = await supabase.auth.signInWithPassword({
            email: data.email,
            password: data.password,
        });

        if (error) {
            toast.error(error.message === 'Invalid login credentials' ? 'Invalid email or password' : error.message);
        } else {
            toast.success('Logged in successfully!');
            onSuccess?.();
        }
        setLoading(false);
    };

    return (
        <div className="w-full space-y-4">
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <div className="space-y-2">
                    <Label htmlFor="email" className="text-[#666666] font-medium">Email</Label>
                    <Input
                        id="email"
                        type="email"
                        placeholder="your@email.com"
                        className="h-12 rounded-xl bg-secondary/50 border-border/50 focus:border-[#4A8B4F] focus:ring-[#4A8B4F]/20"
                        {...form.register('email')}
                        disabled={loading}
                    />
                    {form.formState.errors.email && (
                        <p className="text-xs text-red-500 font-medium">{form.formState.errors.email.message}</p>
                    )}
                </div>
                <div className="space-y-2">
                    <div className="flex items-center justify-between">
                        <Label htmlFor="password" className="text-[#666666] font-medium">Password</Label>
                        <button type="button" className="text-xs font-semibold text-[#4A8B4F] hover:underline">
                            Forgot?
                        </button>
                    </div>
                    <Input
                        id="password"
                        type="password"
                        placeholder="••••••••"
                        className="h-12 rounded-xl bg-secondary/50 border-border/50 focus:border-[#4A8B4F] focus:ring-[#4A8B4F]/20"
                        {...form.register('password')}
                        disabled={loading}
                    />
                    {form.formState.errors.password && (
                        <p className="text-xs text-red-500 font-medium">{form.formState.errors.password.message}</p>
                    )}
                </div>
                <Button
                    type="submit"
                    className="w-full h-12 rounded-xl bg-[#4A8B4F] hover:bg-[#3D7241] text-white font-bold shadow-lg shadow-[#4A8B4F]/20"
                    disabled={loading}
                >
                    {loading ? (
                        <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Signing in...
                        </>
                    ) : (
                        'Sign In'
                    )}
                </Button>
            </form>
        </div>
    );
}

