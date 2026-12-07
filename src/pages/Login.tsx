import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { AuthLayout } from '../auth/AuthLayout';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Mail, Lock } from 'lucide-react';

export default function Login() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const navigate = useNavigate();

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);

        try {
            const { error } = await supabase.auth.signInWithPassword({
                email,
                password,
            });

            if (error) throw error;
            navigate('/');
        } catch (err: unknown) {
            setError(err instanceof Error ? err.message : 'Unable to sign in');
        } finally {
            setLoading(false);
        }
    };

    return (
        <AuthLayout
            title="Welcome Back"
            subtitle="Continue your storytelling journey."
        >
            <form className="space-y-5" onSubmit={handleLogin}>
                {error && (
                    <div className="bg-red-500/10 border border-red-500/25 text-red-600 dark:text-red-400 p-3 rounded-xl text-sm flex items-center gap-2.5">
                        <span className="h-1.5 w-1.5 rounded-full bg-red-500 shrink-0" />
                        <span>{error}</span>
                    </div>
                )}

                <div className="space-y-4">
                    <Input
                        id="email"
                        name="email"
                        type="email"
                        autoComplete="email"
                        required
                        variant="glass"
                        label="Email address"
                        placeholder="writer@studio.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        startIcon={<Mail className="h-4 w-4" />}
                    />

                    <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                            <label htmlFor="password" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                                Password
                            </label>
                            <Link
                                to="/forgot-password"
                                className="text-xs font-semibold text-accent-600 dark:text-accent-400 hover:text-accent-500 dark:hover:text-accent-300 transition-colors"
                            >
                                Forgot password?
                            </Link>
                        </div>
                        <Input
                            id="password"
                            name="password"
                            type="password"
                            autoComplete="current-password"
                            required
                            variant="glass"
                            placeholder="••••••••"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            startIcon={<Lock className="h-4 w-4" />}
                        />
                    </div>
                </div>

                <div className="pt-1">
                    <Button
                        type="submit"
                        disabled={loading}
                        isLoading={loading}
                        className="w-full text-base"
                        variant="primary"
                        size="lg"
                    >
                        Sign In
                    </Button>
                </div>
            </form>

            <div className="mt-8">
                <div className="relative">
                    <div className="absolute inset-0 flex items-center">
                        <div className="w-full border-t border-gray-200 dark:border-gray-800" />
                    </div>
                    <div className="relative flex justify-center text-xs">
                        <span className="px-4 bg-paper dark:bg-bg-primary text-gray-500">
                            Don&apos;t have an account?
                        </span>
                    </div>
                </div>

                <div className="mt-5 flex justify-center">
                    <Link
                        to="/signup"
                        className="text-sm font-semibold text-accent-600 dark:text-accent-400 hover:text-accent-500 dark:hover:text-accent-300 transition-colors"
                    >
                        Create your account &rarr;
                    </Link>
                </div>
            </div>
        </AuthLayout>
    );
}
