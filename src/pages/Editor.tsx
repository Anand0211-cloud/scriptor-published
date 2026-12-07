import { useParams, Link } from 'react-router-dom';
import { useEditor, TYPE_MAP } from '../hooks/useEditor';
import type { BlockType, ScriptBlock } from '../hooks/useEditor';
import Block from '../components/Block';
import ScriptNavigator from '../components/ScriptNavigator';
import DraftsPanel from '../components/DraftsPanel';
import CreateDraftModal from '../components/CreateDraftModal';
import { useTheme } from '../components/ThemeProvider';
import { useToast } from '../components/ui/Toast';
import { formatRelativeTime, sanitizeFilename } from '../lib/utils';
import {
    Download,
    Save,
    ArrowLeft,
    Loader2,
    PanelLeftClose,
    PanelLeft,
    Layers,
    Mic,
    AlertCircle,
    X,
    Undo2,
    Redo2,
    Moon,
    Sun,
    Maximize2,
    Minimize2,
    MoreVertical,
    FileText,
    FileCode2,
    Sparkles,
    ChevronDown,
    Plus,
    BarChart3,
    Check,
    Keyboard,
    BookOpen,
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import { useRef, useCallback, useState, useMemo, useEffect } from 'react';
import clsx from 'clsx';
import { useSpeechToText } from '../hooks/useSpeechToText';
import { formatSpeechForBlock } from '../lib/speechFormatter';

const ALL_TYPES: BlockType[] = ['scene', 'action', 'character', 'dialogue', 'parenthetical', 'transition', 'shot'];

const SHORT_LABELS: Record<BlockType, string> = {
    scene: 'SCN',
    action: 'ACT',
    character: 'CHAR',
    dialogue: 'DIAG',
    parenthetical: 'PAR',
    transition: 'TRN',
    shot: 'SHOT',
};

const DOT_COLORS: Record<BlockType, string> = {
    scene: 'bg-amber-500',
    action: 'bg-slate-500',
    character: 'bg-violet-500',
    dialogue: 'bg-emerald-500',
    parenthetical: 'bg-cyan-500',
    transition: 'bg-rose-500',
    shot: 'bg-orange-500',
};

function generateFountainText(title: string, blocks: ScriptBlock[]): string {
    const lines: string[] = [
        `Title: ${title || 'Untitled Screenplay'}`,
        `Credit: Written by`,
        `Draft date: ${new Date().toLocaleDateString()}`,
        '',
        '===',
        '',
    ];

    blocks.forEach((b, idx) => {
        const text = b.content.trim();
        if (!text) return;
        const prev = idx > 0 ? blocks[idx - 1] : null;

        switch (b.type) {
            case 'scene': {
                const upper = text.toUpperCase();
                const needsDot = !/^(INT|EXT|EST|INT\.\/EXT|I\/E)[.\s]/i.test(upper);
                lines.push('', needsDot ? `.${upper}` : upper, '');
                break;
            }
            case 'action':
                lines.push(text, '');
                break;
            case 'shot':
                lines.push('', text.toUpperCase(), '');
                break;
            case 'character':
                lines.push('', text.toUpperCase());
                break;
            case 'parenthetical': {
                const clean = text.replace(/[()]/g, '').trim();
                lines.push(`(${clean})`);
                break;
            }
            case 'dialogue':
                lines.push(text);
                if (blocks[idx + 1]?.type !== 'parenthetical' && blocks[idx + 1]?.type !== 'dialogue') {
                    lines.push('');
                }
                break;
            case 'transition': {
                const upper = text.toUpperCase();
                const needsArrow = !upper.endsWith('TO:');
                if (prev) lines.push('');
                lines.push(needsArrow ? `> ${upper}` : upper, '');
                break;
            }
        }
    });

    return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n';
}

export default function Editor() {
    const { id } = useParams();
    const {
        blocks,
        title,
        setTitle,
        loading,
        saving,
        lastSavedAt,
        saveError,
        drafts,
        activeDraftId,
        activeDraft,
        availableScenes,
        scriptStats,
        canUndo,
        canRedo,
        undo,
        redo,
        saveScript,
        switchDraft,
        createDraft,
        renameDraft,
        duplicateDraft,
        deleteDraft,
        updateBlock,
        addBlock,
        changeType,
        handleEnter,
        handleBackspaceAtStart,
        handleTab,
        focusedId,
        setFocusedId,
        autofocusTarget,
        setAutofocusTarget,
    } = useEditor(id);

    const { paperTheme, setPaperTheme, typewriterScroll, setTypewriterScroll } = useTheme();
    const { toast } = useToast();

    const editorRef = useRef<HTMLDivElement>(null);
    const canvasRef = useRef<HTMLDivElement>(null);
    const activePillRef = useRef<HTMLButtonElement>(null);
    const exportMenuRef = useRef<HTMLDivElement>(null);
    const mobileMenuRef = useRef<HTMLDivElement>(null);

    const [showNavigator, setShowNavigator] = useState(() =>
        typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
    );
    const [showDraftsPanel, setShowDraftsPanel] = useState(false);
    const [showCreateDraftModal, setShowCreateDraftModal] = useState(false);
    const [showMobileSheet, setShowMobileSheet] = useState(false);
    const [showExportMenu, setShowExportMenu] = useState(false);
    const [focusMode, setFocusMode] = useState(false);
    const [visualViewportOffset, setVisualViewportOffset] = useState(0);

    // Track blocks and focus for speech callbacks and dictation indicator
    const blocksRef = useRef(blocks);
    const focusedIdRef = useRef(focusedId);
    const lastFocusedIdRef = useRef<string | null>(null);
    const [lastFocusedBlockId, setLastFocusedBlockId] = useState<string | null>(null);

    useEffect(() => {
        blocksRef.current = blocks;
    }, [blocks]);

    useEffect(() => {
        focusedIdRef.current = focusedId;
        if (focusedId) {
            lastFocusedIdRef.current = focusedId;
        }
    }, [focusedId]);

    const handleBlockFocusActive = useCallback((blockId: string) => {
        setFocusedId(blockId);
        setLastFocusedBlockId(blockId);
        lastFocusedIdRef.current = blockId;
    }, [setFocusedId]);

    // Active block object (for status indicators and toolbar)
    const focusedBlock = useMemo(() => {
        if (!focusedId) return null;
        return blocks.find(b => b.id === focusedId) || null;
    }, [blocks, focusedId]);

    const focusedBlockId = focusedBlock?.id ?? null;
    const focusedBlockType = focusedBlock?.type ?? null;

    // Auto-scroll active element type pill into view on mobile keyboard toolbar
    useEffect(() => {
        if (focusedBlockId && focusedBlockType && activePillRef.current) {
            activePillRef.current.scrollIntoView({
                behavior: 'smooth',
                inline: 'center',
                block: 'nearest',
            });
        }
    }, [focusedBlockId, focusedBlockType]);

    // Close desktop export dropdown on outside click
    useEffect(() => {
        if (!showExportMenu) return;
        const onClickOutside = (e: MouseEvent) => {
            if (exportMenuRef.current && !exportMenuRef.current.contains(e.target as Node)) {
                setShowExportMenu(false);
            }
        };
        document.addEventListener('mousedown', onClickOutside);
        return () => document.removeEventListener('mousedown', onClickOutside);
    }, [showExportMenu]);

    // Handle finalized speech text with screenplay element formatting
    const handleSpeechFinalResult = useCallback((phrase: string) => {
        const targetId = focusedIdRef.current || lastFocusedIdRef.current || blocksRef.current[blocksRef.current.length - 1]?.id;
        if (!targetId) return;

        const currentBlock = blocksRef.current.find(b => b.id === targetId);
        if (!currentBlock) return;

        const updatedContent = formatSpeechForBlock(phrase, currentBlock.content, currentBlock.type);
        updateBlock(targetId, updatedContent);

        requestAnimationFrame(() => {
            const el = document.querySelector(`[data-block-id="${targetId}"] [contenteditable="true"]`) as HTMLElement | null;
            if (el && document.activeElement !== el) {
                el.focus({ preventScroll: true });
            }
        });
    }, [updateBlock]);

    const {
        isListening,
        isSupported,
        interimTranscript,
        audioLevel,
        error: speechError,
        startListening,
        stopListening,
        clearError: clearSpeechError,
    } = useSpeechToText({
        onFinalResult: handleSpeechFinalResult,
    });

    const handleToggleDictation = useCallback(() => {
        if (!isSupported) {
            toast('Voice dictation unavailable', {
                variant: 'warning',
                description: 'Please use Chrome, Edge, or Safari for live speech-to-text.',
            });
            return;
        }

        if (isListening) {
            stopListening();
        } else {
            const targetId = focusedId || lastFocusedIdRef.current || blocksRef.current[blocksRef.current.length - 1]?.id;
            if (targetId) {
                lastFocusedIdRef.current = targetId;
                setFocusedId(targetId);
                requestAnimationFrame(() => {
                    const el = document.querySelector(`[data-block-id="${targetId}"] [contenteditable="true"]`) as HTMLElement | null;
                    el?.focus({ preventScroll: true });
                });
            }
            startListening();
        }
    }, [isSupported, isListening, focusedId, setFocusedId, startListening, stopListening, toast]);

    const handleManualSave = useCallback(async () => {
        const ok = await saveScript();
        if (ok) {
            toast('Screenplay saved to cloud', { variant: 'success', duration: 2200 });
        } else {
            toast('Save failed — check your connection', { variant: 'error' });
        }
    }, [saveScript, toast]);

    const toggleFocusMode = useCallback(() => {
        setFocusMode(prev => {
            const next = !prev;
            if (next) {
                setShowNavigator(false);
                setShowDraftsPanel(false);
                setShowMobileSheet(false);
            }
            return next;
        });
    }, []);

    // Global pro keyboard shortcuts (Cmd/Ctrl+S, Cmd/Ctrl+Z, Cmd/Ctrl+Shift+Z, Cmd/Ctrl+Shift+F, Alt+M, Esc)
    useEffect(() => {
        const handleKeyDown = (e: globalThis.KeyboardEvent) => {
            const targetTag = (document.activeElement as HTMLElement | null)?.tagName;
            const isRegularInput = targetTag === 'INPUT' || targetTag === 'TEXTAREA';

            if (e.altKey && (e.key === 'm' || e.key === 'M' || e.code === 'KeyM')) {
                e.preventDefault();
                handleToggleDictation();
                return;
            }

            if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
                e.preventDefault();
                handleManualSave();
                return;
            }

            if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 'f') {
                e.preventDefault();
                toggleFocusMode();
                return;
            }

            if (!isRegularInput && (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
                e.preventDefault();
                if (e.shiftKey) {
                    redo();
                } else {
                    undo();
                }
                return;
            }

            if (!isRegularInput && (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'y') {
                e.preventDefault();
                redo();
                return;
            }

            if (e.key === 'Escape') {
                if (showMobileSheet) {
                    setShowMobileSheet(false);
                } else if (focusMode) {
                    setFocusMode(false);
                }
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [handleToggleDictation, handleManualSave, toggleFocusMode, undo, redo, showMobileSheet, focusMode]);

    // Active block being dictated into
    const activeDictationBlock = useMemo(() => {
        const targetId = focusedId || lastFocusedBlockId;
        return blocks.find(b => b.id === targetId) || blocks[0];
    }, [blocks, focusedId, lastFocusedBlockId]);

    // Track visual viewport on mobile (accurately accounts for iOS vv.offsetTop + virtual keyboard height)
    useEffect(() => {
        if (typeof window === 'undefined' || !window.visualViewport) return;

        const handleViewportChange = () => {
            const vv = window.visualViewport;
            if (!vv) return;
            const offset = window.innerHeight - vv.height - vv.offsetTop;
            setVisualViewportOffset(Math.max(0, Math.round(offset)));
        };

        window.visualViewport.addEventListener('resize', handleViewportChange);
        window.visualViewport.addEventListener('scroll', handleViewportChange);
        handleViewportChange();

        return () => {
            window.visualViewport?.removeEventListener('resize', handleViewportChange);
            window.visualViewport?.removeEventListener('scroll', handleViewportChange);
        };
    }, []);

    // Lock body overflow on mobile to keep keyboard & visualViewport alignment rock-solid
    useEffect(() => {
        if (typeof window === 'undefined' || window.innerWidth >= 768) return;

        const originalHtmlOverflow = document.documentElement.style.overflow;
        const originalHtmlHeight = document.documentElement.style.height;
        const originalBodyOverflow = document.body.style.overflow;
        const originalBodyHeight = document.body.style.height;

        document.documentElement.style.overflow = 'hidden';
        document.documentElement.style.height = '100%';
        document.body.style.overflow = 'hidden';
        document.body.style.height = '100%';

        return () => {
            document.documentElement.style.overflow = originalHtmlOverflow;
            document.documentElement.style.height = originalHtmlHeight;
            document.body.style.overflow = originalBodyOverflow;
            document.body.style.height = originalBodyHeight;
        };
    }, []);

    const handleFocused = useCallback(() => {
        setAutofocusTarget(null);
    }, [setAutofocusTarget]);

    // Prevent horizontal scroll drift inside the editor canvas (without cancelling smooth vertical scroll)
    useEffect(() => {
        const container = canvasRef.current;
        if (!container) return;
        const handleScroll = () => {
            if (Math.abs(container.scrollLeft) > 1) {
                container.scrollLeft = 0;
            }
        };
        container.addEventListener('scroll', handleScroll, { passive: true });
        return () => container.removeEventListener('scroll', handleScroll);
    }, [loading]);

    // Extract unique character names for autocomplete
    const characterNames = useMemo(() => {
        const names = new Set<string>();
        blocks.forEach(b => {
            if (b.type === 'character' && b.content.trim()) {
                names.add(b.content.trim().toUpperCase());
            }
        });
        return Array.from(names).sort();
    }, [blocks]);

    // Smooth scroll to a specific block from ScriptNavigator
    const scrollToBlock = useCallback((blockId: string) => {
        const targetIdStr = String(blockId);
        const searchRoot: ParentNode = editorRef.current || document;
        const candidates = searchRoot.querySelectorAll('[data-block-id]');
        let el: HTMLElement | null = null;
        for (const node of candidates) {
            if (node instanceof HTMLElement && node.getAttribute('data-block-id') === targetIdStr) {
                el = node;
                break;
            }
        }
        if (!el) return;

        // Locate the actual scrollable vertical container (prefer canvasRef, else walk up DOM)
        let container: HTMLElement | null = canvasRef.current;
        if (!container || container.scrollHeight <= container.clientHeight + 1) {
            let parent = el.parentElement;
            container = null;
            while (parent) {
                const style = window.getComputedStyle(parent);
                const scrollableY =
                    (style.overflowY === 'auto' || style.overflowY === 'scroll') &&
                    parent.scrollHeight > parent.clientHeight + 1;
                if (scrollableY) {
                    container = parent;
                    break;
                }
                parent = parent.parentElement;
            }
        }

        if (container) {
            const elementRect = el.getBoundingClientRect();
            const containerRect = container.getBoundingClientRect();
            const elementTopInContainer = elementRect.top - containerRect.top + container.scrollTop;
            const targetScrollTop = Math.max(0, Math.round(elementTopInContainer - containerRect.height * 0.25));
            // Pass left: 0 in the same scrollTo call — never set scrollLeft separately or browsers abort smooth scroll
            container.scrollTo({ top: targetScrollTop, left: 0, behavior: 'smooth' });
        } else {
            el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
        }

        el.classList.remove('scroll-highlight');
        void el.offsetWidth;
        el.classList.add('scroll-highlight');
        window.setTimeout(() => el?.classList.remove('scroll-highlight'), 1600);
    }, []);

    // Quick-write trigger from mobile bottom dock
    const handleQuickWrite = () => {
        const lastBlock = blocks[blocks.length - 1];
        if (!lastBlock) return;
        if (lastBlock.content.trim()) {
            addBlock(lastBlock.id, lastBlock.type === 'character' ? 'dialogue' : 'action');
        } else {
            setFocusedId(lastBlock.id);
            setAutofocusTarget({ id: lastBlock.id, offset: 'end' });
        }
    };

    const handleDismissKeyboard = () => {
        (document.activeElement as HTMLElement | null)?.blur();
        setFocusedId(null);
    };

    // WGA Hollywood-standard PDF export (US Letter, Courier 12pt, 1.5in left margin, top-right pagination)
    const handleDownloadPDF = () => {
        const doc = new jsPDF({
            unit: 'in',
            format: 'letter',
        });

        const lineHeight = 0.167; // 6 lines per inch (industry standard 12pt Courier)
        const topMargin = 1.0;
        const bottomLimit = 10.0;
        let pageNumber = 1;
        let y = topMargin;

        const addNewPage = () => {
            doc.addPage();
            pageNumber++;
            doc.setFont('Courier', 'normal');
            doc.setFontSize(12);
            doc.text(`${pageNumber}.`, 7.5, 0.5, { align: 'right' });
            y = topMargin;
        };

        const ensureSpace = (neededHeight: number) => {
            if (y + neededHeight > bottomLimit) {
                addNewPage();
            }
        };

        doc.setFont('Courier', 'normal');
        doc.setFontSize(12);

        blocks.forEach((block, index) => {
            const rawText = block.content.trim();
            if (!rawText) return;

            let x = 1.5;
            let maxWidth = 6.0;
            let text = rawText;
            let align: 'left' | 'right' = 'left';

            if (block.type === 'scene' || block.type === 'shot') {
                doc.setFont('Courier', 'bold');
                text = text.toUpperCase();
                if (index > 0) y += lineHeight * 1.5;
                ensureSpace(lineHeight * 3);
            } else {
                doc.setFont('Courier', 'normal');
            }

            if (block.type === 'character') {
                x = 3.7;
                maxWidth = 3.3;
                text = text.toUpperCase();
                if (index > 0) y += lineHeight;
                ensureSpace(lineHeight * 3);
            } else if (block.type === 'dialogue') {
                x = 2.5;
                maxWidth = 3.5;
            } else if (block.type === 'parenthetical') {
                x = 3.1;
                maxWidth = 2.4;
                text = text.toLowerCase();
            } else if (block.type === 'transition') {
                x = 7.5;
                maxWidth = 2.5;
                text = text.toUpperCase();
                align = 'right';
                if (index > 0) y += lineHeight;
                ensureSpace(lineHeight * 2);
            }

            const wrappedLines: string[] = doc.splitTextToSize(text, maxWidth);

            wrappedLines.forEach((line: string) => {
                ensureSpace(lineHeight);
                doc.text(line, x, y, align === 'right' ? { align: 'right' } : undefined);
                y += lineHeight;
            });

            if (block.type === 'scene' || block.type === 'action' || block.type === 'shot' || block.type === 'transition') {
                y += lineHeight;
            } else if (block.type === 'dialogue') {
                const nextType = blocks[index + 1]?.type;
                if (nextType !== 'parenthetical' && nextType !== 'dialogue') {
                    y += lineHeight;
                }
            }
        });

        const filename = `${sanitizeFilename(title, `script-${id || 'export'}`)}.pdf`;
        doc.save(filename);
        setShowExportMenu(false);
        setShowMobileSheet(false);
        toast(`Exported ${filename}`, { variant: 'success' });
    };

    // Industry-standard Fountain (.fountain) export
    const handleDownloadFountain = () => {
        const content = generateFountainText(title, blocks);
        const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        const filename = `${sanitizeFilename(title, `script-${id || 'export'}`)}.fountain`;
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        setShowExportMenu(false);
        setShowMobileSheet(false);
        toast(`Exported ${filename}`, { variant: 'success' });
    };

    if (loading) {
        return (
            <div className="h-[100dvh] bg-gray-100 dark:bg-bg-primary flex flex-col font-sans items-center justify-center gap-3 px-6">
                <div className="h-12 w-12 rounded-2xl bg-accent-500/10 border border-accent-500/20 flex items-center justify-center">
                    <Loader2 className="h-6 w-6 animate-spin text-accent-500" />
                </div>
                <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Loading screenplay...</p>
            </div>
        );
    }

    return (
        <div className="h-[100dvh] bg-gray-100 dark:bg-bg-primary flex flex-col font-sans transition-colors duration-300 overflow-hidden">
            {/* Focus Mode Floating Exit Pill */}
            {focusMode && (
                <div className="fixed top-3 right-3 sm:top-4 sm:right-5 z-50 flex items-center gap-2 pt-safe">
                    <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/85 dark:bg-gray-900/85 backdrop-blur-md border border-gray-200 dark:border-gray-800 text-[11px] font-medium text-gray-500 dark:text-gray-400 shadow-lg">
                        {saving ? (
                            <>
                                <Loader2 className="h-3 w-3 animate-spin text-amber-500" />
                                Saving…
                            </>
                        ) : (
                            <>
                                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                                Saved
                            </>
                        )}
                    </span>
                    <button
                        type="button"
                        onClick={() => setFocusMode(false)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-gray-900/90 dark:bg-white/95 text-white dark:text-gray-900 text-xs font-semibold shadow-xl hover:opacity-90 active:scale-95 transition-all cursor-pointer"
                    >
                        <Minimize2 className="h-3.5 w-3.5" />
                        Exit Focus
                    </button>
                </div>
            )}

            {/* Top Studio Toolbar (hidden in Focus Mode) */}
            {!focusMode && (
                <header className="bg-white/95 dark:bg-gray-900/95 backdrop-blur-xl border-b border-gray-200 dark:border-gray-800/90 min-h-[56px] md:h-16 flex items-center justify-between px-2.5 sm:px-4 md:px-5 pt-safe z-20 w-full shadow-xs shrink-0">
                    {/* Left: Back, Navigator (desktop), Editable Title & Sync Status */}
                    <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0 flex-1 mr-2">
                        <Link
                            to="/"
                            className="h-10 w-10 flex items-center justify-center rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors shrink-0"
                            title="Back to Studio"
                            aria-label="Back to Studio"
                        >
                            <ArrowLeft className="h-5 w-5" />
                        </Link>

                        {/* Desktop Navigator toggle */}
                        <button
                            type="button"
                            onClick={() => setShowNavigator(prev => !prev)}
                            className={clsx(
                                'hidden md:flex h-9 w-9 items-center justify-center rounded-xl transition-colors shrink-0 cursor-pointer',
                                showNavigator
                                    ? 'bg-accent-500/10 text-accent-600 dark:text-accent-400'
                                    : 'hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-500 dark:text-gray-400'
                            )}
                            title={showNavigator ? 'Hide Navigator' : 'Show Navigator'}
                            aria-label={showNavigator ? 'Hide Navigator' : 'Show Navigator'}
                        >
                            {showNavigator ? <PanelLeftClose className="h-4.5 w-4.5" /> : <PanelLeft className="h-4.5 w-4.5" />}
                        </button>

                        <div className="h-6 w-px bg-gray-200 dark:bg-gray-800 hidden md:block shrink-0" />

                        <div className="flex flex-col min-w-0 flex-1 max-w-[220px] sm:max-w-[280px] md:max-w-[320px]">
                            <input
                                type="text"
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                className="bg-transparent border-none outline-none text-base sm:text-sm font-bold text-gray-900 dark:text-gray-100 tracking-tight focus:ring-0 px-1 -ml-1 py-0.5 w-full hover:bg-gray-100/70 dark:hover:bg-gray-800/70 focus:bg-gray-100/80 dark:focus:bg-gray-800/80 rounded-md transition-colors truncate"
                                placeholder="Untitled Screenplay"
                                aria-label="Screenplay title"
                            />
                            <div className="flex items-center gap-1.5 text-[11px] leading-none mt-0.5 min-w-0">
                                {saving ? (
                                    <span className="text-amber-600 dark:text-amber-400 font-medium flex items-center gap-1 shrink-0">
                                        <Loader2 className="h-2.5 w-2.5 animate-spin" />
                                        Saving…
                                    </span>
                                ) : saveError ? (
                                    <button
                                        type="button"
                                        onClick={handleManualSave}
                                        className="text-red-500 font-semibold flex items-center gap-1 hover:underline cursor-pointer shrink-0"
                                    >
                                        <span className="h-1.5 w-1.5 rounded-full bg-red-500" />
                                        Retry save
                                    </button>
                                ) : (
                                    <span className="flex items-center gap-1.5 text-gray-500 dark:text-gray-400 truncate">
                                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 shrink-0" />
                                        <span className="md:hidden truncate font-medium">
                                            {activeDraft?.name || 'Draft 1'} · {scriptStats.estimatedPages}p
                                        </span>
                                        <span className="hidden md:inline truncate">
                                            {lastSavedAt ? `Saved ${formatRelativeTime(lastSavedAt)}` : 'All changes saved'}
                                        </span>
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Right: Desktop Pro Action Bar */}
                    <div className="hidden md:flex items-center gap-1.5 lg:gap-2 shrink-0">
                        {/* Undo / Redo */}
                        <div className="flex items-center bg-gray-100/80 dark:bg-gray-800/80 rounded-xl p-0.5 border border-gray-200/80 dark:border-gray-700/70">
                            <button
                                type="button"
                                onClick={() => undo()}
                                disabled={!canUndo}
                                className="h-8 w-8 flex items-center justify-center rounded-lg text-gray-600 dark:text-gray-300 hover:bg-white dark:hover:bg-gray-700 disabled:opacity-35 disabled:pointer-events-none transition-colors cursor-pointer"
                                title="Undo (Cmd/Ctrl+Z)"
                                aria-label="Undo"
                            >
                                <Undo2 className="h-4 w-4" />
                            </button>
                            <button
                                type="button"
                                onClick={() => redo()}
                                disabled={!canRedo}
                                className="h-8 w-8 flex items-center justify-center rounded-lg text-gray-600 dark:text-gray-300 hover:bg-white dark:hover:bg-gray-700 disabled:opacity-35 disabled:pointer-events-none transition-colors cursor-pointer"
                                title="Redo (Cmd/Ctrl+Shift+Z)"
                                aria-label="Redo"
                            >
                                <Redo2 className="h-4 w-4" />
                            </button>
                        </div>

                        {/* Drafts & Versions Toggle */}
                        <button
                            type="button"
                            onClick={() => setShowDraftsPanel(prev => !prev)}
                            className={clsx(
                                'flex items-center gap-1.5 h-9 px-3 rounded-xl border text-xs font-semibold transition-all cursor-pointer',
                                showDraftsPanel
                                    ? 'bg-accent-500/15 border-accent-500/50 text-accent-600 dark:text-accent-400 shadow-xs'
                                    : 'bg-gray-50 dark:bg-gray-800/80 hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700'
                            )}
                            title="Manage Drafts & Versions"
                        >
                            <Layers className="h-3.5 w-3.5 text-accent-500 shrink-0" />
                            <span className="max-w-[110px] lg:max-w-[140px] truncate">
                                {activeDraft?.name || 'Drafts'}
                            </span>
                            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-accent-500/20 text-accent-600 dark:text-accent-400 font-mono font-bold">
                                {drafts.length}
                            </span>
                        </button>

                        {/* Voice Dictation Toggle */}
                        <button
                            type="button"
                            onClick={handleToggleDictation}
                            className={clsx(
                                'flex items-center gap-1.5 h-9 px-3 rounded-xl border text-xs font-semibold transition-all cursor-pointer select-none',
                                isListening
                                    ? 'bg-red-500/15 border-red-500/60 text-red-600 dark:text-red-400 shadow-sm shadow-red-500/20 ring-2 ring-red-400/40'
                                    : 'bg-gray-50 dark:bg-gray-800/80 hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700'
                            )}
                            title={isListening ? 'Stop Voice Dictation (Alt+M)' : 'Start Voice Dictation (Alt+M)'}
                        >
                            {isListening ? (
                                <>
                                    <span className="relative flex h-2 w-2">
                                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
                                        <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500" />
                                    </span>
                                    <Mic className="h-3.5 w-3.5 text-red-500 animate-pulse shrink-0" />
                                    <span className="font-bold">Listening</span>
                                </>
                            ) : (
                                <>
                                    <Mic className="h-3.5 w-3.5 text-gray-500 dark:text-gray-400 shrink-0" />
                                    <span className="hidden lg:inline">Dictate</span>
                                </>
                            )}
                        </button>

                        {/* Paper Theme Toggle */}
                        <button
                            type="button"
                            onClick={() => setPaperTheme(paperTheme === 'light' ? 'night' : 'light')}
                            className={clsx(
                                'h-9 w-9 flex items-center justify-center rounded-xl border transition-colors cursor-pointer',
                                paperTheme === 'night'
                                    ? 'bg-indigo-500/15 border-indigo-500/40 text-indigo-400'
                                    : 'bg-gray-50 dark:bg-gray-800/80 border-gray-200 dark:border-gray-700 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'
                            )}
                            title={paperTheme === 'night' ? 'Switch to Classic White Paper' : 'Switch to Night Paper'}
                            aria-label="Toggle paper theme"
                        >
                            {paperTheme === 'night' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
                        </button>

                        {/* Focus Mode Toggle */}
                        <button
                            type="button"
                            onClick={toggleFocusMode}
                            className="h-9 w-9 flex items-center justify-center rounded-xl bg-gray-50 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 hover:text-gray-900 dark:hover:text-white transition-colors cursor-pointer"
                            title="Focus Mode (Cmd/Ctrl+Shift+F)"
                            aria-label="Enter Focus Mode"
                        >
                            <Maximize2 className="h-4 w-4" />
                        </button>

                        {/* Cloud Save */}
                        <button
                            type="button"
                            title="Save to Cloud (Cmd/Ctrl+S)"
                            onClick={handleManualSave}
                            disabled={saving}
                            className="h-9 w-9 flex items-center justify-center rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors disabled:opacity-50 cursor-pointer"
                            aria-label="Save screenplay"
                        >
                            <Save className="h-4 w-4" />
                        </button>

                        <div className="h-6 w-px bg-gray-200 dark:bg-gray-800" />

                        {/* Export Dropdown */}
                        <div className="relative" ref={exportMenuRef}>
                            <button
                                type="button"
                                onClick={() => setShowExportMenu(prev => !prev)}
                                className="flex items-center gap-1.5 h-9 px-3.5 bg-gray-900 dark:bg-white hover:bg-gray-800 dark:hover:bg-gray-100 text-white dark:text-gray-900 text-xs font-bold rounded-xl shadow-sm transition-all active:scale-95 cursor-pointer"
                            >
                                <Download className="h-3.5 w-3.5" />
                                <span>Export</span>
                                <ChevronDown className="h-3.5 w-3.5 opacity-70" />
                            </button>

                            {showExportMenu && (
                                <div className="absolute right-0 top-full mt-2 w-56 bg-white dark:bg-bg-secondary border border-gray-200 dark:border-gray-700 rounded-2xl shadow-2xl py-1.5 z-50 animate-fade-in">
                                    <div className="px-3.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-gray-400 border-b border-gray-100 dark:border-gray-800">
                                        Export Screenplay
                                    </div>
                                    <button
                                        type="button"
                                        onClick={handleDownloadPDF}
                                        className="w-full text-left px-3.5 py-2.5 flex items-start gap-3 hover:bg-gray-50 dark:hover:bg-gray-800/80 transition-colors cursor-pointer"
                                    >
                                        <FileText className="h-4 w-4 text-accent-500 mt-0.5 shrink-0" />
                                        <div>
                                            <p className="text-xs font-semibold text-gray-900 dark:text-white">Industry PDF (.pdf)</p>
                                            <p className="text-[11px] text-gray-500">US Letter, WGA margins & pagination</p>
                                        </div>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={handleDownloadFountain}
                                        className="w-full text-left px-3.5 py-2.5 flex items-start gap-3 hover:bg-gray-50 dark:hover:bg-gray-800/80 transition-colors cursor-pointer"
                                    >
                                        <FileCode2 className="h-4 w-4 text-indigo-500 mt-0.5 shrink-0" />
                                        <div>
                                            <p className="text-xs font-semibold text-gray-900 dark:text-white">Fountain (.fountain)</p>
                                            <p className="text-[11px] text-gray-500">Compatible with Final Draft & Beat</p>
                                        </div>
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Right: Mobile Compact Controls (spacious 40px tap targets, zero clutter) */}
                    <div className="flex md:hidden items-center gap-1.5 shrink-0">
                        <button
                            type="button"
                            onClick={handleToggleDictation}
                            className={clsx(
                                'h-10 px-3 rounded-xl border flex items-center gap-1.5 text-xs font-bold transition-all active:scale-95 cursor-pointer',
                                isListening
                                    ? 'bg-red-500 text-white border-red-600 shadow-md shadow-red-500/25'
                                    : 'bg-gray-100/80 dark:bg-gray-800/80 text-gray-700 dark:text-gray-200 border-gray-200 dark:border-gray-700'
                            )}
                            aria-label={isListening ? 'Stop dictation' : 'Start voice dictation'}
                        >
                            {isListening ? (
                                <>
                                    <span className="h-2 w-2 rounded-full bg-white animate-ping" />
                                    <Mic className="h-4 w-4" />
                                </>
                            ) : (
                                <Mic className="h-4 w-4" />
                            )}
                        </button>

                        <button
                            type="button"
                            onClick={() => setShowMobileSheet(true)}
                            className="h-10 w-10 rounded-xl bg-gray-100/80 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 flex items-center justify-center active:scale-95 transition-all cursor-pointer"
                            aria-label="Screenplay tools, stats, and export"
                        >
                            <MoreVertical className="h-5 w-5" />
                        </button>
                    </div>
                </header>
            )}

            {/* Speech-to-Text Error Banner */}
            {speechError && (
                <div className="bg-amber-500/15 border-b border-amber-500/30 px-3 md:px-6 py-2 text-xs text-amber-800 dark:text-amber-300 flex items-center justify-between z-30 shrink-0">
                    <div className="flex items-center gap-2 min-w-0">
                        <AlertCircle className="h-4 w-4 shrink-0 text-amber-500" />
                        <span className="truncate">{speechError}</span>
                    </div>
                    <button
                        type="button"
                        onClick={clearSpeechError}
                        className="p-1.5 hover:bg-amber-500/20 rounded-lg transition-colors cursor-pointer shrink-0"
                        title="Dismiss"
                    >
                        <X className="h-3.5 w-3.5" />
                    </button>
                </div>
            )}

            {/* Main Workspace: Navigator + Screenplay Canvas + Drafts */}
            <div className="flex-1 min-h-0 flex overflow-hidden relative">
                {/* Mobile Navigator Backdrop */}
                {showNavigator && (
                    <div
                        className="fixed inset-0 bg-black/60 z-40 md:hidden backdrop-blur-xs animate-fade-in"
                        onClick={() => setShowNavigator(false)}
                    />
                )}

                {/* Script Navigator Sidebar */}
                {showNavigator && (
                    <ScriptNavigator
                        blocks={blocks}
                        onScrollToBlock={(blockId) => {
                            if (window.innerWidth < 768) {
                                setShowNavigator(false);
                                window.setTimeout(() => scrollToBlock(blockId), 40);
                            } else {
                                scrollToBlock(blockId);
                            }
                        }}
                        onClose={() => setShowNavigator(false)}
                    />
                )}

                {/* Screenplay Writing Canvas */}
                <div
                    ref={canvasRef}
                    className={clsx(
                        'flex-1 min-h-0 h-full overflow-y-auto overflow-x-hidden flex justify-center items-start relative transition-colors duration-300',
                        focusMode ? 'pt-12 md:pt-14 px-2 sm:px-6 pb-16' : 'pt-2.5 sm:pt-4 md:pt-9 px-2 sm:px-4 md:px-6 pb-24 md:pb-12',
                        paperTheme === 'night'
                            ? 'bg-gray-200/70 dark:bg-[#060913]'
                            : 'bg-gray-100 dark:bg-bg-primary'
                    )}
                >
                    {/* Subtle desk grain */}
                    <div
                        className="absolute inset-0 pointer-events-none opacity-[0.025] dark:opacity-[0.02]"
                        style={{
                            backgroundImage:
                                'url("data:image/svg+xml,%3Csvg width=\'60\' height=\'60\' viewBox=\'0 0 60 60\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cg fill=\'none\' fill-rule=\'evenodd\'%3E%3Cg fill=\'%23000000\' fill-opacity=\'1\'%3E%3Cpath d=\'M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z\'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")',
                        }}
                    />

                    <div
                        className={clsx(
                            'screenplay-page w-full max-w-[8.5in] relative z-10 overflow-x-clip',
                            paperTheme === 'night' && 'paper-night'
                        )}
                    >
                        {/* Subtle Mobile Top Page Meta Strip */}
                        <div className="md:hidden flex items-center justify-between pb-3 mb-2 border-b border-gray-200/70 dark:border-white/10 text-[10px] font-sans uppercase tracking-wider text-gray-400 select-none">
                            <span className="flex items-center gap-1.5 font-semibold">
                                {focusedBlock ? (
                                    <>
                                        <span className={clsx('h-2 w-2 rounded-full', DOT_COLORS[focusedBlock.type])} />
                                        <span className={paperTheme === 'night' ? 'text-gray-300' : 'text-gray-600'}>
                                            {TYPE_MAP[focusedBlock.type]}
                                        </span>
                                    </>
                                ) : (
                                    <span>{activeDraft?.name || 'Draft 1'}</span>
                                )}
                            </span>
                            <span className="font-mono">
                                ~{scriptStats.estimatedPages}p · {scriptStats.scenes} sc · {scriptStats.words}w
                            </span>
                        </div>

                        <div
                            ref={editorRef}
                            className={clsx(
                                'font-mono text-[14.5px] sm:text-[15px] md:text-[12pt] leading-snug',
                                paperTheme === 'night' ? 'text-gray-100' : 'text-black'
                            )}
                        >
                            {blocks.map(block => (
                                <Block
                                    key={block.id}
                                    block={block}
                                    onUpdate={updateBlock}
                                    onEnter={handleEnter}
                                    onBackspaceAtStart={handleBackspaceAtStart}
                                    onTab={handleTab}
                                    onChangeType={changeType}
                                    autoFocus={autofocusTarget?.id === block.id}
                                    autoFocusOffset={autofocusTarget?.id === block.id ? autofocusTarget.offset : undefined}
                                    onFocused={handleFocused}
                                    onFocusActive={handleBlockFocusActive}
                                    onBlurActive={(blurId) => {
                                        setFocusedId(current => (current === blurId ? null : current));
                                    }}
                                    characterNames={characterNames}
                                    isFocused={focusedId === block.id}
                                    focusMode={focusMode}
                                    typewriterScroll={typewriterScroll}
                                    paperTheme={paperTheme}
                                />
                            ))}

                            {/* Subtle Tap-to-Append Area at end of script */}
                            <button
                                type="button"
                                onClick={handleQuickWrite}
                                className={clsx(
                                    'mt-6 w-full py-4 rounded-xl border border-dashed text-xs font-sans font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer no-print',
                                    paperTheme === 'night'
                                        ? 'border-white/10 text-gray-500 hover:border-accent-500/40 hover:text-gray-300'
                                        : 'border-gray-200 text-gray-400 hover:border-accent-400 hover:text-gray-600'
                                )}
                            >
                                <Plus className="h-3.5 w-3.5" />
                                Tap to add next block
                            </button>

                            {/* Bottom Typewriter Spacer */}
                            <div className="h-[45vh] md:h-[65vh] pointer-events-none" />
                        </div>
                    </div>
                </div>

                {/* Mobile Drafts Backdrop */}
                {showDraftsPanel && (
                    <div
                        className="fixed inset-0 bg-black/60 z-40 md:hidden backdrop-blur-xs animate-fade-in"
                        onClick={() => setShowDraftsPanel(false)}
                    />
                )}

                {/* Drafts & Versions Panel */}
                {showDraftsPanel && (
                    <DraftsPanel
                        isOpen={showDraftsPanel}
                        onClose={() => setShowDraftsPanel(false)}
                        drafts={drafts}
                        activeDraftId={activeDraftId}
                        onSwitchDraft={(draftId) => {
                            switchDraft(draftId);
                            const target = drafts.find(d => d.id === draftId);
                            if (target) toast(`Switched to ${target.name}`, { variant: 'info', duration: 2000 });
                        }}
                        onOpenCreateModal={() => setShowCreateDraftModal(true)}
                        onRenameDraft={(draftId, newName) => {
                            renameDraft(draftId, newName);
                            toast('Draft renamed', { variant: 'success', duration: 2000 });
                        }}
                        onDuplicateDraft={(draftId) => {
                            duplicateDraft(draftId);
                            toast('Draft duplicated', { variant: 'success', duration: 2200 });
                        }}
                        onDeleteDraft={(draftId) => {
                            const deleted = deleteDraft(draftId);
                            if (deleted) {
                                toast('Draft deleted', { variant: 'info', duration: 2200 });
                            } else {
                                toast('At least one draft is required', { variant: 'warning' });
                            }
                        }}
                    />
                )}
            </div>

            {/* Desktop Pro Status Bar */}
            {!focusMode && (
                <footer className="hidden md:flex items-center justify-between h-8 px-5 bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-800/90 text-[11px] text-gray-500 dark:text-gray-400 select-none shrink-0 z-20">
                    <div className="flex items-center gap-3">
                        {focusedBlock ? (
                            <span className="inline-flex items-center gap-1.5 font-semibold text-gray-700 dark:text-gray-200">
                                <span className={clsx('w-2 h-2 rounded-full', DOT_COLORS[focusedBlock.type])} />
                                {TYPE_MAP[focusedBlock.type]}
                            </span>
                        ) : (
                            <span className="text-gray-400">Click any line to write</span>
                        )}
                        <span className="text-gray-300 dark:text-gray-700">|</span>
                        <span>{activeDraft?.name || 'Draft 1'}</span>
                    </div>

                    <div className="flex items-center gap-4 font-mono text-[11px]">
                        <span>~{scriptStats.estimatedPages} {scriptStats.estimatedPages === 1 ? 'pg' : 'pgs'}</span>
                        <span>~{scriptStats.estimatedMinutes} min</span>
                        <span>{scriptStats.scenes} {scriptStats.scenes === 1 ? 'scene' : 'scenes'}</span>
                        <span>{scriptStats.characters} cast</span>
                        <span>{scriptStats.words.toLocaleString()} words</span>
                    </div>

                    <div className="hidden lg:flex items-center gap-3 text-[10px] text-gray-400">
                        <span><kbd className="font-mono px-1 py-0.5 rounded bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300">Tab</kbd> Cycle</span>
                        <span><kbd className="font-mono px-1 py-0.5 rounded bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300">Alt+M</kbd> Dictate</span>
                        <span><kbd className="font-mono px-1 py-0.5 rounded bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300">⌘S</kbd> Save</span>
                    </div>
                </footer>
            )}

            {/* MOBILE BOTTOM DOCK (When NOT actively typing — ergonomic thumb-reach navigation) */}
            {!focusMode && focusedId === null && (
                <nav
                    aria-label="Mobile screenplay controls"
                    className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 dark:bg-[#0b0f19]/95 backdrop-blur-xl border-t border-gray-200/90 dark:border-gray-800/90 px-2 pt-1.5 pb-safe shadow-[0_-8px_24px_rgba(0,0,0,0.08)] dark:shadow-[0_-8px_28px_rgba(0,0,0,0.4)]"
                >
                    <div className="grid grid-cols-5 items-center gap-1 max-w-md mx-auto pb-1">
                        <button
                            type="button"
                            onClick={() => setShowNavigator(true)}
                            className="flex flex-col items-center justify-center py-1.5 rounded-xl text-gray-600 dark:text-gray-400 active:bg-gray-100 dark:active:bg-gray-800 transition-colors cursor-pointer"
                        >
                            <BookOpen className="h-5 w-5" />
                            <span className="text-[10px] font-semibold mt-0.5">Scenes</span>
                        </button>

                        <button
                            type="button"
                            onClick={() => setShowDraftsPanel(true)}
                            className="relative flex flex-col items-center justify-center py-1.5 rounded-xl text-gray-600 dark:text-gray-400 active:bg-gray-100 dark:active:bg-gray-800 transition-colors cursor-pointer"
                        >
                            <div className="relative">
                                <Layers className="h-5 w-5" />
                                <span className="absolute -top-1 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-accent-500 text-white text-[9px] font-bold flex items-center justify-center">
                                    {drafts.length}
                                </span>
                            </div>
                            <span className="text-[10px] font-semibold mt-0.5">Drafts</span>
                        </button>

                        {/* Center Primary Write Action */}
                        <button
                            type="button"
                            onClick={handleQuickWrite}
                            className="flex flex-col items-center justify-center -mt-3 cursor-pointer group"
                            aria-label="Write next line"
                        >
                            <span className="h-12 w-12 rounded-2xl bg-gradient-to-tr from-accent-600 to-accent-500 text-white shadow-lg shadow-accent-500/35 flex items-center justify-center active:scale-95 transition-transform">
                                <Plus className="h-6 w-6" />
                            </span>
                            <span className="text-[10px] font-bold text-accent-600 dark:text-accent-400 mt-0.5">Write</span>
                        </button>

                        <button
                            type="button"
                            onClick={() => setPaperTheme(paperTheme === 'light' ? 'night' : 'light')}
                            className={clsx(
                                'flex flex-col items-center justify-center py-1.5 rounded-xl transition-colors cursor-pointer',
                                paperTheme === 'night'
                                    ? 'text-indigo-400'
                                    : 'text-gray-600 dark:text-gray-400 active:bg-gray-100 dark:active:bg-gray-800'
                            )}
                        >
                            {paperTheme === 'night' ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
                            <span className="text-[10px] font-semibold mt-0.5">
                                {paperTheme === 'night' ? 'Night' : 'Paper'}
                            </span>
                        </button>

                        <button
                            type="button"
                            onClick={() => setShowMobileSheet(true)}
                            className="flex flex-col items-center justify-center py-1.5 rounded-xl text-gray-600 dark:text-gray-400 active:bg-gray-100 dark:active:bg-gray-800 transition-colors cursor-pointer"
                        >
                            <BarChart3 className="h-5 w-5" />
                            <span className="text-[10px] font-semibold mt-0.5">~{scriptStats.estimatedPages}p</span>
                        </button>
                    </div>
                </nav>
            )}

            {/* MOBILE KEYBOARD ACCESSORY FORMATTING BAR (Glides right above the virtual keyboard while writing) */}
            {focusedId !== null && (
                <div
                    ref={mobileMenuRef}
                    className="md:hidden fixed left-0 right-0 z-40 bg-white/98 dark:bg-[#0d121f]/98 backdrop-blur-xl border-t border-gray-200 dark:border-gray-800 shadow-[0_-10px_28px_rgba(0,0,0,0.16)] select-none"
                    style={{
                        bottom: `${visualViewportOffset}px`,
                        paddingBottom: visualViewportOffset > 0 ? '6px' : 'calc(6px + env(safe-area-inset-bottom))',
                        transition: 'bottom 80ms ease-out',
                    }}
                >
                    <div className="flex items-center gap-1.5 px-2 pt-2 pb-1">
                        {/* Pinned Left Utility Cluster: Undo, Redo, Mic */}
                        <div className="flex items-center gap-1 shrink-0 pr-1 border-r border-gray-200 dark:border-gray-800">
                            <button
                                type="button"
                                onPointerDown={(e) => {
                                    e.preventDefault();
                                    undo();
                                }}
                                onMouseDown={(e) => e.preventDefault()}
                                disabled={!canUndo}
                                className="h-9 w-8 rounded-lg flex items-center justify-center bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-200 disabled:opacity-30 active:scale-95 transition-all"
                                aria-label="Undo"
                            >
                                <Undo2 className="h-4 w-4" />
                            </button>
                            <button
                                type="button"
                                onPointerDown={(e) => {
                                    e.preventDefault();
                                    redo();
                                }}
                                onMouseDown={(e) => e.preventDefault()}
                                disabled={!canRedo}
                                className="h-9 w-8 rounded-lg flex items-center justify-center bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-200 disabled:opacity-30 active:scale-95 transition-all"
                                aria-label="Redo"
                            >
                                <Redo2 className="h-4 w-4" />
                            </button>
                            <button
                                type="button"
                                onPointerDown={(e) => {
                                    e.preventDefault();
                                    handleToggleDictation();
                                }}
                                onMouseDown={(e) => e.preventDefault()}
                                className={clsx(
                                    'h-9 px-2 rounded-lg flex items-center gap-1 text-[11px] font-mono font-bold active:scale-95 transition-all border',
                                    isListening
                                        ? 'bg-red-500 text-white border-red-600 shadow-sm shadow-red-500/30 animate-pulse'
                                        : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-200 border-gray-200 dark:border-gray-700'
                                )}
                                aria-label="Voice dictation"
                            >
                                <Mic className="h-3.5 w-3.5" />
                            </button>
                        </div>

                        {/* Center Scrollable Element Type Pills */}
                        <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-hide flex-1 py-0.5">
                            <button
                                type="button"
                                onPointerDown={(e) => {
                                    e.preventDefault();
                                    handleTab(focusedId);
                                }}
                                onMouseDown={(e) => e.preventDefault()}
                                className="h-9 px-2.5 rounded-lg text-[11px] font-mono font-bold bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-200 border border-gray-200 dark:border-gray-700 active:scale-95 transition-transform shrink-0 flex items-center gap-1"
                                title="Cycle Element Type"
                            >
                                TAB ⇥
                            </button>

                            {ALL_TYPES.map(type => {
                                const isCurrent = focusedBlock?.type === type;
                                return (
                                    <button
                                        key={type}
                                        ref={isCurrent ? activePillRef : undefined}
                                        type="button"
                                        onPointerDown={(e) => {
                                            e.preventDefault();
                                            changeType(focusedId, type);
                                        }}
                                        onMouseDown={(e) => e.preventDefault()}
                                        className={clsx(
                                            'h-9 flex items-center gap-1.5 px-2.5 rounded-lg text-[11px] font-bold uppercase tracking-wider transition-all duration-150 shrink-0 border active:scale-95',
                                            isCurrent
                                                ? 'bg-accent-600 text-white border-accent-500 shadow-sm shadow-accent-500/30'
                                                : 'bg-gray-50 dark:bg-gray-800/80 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700'
                                        )}
                                    >
                                        <span
                                            className={clsx(
                                                'w-2 h-2 rounded-full shrink-0',
                                                isCurrent ? 'bg-white' : DOT_COLORS[type]
                                            )}
                                        />
                                        <span>{SHORT_LABELS[type]}</span>
                                    </button>
                                );
                            })}
                        </div>

                        {/* Pinned Right Controls: New Block + Dismiss Keyboard */}
                        <div className="flex items-center gap-1 shrink-0 pl-1 border-l border-gray-200 dark:border-gray-800">
                            <button
                                type="button"
                                onPointerDown={(e) => {
                                    e.preventDefault();
                                    handleEnter(focusedId, focusedBlock?.content || '', '', false);
                                }}
                                onMouseDown={(e) => e.preventDefault()}
                                className="h-9 px-2.5 rounded-lg text-[11px] font-mono font-bold bg-accent-500/15 text-accent-600 dark:text-accent-400 border border-accent-500/35 active:scale-95 transition-transform shrink-0"
                                title="Insert Next Block"
                            >
                                ↵
                            </button>
                            <button
                                type="button"
                                onPointerDown={(e) => {
                                    e.preventDefault();
                                    handleDismissKeyboard();
                                }}
                                onMouseDown={(e) => e.preventDefault()}
                                className="h-9 w-8 rounded-lg flex items-center justify-center bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 active:scale-95 transition-transform shrink-0"
                                aria-label="Hide keyboard"
                                title="Done writing"
                            >
                                <ChevronDown className="h-4 w-4" />
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* LIVE VOICE DICTATION HUD (Responsive on narrow phones & widescreen desktops) */}
            {isListening && (
                <div
                    className="fixed left-1/2 -translate-x-1/2 z-50 pointer-events-none w-[calc(100vw-24px)] max-w-[440px]"
                    style={{
                        bottom:
                            typeof window !== 'undefined' && window.innerWidth < 768
                                ? focusedId !== null
                                    ? `${visualViewportOffset + 62}px`
                                    : '78px'
                                : '44px',
                        transition: 'bottom 120ms ease-out',
                    }}
                >
                    <div className="bg-gray-900/95 dark:bg-[#111827]/95 text-white backdrop-blur-xl border border-gray-700/80 shadow-[0_14px_40px_rgba(0,0,0,0.45)] rounded-2xl p-3 flex flex-col gap-2 pointer-events-auto animate-fade-in">
                        {/* Row 1: Recording pulse, EQ, Active Element, Stop */}
                        <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                                <span className="relative flex h-2.5 w-2.5 shrink-0">
                                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
                                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-red-500" />
                                </span>
                                <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-red-400">
                                    Listening
                                </span>

                                <div className="flex items-end gap-0.5 h-3.5">
                                    <div className="w-1 bg-red-400 rounded-full transition-all duration-75" style={{ height: `${Math.max(3, Math.min(14, 3 + audioLevel * 0.12))}px` }} />
                                    <div className="w-1 bg-red-400 rounded-full transition-all duration-75" style={{ height: `${Math.max(4, Math.min(14, 4 + audioLevel * 0.16))}px` }} />
                                    <div className="w-1 bg-red-400 rounded-full transition-all duration-75" style={{ height: `${Math.max(3, Math.min(14, 3 + audioLevel * 0.14))}px` }} />
                                    <div className="w-1 bg-red-400 rounded-full transition-all duration-75" style={{ height: `${Math.max(2, Math.min(14, 2 + audioLevel * 0.10))}px` }} />
                                </div>

                                {activeDictationBlock && (
                                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-md uppercase tracking-wider bg-gray-800 border border-gray-700 text-accent-300 truncate">
                                        {TYPE_MAP[activeDictationBlock.type]}
                                    </span>
                                )}
                            </div>

                            <button
                                type="button"
                                onClick={stopListening}
                                className="h-7 w-7 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-300 hover:text-white flex items-center justify-center transition-colors shrink-0 cursor-pointer"
                                title="Stop Dictation (Alt+M)"
                                aria-label="Stop dictation"
                            >
                                <X className="h-3.5 w-3.5" />
                            </button>
                        </div>

                        {/* Row 2: Full-width Live Transcript Preview */}
                        <div className="text-xs font-mono leading-relaxed px-2.5 py-1.5 rounded-xl bg-black/30 border border-white/5 min-h-[28px] flex items-center">
                            {interimTranscript ? (
                                <span className="text-gray-100 italic line-clamp-2">&ldquo;{interimTranscript}…&rdquo;</span>
                            ) : (
                                <span className="text-gray-400">
                                    Speak clearly — formatting as {activeDictationBlock ? TYPE_MAP[activeDictationBlock.type].toLowerCase() : 'text'}
                                </span>
                            )}
                        </div>

                        {/* Row 3: Audio Level Meter */}
                        <div className="flex items-center gap-2 text-[10px] font-mono">
                            <span className={clsx('w-1.5 h-1.5 rounded-full shrink-0', audioLevel > 12 ? 'bg-emerald-400 animate-pulse' : 'bg-gray-500')} />
                            <div className="flex-1 h-1.5 bg-gray-800 rounded-full overflow-hidden">
                                <div
                                    className={clsx(
                                        'h-full rounded-full transition-all duration-75',
                                        audioLevel > 60
                                            ? 'bg-gradient-to-r from-emerald-500 via-amber-400 to-red-500'
                                            : audioLevel > 12
                                                ? 'bg-gradient-to-r from-teal-500 to-emerald-400'
                                                : 'bg-gray-600'
                                    )}
                                    style={{ width: `${Math.max(4, Math.min(100, audioLevel))}%` }}
                                />
                            </div>
                            <span className="text-gray-400 shrink-0 tabular-nums w-12 text-right">
                                {audioLevel > 0 ? `${audioLevel}%` : 'Silent'}
                            </span>
                        </div>
                    </div>
                </div>
            )}

            {/* MOBILE ACTIONS & SCRIPT INSIGHTS BOTTOM SHEET */}
            {showMobileSheet && (
                <div
                    className="md:hidden fixed inset-0 z-50 flex items-end bg-black/60 backdrop-blur-xs animate-fade-in"
                    onClick={() => setShowMobileSheet(false)}
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="w-full bg-white dark:bg-bg-secondary rounded-t-3xl border-t border-gray-200 dark:border-gray-800 shadow-2xl overflow-hidden animate-sheet-up max-h-[88dvh] flex flex-col pb-safe"
                    >
                        {/* Drag Handle */}
                        <div className="flex justify-center pt-3 pb-1 shrink-0">
                            <div className="w-10 h-1 rounded-full bg-gray-300 dark:bg-gray-700" />
                        </div>

                        {/* Header */}
                        <div className="flex items-center justify-between px-5 py-3 border-b border-gray-100 dark:border-gray-800 shrink-0">
                            <div className="min-w-0">
                                <h3 className="text-base font-bold text-gray-900 dark:text-white truncate">
                                    {title || 'Untitled Screenplay'}
                                </h3>
                                <p className="text-xs text-gray-500 dark:text-gray-400">
                                    {activeDraft?.name || 'Draft 1'} · {lastSavedAt ? `Saved ${formatRelativeTime(lastSavedAt)}` : 'Cloud synced'}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setShowMobileSheet(false)}
                                className="h-9 w-9 rounded-xl bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 flex items-center justify-center cursor-pointer"
                                aria-label="Close"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        <div className="overflow-y-auto px-5 py-4 space-y-5">
                            {/* Live Screenplay Stats Grid */}
                            <div>
                                <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400 mb-2.5">
                                    Screenplay Analytics
                                </p>
                                <div className="grid grid-cols-4 gap-2">
                                    {[
                                        { label: 'Pages', value: `~${scriptStats.estimatedPages}` },
                                        { label: 'Runtime', value: `${scriptStats.estimatedMinutes}m` },
                                        { label: 'Scenes', value: String(scriptStats.scenes) },
                                        { label: 'Words', value: scriptStats.words >= 1000 ? `${(scriptStats.words / 1000).toFixed(1)}k` : String(scriptStats.words) },
                                    ].map(stat => (
                                        <div
                                            key={stat.label}
                                            className="rounded-2xl bg-gray-50 dark:bg-bg-primary/70 border border-gray-200/80 dark:border-gray-800 p-2.5 text-center"
                                        >
                                            <div className="text-base font-extrabold text-gray-900 dark:text-white font-mono">
                                                {stat.value}
                                            </div>
                                            <div className="text-[10px] font-semibold uppercase tracking-wider text-gray-500 mt-0.5">
                                                {stat.label}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Writing Environment Toggles */}
                            <div>
                                <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400 mb-2.5">
                                    Writing Studio
                                </p>
                                <div className="rounded-2xl bg-gray-50 dark:bg-bg-primary/60 border border-gray-200/80 dark:border-gray-800 divide-y divide-gray-200/70 dark:divide-gray-800">
                                    <button
                                        type="button"
                                        onClick={() => setPaperTheme(paperTheme === 'light' ? 'night' : 'light')}
                                        className="w-full px-4 py-3.5 flex items-center justify-between text-left cursor-pointer"
                                    >
                                        <span className="flex items-center gap-3 text-sm font-semibold text-gray-800 dark:text-gray-200">
                                            {paperTheme === 'night' ? (
                                                <Moon className="h-4.5 w-4.5 text-indigo-400" />
                                            ) : (
                                                <Sun className="h-4.5 w-4.5 text-amber-500" />
                                            )}
                                            Night Writing Paper
                                        </span>
                                        <span
                                            className={clsx(
                                                'w-11 h-6 rounded-full p-0.5 transition-colors flex items-center',
                                                paperTheme === 'night' ? 'bg-accent-500 justify-end' : 'bg-gray-300 dark:bg-gray-700 justify-start'
                                            )}
                                        >
                                            <span className="h-5 w-5 rounded-full bg-white shadow-sm" />
                                        </span>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={toggleFocusMode}
                                        className="w-full px-4 py-3.5 flex items-center justify-between text-left cursor-pointer"
                                    >
                                        <span className="flex items-center gap-3 text-sm font-semibold text-gray-800 dark:text-gray-200">
                                            <Sparkles className="h-4.5 w-4.5 text-accent-500" />
                                            Focus Mode (Zen)
                                        </span>
                                        <span className="text-xs font-semibold text-accent-500">Enter →</span>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => setTypewriterScroll(!typewriterScroll)}
                                        className="w-full px-4 py-3.5 flex items-center justify-between text-left cursor-pointer"
                                    >
                                        <span className="flex items-center gap-3 text-sm font-semibold text-gray-800 dark:text-gray-200">
                                            <Keyboard className="h-4.5 w-4.5 text-emerald-500" />
                                            Typewriter Auto-Scroll
                                        </span>
                                        <span
                                            className={clsx(
                                                'w-11 h-6 rounded-full p-0.5 transition-colors flex items-center',
                                                typewriterScroll ? 'bg-accent-500 justify-end' : 'bg-gray-300 dark:bg-gray-700 justify-start'
                                            )}
                                        >
                                            <span className="h-5 w-5 rounded-full bg-white shadow-sm" />
                                        </span>
                                    </button>
                                </div>
                            </div>

                            {/* Save & Export Actions */}
                            <div>
                                <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400 mb-2.5">
                                    Save & Export
                                </p>
                                <div className="space-y-2">
                                    <button
                                        type="button"
                                        onClick={async () => {
                                            setShowMobileSheet(false);
                                            await handleManualSave();
                                        }}
                                        disabled={saving}
                                        className="w-full h-12 px-4 rounded-2xl bg-gray-100 dark:bg-gray-800/80 text-gray-900 dark:text-white font-semibold text-sm flex items-center justify-between active:scale-[0.99] transition-all cursor-pointer disabled:opacity-50"
                                    >
                                        <span className="flex items-center gap-3">
                                            <Save className="h-4.5 w-4.5 text-emerald-500" />
                                            Save to Cloud Now
                                        </span>
                                        <Check className="h-4 w-4 text-gray-400" />
                                    </button>

                                    <button
                                        type="button"
                                        onClick={handleDownloadPDF}
                                        className="w-full h-12 px-4 rounded-2xl bg-gradient-to-r from-accent-600 to-accent-500 text-white font-semibold text-sm flex items-center justify-between shadow-lg shadow-accent-500/20 active:scale-[0.99] transition-all cursor-pointer"
                                    >
                                        <span className="flex items-center gap-3">
                                            <Download className="h-4.5 w-4.5" />
                                            Export Industry PDF (.pdf)
                                        </span>
                                        <span className="text-[11px] font-mono opacity-80">WGA</span>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={handleDownloadFountain}
                                        className="w-full h-12 px-4 rounded-2xl bg-gray-100 dark:bg-gray-800/80 text-gray-900 dark:text-white font-semibold text-sm flex items-center justify-between active:scale-[0.99] transition-all cursor-pointer"
                                    >
                                        <span className="flex items-center gap-3">
                                            <FileCode2 className="h-4.5 w-4.5 text-indigo-500" />
                                            Export Fountain (.fountain)
                                        </span>
                                        <span className="text-[11px] font-mono text-gray-400">TXT</span>
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Create Draft Modal */}
            <CreateDraftModal
                isOpen={showCreateDraftModal}
                onClose={() => setShowCreateDraftModal(false)}
                availableScenes={availableScenes}
                currentDraftName={activeDraft?.name || 'Draft 1'}
                draftsCount={drafts.length}
                onCreateDraft={(options) => {
                    createDraft(options);
                    toast(`Created "${options.name}"`, { variant: 'success' });
                }}
            />
        </div>
    );
}
