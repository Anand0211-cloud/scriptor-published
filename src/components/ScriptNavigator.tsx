import { useMemo, useState } from 'react';
import clsx from 'clsx';
import type { ScriptBlock } from '../hooks/useEditor';
import { Film, Users, ChevronLeft, ChevronRight, Search, X } from 'lucide-react';

interface ScriptNavigatorProps {
    blocks: ScriptBlock[];
    onScrollToBlock: (blockId: string) => void;
    onClose?: () => void;
}

type NavTab = 'scenes' | 'characters';

interface SceneEntry {
    number: number;
    label: string;
    blockId: string;
    blockCount: number;
}

interface CharacterEntry {
    name: string;
    count: number;
    firstBlockId: string;
}

export default function ScriptNavigator({ blocks, onScrollToBlock, onClose }: ScriptNavigatorProps) {
    const [collapsed, setCollapsed] = useState(false);
    const [activeTab, setActiveTab] = useState<NavTab>('scenes');
    const [searchQuery, setSearchQuery] = useState('');

    // Extract scenes with approximate block count
    const scenes = useMemo<SceneEntry[]>(() => {
        const result: SceneEntry[] = [];
        let num = 0;

        blocks.forEach((b) => {
            if (b.type === 'scene') {
                num++;
                result.push({
                    number: num,
                    label: b.content.trim() || 'Untitled Scene',
                    blockId: b.id,
                    blockCount: 1,
                });
            } else if (result.length > 0) {
                result[result.length - 1].blockCount++;
            }
        });

        return result;
    }, [blocks]);

    // Extract unique characters sorted by appearances (most prominent first)
    const characters = useMemo<CharacterEntry[]>(() => {
        const map = new Map<string, { count: number; firstBlockId: string }>();
        blocks.forEach(b => {
            if (b.type === 'character' && b.content.trim()) {
                const name = b.content.trim().toUpperCase();
                const existing = map.get(name);
                if (existing) {
                    existing.count++;
                } else {
                    map.set(name, { count: 1, firstBlockId: b.id });
                }
            }
        });
        return Array.from(map.entries())
            .sort((a, b) => b[1].count - a[1].count || a[0].localeCompare(b[0]))
            .map(([name, data]) => ({ name, ...data }));
    }, [blocks]);

    const maxCharacterLines = useMemo(
        () => Math.max(1, ...characters.map(c => c.count)),
        [characters]
    );

    const filteredScenes = useMemo(() => {
        if (!searchQuery.trim()) return scenes;
        const q = searchQuery.toLowerCase().trim();
        return scenes.filter(s => s.label.toLowerCase().includes(q) || `scene ${s.number}`.toLowerCase().includes(q));
    }, [scenes, searchQuery]);

    const filteredCharacters = useMemo(() => {
        if (!searchQuery.trim()) return characters;
        const q = searchQuery.toLowerCase().trim();
        return characters.filter(c => c.name.toLowerCase().includes(q));
    }, [characters, searchQuery]);

    if (collapsed) {
        return (
            <div className="hidden md:flex flex-col items-center py-4 px-1.5 bg-white dark:bg-[#0d111d] border-r border-gray-200 dark:border-gray-800 gap-3 shrink-0">
                <button
                    type="button"
                    onClick={() => setCollapsed(false)}
                    className="p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200 transition-colors cursor-pointer"
                    title="Expand Navigator"
                >
                    <ChevronRight className="h-4 w-4" />
                </button>
                <button
                    type="button"
                    onClick={() => { setCollapsed(false); setActiveTab('scenes'); }}
                    className={clsx(
                        'p-2 rounded-xl transition-colors cursor-pointer',
                        activeTab === 'scenes'
                            ? 'bg-accent-500/15 text-accent-600 dark:text-accent-400'
                            : 'text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
                    )}
                    title="Scenes"
                >
                    <Film className="h-4 w-4" />
                </button>
                <button
                    type="button"
                    onClick={() => { setCollapsed(false); setActiveTab('characters'); }}
                    className={clsx(
                        'p-2 rounded-xl transition-colors cursor-pointer',
                        activeTab === 'characters'
                            ? 'bg-violet-500/15 text-violet-600 dark:text-violet-400'
                            : 'text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
                    )}
                    title="Cast"
                >
                    <Users className="h-4 w-4" />
                </button>
            </div>
        );
    }

    return (
        <aside className="fixed inset-y-0 left-0 z-50 w-[84vw] max-w-[320px] md:static md:w-[270px] md:z-auto bg-white dark:bg-[#0d111d] border-r border-gray-200 dark:border-gray-800 flex flex-col overflow-hidden shadow-2xl md:shadow-none max-md:animate-slide-in-left pt-safe pb-safe shrink-0">
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3.5 border-b border-gray-200 dark:border-gray-800 shrink-0">
                <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-accent-500" />
                    <span className="text-xs uppercase tracking-wider text-gray-700 dark:text-gray-300 font-bold">
                        Navigator
                    </span>
                </div>
                <button
                    type="button"
                    onClick={() => {
                        if (onClose) {
                            onClose();
                        } else {
                            setCollapsed(true);
                        }
                    }}
                    className="h-8 w-8 rounded-xl flex items-center justify-center hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-500 hover:text-gray-900 dark:hover:text-white transition-colors cursor-pointer"
                    title="Close Navigator"
                    aria-label="Close Navigator"
                >
                    <X className="h-4 w-4 md:hidden" />
                    <ChevronLeft className="h-4 w-4 hidden md:block" />
                </button>
            </div>

            {/* Segmented Tabs */}
            <div className="p-2 border-b border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-bg-primary/40 shrink-0">
                <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-gray-200/70 dark:bg-gray-900/80">
                    <button
                        type="button"
                        onClick={() => setActiveTab('scenes')}
                        className={clsx(
                            'flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer',
                            activeTab === 'scenes'
                                ? 'bg-white dark:bg-gray-800 text-gray-900 dark:text-white shadow-xs'
                                : 'text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200'
                        )}
                    >
                        <Film className="h-3.5 w-3.5 text-amber-500" />
                        <span>Scenes</span>
                        <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 font-mono font-bold">
                            {filteredScenes.length}
                        </span>
                    </button>
                    <button
                        type="button"
                        onClick={() => setActiveTab('characters')}
                        className={clsx(
                            'flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer',
                            activeTab === 'characters'
                                ? 'bg-white dark:bg-gray-800 text-gray-900 dark:text-white shadow-xs'
                                : 'text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200'
                        )}
                    >
                        <Users className="h-3.5 w-3.5 text-violet-500" />
                        <span>Cast</span>
                        <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 font-mono font-bold">
                            {filteredCharacters.length}
                        </span>
                    </button>
                </div>
            </div>

            {/* Quick Search */}
            <div className="p-2.5 border-b border-gray-200/80 dark:border-gray-800/80 shrink-0">
                <div className="relative">
                    <Search className="h-3.5 w-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder={`Filter ${activeTab}...`}
                        className="w-full bg-gray-100/80 dark:bg-gray-900/90 border border-gray-200 dark:border-gray-800 rounded-xl pl-8 pr-8 py-2 text-base sm:text-xs text-gray-900 dark:text-gray-200 placeholder-gray-400 dark:placeholder-gray-500 outline-none focus:border-accent-500/60 transition-colors"
                    />
                    {searchQuery && (
                        <button
                            type="button"
                            onClick={() => setSearchQuery('')}
                            className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-md text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 cursor-pointer"
                            aria-label="Clear filter"
                        >
                            <X className="h-3.5 w-3.5" />
                        </button>
                    )}
                </div>
            </div>

            {/* Scrollable List */}
            <div className="flex-1 overflow-y-auto px-2 py-2 space-y-1">
                {activeTab === 'scenes' && (
                    <>
                        {filteredScenes.length === 0 ? (
                            <p className="text-gray-400 dark:text-gray-500 text-xs px-3 py-8 text-center">
                                {searchQuery ? 'No matching scenes found.' : 'Add a Scene Heading to see your outline here.'}
                            </p>
                        ) : (
                            filteredScenes.map(scene => (
                                <button
                                    key={scene.blockId}
                                    type="button"
                                    onClick={() => onScrollToBlock(scene.blockId)}
                                    className="w-full text-left px-2.5 py-2.5 rounded-xl flex items-start gap-2.5 hover:bg-gray-100 dark:hover:bg-gray-800/70 active:scale-[0.99] transition-all group cursor-pointer"
                                >
                                    <span className="flex items-center justify-center shrink-0 w-6 h-6 rounded-lg bg-amber-500/15 text-amber-700 dark:text-amber-400 text-[11px] font-mono font-bold mt-0.5">
                                        {scene.number}
                                    </span>
                                    <div className="min-w-0 flex-1">
                                        <span className="text-xs font-mono font-semibold text-gray-800 dark:text-gray-200 group-hover:text-accent-600 dark:group-hover:text-accent-300 transition-colors leading-snug uppercase block truncate">
                                            {scene.label}
                                        </span>
                                        <span className="text-[10px] text-gray-400 dark:text-gray-500">
                                            {scene.blockCount} {scene.blockCount === 1 ? 'element' : 'elements'}
                                        </span>
                                    </div>
                                </button>
                            ))
                        )}
                    </>
                )}

                {activeTab === 'characters' && (
                    <>
                        {filteredCharacters.length === 0 ? (
                            <p className="text-gray-400 dark:text-gray-500 text-xs px-3 py-8 text-center">
                                {searchQuery ? 'No matching cast members.' : 'Add Character elements to build your cast list.'}
                            </p>
                        ) : (
                            filteredCharacters.map(char => {
                                const ratio = Math.round((char.count / maxCharacterLines) * 100);
                                return (
                                    <button
                                        key={char.name}
                                        type="button"
                                        onClick={() => onScrollToBlock(char.firstBlockId)}
                                        className="w-full text-left px-2.5 py-2.5 rounded-xl flex items-center gap-2.5 hover:bg-gray-100 dark:hover:bg-gray-800/70 active:scale-[0.99] transition-all group cursor-pointer"
                                    >
                                        <span className="flex items-center justify-center shrink-0 w-7 h-7 rounded-full bg-violet-500/15 text-violet-600 dark:text-violet-300 text-xs font-bold uppercase">
                                            {char.name.charAt(0)}
                                        </span>
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center justify-between gap-2">
                                                <span className="text-xs text-gray-800 dark:text-gray-200 group-hover:text-accent-600 dark:group-hover:text-accent-300 transition-colors font-semibold uppercase truncate">
                                                    {char.name}
                                                </span>
                                                <span className="text-[10px] font-mono text-gray-400 shrink-0">
                                                    {char.count}
                                                </span>
                                            </div>
                                            <div className="mt-1 h-1 w-full bg-gray-200 dark:bg-gray-800 rounded-full overflow-hidden">
                                                <div
                                                    className="h-full bg-gradient-to-r from-violet-500 to-accent-500 rounded-full"
                                                    style={{ width: `${Math.max(12, ratio)}%` }}
                                                />
                                            </div>
                                        </div>
                                    </button>
                                );
                            })
                        )}
                    </>
                )}
            </div>

            {/* Footer Summary */}
            <div className="px-4 py-2.5 border-t border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-bg-primary/50 flex items-center justify-between text-[11px] text-gray-500 dark:text-gray-400 shrink-0">
                <span>{scenes.length} {scenes.length === 1 ? 'scene' : 'scenes'}</span>
                <span>{characters.length} cast</span>
            </div>
        </aside>
    );
}
