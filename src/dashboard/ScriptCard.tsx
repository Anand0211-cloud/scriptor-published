import { FileText, MoreVertical, Edit, Trash2, Clock, Check, X, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Card } from '../components/ui/Card';
import { formatRelativeTime } from '../lib/utils';

export interface Script {
    id: string;
    title: string;
    last_modified: string;
}

interface ScriptCardProps {
    script: Script;
    viewMode?: 'grid' | 'list';
    onRename: (id: string, newName: string) => void;
    onDelete: (id: string) => void;
}

export default function ScriptCard({ script, viewMode = 'grid', onRename, onDelete }: ScriptCardProps) {
    const [showMenu, setShowMenu] = useState(false);
    const [isRenaming, setIsRenaming] = useState(false);
    const [newName, setNewName] = useState(script.title);

    const handleStartRename = (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setNewName(script.title);
        setIsRenaming(true);
        setShowMenu(false);
    };

    const handleRenameSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        e.stopPropagation();
        const trimmed = newName.trim();
        if (trimmed && trimmed !== script.title) {
            onRename(script.id, trimmed);
        }
        setIsRenaming(false);
    };

    const handleCancelRename = (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setNewName(script.title);
        setIsRenaming(false);
    };

    const relativeTime = formatRelativeTime(script.last_modified);

    // Compact Horizontal List Card (ideal for mobile quick scanning)
    if (viewMode === 'list') {
        return (
            <Card
                variant="default"
                className="group relative flex items-center gap-3 p-3 sm:p-4 rounded-2xl bg-white dark:bg-bg-secondary/60 border-gray-200/90 dark:border-gray-800/90 hover:border-accent-500/40 hover:shadow-md transition-all duration-200"
            >
                <Link
                    to={`/editor/${script.id}`}
                    onClick={(e) => {
                        if (isRenaming) e.preventDefault();
                    }}
                    className="flex items-center gap-3.5 flex-1 min-w-0"
                >
                    <div className="h-12 w-10 rounded-xl bg-gray-100 dark:bg-bg-tertiary border border-gray-200 dark:border-gray-700/80 flex flex-col items-center justify-center shrink-0 relative overflow-hidden group-hover:border-accent-500/40 transition-colors">
                        <FileText className="h-5 w-5 text-gray-500 dark:text-gray-400 group-hover:text-accent-500 transition-colors" />
                    </div>

                    <div className="min-w-0 flex-1">
                        {isRenaming ? (
                            <form
                                onSubmit={handleRenameSubmit}
                                onClick={(e) => e.stopPropagation()}
                                className="flex items-center gap-1.5"
                            >
                                <input
                                    type="text"
                                    value={newName}
                                    onChange={(e) => setNewName(e.target.value)}
                                    autoFocus
                                    onKeyDown={(e) => {
                                        if (e.key === 'Escape') setIsRenaming(false);
                                    }}
                                    className="w-full px-2.5 py-1.5 text-base sm:text-sm font-semibold bg-white dark:bg-bg-tertiary border border-accent-500 rounded-lg focus:outline-none text-gray-900 dark:text-white"
                                />
                                <button
                                    type="submit"
                                    onPointerDown={(e) => e.preventDefault()}
                                    className="h-8 w-8 rounded-lg bg-accent-500 text-white flex items-center justify-center shrink-0 cursor-pointer"
                                    aria-label="Save name"
                                >
                                    <Check className="h-4 w-4" />
                                </button>
                                <button
                                    type="button"
                                    onPointerDown={(e) => e.preventDefault()}
                                    onClick={handleCancelRename}
                                    className="h-8 w-8 rounded-lg bg-gray-100 dark:bg-gray-800 text-gray-500 flex items-center justify-center shrink-0 cursor-pointer"
                                    aria-label="Cancel rename"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            </form>
                        ) : (
                            <>
                                <h3 className="font-bold text-gray-900 dark:text-gray-100 truncate text-sm sm:text-base tracking-tight group-hover:text-accent-600 dark:group-hover:text-accent-400 transition-colors">
                                    {script.title}
                                </h3>
                                <div className="flex items-center text-xs text-gray-500 dark:text-gray-400 gap-1.5 mt-0.5">
                                    <Clock className="h-3 w-3 shrink-0" />
                                    <span>Edited {relativeTime}</span>
                                </div>
                            </>
                        )}
                    </div>
                </Link>

                {!isRenaming && (
                    <div className="flex items-center gap-0.5 shrink-0">
                        <div className="relative">
                            <button
                                type="button"
                                onClick={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    setShowMenu(prev => !prev);
                                }}
                                className="h-9 w-9 rounded-xl flex items-center justify-center hover:bg-gray-100 dark:hover:bg-bg-tertiary text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors cursor-pointer"
                                aria-label="Script actions"
                            >
                                <MoreVertical className="h-4 w-4" />
                            </button>

                            <AnimatePresence>
                                {showMenu && (
                                    <>
                                        <div
                                            className="fixed inset-0 z-20"
                                            onClick={() => setShowMenu(false)}
                                        />
                                        <motion.div
                                            initial={{ opacity: 0, scale: 0.95, y: -6 }}
                                            animate={{ opacity: 1, scale: 1, y: 0 }}
                                            exit={{ opacity: 0, scale: 0.95, y: -6 }}
                                            transition={{ duration: 0.14 }}
                                            className="absolute right-0 mt-1 w-40 bg-white dark:bg-bg-secondary rounded-xl shadow-2xl border border-gray-200 dark:border-gray-700 py-1 z-30 overflow-hidden"
                                        >
                                            <button
                                                type="button"
                                                onClick={handleStartRename}
                                                className="w-full text-left px-3.5 py-2.5 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 flex items-center gap-2.5 transition-colors cursor-pointer"
                                            >
                                                <Edit className="h-3.5 w-3.5" /> Rename
                                            </button>
                                            <button
                                                type="button"
                                                onClick={(e) => {
                                                    e.preventDefault();
                                                    e.stopPropagation();
                                                    onDelete(script.id);
                                                    setShowMenu(false);
                                                }}
                                                className="w-full text-left px-3.5 py-2.5 text-sm text-red-500 hover:bg-red-500/10 flex items-center gap-2.5 transition-colors cursor-pointer"
                                            >
                                                <Trash2 className="h-3.5 w-3.5" /> Delete
                                            </button>
                                        </motion.div>
                                    </>
                                )}
                            </AnimatePresence>
                        </div>

                        <Link
                            to={`/editor/${script.id}`}
                            className="hidden sm:flex h-9 w-9 rounded-xl items-center justify-center text-gray-400 group-hover:text-accent-500 transition-colors"
                            aria-label="Open screenplay"
                        >
                            <ChevronRight className="h-4 w-4" />
                        </Link>
                    </div>
                )}
            </Card>
        );
    }

    // Poster Grid Card (2-col on phones, 3–4 col on desktop)
    return (
        <Card
            variant="default"
            className="group relative h-full flex flex-col p-3 sm:p-4 rounded-2xl transition-all duration-300 hover:shadow-xl hover:shadow-accent-500/10 hover:border-accent-500/40 bg-white dark:bg-bg-secondary/50 border-gray-200/90 dark:border-gray-800/90"
        >
            <Link
                to={`/editor/${script.id}`}
                onClick={(e) => {
                    if (isRenaming) e.preventDefault();
                }}
                className="flex flex-col flex-1"
            >
                {/* Authentic Miniature Screenplay Page Thumbnail */}
                <div className="relative aspect-[4/4.5] sm:aspect-[3/4] bg-gradient-to-b from-gray-50 to-gray-100/90 dark:from-[#151c2e] dark:to-[#0e1320] rounded-xl mb-3 sm:mb-4 overflow-hidden border border-gray-200/90 dark:border-gray-800 group-hover:border-accent-500/35 transition-colors">
                    {/* Miniature screenplay-formatted silhouette lines (visible in BOTH Light & Dark modes) */}
                    <div className="absolute inset-x-4 sm:inset-x-5 top-4 sm:top-6 space-y-2 sm:space-y-2.5 pointer-events-none select-none">
                        <div className="h-1.5 w-2/5 bg-gray-300 dark:bg-white/20 rounded-full" />
                        <div className="space-y-1.5 pt-0.5">
                            <div className="h-1 w-full bg-gray-200 dark:bg-white/10 rounded-full" />
                            <div className="h-1 w-11/12 bg-gray-200 dark:bg-white/10 rounded-full" />
                            <div className="h-1 w-3/4 bg-gray-200 dark:bg-white/10 rounded-full" />
                        </div>
                        <div className="pt-1.5 flex flex-col items-center space-y-1.5">
                            <div className="h-1.5 w-1/3 bg-accent-500/35 dark:bg-accent-400/30 rounded-full" />
                            <div className="h-1 w-3/4 bg-gray-200 dark:bg-white/10 rounded-full" />
                            <div className="h-1 w-2/3 bg-gray-200 dark:bg-white/10 rounded-full" />
                        </div>
                        <div className="hidden sm:block space-y-1.5 pt-1">
                            <div className="h-1 w-full bg-gray-200 dark:bg-white/10 rounded-full" />
                            <div className="h-1 w-4/5 bg-gray-200 dark:bg-white/10 rounded-full" />
                        </div>
                    </div>

                    {/* Center Subtle Script Emblem */}
                    <div className="absolute bottom-3 right-3 h-8 w-8 sm:h-9 sm:w-9 rounded-xl bg-white/90 dark:bg-gray-900/80 border border-gray-200/80 dark:border-white/10 flex items-center justify-center shadow-xs group-hover:scale-105 group-hover:border-accent-500/40 transition-all">
                        <FileText className="h-4 w-4 text-gray-400 dark:text-gray-500 group-hover:text-accent-500 transition-colors" />
                    </div>

                    {/* Hover Accent Glow */}
                    <div className="absolute inset-0 bg-gradient-to-tr from-accent-500/10 via-transparent to-indigo-500/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                </div>

                <div className="space-y-1 mt-auto">
                    {isRenaming ? (
                        <form
                            onSubmit={handleRenameSubmit}
                            onClick={(e) => e.stopPropagation()}
                            className="flex items-center gap-1"
                        >
                            <input
                                type="text"
                                value={newName}
                                onChange={(e) => setNewName(e.target.value)}
                                autoFocus
                                onKeyDown={(e) => {
                                    if (e.key === 'Escape') setIsRenaming(false);
                                }}
                                className="w-full px-2 py-1 text-base sm:text-xs font-semibold bg-white dark:bg-bg-tertiary border border-accent-500 rounded-lg focus:outline-none text-gray-900 dark:text-white"
                            />
                            <button
                                type="submit"
                                onPointerDown={(e) => e.preventDefault()}
                                className="h-7 w-7 rounded-lg bg-accent-500 text-white flex items-center justify-center shrink-0 cursor-pointer"
                                aria-label="Save name"
                            >
                                <Check className="h-3.5 w-3.5" />
                            </button>
                            <button
                                type="button"
                                onPointerDown={(e) => e.preventDefault()}
                                onClick={handleCancelRename}
                                className="h-7 w-7 rounded-lg bg-gray-100 dark:bg-gray-800 text-gray-500 flex items-center justify-center shrink-0 cursor-pointer"
                                aria-label="Cancel rename"
                            >
                                <X className="h-3.5 w-3.5" />
                            </button>
                        </form>
                    ) : (
                        <h3
                            className="font-bold text-gray-900 dark:text-gray-100 truncate text-sm sm:text-base tracking-tight group-hover:text-accent-600 dark:group-hover:text-accent-400 transition-colors"
                            title={script.title}
                        >
                            {script.title}
                        </h3>
                    )}

                    <div className="flex items-center text-[11px] sm:text-xs text-gray-500 dark:text-gray-400 gap-1">
                        <Clock className="h-3 w-3 shrink-0" />
                        <span className="truncate">{relativeTime}</span>
                    </div>
                </div>
            </Link>

            {/* Card Action Menu */}
            {!isRenaming && (
                <div className="absolute top-2 right-2 opacity-100 md:opacity-0 md:group-hover:opacity-100 focus-within:opacity-100 transition-all duration-200">
                    <div className="relative">
                        <button
                            type="button"
                            onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                setShowMenu(prev => !prev);
                            }}
                            className="h-8 w-8 rounded-xl bg-white/85 dark:bg-gray-900/80 backdrop-blur-md flex items-center justify-center text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white border border-gray-200/80 dark:border-gray-700/80 shadow-xs transition-colors cursor-pointer"
                            aria-label="Script actions"
                        >
                            <MoreVertical className="h-4 w-4" />
                        </button>

                        <AnimatePresence>
                            {showMenu && (
                                <>
                                    <div
                                        className="fixed inset-0 z-20"
                                        onClick={() => setShowMenu(false)}
                                    />
                                    <motion.div
                                        initial={{ opacity: 0, scale: 0.95, y: -6 }}
                                        animate={{ opacity: 1, scale: 1, y: 0 }}
                                        exit={{ opacity: 0, scale: 0.95, y: -6 }}
                                        transition={{ duration: 0.14 }}
                                        className="absolute right-0 mt-1.5 w-36 bg-white dark:bg-bg-secondary rounded-xl shadow-2xl border border-gray-200 dark:border-gray-700 py-1 z-30 overflow-hidden"
                                    >
                                        <button
                                            type="button"
                                            onClick={handleStartRename}
                                            className="w-full text-left px-3.5 py-2.5 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 flex items-center gap-2 transition-colors cursor-pointer"
                                        >
                                            <Edit className="h-3.5 w-3.5" /> Rename
                                        </button>
                                        <button
                                            type="button"
                                            onClick={(e) => {
                                                e.preventDefault();
                                                e.stopPropagation();
                                                onDelete(script.id);
                                                setShowMenu(false);
                                            }}
                                            className="w-full text-left px-3.5 py-2.5 text-sm text-red-500 hover:bg-red-500/10 flex items-center gap-2 transition-colors cursor-pointer"
                                        >
                                            <Trash2 className="h-3.5 w-3.5" /> Delete
                                        </button>
                                    </motion.div>
                                </>
                            )}
                        </AnimatePresence>
                    </div>
                </div>
            )}
        </Card>
    );
}
