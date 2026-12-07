import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { sendWelcomeEmail } from '../lib/email';
import { AuthLayout } from '../auth/AuthLayout';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Mail, Lock } from 'lucide-react';

export default function SignUp() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const navigate = useNavigate();

    const handleSignUp = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);

        if (password !== confirmPassword) {
            setError("Passwords don't match");
            setLoading(false);
            return;
        }

        if (password.length < 6) {
            setError("Password must be at least 6 characters");
            setLoading(false);
            return;
        }

        try {
            const redirectUrl = typeof window !== 'undefined'
                ? `${window.location.origin}/email-confirmed`
                : 'https://scripter.cinemar.in/email-confirmed';

            const { data, error } = await supabase.auth.signUp({
                email,
                password,
                options: {
                    emailRedirectTo: redirectUrl,
                }
            });

            if (error) throw error;

            sendWelcomeEmail(email).catch(err => {
                console.error('Welcome email dispatch error:', err);
            });

            if (data?.user && !data.session) {
                navigate(`/verify-email?email=${encodeURIComponent(email)}`);
            } else {
                navigate('/');
            }
        } catch (err: unknown) {
            setError(err instanceof Error ? err.message : 'Unable to create account');
        } finally {
            setLoading(false);
        }
    };

    return (
        <AuthLayout
            title="Create your Studio"
            subtitle="Start writing your next screenplay today."
        >
            <form className="space-y-4" onSubmit={handleSignUp}>
                {error && (
                    <div className="bg-red-500/10 border border-red-500/25 text-red-600 dark:text-red-400 p-3 rounded-xl text-sm flex items-center gap-2.5">
                        <span className="h-1.5 w-1.5 rounded-full bg-red-500 shrink-0" />
                        <span>{error}</span>
                    </div>
                )}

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

                <Input
                    id="password"
                    name="password"
                    type="password"
                    autoComplete="new-password"
                    required
                    variant="glass"
                    label="Password"
                    placeholder="Minimum 6 characters"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    startIcon={<Lock className="h-4 w-4" />}
                />

                <Input
                    id="confirmPassword"
                    name="confirmPassword"
                    type="password"
                    autoComplete="new-password"
                    required
                    variant="glass"
                    label="Confirm password"
                    placeholder="Re-enter password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    startIcon={<Lock className="h-4 w-4" />}
                />

                <div className="pt-2">
                    <Button
                        type="submit"
                        disabled={loading}
                        isLoading={loading}
                        className="w-full text-base"
                        variant="primary"
                        size="lg"
                    >
                        Create Account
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
                            Already have an account?
                        </span>
                    </div>
                </div>

                <div className="mt-5 flex justify-center">
                    <Link
                        to="/login"
                        className="text-sm font-semibold text-accent-600 dark:text-accent-400 hover:text-accent-500 dark:hover:text-accent-300 transition-colors"
                    >
                        Sign in to your account &rarr;
                    </Link>
                </div>
            </div>
        </AuthLayout>
    );
}
