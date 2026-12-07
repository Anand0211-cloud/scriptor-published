import { useState, type ReactNode } from 'react';
import { useAuth } from '../components/AuthProvider';
import { useTheme } from '../components/ThemeProvider';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { LayoutDashboard, LogOut, Moon, Sun, Settings, Menu, X, User as UserIcon } from 'lucide-react';
import logoImg from '../assets/logo.png';

interface DashboardLayoutProps {
    children: ReactNode;
}

export default function DashboardLayout({ children }: DashboardLayoutProps) {
    const { signOut, user } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const { resolvedTheme, setTheme } = useTheme();
    const [sidebarOpen, setSidebarOpen] = useState(false);

    const handleSignOut = async () => {
        await signOut();
        navigate('/login');
    };

    const menuItems = [
        { icon: LayoutDashboard, label: 'Studio', path: '/' },
        { icon: Settings, label: 'Settings', path: '/settings' },
    ];

    const pageTitle = location.pathname === '/settings' ? 'Settings' : 'Studio';
    const userInitial = user?.email?.charAt(0).toUpperCase() || 'W';
    const userName = user?.email?.split('@')[0] || 'Writer';

    return (
        <div className="h-[100dvh] bg-gray-50 dark:bg-[#030712] text-gray-900 dark:text-gray-100 flex transition-colors duration-200 font-sans selection:bg-accent-500/30 overflow-hidden">
            {/* Mobile Sidebar Overlay */}
            {sidebarOpen && (
                <div
                    className="fixed inset-0 bg-black/60 z-40 lg:hidden backdrop-blur-xs animate-fade-in"
                    onClick={() => setSidebarOpen(false)}
                />
            )}

            {/* Sidebar (Desktop permanent, Mobile slide-over drawer) */}
            <aside
                className={`fixed inset-y-0 left-0 w-[82vw] max-w-[300px] lg:static lg:w-68 xl:w-72 bg-white dark:bg-[#0d121f] border-r border-gray-200 dark:border-gray-800/90 flex flex-col transition-transform duration-300 ease-out z-50 pt-safe pb-safe shadow-2xl lg:shadow-none ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
            >
                {/* Logo Area */}
                <div className="h-20 lg:h-22 flex items-center justify-between px-4 lg:px-6 border-b border-gray-200/80 dark:border-gray-800/60 shrink-0">
                    <Link to="/" onClick={() => setSidebarOpen(false)} className="flex items-center group py-1">
                        <img
                            src={logoImg}
                            alt="Cinemar Scripter"
                            className="h-12 sm:h-14 w-auto max-w-[200px] lg:max-w-[225px] object-contain transition-transform duration-300 group-hover:scale-[1.03] filter dark:brightness-100 brightness-75 drop-shadow-xs"
                        />
                    </Link>
                    <button
                        type="button"
                        className="lg:hidden h-9 w-9 rounded-xl flex items-center justify-center text-gray-500 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors cursor-pointer"
                        onClick={() => setSidebarOpen(false)}
                        aria-label="Close navigation menu"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                {/* Navigation */}
                <nav className="flex-1 py-6 flex flex-col gap-1.5 px-3.5 overflow-y-auto" aria-label="Primary navigation">
                    <div className="text-[11px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-1.5 px-3">
                        Workspace
                    </div>
                    {menuItems.map((item) => {
                        const isActive = location.pathname === item.path;

                        return (
                            <Link
                                key={item.path}
                                to={item.path}
                                onClick={() => setSidebarOpen(false)}
                                className={`group flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-semibold transition-all duration-200 ${isActive
                                    ? 'bg-accent-500/12 text-accent-600 dark:text-accent-400 shadow-xs border border-accent-500/20'
                                    : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800/80 hover:text-gray-900 dark:hover:text-white border border-transparent'
                                    }`}
                            >
                                <item.icon
                                    className={`h-5 w-5 transition-transform group-hover:scale-105 ${isActive ? 'text-accent-600 dark:text-accent-400' : 'text-gray-400 group-hover:text-gray-700 dark:group-hover:text-gray-300'}`}
                                />
                                <span>{item.label}</span>
                                {isActive && (
                                    <div className="ml-auto w-1.5 h-1.5 rounded-full bg-accent-500 shadow-sm shadow-accent-500/50" />
                                )}
                            </Link>
                        );
                    })}
                </nav>

                {/* User & Controls */}
                <div className="p-4 border-t border-gray-200/80 dark:border-gray-800/60 bg-gray-50/70 dark:bg-[#0b0f19]/60 mt-auto shrink-0">
                    <div className="flex items-center gap-3 min-w-0 mb-4">
                        <div className="h-10 w-10 shrink-0 rounded-full bg-gradient-to-tr from-accent-600 to-indigo-500 flex items-center justify-center text-white font-bold text-sm shadow-md ring-2 ring-white dark:ring-gray-800">
                            {userInitial}
                        </div>
                        <div className="flex-1 min-w-0">
                            <p className="text-sm font-bold text-gray-900 dark:text-white truncate">
                                {userName}
                            </p>
                            <p className="text-[11px] text-gray-500 dark:text-gray-400 truncate">
                                {user?.email}
                            </p>
                        </div>
                    </div>

                    <div className="flex gap-2">
                        <button
                            type="button"
                            onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
                            className="flex-1 h-10 flex items-center justify-center gap-2 px-3 text-xs font-semibold text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800/70 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors border border-gray-200 dark:border-gray-700/60 shadow-xs cursor-pointer"
                            title="Toggle Theme"
                        >
                            {resolvedTheme === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-indigo-500" />}
                            <span>{resolvedTheme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
                        </button>
                        <button
                            type="button"
                            onClick={handleSignOut}
                            className="h-10 w-10 flex items-center justify-center text-gray-600 dark:text-gray-400 bg-white dark:bg-gray-800/70 rounded-xl hover:bg-red-50 dark:hover:bg-red-500/20 hover:text-red-600 dark:hover:text-red-400 hover:border-red-200 dark:hover:border-red-500/30 transition-all border border-gray-200 dark:border-gray-700/60 shadow-xs cursor-pointer shrink-0"
                            title="Sign Out"
                            aria-label="Sign out"
                        >
                            <LogOut className="h-4 w-4" />
                        </button>
                    </div>
                </div>
            </aside>

            {/* Main Content Shell */}
            <main className="flex-1 flex flex-col min-w-0 h-[100dvh] overflow-hidden bg-gray-50/50 dark:bg-[#030712] relative">
                {/* Mobile Top Glass Header */}
                <header className="lg:hidden flex items-center justify-between min-h-[56px] px-3 sm:px-4 pt-safe border-b border-gray-200/80 dark:border-gray-800/80 bg-white/90 dark:bg-[#030712]/90 backdrop-blur-xl z-20 shrink-0">
                    <div className="flex items-center gap-2 min-w-0">
                        <button
                            type="button"
                            onClick={() => setSidebarOpen(true)}
                            className="h-10 w-10 -ml-1 rounded-xl flex items-center justify-center hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-600 dark:text-gray-300 transition-colors cursor-pointer shrink-0"
                            aria-label="Open menu"
                        >
                            <Menu className="h-5 w-5" />
                        </button>
                        <Link to="/" className="flex items-center gap-2 min-w-0">
                            <img
                                src={logoImg}
                                alt="Cinemar Scripter"
                                className="h-8 w-auto max-w-[130px] object-contain filter dark:brightness-100 brightness-75"
                            />
                            <span className="text-gray-300 dark:text-gray-700 font-light">/</span>
                            <span className="font-bold text-sm text-gray-900 dark:text-white truncate">
                                {pageTitle}
                            </span>
                        </Link>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                        <button
                            type="button"
                            onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
                            className="h-9 w-9 rounded-xl flex items-center justify-center bg-gray-100/80 dark:bg-gray-800/80 text-gray-600 dark:text-gray-300 border border-gray-200/80 dark:border-gray-700/70 active:scale-95 transition-all cursor-pointer"
                            aria-label="Toggle theme"
                        >
                            {resolvedTheme === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-indigo-500" />}
                        </button>
                        <button
                            type="button"
                            onClick={() => setSidebarOpen(true)}
                            className="h-9 w-9 rounded-full bg-gradient-to-tr from-accent-600 to-indigo-500 text-white font-bold text-xs flex items-center justify-center shadow-sm active:scale-95 transition-transform cursor-pointer"
                            aria-label="Account menu"
                        >
                            {userInitial}
                        </button>
                    </div>
                </header>

                {/* Scrollable Content Region */}
                <div className="flex-1 overflow-y-auto relative z-10 pb-20 lg:pb-0">
                    {children}
                </div>

                {/* Native-Style Mobile Bottom Tab Bar */}
                <nav
                    aria-label="Mobile navigation"
                    className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 dark:bg-[#0b0f19]/95 backdrop-blur-xl border-t border-gray-200/90 dark:border-gray-800/90 px-4 pt-1.5 pb-safe shadow-[0_-8px_24px_rgba(0,0,0,0.06)] dark:shadow-[0_-8px_28px_rgba(0,0,0,0.35)]"
                >
                    <div className="grid grid-cols-3 max-w-md mx-auto gap-1 pb-1">
                        <Link
                            to="/"
                            className={`flex flex-col items-center justify-center py-1.5 rounded-xl transition-colors ${location.pathname === '/'
                                ? 'text-accent-600 dark:text-accent-400 bg-accent-500/8'
                                : 'text-gray-500 dark:text-gray-400 active:bg-gray-100 dark:active:bg-gray-800'
                                }`}
                        >
                            <LayoutDashboard className="h-5 w-5" />
                            <span className="text-[10px] font-bold mt-0.5">Studio</span>
                        </Link>

                        <Link
                            to="/settings"
                            className={`flex flex-col items-center justify-center py-1.5 rounded-xl transition-colors ${location.pathname === '/settings'
                                ? 'text-accent-600 dark:text-accent-400 bg-accent-500/8'
                                : 'text-gray-500 dark:text-gray-400 active:bg-gray-100 dark:active:bg-gray-800'
                                }`}
                        >
                            <Settings className="h-5 w-5" />
                            <span className="text-[10px] font-bold mt-0.5">Settings</span>
                        </Link>

                        <button
                            type="button"
                            onClick={() => setSidebarOpen(true)}
                            className="flex flex-col items-center justify-center py-1.5 rounded-xl text-gray-500 dark:text-gray-400 active:bg-gray-100 dark:active:bg-gray-800 transition-colors cursor-pointer"
                        >
                            <UserIcon className="h-5 w-5" />
                            <span className="text-[10px] font-bold mt-0.5">Account</span>
                        </button>
                    </div>
                </nav>
            </main>
        </div>
    );
}
