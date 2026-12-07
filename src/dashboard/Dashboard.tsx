import { useState, useEffect, useMemo, useRef } from 'react';
import DashboardLayout from './DashboardLayout';
import ScriptCard, { type Script } from './ScriptCard';
import {
    Plus,
    Search,
    ArrowUpDown,
    Loader2,
    FileUp,
    X,
    Clock,
    ArrowDownAZ,
    Check,
    LayoutGrid,
    List,
    Clapperboard,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { v4 as uuidv4 } from 'uuid';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { useToast } from '../components/ui/Toast';
import { formatRelativeTime } from '../lib/utils';
import { supabase } from '../lib/supabase';
import { useAuth } from '../components/AuthProvider';
import { parseScriptPDF } from '../lib/pdfParser';

const VIEW_MODE_KEY = 'cinemar-dashboard-view';

export default function Dashboard() {
    const [scripts, setScripts] = useState<Script[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [sortBy, setSortBy] = useState<'modified' | 'title'>('modified');
    const [viewMode, setViewMode] = useState<'grid' | 'list'>(() => {
        if (typeof window === 'undefined') return 'grid';
        const saved = localStorage.getItem(VIEW_MODE_KEY);
        if (saved === 'list' || saved === 'grid') return saved;
        return window.innerWidth < 640 ? 'list' : 'grid';
    });
    const [showFilterMenu, setShowFilterMenu] = useState(false);
    const [isImporting, setIsImporting] = useState(false);
    const [importStatus, setImportStatus] = useState('');
    const [creating, setCreating] = useState(false);
    const [pendingDeleteScript, setPendingDeleteScript] = useState<Script | null>(null);

    const fileInputRef = useRef<HTMLInputElement>(null);
    const filterMenuRef = useRef<HTMLDivElement>(null);
    const navigate = useNavigate();
    const { user } = useAuth();
    const { toast } = useToast();

    const handleSetViewMode = (mode: 'grid' | 'list') => {
        setViewMode(mode);
        localStorage.setItem(VIEW_MODE_KEY, mode);
    };

    // Close filter menu when clicking outside
    useEffect(() => {
        if (!showFilterMenu) return;
        const handleClickOutside = (e: MouseEvent) => {
            if (filterMenuRef.current && !filterMenuRef.current.contains(e.target as Node)) {
                setShowFilterMenu(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [showFilterMenu]);

    useEffect(() => {
        if (!user) return;

        const fetchScripts = async () => {
            setLoading(true);
            const { data, error } = await supabase
                .from('scripts')
                .select('id, title, last_modified')
                .eq('user_id', user.id)
                .order('last_modified', { ascending: false });

            if (error) {
                console.error('Error fetching scripts:', error);
                toast('Could not load your screenplays', { variant: 'error' });
            } else {
                setScripts((data as Script[]) || []);
            }
            setLoading(false);
        };

        fetchScripts();
    }, [user, toast]);

    // Live search and sort
    const filteredScripts = useMemo(() => {
        let result = [...scripts];

        if (searchQuery.trim()) {
            const query = searchQuery.toLowerCase().trim();
            result = result.filter(script => script.title.toLowerCase().includes(query));
        }

        if (sortBy === 'title') {
            result.sort((a, b) => a.title.localeCompare(b.title));
        } else {
            result.sort((a, b) => new Date(b.last_modified).getTime() - new Date(a.last_modified).getTime());
        }

        return result;
    }, [scripts, searchQuery, sortBy]);

    const latestModified = useMemo(() => {
        if (scripts.length === 0) return null;
        return scripts.reduce((latest, curr) =>
            new Date(curr.last_modified).getTime() > new Date(latest.last_modified).getTime() ? curr : latest
        ).last_modified;
    }, [scripts]);

    const handleCreateScript = async () => {
        if (!user || creating) return;
        setCreating(true);

        const newId = uuidv4();
        const nowIso = new Date().toISOString();
        const newScript = {
            id: newId,
            user_id: user.id,
            title: 'Untitled Screenplay',
            content: [],
        };

        const uiScript: Script = {
            id: newId,
            title: newScript.title,
            last_modified: nowIso,
        };
        setScripts(prev => [uiScript, ...prev]);

        const { error } = await supabase.from('scripts').insert(newScript);

        if (error) {
            console.error('Error creating script:', error);
            setScripts(prev => prev.filter(s => s.id !== newId));
            toast('Failed to create screenplay', { variant: 'error', description: error.message });
            setCreating(false);
            return;
        }

        setCreating(false);
        navigate(`/editor/${newId}`);
    };

    const handleImportClick = () => {
        fileInputRef.current?.click();
    };

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        if (!user) {
            toast('Please sign in to import scripts', { variant: 'warning' });
            return;
        }

        setIsImporting(true);
        setImportStatus('Reading PDF...');

        try {
            const { title: parsedTitle, blocks } = await parseScriptPDF(file, 10, (progress) => {
                setImportStatus(progress.phase);
            });

            setImportStatus('Saving screenplay to studio...');

            const newId = uuidv4();
            const newScript = {
                id: newId,
                user_id: user.id,
                title: parsedTitle || file.name.replace(/\.pdf$/i, ''),
                content: blocks,
            };

            const { error } = await supabase.from('scripts').insert(newScript);

            if (error) {
                console.error('[Dashboard] Error saving script to DB:', error);
                toast('Failed to save imported screenplay', { variant: 'error', description: error.message });
            } else {
                toast(`Imported "${newScript.title}"`, { variant: 'success' });
                navigate(`/editor/${newId}`);
            }
        } catch (error) {
            console.error('[Dashboard] Import failed:', error);
            toast('PDF import failed', {
                variant: 'error',
                description: error instanceof Error ? error.message : 'Unable to parse this PDF file.',
            });
        } finally {
            setIsImporting(false);
            setImportStatus('');
            if (fileInputRef.current) fileInputRef.current.value = '';
        }
    };

    const handleRename = async (id: string, newName: string) => {
        const prevScripts = [...scripts];
        setScripts(scripts.map(s => (s.id === id ? { ...s, title: newName } : s)));

        const { error } = await supabase
            .from('scripts')
            .update({ title: newName })
            .eq('id', id);

        if (error) {
            console.error('Error renaming script:', error);
            setScripts(prevScripts);
            toast('Failed to rename screenplay', { variant: 'error' });
        } else {
            toast('Screenplay renamed', { variant: 'success', duration: 2000 });
        }
    };

    const handleConfirmDelete = async () => {
        if (!pendingDeleteScript) return;
        const target = pendingDeleteScript;
        setPendingDeleteScript(null);

        const oldScripts = [...scripts];
        setScripts(scripts.filter(s => s.id !== target.id));

        const { error } = await supabase
            .from('scripts')
            .delete()
            .eq('id', target.id);

        if (error) {
            console.error('Error deleting script:', error);
            setScripts(oldScripts);
            toast('Could not delete screenplay', { variant: 'error' });
        } else {
            toast(`Deleted "${target.title}"`, { variant: 'info', duration: 2400 });
        }
    };

    return (
        <DashboardLayout>
            <div className="min-h-full w-full max-w-7xl mx-auto px-4 sm:px-6 md:px-10 pt-5 sm:pt-7 md:pt-10 pb-12 md:pb-24 animate-fade-in">
                <div className="space-y-6 sm:space-y-8">
                    {/* Studio Hero Header */}
                    <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 sm:gap-6 pb-5 border-b border-gray-200/80 dark:border-gray-800/70">
                        <div>
                            <div className="flex items-center gap-2 mb-1.5">
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-accent-500/10 text-accent-600 dark:text-accent-400 border border-accent-500/20">
                                    <Clapperboard className="h-3 w-3" />
                                    {scripts.length} {scripts.length === 1 ? 'Script' : 'Scripts'}
                                </span>
                                {latestModified && (
                                    <span className="text-[11px] text-gray-500 dark:text-gray-400">
                                        Updated {formatRelativeTime(latestModified)}
                                    </span>
                                )}
                            </div>
                            <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-gray-900 dark:text-white tracking-tight leading-tight">
                                Studio Overview
                            </h1>
                            <p className="text-gray-500 dark:text-gray-400 mt-1 text-sm sm:text-base">
                                Write, revise, and export industry-formatted screenplays.
                            </p>
                        </div>

                        {/* Side-by-side compact action row on mobile, spacious on desktop */}
                        <div className="grid grid-cols-2 sm:flex items-center gap-2.5 w-full md:w-auto">
                            <input
                                type="file"
                                ref={fileInputRef}
                                onChange={handleFileChange}
                                accept=".pdf"
                                className="hidden"
                            />
                            <Button
                                onClick={handleImportClick}
                                variant="secondary"
                                size="default"
                                disabled={isImporting}
                                className="w-full sm:w-auto bg-white dark:bg-bg-secondary/70 border-gray-200 dark:border-gray-800 text-gray-700 dark:text-gray-200 shadow-xs"
                            >
                                {isImporting ? (
                                    <Loader2 className="h-4 w-4 mr-2 animate-spin shrink-0" />
                                ) : (
                                    <FileUp className="h-4 w-4 mr-2 shrink-0" />
                                )}
                                <span className="truncate">{isImporting ? 'Importing…' : 'Import PDF'}</span>
                            </Button>
                            <Button
                                onClick={handleCreateScript}
                                size="default"
                                isLoading={creating}
                                className="w-full sm:w-auto shadow-lg shadow-accent-500/25"
                            >
                                {!creating && <Plus className="h-4 w-4 mr-1.5 shrink-0" />}
                                <span className="truncate">New Script</span>
                            </Button>
                        </div>
                    </div>

                    {/* PDF Import Live Progress Banner */}
                    {isImporting && (
                        <div className="rounded-2xl bg-accent-500/10 border border-accent-500/25 px-4 py-3 flex items-center gap-3 animate-fade-in">
                            <Loader2 className="h-4 w-4 animate-spin text-accent-500 shrink-0" />
                            <div className="flex-1 min-w-0">
                                <p className="text-xs sm:text-sm font-semibold text-gray-900 dark:text-white truncate">
                                    {importStatus || 'Processing PDF screenplay...'}
                                </p>
                                <div className="h-1 w-full bg-accent-500/20 rounded-full overflow-hidden mt-1.5">
                                    <div className="h-full w-2/3 bg-accent-500 rounded-full animate-pulse" />
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Unified Single-Row Toolbar: Search + Sort + Grid/List Toggle */}
                    <div className="flex items-center gap-2 sm:gap-3">
                        <div className="flex-1 sm:max-w-md relative">
                            <Input
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Search screenplays..."
                                startIcon={<Search className="h-4 w-4" />}
                                endIcon={
                                    searchQuery ? (
                                        <button
                                            type="button"
                                            onClick={() => setSearchQuery('')}
                                            className="p-1 rounded-md text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 cursor-pointer"
                                            title="Clear search"
                                            aria-label="Clear search"
                                        >
                                            <X className="h-3.5 w-3.5" />
                                        </button>
                                    ) : undefined
                                }
                                variant="glass"
                                className="bg-white dark:bg-bg-secondary/60 border-gray-200 dark:border-gray-800 focus:border-accent-500"
                            />
                        </div>

                        {/* Sort Dropdown */}
                        <div className="relative shrink-0" ref={filterMenuRef}>
                            <Button
                                variant="secondary"
                                size="default"
                                onClick={() => setShowFilterMenu(prev => !prev)}
                                className={`px-3 sm:px-3.5 border-gray-200 dark:border-gray-800 ${sortBy !== 'modified'
                                    ? 'bg-accent-500/10 border-accent-500/30 text-accent-600 dark:text-accent-400'
                                    : 'bg-white dark:bg-bg-secondary/60 text-gray-600 dark:text-gray-300'
                                    }`}
                                aria-label="Sort scripts"
                            >
                                <ArrowUpDown className="h-4 w-4 sm:mr-2" />
                                <span className="hidden sm:inline text-xs font-semibold">
                                    {sortBy === 'title' ? 'A–Z' : 'Recent'}
                                </span>
                            </Button>

                            {showFilterMenu && (
                                <div className="absolute right-0 top-full mt-2 w-48 bg-white dark:bg-bg-secondary border border-gray-200 dark:border-gray-700 rounded-2xl shadow-2xl py-1.5 z-30 animate-fade-in text-xs">
                                    <div className="px-3.5 py-1.5 border-b border-gray-100 dark:border-gray-800 font-bold text-gray-400 uppercase tracking-wider text-[10px]">
                                        Sort By
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => { setSortBy('modified'); setShowFilterMenu(false); }}
                                        className="w-full flex items-center justify-between px-3.5 py-2.5 hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-300 cursor-pointer"
                                    >
                                        <span className="flex items-center gap-2">
                                            <Clock className="h-3.5 w-3.5 text-gray-400" />
                                            Last Modified
                                        </span>
                                        {sortBy === 'modified' && <Check className="h-3.5 w-3.5 text-accent-500" />}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => { setSortBy('title'); setShowFilterMenu(false); }}
                                        className="w-full flex items-center justify-between px-3.5 py-2.5 hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-300 cursor-pointer"
                                    >
                                        <span className="flex items-center gap-2">
                                            <ArrowDownAZ className="h-3.5 w-3.5 text-gray-400" />
                                            Alphabetical (A–Z)
                                        </span>
                                        {sortBy === 'title' && <Check className="h-3.5 w-3.5 text-accent-500" />}
                                    </button>
                                </div>
                            )}
                        </div>

                        {/* View Switcher (List / Grid) */}
                        <div className="flex items-center p-1 rounded-xl bg-white dark:bg-bg-secondary/60 border border-gray-200 dark:border-gray-800 shrink-0 h-11 sm:h-10">
                            <button
                                type="button"
                                onClick={() => handleSetViewMode('list')}
                                className={`h-8 w-8 sm:h-7 sm:w-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${viewMode === 'list'
                                    ? 'bg-accent-500/15 text-accent-600 dark:text-accent-400'
                                    : 'text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'
                                    }`}
                                title="List view"
                                aria-label="List view"
                            >
                                <List className="h-4 w-4" />
                            </button>
                            <button
                                type="button"
                                onClick={() => handleSetViewMode('grid')}
                                className={`h-8 w-8 sm:h-7 sm:w-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${viewMode === 'grid'
                                    ? 'bg-accent-500/15 text-accent-600 dark:text-accent-400'
                                    : 'text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'
                                    }`}
                                title="Grid view"
                                aria-label="Grid view"
                            >
                                <LayoutGrid className="h-4 w-4" />
                            </button>
                        </div>
                    </div>

                    {/* Scripts Content */}
                    {loading ? (
                        viewMode === 'list' ? (
                            <div className="space-y-3">
                                {[1, 2, 3, 4].map(n => (
                                    <div
                                        key={n}
                                        className="h-[72px] rounded-2xl bg-white dark:bg-bg-secondary/40 border border-gray-200/80 dark:border-gray-800/80 animate-pulse p-3.5 flex items-center gap-3.5"
                                    >
                                        <div className="h-11 w-9 rounded-xl bg-gray-200 dark:bg-gray-800" />
                                        <div className="flex-1 space-y-2">
                                            <div className="h-3.5 w-1/2 rounded-full bg-gray-200 dark:bg-gray-800" />
                                            <div className="h-2.5 w-1/4 rounded-full bg-gray-100 dark:bg-gray-800/70" />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-5">
                                {[1, 2, 3, 4].map(n => (
                                    <div
                                        key={n}
                                        className="rounded-2xl bg-white dark:bg-bg-secondary/40 border border-gray-200/80 dark:border-gray-800/80 animate-pulse p-3 sm:p-4 space-y-3"
                                    >
                                        <div className="aspect-[4/4.5] sm:aspect-[3/4] rounded-xl bg-gray-200/80 dark:bg-gray-800/70" />
                                        <div className="h-3.5 w-3/4 rounded-full bg-gray-200 dark:bg-gray-800" />
                                        <div className="h-2.5 w-1/3 rounded-full bg-gray-100 dark:bg-gray-800/70" />
                                    </div>
                                ))}
                            </div>
                        )
                    ) : filteredScripts.length === 0 ? (
                        <div className="text-center py-14 sm:py-16 px-4 bg-white dark:bg-bg-secondary/35 rounded-3xl border border-gray-200/90 dark:border-gray-800/80">
                            {searchQuery ? (
                                <div className="max-w-md mx-auto space-y-3">
                                    <div className="h-12 w-12 rounded-2xl bg-accent-500/10 text-accent-500 flex items-center justify-center mx-auto">
                                        <Search className="h-6 w-6" />
                                    </div>
                                    <h3 className="text-lg font-bold text-gray-900 dark:text-white">No matching screenplays</h3>
                                    <p className="text-sm text-gray-500">
                                        No scripts matched &ldquo;<span className="font-semibold text-gray-800 dark:text-gray-200">{searchQuery}</span>&rdquo;.
                                    </p>
                                    <Button
                                        variant="secondary"
                                        size="sm"
                                        onClick={() => setSearchQuery('')}
                                        className="mt-2"
                                    >
                                        Clear Search
                                    </Button>
                                </div>
                            ) : (
                                <div className="max-w-md mx-auto space-y-4">
                                    <div className="h-14 w-14 rounded-2xl bg-accent-500/10 border border-accent-500/20 text-accent-500 flex items-center justify-center mx-auto">
                                        <Clapperboard className="h-7 w-7" />
                                    </div>
                                    <div className="space-y-1.5">
                                        <h3 className="text-lg font-bold text-gray-900 dark:text-white">Your studio awaits</h3>
                                        <p className="text-sm text-gray-500 dark:text-gray-400">
                                            Create a blank screenplay or import an existing PDF to begin writing.
                                        </p>
                                    </div>
                                    <div className="flex flex-col sm:flex-row justify-center gap-2.5 pt-2">
                                        <Button
                                            onClick={handleCreateScript}
                                            variant="primary"
                                            size="default"
                                            className="shadow-md shadow-accent-500/20"
                                        >
                                            <Plus className="h-4 w-4 mr-2" />
                                            Create First Script
                                        </Button>
                                        <Button
                                            onClick={handleImportClick}
                                            variant="secondary"
                                            size="default"
                                        >
                                            <FileUp className="h-4 w-4 mr-2" />
                                            Import PDF
                                        </Button>
                                    </div>
                                </div>
                            )}
                        </div>
                    ) : viewMode === 'list' ? (
                        <div className="space-y-2.5">
                            {filteredScripts.map((script) => (
                                <ScriptCard
                                    key={script.id}
                                    script={script}
                                    viewMode="list"
                                    onRename={handleRename}
                                    onDelete={(targetId) => {
                                        const found = scripts.find(s => s.id === targetId);
                                        if (found) setPendingDeleteScript(found);
                                    }}
                                />
                            ))}
                        </div>
                    ) : (
                        <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-5">
                            {/* Desktop "Create New" Poster Card (hidden on mobile where CTA sits right above) */}
                            {!searchQuery && (
                                <button
                                    type="button"
                                    onClick={handleCreateScript}
                                    className="hidden sm:flex group cursor-pointer rounded-2xl border-2 border-dashed border-gray-300 dark:border-gray-800 bg-white/60 dark:bg-bg-secondary/25 hover:bg-white dark:hover:bg-bg-secondary/60 hover:border-accent-500/60 transition-all duration-300 min-h-[280px] flex-col items-center justify-center text-center p-6"
                                >
                                    <div className="h-14 w-14 rounded-2xl bg-gray-100 dark:bg-bg-tertiary flex items-center justify-center mb-4 group-hover:scale-110 group-hover:bg-accent-500/15 transition-all duration-300">
                                        <Plus className="h-7 w-7 text-gray-500 group-hover:text-accent-500 transition-colors" />
                                    </div>
                                    <h3 className="font-bold text-gray-900 dark:text-gray-200 text-base group-hover:text-accent-600 dark:group-hover:text-white transition-colors">
                                        New Screenplay
                                    </h3>
                                    <p className="text-xs text-gray-500 mt-1.5 max-w-[170px]">
                                        Start a fresh page in Cinemar Studio
                                    </p>
                                </button>
                            )}

                            {filteredScripts.map((script) => (
                                <ScriptCard
                                    key={script.id}
                                    script={script}
                                    viewMode="grid"
                                    onRename={handleRename}
                                    onDelete={(targetId) => {
                                        const found = scripts.find(s => s.id === targetId);
                                        if (found) setPendingDeleteScript(found);
                                    }}
                                />
                            ))}
                        </div>
                    )}
                </div>
            </div>

            <ConfirmDialog
                isOpen={pendingDeleteScript !== null}
                title={`Delete "${pendingDeleteScript?.title}"?`}
                description="This screenplay and all of its draft versions will be permanently deleted. This action cannot be undone."
                confirmLabel="Delete Screenplay"
                onCancel={() => setPendingDeleteScript(null)}
                onConfirm={handleConfirmDelete}
            />
        </DashboardLayout>
    );
}
