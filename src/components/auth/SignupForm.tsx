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

const signupSchema = z
    .object({
        email: z.string().email('Invalid email').min(1),
        password: z.string().min(6, 'Password must be at least 6 characters'),
        name: z.string().min(2, 'Name must be at least 2 characters'),
        username: z.string().min(3, 'Username must be at least 3 characters').regex(/^[a-zA-Z0-9_]+$/, 'Username can only contain letters, numbers, underscores'),
    });

type SignupFormData = z.infer<typeof signupSchema>;

export default function SignupForm({ onSuccess }: { onSuccess?: () => void }) {
    const [loading, setLoading] = useState(false);
    const form = useForm<SignupFormData>({
        resolver: zodResolver(signupSchema),
        defaultValues: {
            email: '',
            password: '',
            name: '',
            username: '',
        },
    });

    const onSubmit = async (data: SignupFormData) => {
        setLoading(true);
        const { data: signupData, error: signupError } = await supabase.auth.signUp({
            email: data.email,
            password: data.password,
            options: {
                data: {
                    full_name: data.name,
                    username: data.username,
                },
            },
        });

        if (signupError) {
            toast.error(signupError.message);
        } else if (signupData.session) {
            // User is immediately logged in (email confirmation disabled or auto-confirmed)
            toast.success('Account created successfully!');
            onSuccess?.();
        } else if (signupData.user) {
            // Email confirmation required — user is not yet logged in
            toast.success('Check your email for confirmation link!');
            // Do NOT call onSuccess here; stay on the modal so the user can log in after confirming
        }
        setLoading(false);
    };

    return (
        <div className="w-full space-y-4">
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <div className="space-y-2">
                    <Label htmlFor="name" className="text-[#666666] font-medium">Full Name</Label>
                    <Input
                        id="name"
                        placeholder="John Doe"
                        className="h-12 rounded-xl bg-secondary/50 border-border/50 focus:border-[#4A8B4F] focus:ring-[#4A8B4F]/20"
                        {...form.register('name')}
                        disabled={loading}
                    />
                    {form.formState.errors.name && (
                        <p className="text-xs text-red-500 font-medium">{form.formState.errors.name.message}</p>
                    )}
                </div>
                <div className="space-y-2">
                    <Label htmlFor="username" className="text-[#666666] font-medium">Username</Label>
                    <Input
                        id="username"
                        placeholder="johndoe_99"
                        className="h-12 rounded-xl bg-secondary/50 border-border/50 focus:border-[#4A8B4F] focus:ring-[#4A8B4F]/20"
                        {...form.register('username')}
                        disabled={loading}
                    />
                    {form.formState.errors.username && (
                        <p className="text-xs text-red-500 font-medium">{form.formState.errors.username.message}</p>
                    )}
                </div>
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
                    <Label htmlFor="password" className="text-[#666666] font-medium">Password</Label>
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
                            Creating account...
                        </>
                    ) : (
                        'Create Account'
                    )}
                </Button>
            </form>
        </div>
    );
}

