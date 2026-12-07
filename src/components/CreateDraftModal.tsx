import { useState, useEffect } from 'react';
import { X, Copy, CheckSquare, Square, Sparkles, Layers, Check } from 'lucide-react';
import { Button } from './ui/Button';
import { Input } from './ui/Input';
import type { ScriptSceneInfo } from '../hooks/useEditor';

interface CreateDraftModalProps {
    isOpen: boolean;
    onClose: () => void;
    availableScenes: ScriptSceneInfo[];
    currentDraftName: string;
    draftsCount: number;
    onCreateDraft: (options: {
        name: string;
        copyMode: 'all' | 'scenes' | 'blank';
        selectedSceneIds?: string[];
    }) => void;
}

export default function CreateDraftModal(props: CreateDraftModalProps) {
    if (!props.isOpen) return null;
    return <CreateDraftModalContent {...props} />;
}

function CreateDraftModalContent({
    onClose,
    availableScenes,
    currentDraftName,
    draftsCount,
    onCreateDraft
}: CreateDraftModalProps) {
    const [name, setName] = useState(`Draft ${draftsCount + 1}`);
    const [copyMode, setCopyMode] = useState<'all' | 'scenes' | 'blank'>('all');
    const [selectedSceneIds, setSelectedSceneIds] = useState<string[]>(() =>
        availableScenes.map(s => s.id)
    );

    // Close on Escape
    useEffect(() => {
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [onClose]);

    const handleSelectAllScenes = () => {
        setSelectedSceneIds(availableScenes.map(s => s.id));
    };

    const handleDeselectAllScenes = () => {
        setSelectedSceneIds([]);
    };

    const toggleScene = (sceneId: string) => {
        setSelectedSceneIds(prev =>
            prev.includes(sceneId) ? prev.filter(id => id !== sceneId) : [...prev, sceneId]
        );
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onCreateDraft({
            name: name.trim() || `Draft ${draftsCount + 1}`,
            copyMode,
            selectedSceneIds: copyMode === 'scenes' ? selectedSceneIds : undefined
        });
        onClose();
    };

    return (
        <div
            className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center sm:p-4 bg-black/70 backdrop-blur-xs animate-fade-in"
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-draft-title"
            onClick={onClose}
        >
            <div
                onClick={(e) => e.stopPropagation()}
                className="relative w-full sm:max-w-xl bg-white dark:bg-bg-secondary border-t sm:border border-gray-200 dark:border-gray-800 rounded-t-3xl sm:rounded-2xl shadow-2xl overflow-hidden animate-sheet-up sm:animate-slide-up flex flex-col max-h-[92dvh] pb-safe"
            >
                {/* Mobile Drag Pill */}
                <div className="flex justify-center pt-3 pb-1 sm:hidden shrink-0">
                    <div className="w-10 h-1 rounded-full bg-gray-300 dark:bg-gray-700" />
                </div>

                {/* Sticky Header */}
                <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-gray-200 dark:border-gray-800/80 bg-gray-50/60 dark:bg-bg-tertiary/30 shrink-0">
                    <div className="flex items-center gap-3">
                        <div className="h-9 w-9 rounded-xl bg-accent-500/10 text-accent-500 flex items-center justify-center border border-accent-500/20 shrink-0">
                            <Layers className="h-5 w-5" />
                        </div>
                        <div>
                            <h2 id="create-draft-title" className="text-base sm:text-lg font-bold text-gray-900 dark:text-white">
                                Create New Draft
                            </h2>
                            <p className="text-xs text-gray-500">Fork, revise, or start a fresh version.</p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="h-9 w-9 rounded-xl flex items-center justify-center text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors cursor-pointer"
                        aria-label="Close modal"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                {/* Form Container */}
                <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
                    <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 space-y-5">
                        {/* Draft Name */}
                        <Input
                            id="draft-name"
                            label="Draft Name"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="e.g. Draft 2 — Polish / Director's Cut"
                            required
                            autoFocus
                            variant="glass"
                        />

                        {/* Copy Strategy Selection */}
                        <div className="space-y-2.5">
                            <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                                Content Source
                            </label>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                                {[
                                    {
                                        mode: 'all' as const,
                                        icon: Copy,
                                        title: 'Copy All',
                                        desc: `Full clone of ${currentDraftName}`,
                                    },
                                    {
                                        mode: 'scenes' as const,
                                        icon: CheckSquare,
                                        title: 'Pick Scenes',
                                        desc: 'Import selected scenes only',
                                    },
                                    {
                                        mode: 'blank' as const,
                                        icon: Sparkles,
                                        title: 'Blank Draft',
                                        desc: 'Start fresh from page one',
                                    },
                                ].map((opt) => {
                                    const selected = copyMode === opt.mode;
                                    return (
                                        <button
                                            key={opt.mode}
                                            type="button"
                                            onClick={() => setCopyMode(opt.mode)}
                                            className={`cursor-pointer rounded-2xl p-3.5 sm:p-4 border transition-all flex sm:flex-col items-center sm:items-start gap-3 sm:gap-0 text-left active:scale-[0.99] ${selected
                                                ? 'bg-accent-500/10 border-accent-500 text-accent-600 dark:text-accent-300 shadow-xs ring-1 ring-accent-500/20'
                                                : 'border-gray-200 dark:border-gray-800 hover:border-gray-300 dark:hover:border-gray-700 bg-gray-50/50 dark:bg-bg-tertiary/20'
                                                }`}
                                        >
                                            <div className="flex items-center justify-between sm:w-full sm:mb-2 shrink-0">
                                                <div className={`h-9 w-9 sm:h-auto sm:w-auto rounded-xl sm:rounded-none flex items-center justify-center ${selected ? 'bg-accent-500/15 sm:bg-transparent text-accent-500' : 'bg-gray-200/60 dark:bg-gray-800 sm:bg-transparent text-gray-500'}`}>
                                                    <opt.icon className="h-4 w-4" />
                                                </div>
                                                {selected && <Check className="h-4 w-4 text-accent-500 hidden sm:block" />}
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <span className="font-bold text-sm text-gray-900 dark:text-white block">
                                                    {opt.title}
                                                </span>
                                                <span className="text-xs text-gray-500 mt-0.5 block truncate sm:whitespace-normal">
                                                    {opt.desc}
                                                </span>
                                            </div>
                                            {selected && <Check className="h-4 w-4 text-accent-500 sm:hidden shrink-0" />}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Scene Selection List */}
                        {copyMode === 'scenes' && (
                            <div className="space-y-2.5 pt-3 border-t border-gray-200 dark:border-gray-800/70">
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                                        Scenes ({selectedSceneIds.length}/{availableScenes.length})
                                    </span>
                                    <div className="flex gap-2.5 text-xs">
                                        <button
                                            type="button"
                                            onClick={handleSelectAllScenes}
                                            className="text-accent-500 hover:text-accent-400 font-semibold transition-colors cursor-pointer"
                                        >
                                            Select All
                                        </button>
                                        <span className="text-gray-300 dark:text-gray-700">|</span>
                                        <button
                                            type="button"
                                            onClick={handleDeselectAllScenes}
                                            className="text-gray-500 hover:text-gray-400 font-medium transition-colors cursor-pointer"
                                        >
                                            Clear
                                        </button>
                                    </div>
                                </div>

                                {availableScenes.length === 0 ? (
                                    <div className="p-4 text-center text-xs text-gray-500 bg-gray-50 dark:bg-bg-tertiary/30 rounded-xl border border-gray-200 dark:border-gray-800">
                                        No scene headings found in the current draft.
                                    </div>
                                ) : (
                                    <div className="max-h-52 overflow-y-auto space-y-1.5 p-2 border border-gray-200 dark:border-gray-800 rounded-2xl bg-gray-50/50 dark:bg-bg-primary/40">
                                        {availableScenes.map(scene => {
                                            const isSelected = selectedSceneIds.includes(scene.id);
                                            return (
                                                <button
                                                    key={scene.id}
                                                    type="button"
                                                    onClick={() => toggleScene(scene.id)}
                                                    className={`w-full flex items-start gap-3 p-2.5 rounded-xl cursor-pointer transition-colors text-left ${isSelected
                                                        ? 'bg-white dark:bg-bg-secondary border border-accent-500/35 shadow-xs'
                                                        : 'hover:bg-gray-100 dark:hover:bg-bg-tertiary/50 border border-transparent'
                                                        }`}
                                                >
                                                    <span className="mt-0.5 text-accent-500 shrink-0">
                                                        {isSelected ? <CheckSquare className="h-4 w-4" /> : <Square className="h-4 w-4 text-gray-400" />}
                                                    </span>
                                                    <div className="min-w-0 flex-1">
                                                        <div className="flex items-center gap-2">
                                                            <span className="text-[10px] font-mono text-gray-400 font-bold shrink-0">
                                                                SC {scene.sceneNumber}
                                                            </span>
                                                            <p className="text-xs font-semibold text-gray-900 dark:text-gray-200 truncate font-mono uppercase">
                                                                {scene.heading}
                                                            </p>
                                                        </div>
                                                        {scene.preview && (
                                                            <p className="text-[11px] text-gray-500 truncate mt-0.5">
                                                                {scene.preview}
                                                            </p>
                                                        )}
                                                    </div>
                                                </button>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Sticky Footer Actions */}
                    <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5 px-5 sm:px-6 py-4 border-t border-gray-200 dark:border-gray-800/80 bg-white dark:bg-bg-secondary shrink-0">
                        <Button
                            type="button"
                            variant="secondary"
                            onClick={onClose}
                            className="w-full sm:w-auto"
                        >
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            variant="primary"
                            disabled={!name.trim() || (copyMode === 'scenes' && selectedSceneIds.length === 0)}
                            className="w-full sm:w-auto"
                        >
                            Create Draft
                        </Button>
                    </div>
                </form>
            </div>
        </div>
    );
}
