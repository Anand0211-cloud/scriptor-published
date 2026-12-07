import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../components/ThemeProvider';
import logoImg from '../assets/logo.png';

interface AuthLayoutProps {
    children: ReactNode;
    title: string;
    subtitle: string;
}

export function AuthLayout({ children, title, subtitle }: AuthLayoutProps) {
    const { resolvedTheme, setTheme } = useTheme();

    return (
        <div className="min-h-[100dvh] flex bg-paper dark:bg-bg-primary text-gray-900 dark:text-gray-100 font-sans selection:bg-accent-500/30 relative">
            {/* Centralized Top-Right Theme Toggle */}
            <button
                type="button"
                onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
                className="fixed top-4 right-4 sm:top-5 sm:right-5 z-30 h-10 w-10 rounded-xl bg-gray-100/90 dark:bg-gray-900/80 backdrop-blur-md border border-gray-200 dark:border-white/10 text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white flex items-center justify-center shadow-sm active:scale-95 transition-all cursor-pointer pt-safe"
                aria-label="Toggle theme"
                title={resolvedTheme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
                {resolvedTheme === 'dark' ? (
                    <Sun className="h-4.5 w-4.5 text-amber-400" />
                ) : (
                    <Moon className="h-4.5 w-4.5 text-indigo-500" />
                )}
            </button>

            {/* Left Side — Auth Form */}
            <div className="w-full lg:w-1/2 flex flex-col justify-center py-10 sm:py-12 px-5 sm:px-8 xl:px-20 relative z-10 bg-paper dark:bg-bg-primary pt-safe pb-safe">
                {/* Subtle mobile top ambient accent */}
                <div className="lg:hidden pointer-events-none absolute top-0 inset-x-0 h-40 bg-gradient-to-b from-accent-500/8 to-transparent" />

                <div className="mx-auto w-full max-w-sm lg:max-w-md space-y-6 relative">
                    <div className="text-left">
                        <Link to="/welcome" className="inline-flex mb-4 animate-fade-in">
                            <img
                                src={logoImg}
                                alt="Cinemar Scripter"
                                className="h-14 sm:h-16 w-auto max-w-[240px] sm:max-w-[280px] object-contain filter dark:brightness-100 brightness-75 drop-shadow-xs"
                            />
                        </Link>
                        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-gray-900 dark:text-white animate-slide-up">
                            {title}
                        </h1>
                        <p className="mt-1.5 text-sm text-gray-500 dark:text-gray-400 leading-relaxed">
                            {subtitle}
                        </p>
                    </div>

                    <div className="animate-slide-up" style={{ animationDelay: '0.06s' }}>
                        {children}
                    </div>
                </div>
            </div>

            {/* Right Side — Cinematic Quote Panel (Desktop) */}
            <div className="hidden lg:block relative w-0 flex-1 overflow-hidden border-l border-gray-200 dark:border-gray-800/80">
                <div className="absolute inset-0 bg-gradient-to-br from-bg-secondary via-[#0c1222] to-bg-primary z-0">
                    <div
                        className="absolute inset-0 opacity-25"
                        style={{
                            backgroundImage: 'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.08) 1px, transparent 0)',
                            backgroundSize: '24px 24px',
                        }}
                    />
                    <div className="absolute -bottom-32 -right-32 h-96 w-96 rounded-full bg-accent-600/20 blur-3xl" />
                    <div className="absolute -top-24 -left-24 h-80 w-80 rounded-full bg-indigo-600/15 blur-3xl" />
                </div>

                <div className="relative z-10 h-full flex flex-col justify-center px-14 text-white">
                    <blockquote className="space-y-6 max-w-lg mx-auto">
                        <div className="relative">
                            <div className="absolute -top-4 -left-4 text-accent-500 opacity-25 transform -translate-x-2 -translate-y-2">
                                <svg width="45" height="45" viewBox="0 0 45 45" fill="none" xmlns="http://www.w3.org/2000/svg">
                                    <path d="M12.5 25L20 12.5H10L10 0L0 12.5H10L2.5 25H12.5ZM37.5 25L45 12.5H35L35 0L25 12.5H35L27.5 25H37.5Z" fill="currentColor" />
                                </svg>
                            </div>
                            <p className="font-mono text-xl xl:text-2xl leading-relaxed text-gray-200">
                                &ldquo;Every great film begins with a single word. Cinemar gives that word the stage it deserves.&rdquo;
                            </p>
                        </div>
                        <footer>
                            <div className="font-semibold text-accent-300">Sarah Jenkins</div>
                            <div className="text-gray-400 text-sm">Award-winning Screenwriter</div>
                        </footer>
                    </blockquote>
                </div>
            </div>
        </div>
    );
}
