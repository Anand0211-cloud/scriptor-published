import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { AuthLayout } from '../auth/AuthLayout';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Mail, Lock, KeyRound, ArrowLeft, CheckCircle2 } from 'lucide-react';

export default function ForgotPassword() {
    const [step, setStep] = useState<'request' | 'verify'>('request');
    const [email, setEmail] = useState('');
    const [otp, setOtp] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState(false);
    const navigate = useNavigate();

    const handleSendResetEmail = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);

        try {
            const redirectTo = `${window.location.origin}/reset-password`;
            const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
                redirectTo,
            });

            if (error) throw error;
            setStep('verify');
        } catch (err: unknown) {
            setError(err instanceof Error ? err.message : 'Failed to send password reset email.');
        } finally {
            setLoading(false);
        }
    };

    const handleVerifyOtpAndReset = async (e: React.FormEvent) => {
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

        if (!otp.trim()) {
            setError("Please enter the 6-digit code received in your email");
            setLoading(false);
            return;
        }

        try {
            const { error: otpError } = await supabase.auth.verifyOtp({
                email: email.trim(),
                token: otp.trim(),
                type: 'recovery',
            });

            if (otpError) throw otpError;

            const { error: updateError } = await supabase.auth.updateUser({
                password,
            });

            if (updateError) throw updateError;

            setSuccess(true);
            setTimeout(() => {
                navigate('/');
            }, 2500);
        } catch (err: unknown) {
            setError(err instanceof Error ? err.message : 'Invalid or expired code. Please try requesting a new one.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <AuthLayout
            title={step === 'request' ? "Reset Password" : "Enter Reset Code"}
            subtitle={
                step === 'request'
                    ? "Enter your email to receive a password reset code or link."
                    : `We sent a 6-digit code to ${email}`
            }
        >
            {success ? (
                <div className="space-y-6">
                    <div className="bg-emerald-500/10 border border-emerald-500/25 text-emerald-700 dark:text-emerald-400 p-4 rounded-2xl flex items-start gap-3">
                        <CheckCircle2 className="h-5 w-5 text-emerald-500 shrink-0 mt-0.5" />
                        <div className="text-sm">
                            <p className="font-semibold text-emerald-800 dark:text-emerald-300">Password Reset Successfully!</p>
                            <p className="mt-1 opacity-90">
                                Your password has been updated. Redirecting you to the studio...
                            </p>
                        </div>
                    </div>

                    <Button
                        variant="primary"
                        size="lg"
                        className="w-full"
                        onClick={() => navigate('/')}
                    >
                        Go to Studio
                    </Button>
                </div>
            ) : step === 'request' ? (
                <form className="space-y-5" onSubmit={handleSendResetEmail}>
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

                    <div className="pt-1">
                        <Button
                            type="submit"
                            disabled={loading}
                            isLoading={loading}
                            className="w-full text-base"
                            variant="primary"
                            size="lg"
                        >
                            Send Reset Code / Link
                        </Button>
                    </div>

                    <div className="flex items-center justify-center text-xs pt-1">
                        <button
                            type="button"
                            onClick={() => setStep('verify')}
                            className="font-semibold text-accent-600 dark:text-accent-400 hover:text-accent-500 dark:hover:text-accent-300 transition-colors cursor-pointer"
                        >
                            Already have a code? Enter it here &rarr;
                        </button>
                    </div>

                    <div className="pt-2 text-center">
                        <Link
                            to="/login"
                            className="inline-flex items-center gap-2 text-sm font-semibold text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors"
                        >
                            <ArrowLeft className="h-4 w-4" /> Back to Sign In
                        </Link>
                    </div>
                </form>
            ) : (
                <form className="space-y-4" onSubmit={handleVerifyOtpAndReset}>
                    {error && (
                        <div className="bg-red-500/10 border border-red-500/25 text-red-600 dark:text-red-400 p-3 rounded-xl text-sm flex items-center gap-2.5">
                            <span className="h-1.5 w-1.5 rounded-full bg-red-500 shrink-0" />
                            <span>{error}</span>
                        </div>
                    )}

                    <div className="bg-accent-500/10 border border-accent-500/20 text-accent-700 dark:text-accent-300 p-3 rounded-xl text-xs">
                        Check your email for the 6-digit code (or click the link inside the email).
                    </div>

                    <div className="space-y-3.5">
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
                            id="otp"
                            name="otp"
                            type="text"
                            inputMode="numeric"
                            required
                            variant="glass"
                            label="6-Digit Reset Code"
                            placeholder="123456"
                            maxLength={8}
                            value={otp}
                            onChange={(e) => setOtp(e.target.value)}
                            startIcon={<KeyRound className="h-4 w-4" />}
                        />

                        <Input
                            id="password"
                            name="password"
                            type="password"
                            autoComplete="new-password"
                            required
                            variant="glass"
                            label="New Password"
                            placeholder="••••••••"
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
                            label="Confirm New Password"
                            placeholder="••••••••"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            startIcon={<Lock className="h-4 w-4" />}
                        />
                    </div>

                    <div className="pt-2">
                        <Button
                            type="submit"
                            disabled={loading}
                            isLoading={loading}
                            className="w-full text-base"
                            variant="primary"
                            size="lg"
                        >
                            Reset Password
                        </Button>
                    </div>

                    <div className="flex items-center justify-between text-xs pt-1">
                        <button
                            type="button"
                            onClick={() => setStep('request')}
                            className="text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200 transition-colors inline-flex items-center gap-1 cursor-pointer"
                        >
                            <ArrowLeft className="h-3 w-3" /> Resend Code
                        </button>
                        <Link
                            to="/login"
                            className="font-semibold text-accent-600 dark:text-accent-400 hover:text-accent-500 dark:hover:text-accent-300 transition-colors"
                        >
                            Back to Sign In
                        </Link>
                    </div>
                </form>
            )}
        </AuthLayout>
    );
}
