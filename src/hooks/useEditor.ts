import { useState, useCallback, useEffect, useRef, useMemo } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { supabase } from '../lib/supabase';
import { useAuth } from '../components/AuthProvider';

export type BlockType = 'scene' | 'action' | 'character' | 'dialogue' | 'parenthetical' | 'transition' | 'shot';

export interface ScriptBlock {
    id: string;
    type: BlockType;
    content: string;
}

export interface ScriptDraft {
    id: string;
    name: string;
    createdAt: string;
    lastModified: string;
    blocks: ScriptBlock[];
}

export interface ScriptSceneInfo {
    id: string; // The block ID of the scene heading
    sceneNumber: number;
    heading: string;
    preview: string;
    blockCount: number;
}

export interface AutofocusTarget {
    id: string;
    offset: number | 'start' | 'end';
}

export interface ScriptStats {
    words: number;
    scenes: number;
    characters: number;
    dialogueBlocks: number;
    blocksCount: number;
    estimatedPages: number;
    estimatedMinutes: number;
}

// Industry standard formatting rules
export const TYPE_MAP: Record<BlockType, string> = {
    scene: 'SCENE HEADING',
    action: 'ACTION',
    character: 'CHARACTER',
    dialogue: 'DIALOGUE',
    parenthetical: 'PARENTHETICAL',
    transition: 'TRANSITION',
    shot: 'SHOT'
};

// Next block type logic (Standard Screenplay Rules)
const NEXT_TYPE: Record<BlockType, BlockType> = {
    scene: 'action',
    action: 'action',
    character: 'dialogue',
    dialogue: 'character',
    parenthetical: 'dialogue',
    transition: 'scene',
    shot: 'action'
};

const DEFAULT_INITIAL_BLOCKS: ScriptBlock[] = [
    { id: uuidv4(), type: 'scene', content: 'INT. OFFICE - DAY' },
    { id: uuidv4(), type: 'action', content: 'The room is silent.' }
];

const MAX_HISTORY = 60;

function cloneBlocks(list: ScriptBlock[]): ScriptBlock[] {
    return list.map(b => ({ id: b.id, type: b.type, content: b.content }));
}

export function useEditor(scriptId?: string) {
    const [drafts, setDrafts] = useState<ScriptDraft[]>([]);
    const [activeDraftId, setActiveDraftId] = useState<string>('');
    const [blocks, setBlocks] = useState<ScriptBlock[]>([]);
    const [title, setTitle] = useState('Untitled Screenplay');
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null);
    const [saveError, setSaveError] = useState<string | null>(null);
    const { user } = useAuth();

    // Stabilize user identity
    const stableUserId = useMemo(() => user?.id, [user?.id]);

    // Focus tracking
    const [focusedId, setFocusedId] = useState<string | null>(null);
    const [autofocusTarget, setAutofocusTarget] = useState<AutofocusTarget | null>(null);

    // Undo / Redo history stacks
    const pastRef = useRef<ScriptBlock[][]>([]);
    const futureRef = useRef<ScriptBlock[][]>([]);
    const lastTypingSnapshotRef = useRef<{ blockId: string; timestamp: number }>({ blockId: '', timestamp: 0 });
    const [historyCounts, setHistoryCounts] = useState({ past: 0, future: 0 });

    const syncHistoryCounts = useCallback(() => {
        setHistoryCounts({ past: pastRef.current.length, future: futureRef.current.length });
    }, []);

    const clearHistory = useCallback(() => {
        pastRef.current = [];
        futureRef.current = [];
        lastTypingSnapshotRef.current = { blockId: '', timestamp: 0 };
        syncHistoryCounts();
    }, [syncHistoryCounts]);

    const pushHistorySnapshot = useCallback((snapshot: ScriptBlock[]) => {
        pastRef.current = [...pastRef.current.slice(-(MAX_HISTORY - 1)), cloneBlocks(snapshot)];
        futureRef.current = [];
        syncHistoryCounts();
    }, [syncHistoryCounts]);

    // Autosave tracking refs
    const initialLoadDone = useRef(false);
    const pendingSave = useRef<ReturnType<typeof setTimeout> | null>(null);

    // Keep active draft blocks in sync with refs via effect for instant switches
    const blocksRef = useRef(blocks);
    const draftsRef = useRef(drafts);
    const activeDraftIdRef = useRef(activeDraftId);

    useEffect(() => {
        blocksRef.current = blocks;
    }, [blocks]);

    useEffect(() => {
        draftsRef.current = drafts;
    }, [drafts]);

    useEffect(() => {
        activeDraftIdRef.current = activeDraftId;
    }, [activeDraftId]);

    // Fetch script on load
    useEffect(() => {
        if (!scriptId || !stableUserId) return;

        const loadScript = async () => {
            setLoading(true);
            setSaveError(null);
            const { data, error } = await supabase
                .from('scripts')
                .select('title, content, last_modified')
                .eq('id', scriptId)
                .single();

            if (error) {
                console.error("Error loading script", error);
                setSaveError('Failed to load script from cloud');
            } else if (data) {
                setTitle(data.title || 'Untitled Screenplay');
                if (data.last_modified) {
                    setLastSavedAt(new Date(data.last_modified));
                }

                let parsedContent: unknown = null;
                try {
                    parsedContent = typeof data.content === 'string' ? JSON.parse(data.content) : data.content;
                } catch (e) {
                    console.error("Error parsing script content", e);
                }

                let loadedDrafts: ScriptDraft[] = [];
                let initialActiveId = '';

                // Check if content is structured as Drafts (version 2) or legacy raw blocks array
                if (
                    parsedContent &&
                    typeof parsedContent === 'object' &&
                    !Array.isArray(parsedContent) &&
                    'drafts' in parsedContent &&
                    Array.isArray((parsedContent as { drafts: unknown }).drafts)
                ) {
                    const v2 = parsedContent as { drafts: ScriptDraft[]; activeDraftId?: string };
                    loadedDrafts = v2.drafts;
                    initialActiveId = v2.activeDraftId || loadedDrafts[0]?.id || '';
                } else {
                    // Legacy payload (array of blocks or empty)
                    const rawBlocks: ScriptBlock[] = Array.isArray(parsedContent) && parsedContent.length > 0
                        ? (parsedContent as ScriptBlock[])
                        : DEFAULT_INITIAL_BLOCKS;

                    const defaultDraftId = uuidv4();
                    loadedDrafts = [
                        {
                            id: defaultDraftId,
                            name: 'Draft 1 (First Draft)',
                            createdAt: new Date().toISOString(),
                            lastModified: new Date().toISOString(),
                            blocks: rawBlocks
                        }
                    ];
                    initialActiveId = defaultDraftId;
                }

                if (loadedDrafts.length === 0) {
                    const defaultDraftId = uuidv4();
                    loadedDrafts = [
                        {
                            id: defaultDraftId,
                            name: 'Draft 1',
                            createdAt: new Date().toISOString(),
                            lastModified: new Date().toISOString(),
                            blocks: DEFAULT_INITIAL_BLOCKS
                        }
                    ];
                    initialActiveId = defaultDraftId;
                }

                const currentActiveDraft = loadedDrafts.find(d => d.id === initialActiveId) || loadedDrafts[0];

                setDrafts(loadedDrafts);
                setActiveDraftId(currentActiveDraft.id);
                setBlocks(currentActiveDraft.blocks || DEFAULT_INITIAL_BLOCKS);
                clearHistory();
            }
            setLoading(false);

            setTimeout(() => {
                initialLoadDone.current = true;
            }, 400);
        };

        loadScript();

        return () => {
            initialLoadDone.current = false;
            if (pendingSave.current) clearTimeout(pendingSave.current);
        };
    }, [scriptId, stableUserId, clearHistory]);

    // Save script to Supabase (saves active draft + all drafts structure)
    const saveScript = useCallback(async (): Promise<boolean> => {
        if (!scriptId || !user) return false;
        setSaving(true);
        setSaveError(null);

        const currentActiveId = activeDraftIdRef.current;
        const currentBlocks = blocksRef.current;
        const nowIso = new Date().toISOString();

        // Update active draft's blocks & timestamp in draft list
        const updatedDrafts = draftsRef.current.map(d => {
            if (d.id === currentActiveId) {
                return {
                    ...d,
                    blocks: currentBlocks,
                    lastModified: nowIso
                };
            }
            return d;
        });

        const payload = {
            version: 2,
            activeDraftId: currentActiveId,
            drafts: updatedDrafts
        };

        const { error } = await supabase
            .from('scripts')
            .update({
                title: title,
                content: payload,
                last_modified: nowIso,
            })
            .eq('id', scriptId);

        if (error) {
            console.error("Failed to save script:", error);
            setSaveError('Could not save changes');
            setSaving(false);
            return false;
        } else {
            setDrafts(updatedDrafts);
            setLastSavedAt(new Date(nowIso));
            setSaving(false);
            return true;
        }
    }, [scriptId, user, title]);

    // Autosave Effect
    useEffect(() => {
        if (!initialLoadDone.current || loading) return;

        setSaving(true);

        if (pendingSave.current) {
            clearTimeout(pendingSave.current);
        }

        pendingSave.current = setTimeout(() => {
            saveScript();
        }, 1800);

        return () => {
            if (pendingSave.current) {
                clearTimeout(pendingSave.current);
            }
        };
    }, [blocks, title, activeDraftId, saveScript, loading]);

    // Active draft computed object
    const activeDraft = useMemo(() => {
        return drafts.find(d => d.id === activeDraftId) || drafts[0];
    }, [drafts, activeDraftId]);

    // Extract scenes from current blocks for navigator and scene picker
    const availableScenes: ScriptSceneInfo[] = useMemo(() => {
        const scenes: ScriptSceneInfo[] = [];
        let currentScene: ScriptSceneInfo | null = null;
        let sceneCount = 0;

        blocks.forEach((block) => {
            if (block.type === 'scene') {
                sceneCount++;
                currentScene = {
                    id: block.id,
                    sceneNumber: sceneCount,
                    heading: block.content.trim() || 'UNTITLED SCENE',
                    preview: '',
                    blockCount: 1
                };
                scenes.push(currentScene);
            } else if (currentScene) {
                currentScene.blockCount++;
                if (!currentScene.preview && block.content.trim()) {
                    currentScene.preview = block.content.trim().slice(0, 80);
                }
            }
        });

        return scenes;
    }, [blocks]);

    // Industry-standard screenplay statistics (55 lines per US Letter page ≈ 1 minute screen time)
    const scriptStats: ScriptStats = useMemo(() => {
        let words = 0;
        let scenes = 0;
        let dialogueBlocks = 0;
        let estimatedLines = 0;
        const characterSet = new Set<string>();

        blocks.forEach((b) => {
            const trimmed = b.content.trim();
            if (trimmed) {
                words += trimmed.split(/\s+/).length;
            }
            if (b.type === 'scene') {
                scenes++;
                estimatedLines += 3 + Math.ceil((trimmed.length || 1) / 60);
            } else if (b.type === 'character') {
                if (trimmed) characterSet.add(trimmed.toUpperCase());
                estimatedLines += 2;
            } else if (b.type === 'dialogue') {
                dialogueBlocks++;
                estimatedLines += 1 + Math.ceil((trimmed.length || 1) / 35);
            } else if (b.type === 'parenthetical') {
                estimatedLines += Math.max(1, Math.ceil((trimmed.length || 1) / 28));
            } else if (b.type === 'transition') {
                estimatedLines += 3;
            } else {
                // action / shot
                estimatedLines += 1 + Math.ceil((trimmed.length || 1) / 60);
            }
        });

        const estimatedPages = Math.max(1, Math.ceil(estimatedLines / 55));
        return {
            words,
            scenes,
            characters: characterSet.size,
            dialogueBlocks,
            blocksCount: blocks.length,
            estimatedPages,
            estimatedMinutes: estimatedPages,
        };
    }, [blocks]);

    // Undo / Redo operations
    const undo = useCallback(() => {
        if (pastRef.current.length === 0) return false;
        const previous = pastRef.current[pastRef.current.length - 1];
        pastRef.current = pastRef.current.slice(0, -1);
        futureRef.current = [...futureRef.current.slice(-(MAX_HISTORY - 1)), cloneBlocks(blocksRef.current)];
        lastTypingSnapshotRef.current = { blockId: '', timestamp: 0 };
        setBlocks(previous);
        syncHistoryCounts();
        return true;
    }, [syncHistoryCounts]);

    const redo = useCallback(() => {
        if (futureRef.current.length === 0) return false;
        const next = futureRef.current[futureRef.current.length - 1];
        futureRef.current = futureRef.current.slice(0, -1);
        pastRef.current = [...pastRef.current.slice(-(MAX_HISTORY - 1)), cloneBlocks(blocksRef.current)];
        lastTypingSnapshotRef.current = { blockId: '', timestamp: 0 };
        setBlocks(next);
        syncHistoryCounts();
        return true;
    }, [syncHistoryCounts]);

    // Switch between drafts
    const switchDraft = useCallback((targetDraftId: string) => {
        if (targetDraftId === activeDraftIdRef.current) return;

        const currentActiveId = activeDraftIdRef.current;
        const currentBlocks = blocksRef.current;

        const updatedDrafts = draftsRef.current.map(d => {
            if (d.id === currentActiveId) {
                return { ...d, blocks: currentBlocks, lastModified: new Date().toISOString() };
            }
            return d;
        });

        const targetDraft = updatedDrafts.find(d => d.id === targetDraftId);
        if (!targetDraft) return;

        setDrafts(updatedDrafts);
        setActiveDraftId(targetDraftId);
        setBlocks(targetDraft.blocks || DEFAULT_INITIAL_BLOCKS);
        setFocusedId(null);
        setAutofocusTarget(null);
        clearHistory();

        if (scriptId && user) {
            const payload = {
                version: 2,
                activeDraftId: targetDraftId,
                drafts: updatedDrafts
            };
            supabase.from('scripts').update({ content: payload }).eq('id', scriptId);
        }
    }, [scriptId, user, clearHistory]);

    // Create a new draft with options (copy all, choose scenes, or blank)
    const createDraft = useCallback((options: {
        name: string;
        copyMode: 'all' | 'scenes' | 'blank';
        selectedSceneIds?: string[];
    }) => {
        const newDraftId = uuidv4();
        let newBlocks: ScriptBlock[] = [];

        if (options.copyMode === 'all') {
            newBlocks = blocksRef.current.map(b => ({
                id: uuidv4(),
                type: b.type,
                content: b.content
            }));
        } else if (options.copyMode === 'scenes' && options.selectedSceneIds && options.selectedSceneIds.length > 0) {
            const selectedSet = new Set(options.selectedSceneIds);
            let isCurrentSceneSelected = false;

            blocksRef.current.forEach(block => {
                if (block.type === 'scene') {
                    isCurrentSceneSelected = selectedSet.has(block.id);
                }
                if (isCurrentSceneSelected) {
                    newBlocks.push({
                        id: uuidv4(),
                        type: block.type,
                        content: block.content
                    });
                }
            });

            if (newBlocks.length === 0) {
                newBlocks = [
                    { id: uuidv4(), type: 'scene', content: 'INT. NEW SCENE - DAY' },
                    { id: uuidv4(), type: 'action', content: '' }
                ];
            }
        } else {
            newBlocks = [
                { id: uuidv4(), type: 'scene', content: 'INT. SCENE 1 - DAY' },
                { id: uuidv4(), type: 'action', content: '' }
            ];
        }

        const currentActiveId = activeDraftIdRef.current;
        const currentBlocks = blocksRef.current;

        const newDraft: ScriptDraft = {
            id: newDraftId,
            name: options.name.trim() || `Draft ${draftsRef.current.length + 1}`,
            createdAt: new Date().toISOString(),
            lastModified: new Date().toISOString(),
            blocks: newBlocks
        };

        const updatedDrafts = [
            ...draftsRef.current.map(d => (d.id === currentActiveId ? { ...d, blocks: currentBlocks, lastModified: new Date().toISOString() } : d)),
            newDraft
        ];

        setDrafts(updatedDrafts);
        setActiveDraftId(newDraftId);
        setBlocks(newBlocks);
        setFocusedId(null);
        setAutofocusTarget(null);
        clearHistory();

        if (scriptId && user) {
            const payload = {
                version: 2,
                activeDraftId: newDraftId,
                drafts: updatedDrafts
            };
            supabase.from('scripts').update({ content: payload }).eq('id', scriptId);
        }

        return newDraftId;
    }, [scriptId, user, clearHistory]);

    // Rename draft
    const renameDraft = useCallback((targetDraftId: string, newName: string) => {
        if (!newName.trim()) return;

        setDrafts(prev => {
            const next = prev.map(d => (d.id === targetDraftId ? { ...d, name: newName.trim(), lastModified: new Date().toISOString() } : d));
            draftsRef.current = next;
            return next;
        });
    }, []);

    // Duplicate draft
    const duplicateDraft = useCallback((targetDraftId: string) => {
        const sourceDraft = draftsRef.current.find(d => d.id === targetDraftId);
        if (!sourceDraft) return '';

        const newDraftId = uuidv4();
        const duplicatedBlocks = (targetDraftId === activeDraftIdRef.current ? blocksRef.current : sourceDraft.blocks).map(b => ({
            id: uuidv4(),
            type: b.type,
            content: b.content
        }));

        const newDraft: ScriptDraft = {
            id: newDraftId,
            name: `${sourceDraft.name} (Copy)`,
            createdAt: new Date().toISOString(),
            lastModified: new Date().toISOString(),
            blocks: duplicatedBlocks
        };

        const updatedDrafts = [...draftsRef.current, newDraft];
        setDrafts(updatedDrafts);

        return newDraftId;
    }, []);

    // Delete draft
    const deleteDraft = useCallback((targetDraftId: string) => {
        if (draftsRef.current.length <= 1) {
            return false;
        }

        const remainingDrafts = draftsRef.current.filter(d => d.id !== targetDraftId);
        let nextActiveId = activeDraftIdRef.current;

        if (targetDraftId === activeDraftIdRef.current) {
            nextActiveId = remainingDrafts[0].id;
            setActiveDraftId(nextActiveId);
            setBlocks(remainingDrafts[0].blocks || DEFAULT_INITIAL_BLOCKS);
            clearHistory();
        }

        setDrafts(remainingDrafts);

        if (scriptId && user) {
            const payload = {
                version: 2,
                activeDraftId: nextActiveId,
                drafts: remainingDrafts
            };
            supabase.from('scripts').update({ content: payload }).eq('id', scriptId);
        }

        return true;
    }, [scriptId, user, clearHistory]);

    // Block editor modifiers (with smart history snapshots)
    const updateBlock = useCallback((id: string, content: string) => {
        const now = Date.now();
        const last = lastTypingSnapshotRef.current;
        if (last.blockId !== id || now - last.timestamp > 900) {
            pushHistorySnapshot(blocksRef.current);
        }
        lastTypingSnapshotRef.current = { blockId: id, timestamp: now };
        setBlocks(prev => prev.map(b => (b.id === id ? { ...b, content } : b)));
    }, [pushHistorySnapshot]);

    const addBlock = useCallback((afterId: string, type: BlockType = 'action') => {
        pushHistorySnapshot(blocksRef.current);
        lastTypingSnapshotRef.current = { blockId: '', timestamp: 0 };
        const newBlock: ScriptBlock = { id: uuidv4(), type, content: '' };
        setBlocks(prev => {
            const index = prev.findIndex(b => b.id === afterId);
            if (index === -1) return [...prev, newBlock];
            const newBlocks = [...prev];
            newBlocks.splice(index + 1, 0, newBlock);
            return newBlocks;
        });
        setFocusedId(newBlock.id);
        setAutofocusTarget({ id: newBlock.id, offset: 'start' });
    }, [pushHistorySnapshot]);

    const changeType = useCallback((id: string, type: BlockType) => {
        pushHistorySnapshot(blocksRef.current);
        lastTypingSnapshotRef.current = { blockId: '', timestamp: 0 };
        setBlocks(prev => prev.map(b => {
            if (b.id !== id) return b;
            let nextContent = b.content;
            if (type === 'parenthetical') {
                const clean = nextContent.replace(/[()]/g, '');
                nextContent = `(${clean})`;
            }
            return { ...b, type, content: nextContent };
        }));
    }, [pushHistorySnapshot]);

    const deleteBlock = useCallback((id: string) => {
        const currentBlocks = blocksRef.current;
        const index = currentBlocks.findIndex(b => b.id === id);
        if (index <= 0) return;

        const prevBlock = currentBlocks[index - 1];
        pushHistorySnapshot(currentBlocks);
        lastTypingSnapshotRef.current = { blockId: '', timestamp: 0 };

        // Synchronously move focus inside the user event so mobile keyboards stay open
        const prevEditable = document.querySelector(`[data-block-id="${prevBlock.id}"] [contenteditable="true"]`) as HTMLElement | null;
        prevEditable?.focus({ preventScroll: true });

        setBlocks(prev => {
            const idx = prev.findIndex(b => b.id === id);
            if (idx <= 0) return prev;
            const newBlocks = [...prev];
            newBlocks.splice(idx, 1);
            return newBlocks;
        });

        setFocusedId(prevBlock.id);
        setAutofocusTarget({ id: prevBlock.id, offset: 'end' });
    }, [pushHistorySnapshot]);

    // Handle Enter key
    const handleEnter = useCallback((id: string, beforeContent: string, afterContent: string, sameType: boolean = false) => {
        pushHistorySnapshot(blocksRef.current);
        lastTypingSnapshotRef.current = { blockId: '', timestamp: 0 };
        const newId = uuidv4();
        setBlocks(prev => {
            const index = prev.findIndex(b => b.id === id);
            if (index === -1) return prev;
            const currentBlock = prev[index];

            const nextType = sameType ? currentBlock.type : NEXT_TYPE[currentBlock.type];

            const newBlock: ScriptBlock = { id: newId, type: nextType, content: afterContent };
            const newBlocks = [...prev];
            newBlocks[index] = { ...currentBlock, content: beforeContent };
            newBlocks.splice(index + 1, 0, newBlock);
            return newBlocks;
        });
        setFocusedId(newId);
        setAutofocusTarget({ id: newId, offset: 'start' });
    }, [pushHistorySnapshot]);

    // Handle Backspace at start of block (removes empty block or merges with previous block and places caret at join/end)
    const handleBackspaceAtStart = useCallback((id: string) => {
        const currentBlocks = blocksRef.current;
        const index = currentBlocks.findIndex(b => b.id === id);
        if (index <= 0) return;

        const currentBlock = currentBlocks[index];
        const prevBlock = currentBlocks[index - 1];
        const cleanCurrent = currentBlock.type === 'parenthetical'
            ? currentBlock.content.replace(/[()]/g, '').trim()
            : currentBlock.content;
        const caretOffset = cleanCurrent ? prevBlock.content.length : 'end';

        pushHistorySnapshot(currentBlocks);
        lastTypingSnapshotRef.current = { blockId: '', timestamp: 0 };

        // Synchronously focus the previous block & place caret at end inside the user gesture
        // so mobile keyboards stay open and rapid Backspace key-repeat never hits offset 0
        const allBlockNodes = document.querySelectorAll('[data-block-id]');
        for (const node of allBlockNodes) {
            if (node.getAttribute('data-block-id') === String(prevBlock.id)) {
                const editable = node.querySelector('[contenteditable="true"]') as HTMLElement | null;
                if (editable) {
                    editable.focus({ preventScroll: true });
                    const sel = window.getSelection();
                    if (sel) {
                        const range = document.createRange();
                        range.selectNodeContents(editable);
                        range.collapse(false);
                        sel.removeAllRanges();
                        sel.addRange(range);
                    }
                }
                break;
            }
        }

        setBlocks(prev => {
            const idx = prev.findIndex(b => b.id === id);
            if (idx <= 0) return prev;

            const curr = prev[idx];
            const previous = prev[idx - 1];
            const currText = curr.type === 'parenthetical'
                ? curr.content.replace(/[()]/g, '').trim()
                : curr.content;

            const newBlocks = [...prev];
            const mergedContent = currText
                ? previous.content + (previous.content ? ' ' : '') + currText
                : previous.content;

            newBlocks[idx - 1] = { ...previous, content: mergedContent };
            newBlocks.splice(idx, 1);
            return newBlocks;
        });

        setFocusedId(prevBlock.id);
        setAutofocusTarget({ id: prevBlock.id, offset: caretOffset });
    }, [pushHistorySnapshot]);

    // Handle Tab to cycle block types
    const handleTab = useCallback((id: string) => {
        pushHistorySnapshot(blocksRef.current);
        lastTypingSnapshotRef.current = { blockId: '', timestamp: 0 };
        setBlocks(prev => prev.map(b => {
            if (b.id !== id) return b;

            let nextType: BlockType = 'action';
            let nextContent = b.content;

            switch (b.type) {
                case 'scene': nextType = 'action'; break;
                case 'action': nextType = 'character'; break;
                case 'character': nextType = 'transition'; break;
                case 'transition': nextType = 'scene'; break;
                case 'dialogue': nextType = 'parenthetical'; break;
                case 'parenthetical': nextType = 'dialogue'; break;
                default: nextType = 'action';
            }

            if (nextType === 'parenthetical') {
                if (!nextContent.startsWith('(')) nextContent = '(' + nextContent;
                if (!nextContent.endsWith(')')) nextContent = nextContent + ')';
            }

            return { ...b, type: nextType, content: nextContent };
        }));
    }, [pushHistorySnapshot]);

    return {
        blocks,
        title,
        loading,
        saving,
        lastSavedAt,
        saveError,
        drafts,
        activeDraftId,
        activeDraft,
        availableScenes,
        scriptStats,
        canUndo: historyCounts.past > 0,
        canRedo: historyCounts.future > 0,
        undo,
        redo,
        setTitle,
        saveScript,
        switchDraft,
        createDraft,
        renameDraft,
        duplicateDraft,
        deleteDraft,
        updateBlock,
        addBlock,
        deleteBlock,
        changeType,
        handleEnter,
        handleBackspaceAtStart,
        handleTab,
        focusedId,
        setFocusedId,
        autofocusTarget,
        setAutofocusTarget
    };
}
