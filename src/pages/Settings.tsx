import DashboardLayout from '../dashboard/DashboardLayout';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { User, Monitor, Moon, Sun, Key, CheckCircle, AlertCircle, FileText, Keyboard } from 'lucide-react';
import { useTheme } from '../components/ThemeProvider';
import { useAuth } from '../components/AuthProvider';
import { useState } from 'react';
import { supabase } from '../lib/supabase';
import clsx from 'clsx';

export default function Settings() {
    const { theme, setTheme, paperTheme, setPaperTheme, typewriterScroll, setTypewriterScroll } = useTheme();
    const { user } = useAuth();

    // Password change states
    const [isChangingPassword, setIsChangingPassword] = useState(false);
    const [otpSent, setOtpSent] = useState(false);
    const [otp, setOtp] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [loadingPw, setLoadingPw] = useState(false);
    const [message, setMessage] = useState({ type: '', text: '' });

    const handleSendOtp = async () => {
        if (!user?.email) return;
        setLoadingPw(true);
        setMessage({ type: '', text: '' });

        const { error } = await supabase.auth.resetPasswordForEmail(user.email);

        if (error) {
            setMessage({ type: 'error', text: error.message });
        } else {
            setOtpSent(true);
            setMessage({ type: 'success', text: 'Reset code & link sent to your email.' });
        }
        setLoadingPw(false);
    };

    const handleVerifyAndChangePassword = async () => {
        if (!otp || !newPassword) {
            setMessage({ type: 'error', text: 'Please enter both the OTP code and your new password.' });
            return;
        }
        setLoadingPw(true);
        setMessage({ type: '', text: '' });

        const { error: verifyError } = await supabase.auth.verifyOtp({
            email: user?.email || '',
            token: otp,
            type: 'recovery'
        });

        if (verifyError) {
            setMessage({ type: 'error', text: verifyError.message });
            setLoadingPw(false);
            return;
        }

        const { error: updateError } = await supabase.auth.updateUser({
            password: newPassword
        });

        if (updateError) {
            setMessage({ type: 'error', text: updateError.message });
        } else {
            setMessage({ type: 'success', text: 'Password successfully updated!' });
            setIsChangingPassword(false);
            setOtpSent(false);
            setOtp('');
            setNewPassword('');
        }
        setLoadingPw(false);
    };

    return (
        <DashboardLayout>
            <div className="min-h-full px-4 sm:px-6 md:px-10 pt-5 sm:pt-7 md:pt-10 pb-12 md:pb-24 max-w-4xl mx-auto animate-fade-in space-y-6 sm:space-y-8">
                <div className="pb-4 border-b border-gray-200/80 dark:border-gray-800/70">
                    <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white tracking-tight">
                        Settings
                    </h1>
                    <p className="text-sm sm:text-base text-gray-500 dark:text-gray-400 mt-1">
                        Manage your account security, appearance, and writing studio preferences.
                    </p>
                </div>

                <div className="grid gap-5 sm:gap-6">
                    {/* Profile & Security */}
                    <Card className="p-4 sm:p-6 space-y-5 rounded-2xl">
                        <div className="flex items-center gap-3.5 border-b border-gray-200 dark:border-gray-800 pb-4">
                            <div className="h-10 w-10 rounded-xl bg-accent-500/10 border border-accent-500/20 text-accent-600 dark:text-accent-400 flex items-center justify-center shrink-0">
                                <User className="h-5 w-5" />
                            </div>
                            <div>
                                <h2 className="text-base sm:text-lg font-bold text-gray-900 dark:text-white">Profile & Security</h2>
                                <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">Account email and password settings</p>
                            </div>
                        </div>

                        <div className="grid sm:grid-cols-2 gap-4 items-end">
                            <Input id="settings-email" label="Email" type="email" value={user?.email || ''} disabled />

                            <div className="flex flex-col gap-1.5">
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Password</label>
                                {!isChangingPassword ? (
                                    <Button
                                        variant="outline"
                                        onClick={() => setIsChangingPassword(true)}
                                        className="w-full justify-start text-gray-700 dark:text-gray-300"
                                    >
                                        <Key className="h-4 w-4 mr-2 text-gray-400" />
                                        Change Password
                                    </Button>
                                ) : (
                                    <Button
                                        variant="ghost"
                                        onClick={() => {
                                            setIsChangingPassword(false);
                                            setOtpSent(false);
                                            setMessage({ type: '', text: '' });
                                        }}
                                        className="w-full justify-start text-gray-500"
                                    >
                                        Cancel Password Change
                                    </Button>
                                )}
                            </div>
                        </div>

                        {isChangingPassword && (
                            <div className="p-4 border border-gray-200 dark:border-gray-800 rounded-2xl bg-gray-50 dark:bg-bg-primary/60 space-y-4">
                                <h3 className="text-sm font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                                    <Key className="h-4 w-4 text-accent-500" />
                                    Update Password
                                </h3>

                                {message.text && (
                                    <div className={`p-3 rounded-xl text-sm flex items-start gap-2.5 ${message.type === 'error'
                                        ? 'bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400'
                                        : 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400'
                                        }`}>
                                        {message.type === 'error' ? (
                                            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                                        ) : (
                                            <CheckCircle className="h-4 w-4 shrink-0 mt-0.5" />
                                        )}
                                        <span>{message.text}</span>
                                    </div>
                                )}

                                {!otpSent ? (
                                    <div className="space-y-4">
                                        <p className="text-sm text-gray-500 dark:text-gray-400 leading-relaxed">
                                            We will send a 6-digit one-time verification code to <strong className="text-gray-900 dark:text-white">{user?.email}</strong>.
                                        </p>
                                        <Button onClick={handleSendOtp} isLoading={loadingPw} className="w-full sm:w-auto">
                                            {loadingPw ? 'Sending...' : 'Send Verification Code'}
                                        </Button>
                                    </div>
                                ) : (
                                    <div className="space-y-4">
                                        <Input
                                            id="settings-otp"
                                            label="Verification Code (OTP)"
                                            inputMode="numeric"
                                            placeholder="6-digit code"
                                            value={otp}
                                            onChange={(e) => setOtp(e.target.value)}
                                        />
                                        <Input
                                            id="settings-new-pw"
                                            label="New Password"
                                            type="password"
                                            placeholder="Enter new password"
                                            value={newPassword}
                                            onChange={(e) => setNewPassword(e.target.value)}
                                        />
                                        <Button
                                            onClick={handleVerifyAndChangePassword}
                                            isLoading={loadingPw}
                                            disabled={!otp || !newPassword}
                                            className="w-full sm:w-auto"
                                        >
                                            {loadingPw ? 'Updating...' : 'Verify & Update Password'}
                                        </Button>
                                    </div>
                                )}
                            </div>
                        )}
                    </Card>

                    {/* Appearance Section */}
                    <Card className="p-4 sm:p-6 space-y-5 rounded-2xl">
                        <div className="flex items-center gap-3.5 border-b border-gray-200 dark:border-gray-800 pb-4">
                            <div className="h-10 w-10 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
                                <Monitor className="h-5 w-5" />
                            </div>
                            <div>
                                <h2 className="text-base sm:text-lg font-bold text-gray-900 dark:text-white">Appearance</h2>
                                <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">Personalize your interface theme</p>
                            </div>
                        </div>

                        <div className="space-y-2.5">
                            <p className="text-sm font-semibold text-gray-900 dark:text-white">Interface Theme</p>
                            <div className="grid grid-cols-3 gap-2 sm:gap-3">
                                {[
                                    { id: 'light' as const, label: 'Light', icon: Sun },
                                    { id: 'dark' as const, label: 'Dark', icon: Moon },
                                    { id: 'system' as const, label: 'System', icon: Monitor },
                                ].map((opt) => {
                                    const active = theme === opt.id;
                                    return (
                                        <button
                                            key={opt.id}
                                            type="button"
                                            onClick={() => setTheme(opt.id)}
                                            className={clsx(
                                                'flex flex-col sm:flex-row items-center justify-center gap-1.5 sm:gap-2 py-3 px-3 rounded-xl border text-xs sm:text-sm font-semibold transition-all active:scale-[0.98] cursor-pointer',
                                                active
                                                    ? 'bg-accent-500/12 border-accent-500 text-accent-600 dark:text-accent-300 shadow-xs ring-1 ring-accent-500/20'
                                                    : 'bg-gray-50 dark:bg-bg-primary/50 border-gray-200 dark:border-gray-800 text-gray-600 dark:text-gray-400 hover:border-gray-300 dark:hover:border-gray-700'
                                            )}
                                        >
                                            <opt.icon className="h-4 w-4 shrink-0" />
                                            <span>{opt.label}</span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    </Card>

                    {/* Writing Studio Preferences */}
                    <Card className="p-4 sm:p-6 space-y-5 rounded-2xl">
                        <div className="flex items-center gap-3.5 border-b border-gray-200 dark:border-gray-800 pb-4">
                            <div className="h-10 w-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                                <FileText className="h-5 w-5" />
                            </div>
                            <div>
                                <h2 className="text-base sm:text-lg font-bold text-gray-900 dark:text-white">Writing Studio</h2>
                                <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">Default editor paper style and writing ergonomics</p>
                            </div>
                        </div>

                        {/* Default Paper Theme */}
                        <div className="space-y-2.5">
                            <div>
                                <p className="text-sm font-semibold text-gray-900 dark:text-white">Screenplay Paper Theme</p>
                                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                                    Night Paper reduces eye strain on mobile & late-night sessions. PDF exports always use crisp white paper.
                                </p>
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                <button
                                    type="button"
                                    onClick={() => setPaperTheme('light')}
                                    className={clsx(
                                        'p-3.5 rounded-2xl border text-left transition-all active:scale-[0.99] cursor-pointer',
                                        paperTheme === 'light'
                                            ? 'border-accent-500 bg-accent-500/10 ring-1 ring-accent-500/20'
                                            : 'border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-bg-primary/40 hover:border-gray-300 dark:hover:border-gray-700'
                                    )}
                                >
                                    <div className="h-10 rounded-lg bg-white border border-gray-200 p-2 mb-2.5 flex flex-col justify-center gap-1">
                                        <div className="h-1.5 w-1/2 bg-gray-800 rounded-full" />
                                        <div className="h-1 w-3/4 bg-gray-400 rounded-full" />
                                    </div>
                                    <p className="text-xs sm:text-sm font-bold text-gray-900 dark:text-white">Classic White</p>
                                    <p className="text-[11px] text-gray-500">Traditional print script page</p>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => setPaperTheme('night')}
                                    className={clsx(
                                        'p-3.5 rounded-2xl border text-left transition-all active:scale-[0.99] cursor-pointer',
                                        paperTheme === 'night'
                                            ? 'border-accent-500 bg-accent-500/10 ring-1 ring-accent-500/20'
                                            : 'border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-bg-primary/40 hover:border-gray-300 dark:hover:border-gray-700'
                                    )}
                                >
                                    <div className="h-10 rounded-lg bg-[#121622] border border-white/10 p-2 mb-2.5 flex flex-col justify-center gap-1">
                                        <div className="h-1.5 w-1/2 bg-gray-200 rounded-full" />
                                        <div className="h-1 w-3/4 bg-gray-500 rounded-full" />
                                    </div>
                                    <p className="text-xs sm:text-sm font-bold text-gray-900 dark:text-white">Night Paper</p>
                                    <p className="text-[11px] text-gray-500">Low-glare charcoal studio sheet</p>
                                </button>
                            </div>
                        </div>

                        {/* Typewriter Scroll Toggle */}
                        <div className="pt-3 border-t border-gray-200 dark:border-gray-800 flex items-center justify-between gap-4">
                            <div className="flex items-start gap-3">
                                <Keyboard className="h-5 w-5 text-gray-400 mt-0.5 shrink-0" />
                                <div>
                                    <p className="text-sm font-semibold text-gray-900 dark:text-white">Typewriter Auto-Scroll</p>
                                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                                        Automatically keep your active writing line centered above mobile keyboards.
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                role="switch"
                                aria-checked={typewriterScroll}
                                onClick={() => setTypewriterScroll(!typewriterScroll)}
                                className={clsx(
                                    'w-12 h-7 rounded-full p-1 transition-colors flex items-center shrink-0 cursor-pointer',
                                    typewriterScroll ? 'bg-accent-500 justify-end' : 'bg-gray-300 dark:bg-gray-700 justify-start'
                                )}
                            >
                                <span className="h-5 w-5 rounded-full bg-white shadow-sm" />
                            </button>
                        </div>
                    </Card>
                </div>
            </div>
        </DashboardLayout>
    );
}
