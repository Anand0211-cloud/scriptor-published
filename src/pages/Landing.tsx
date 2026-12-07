import { Link } from 'react-router-dom';
import {
    PenTool,
    Cloud,
    Download,
    ArrowRight,
    Sparkles,
    Mic,
    Layers,
    Smartphone,
    Moon,
    Sun,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { useTheme } from '../components/ThemeProvider';
import logoImg from '../assets/logo.png';

const FEATURES = [
    {
        icon: PenTool,
        title: "Industry-Standard Formatting",
        desc: "Scene headings, character cues, dialogue, parentheticals, and transitions formatted automatically with smart autocomplete.",
    },
    {
        icon: Mic,
        title: "Live Voice Dictation",
        desc: "Speak dialogue or action hands-free with real-time audio visualization and element-aware screenplay formatting.",
    },
    {
        icon: Layers,
        title: "Multi-Draft Versioning",
        desc: "Fork full clones, cherry-pick individual scenes into a new draft, rename, and switch versions effortlessly.",
    },
    {
        icon: Smartphone,
        title: "Built for Mobile & Desktop",
        desc: "Write anywhere with a keyboard-synced formatting accessory bar, Night Paper mode, and thumb-friendly controls.",
    },
    {
        icon: Download,
        title: "WGA PDF & Fountain Export",
        desc: "Export submission-ready paginated PDFs and universal .fountain files compatible with Final Draft and Beat.",
    },
    {
        icon: Cloud,
        title: "Instant Cloud Sync & Focus Mode",
        desc: "Every beat auto-saves securely to the cloud with 60-step Undo/Redo and a distraction-free Zen Focus Mode.",
    },
];

export default function Landing() {
    const { resolvedTheme, setTheme } = useTheme();

    return (
        <div className="bg-white dark:bg-bg-primary min-h-[100dvh] font-sans text-gray-900 dark:text-gray-100">
            {/* Glass Header */}
            <header className="fixed top-0 inset-x-0 z-50 bg-white/85 dark:bg-bg-primary/85 backdrop-blur-xl border-b border-gray-200/70 dark:border-gray-800/80 pt-safe">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex justify-between items-center h-16">
                        <Link to="/" className="flex items-center shrink-0">
                            <img
                                src={logoImg}
                                alt="Cinemar Scripter"
                                className="h-8 sm:h-9 w-auto max-w-[160px] object-contain filter dark:brightness-100 brightness-75"
                            />
                        </Link>
                        <nav className="hidden md:flex items-center gap-8">
                            <a href="#features" className="text-sm font-medium text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white transition-colors">
                                Features
                            </a>
                            <a href="#preview" className="text-sm font-medium text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white transition-colors">
                                Studio Preview
                            </a>
                        </nav>
                        <div className="flex items-center gap-2 sm:gap-3">
                            <button
                                type="button"
                                onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
                                className="h-9 w-9 rounded-xl bg-gray-100 dark:bg-gray-900 border border-gray-200 dark:border-gray-800 flex items-center justify-center text-gray-600 dark:text-gray-300 cursor-pointer"
                                aria-label="Toggle theme"
                            >
                                {resolvedTheme === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-indigo-500" />}
                            </button>
                            <Link
                                to="/login"
                                className="text-xs sm:text-sm font-semibold px-3 py-2 text-gray-600 hover:text-gray-900 dark:text-gray-300 dark:hover:text-white transition-colors"
                            >
                                Log in
                            </Link>
                            <Link
                                to="/signup"
                                className="text-xs sm:text-sm font-semibold px-3.5 sm:px-4 py-2 bg-gradient-to-r from-accent-600 to-accent-500 hover:from-accent-500 hover:to-accent-400 text-white rounded-xl shadow-md shadow-accent-500/25 transition-all active:scale-95"
                            >
                                Get Started
                            </Link>
                        </div>
                    </div>
                </div>
            </header>

            <main>
                {/* Hero Section */}
                <section className="pt-28 pb-16 sm:pt-36 sm:pb-24 lg:pb-28 overflow-hidden relative">
                    <div className="pointer-events-none absolute top-16 left-1/2 -translate-x-1/2 w-[560px] h-[300px] rounded-full bg-accent-500/10 blur-3xl" />

                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
                        <div className="lg:grid lg:grid-cols-12 lg:gap-10 items-center">
                            <motion.div
                                initial={{ opacity: 0, y: 18 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.6 }}
                                className="text-left sm:text-center lg:text-left lg:col-span-6"
                            >
                                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-accent-500/10 text-accent-600 dark:text-accent-400 text-xs font-bold tracking-wide uppercase mb-5 border border-accent-500/20">
                                    <Sparkles className="h-3.5 w-3.5" /> Cinemar Studio
                                </div>
                                <h1 className="text-3xl sm:text-5xl lg:text-5xl xl:text-6xl tracking-tight font-extrabold text-gray-900 dark:text-white leading-[1.1]">
                                    Screenwriting built for{' '}
                                    <span className="text-gradient">modern filmmakers</span>
                                </h1>
                                <p className="mt-4 sm:mt-5 text-base sm:text-lg text-gray-600 dark:text-gray-400 sm:max-w-xl sm:mx-auto lg:mx-0 leading-relaxed">
                                    Write in flow on desktop or mobile with Hollywood-standard formatting, voice dictation, multi-draft versioning, and instant PDF &amp; Fountain export.
                                </p>
                                <div className="mt-7 sm:mt-8 flex flex-col sm:flex-row sm:justify-center lg:justify-start gap-3">
                                    <Link
                                        to="/signup"
                                        className="inline-flex items-center justify-center px-7 py-3.5 text-sm sm:text-base font-bold rounded-xl text-white bg-gradient-to-r from-accent-600 to-accent-500 hover:from-accent-500 hover:to-accent-400 shadow-lg shadow-accent-500/25 transition-all active:scale-95"
                                    >
                                        Start Writing Free
                                        <ArrowRight className="ml-2 h-4.5 w-4.5" />
                                    </Link>
                                    <Link
                                        to="/login"
                                        className="inline-flex items-center justify-center px-7 py-3.5 border border-gray-200 dark:border-gray-800 text-sm sm:text-base font-semibold rounded-xl text-gray-700 dark:text-gray-200 bg-white dark:bg-bg-secondary hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                                    >
                                        Open Existing Studio
                                    </Link>
                                </div>
                            </motion.div>

                            {/* Screenplay Preview Card */}
                            <motion.div
                                id="preview"
                                initial={{ opacity: 0, y: 24 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.7, delay: 0.12 }}
                                className="mt-10 lg:mt-0 lg:col-span-6"
                            >
                                <div className="relative mx-auto w-full max-w-lg rounded-2xl shadow-2xl bg-[#111827] overflow-hidden ring-1 ring-gray-900/10 dark:ring-white/10">
                                    <div className="h-9 bg-gray-900/90 flex items-center justify-between px-4 border-b border-gray-800">
                                        <div className="flex items-center space-x-1.5">
                                            <div className="w-2.5 h-2.5 rounded-full bg-red-500/70" />
                                            <div className="w-2.5 h-2.5 rounded-full bg-amber-500/70" />
                                            <div className="w-2.5 h-2.5 rounded-full bg-emerald-500/70" />
                                        </div>
                                        <span className="text-[11px] font-mono text-gray-400">ORBIT_ZERO.fountain — Draft 2</span>
                                        <span className="text-[10px] font-semibold text-emerald-400">Saved</span>
                                    </div>
                                    <div className="p-5 sm:p-8 font-mono text-gray-200 text-xs sm:text-[13px] leading-relaxed space-y-3.5 bg-[#121622]">
                                        <p className="text-white font-bold uppercase">INT. SPACESHIP - COCKPIT - NIGHT</p>
                                        <p className="text-gray-300">Sparks rain across the console. ALARM KLAXONS pulse red against the viewport.</p>
                                        <div className="pl-[24%] text-accent-300 font-bold uppercase pt-1">COMMANDER</div>
                                        <div className="pl-[10%] pr-[6%] text-gray-200">
                                            We&apos;re losing containment! Reroute auxiliary power to the main thrusters!
                                        </div>
                                        <p className="text-gray-300 pt-1">The hull GROANS violently as stars tilt sideways.</p>
                                        <div className="pl-[24%] text-accent-300 font-bold uppercase pt-1">PILOT</div>
                                        <div className="pl-[16%] text-gray-400 italic">(gripping the yoke)</div>
                                        <div className="pl-[10%] pr-[6%] text-gray-200">
                                            Hold on — overriding manual lock now!
                                        </div>
                                    </div>
                                </div>
                            </motion.div>
                        </div>
                    </div>
                </section>

                {/* Features Grid */}
                <section id="features" className="py-16 sm:py-24 bg-gray-50 dark:bg-bg-secondary/35 border-t border-gray-200/80 dark:border-gray-800/80">
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                        <div className="sm:text-center mb-12 sm:mb-16">
                            <h2 className="text-xs font-bold text-accent-600 dark:text-accent-400 tracking-wider uppercase">
                                Studio Capabilities
                            </h2>
                            <p className="mt-2 text-2xl sm:text-4xl font-extrabold tracking-tight text-gray-900 dark:text-white">
                                Everything you need from fade in to final draft
                            </p>
                            <p className="mt-3 max-w-2xl text-base sm:text-lg text-gray-500 dark:text-gray-400 sm:mx-auto">
                                Engineered for writers who move seamlessly between phone, tablet, and desk.
                            </p>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
                            {FEATURES.map((feature, idx) => (
                                <div
                                    key={idx}
                                    className="p-5 sm:p-6 bg-white dark:bg-bg-primary/90 rounded-2xl border border-gray-200/80 dark:border-gray-800 hover:border-accent-500/40 hover:shadow-lg transition-all duration-300"
                                >
                                    <div className="flex items-center justify-center h-11 w-11 rounded-xl bg-accent-500/10 border border-accent-500/20 text-accent-600 dark:text-accent-400 mb-4">
                                        <feature.icon className="h-5 w-5" aria-hidden="true" />
                                    </div>
                                    <h3 className="text-base sm:text-lg font-bold text-gray-900 dark:text-white mb-1.5">
                                        {feature.title}
                                    </h3>
                                    <p className="text-sm text-gray-500 dark:text-gray-400 leading-relaxed">
                                        {feature.desc}
                                    </p>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                {/* Footer */}
                <footer className="bg-white dark:bg-bg-primary border-t border-gray-200/80 dark:border-gray-800/80 py-10 pb-safe">
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row justify-between items-center gap-4">
                        <div className="flex items-center gap-3">
                            <img
                                src={logoImg}
                                alt="Cinemar Scripter"
                                className="h-6 w-auto max-w-[140px] object-contain filter dark:brightness-100 brightness-75"
                            />
                            <span className="text-xs text-gray-500">© {new Date().getFullYear()} Cinemar Scripter</span>
                        </div>
                        <div className="flex items-center gap-6 text-sm font-medium">
                            <Link to="/login" className="text-gray-500 hover:text-gray-900 dark:hover:text-white transition-colors">
                                Sign In
                            </Link>
                            <Link to="/signup" className="text-accent-600 dark:text-accent-400 hover:text-accent-500 transition-colors">
                                Create Free Account
                            </Link>
                        </div>
                    </div>
                </footer>
            </main>
        </div>
    );
}
