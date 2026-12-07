import { type KeyboardEvent, type FormEvent, useRef, useEffect, useState, useMemo } from 'react';
import clsx from 'clsx';
import type { ScriptBlock, BlockType } from '../hooks/useEditor';
import { TYPE_MAP } from '../hooks/useEditor';
import { ChevronDown } from 'lucide-react';

interface BlockProps {
    block: ScriptBlock;
    onUpdate: (id: string, content: string) => void;
    onEnter: (id: string, beforeContent: string, afterContent: string, sameType: boolean) => void;
    onBackspaceAtStart: (id: string) => void;
    onTab: (id: string) => void;
    onChangeType: (id: string, type: BlockType) => void;
    autoFocus?: boolean;
    autoFocusOffset?: number | 'start' | 'end';
    onFocused?: () => void;
    characterNames?: string[];
    onFocusActive?: (id: string) => void;
    onBlurActive?: (id: string) => void;
    isFocused?: boolean;
    focusMode?: boolean;
    typewriterScroll?: boolean;
    paperTheme?: 'light' | 'night';
}

const ALL_TYPES: BlockType[] = ['scene', 'action', 'character', 'dialogue', 'parenthetical', 'transition', 'shot'];

const SCENE_PREFIXES = ['INT. ', 'EXT. ', 'INT./EXT. ', 'I/E. '];
const SCENE_TIMES = ['DAY', 'NIGHT', 'CONTINUOUS', 'LATER', 'MOMENTS LATER', 'DAWN', 'DUSK', 'MORNING', 'EVENING'];

const TYPE_ACCENT_BAR: Record<BlockType, string> = {
    scene: 'bg-amber-500',
    action: 'bg-slate-500',
    character: 'bg-violet-500',
    dialogue: 'bg-emerald-500',
    parenthetical: 'bg-cyan-500',
    transition: 'bg-rose-500',
    shot: 'bg-orange-500',
};

const TYPE_BADGE_SOLID: Record<BlockType, string> = {
    scene: 'bg-amber-600 text-white border-amber-700',
    action: 'bg-slate-600 text-white border-slate-700',
    character: 'bg-violet-600 text-white border-violet-700',
    dialogue: 'bg-emerald-600 text-white border-emerald-700',
    parenthetical: 'bg-cyan-600 text-white border-cyan-700',
    transition: 'bg-rose-600 text-white border-rose-700',
    shot: 'bg-orange-600 text-white border-orange-700',
};

const PLACEHOLDER_MAP: Record<BlockType, string> = {
    scene: 'INT. LOCATION - DAY',
    action: 'Describe the action...',
    character: 'CHARACTER NAME',
    dialogue: 'Dialogue...',
    parenthetical: '(beat)',
    transition: 'CUT TO:',
    shot: 'CLOSE ON:',
};

function setCaretAtOffset(el: HTMLElement, offset: number | 'start' | 'end') {
    const sel = window.getSelection();
    if (!sel) return;
    const range = document.createRange();

    if (offset === 'start') {
        range.selectNodeContents(el);
        range.collapse(true);
        sel.removeAllRanges();
        sel.addRange(range);
        return;
    }

    if (offset === 'end') {
        range.selectNodeContents(el);
        range.collapse(false);
        sel.removeAllRanges();
        sel.addRange(range);
        return;
    }

    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let remaining = Math.max(0, offset);
    let node = walker.nextNode();
    let lastTextNode: Node | null = null;

    while (node) {
        lastTextNode = node;
        const len = node.textContent?.length ?? 0;
        if (remaining <= len) {
            range.setStart(node, remaining);
            range.setEnd(node, remaining);
            sel.removeAllRanges();
            sel.addRange(range);
            return;
        }
        remaining -= len;
        node = walker.nextNode();
    }

    if (lastTextNode) {
        const len = lastTextNode.textContent?.length ?? 0;
        range.setStart(lastTextNode, len);
        range.setEnd(lastTextNode, len);
    } else {
        range.selectNodeContents(el);
        range.collapse(false);
    }
    sel.removeAllRanges();
    sel.addRange(range);
}

export default function Block({
    block,
    onUpdate,
    onEnter,
    onBackspaceAtStart,
    onTab,
    onChangeType,
    autoFocus,
    autoFocusOffset = 'start',
    onFocused,
    characterNames = [],
    onFocusActive,
    onBlurActive,
    isFocused = false,
    focusMode = false,
    typewriterScroll = true,
    paperTheme = 'light',
}: BlockProps) {
    const ref = useRef<HTMLDivElement>(null);
    const [showTypeMenu, setShowTypeMenu] = useState(false);
    const menuRef = useRef<HTMLDivElement>(null);
    const isLocalEdit = useRef(false);
    const lastBackspaceHandledRef = useRef(0);

    // Autocomplete state (supports Character names AND Scene prefixes/times of day)
    const [showAutoComplete, setShowAutoComplete] = useState(false);
    const [acSelectedIndex, setAcSelectedIndex] = useState(0);
    const acRef = useRef<HTMLDivElement>(null);

    const acSuggestions = useMemo<{ label: string; value: string; badge: string }[]>(() => {
        const raw = block.content;
        const trimmed = raw.trim();
        if (!trimmed) return [];
        const upper = trimmed.toUpperCase();

        if (block.type === 'character') {
            return characterNames
                .filter(name => name.toUpperCase().startsWith(upper) && name.toUpperCase() !== upper)
                .slice(0, 5)
                .map(name => ({ label: name, value: name, badge: name.charAt(0) }));
        }

        if (block.type === 'scene') {
            // Time-of-day suggestions after " - "
            const dashIdx = upper.lastIndexOf(' -');
            if (dashIdx > 2) {
                const prefix = raw.slice(0, dashIdx);
                const typedTime = upper.slice(dashIdx + 2).trim();
                return SCENE_TIMES
                    .filter(t => (!typedTime || t.startsWith(typedTime)) && t !== typedTime)
                    .slice(0, 5)
                    .map(t => ({
                        label: `- ${t}`,
                        value: `${prefix.trimEnd()} - ${t}`,
                        badge: 'T',
                    }));
            }

            // Slugline prefix suggestions at start of scene heading
            if (upper.length <= 8 && !upper.includes(' ')) {
                return SCENE_PREFIXES
                    .filter(p => p.startsWith(upper) && p.trim() !== upper)
                    .slice(0, 4)
                    .map(p => ({
                        label: p.trim(),
                        value: p,
                        badge: 'S',
                    }));
            }
        }

        return [];
    }, [block.type, block.content, characterNames]);

    // Close desktop type menu when clicking outside
    useEffect(() => {
        if (!showTypeMenu) return;
        const handleClickOutside = (e: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
                setShowTypeMenu(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [showTypeMenu]);

    // Sync content from props to DOM ONLY for external/programmatic changes (dictation, undo/redo, draft switch).
    useEffect(() => {
        if (isLocalEdit.current) {
            isLocalEdit.current = false;
            return;
        }
        if (ref.current && ref.current.innerText !== block.content) {
            ref.current.innerText = block.content;
            if (document.activeElement === ref.current) {
                const range = document.createRange();
                range.selectNodeContents(ref.current);
                range.collapse(false);
                const sel = window.getSelection();
                sel?.removeAllRanges();
                sel?.addRange(range);
            }
        }
    }, [block.content]);

    useEffect(() => {
        if (autoFocus && ref.current) {
            ref.current.focus({ preventScroll: true });

            if (typewriterScroll) {
                const container = ref.current.closest('.overflow-y-auto');
                if (container) {
                    if (window.innerWidth < 768) {
                        const el = ref.current;
                        setTimeout(() => {
                            el.scrollIntoView({ block: 'center', inline: 'nearest' });
                        }, 90);
                    } else {
                        ref.current.scrollIntoView({ block: 'center', inline: 'nearest' });
                    }
                }
            }

            // Special handling for Parentheticals: keep caret inside the parentheses
            if (block.type === 'parenthetical' && block.content.startsWith('(') && block.content.endsWith(')')) {
                const insidePos = autoFocusOffset === 'start'
                    ? 1
                    : autoFocusOffset === 'end'
                        ? Math.max(1, block.content.length - 1)
                        : Math.min(Math.max(1, autoFocusOffset), Math.max(1, block.content.length - 1));
                setCaretAtOffset(ref.current, insidePos);
                onFocused?.();
                return;
            }

            setCaretAtOffset(ref.current, autoFocusOffset);
            onFocused?.();
        }
    }, [autoFocus, autoFocusOffset, block.type, block.content, onFocused, typewriterScroll]);

    const applyAutocomplete = (value: string) => {
        isLocalEdit.current = false;
        onUpdate(block.id, value);
        setShowAutoComplete(false);
        requestAnimationFrame(() => {
            if (ref.current) {
                ref.current.innerText = value;
                ref.current.focus({ preventScroll: true });
                const range = document.createRange();
                range.selectNodeContents(ref.current);
                range.collapse(false);
                const sel = window.getSelection();
                sel?.removeAllRanges();
                sel?.addRange(range);
            }
        });
    };

    const handleKeyDown = (e: KeyboardEvent) => {
        // Autocomplete keyboard navigation
        if (showAutoComplete && acSuggestions.length > 0) {
            if (e.key === 'ArrowDown') {
                e.preventDefault();
                setAcSelectedIndex(prev => (prev + 1) % acSuggestions.length);
                return;
            }
            if (e.key === 'ArrowUp') {
                e.preventDefault();
                setAcSelectedIndex(prev => (prev - 1 + acSuggestions.length) % acSuggestions.length);
                return;
            }
            if (e.key === 'Enter') {
                e.preventDefault();
                const selected = acSuggestions[acSelectedIndex];
                if (selected) {
                    applyAutocomplete(selected.value);
                }
                return;
            }
            if (e.key === 'Escape') {
                e.preventDefault();
                setShowAutoComplete(false);
                return;
            }
        }

        if (e.key === 'Enter') {
            e.preventDefault();
            setShowAutoComplete(false);

            const el = ref.current;
            if (!el) return;

            const selection = window.getSelection();
            const fullText = el.innerText || '';
            let cursorPos = fullText.length;

            if (selection && selection.rangeCount > 0) {
                const range = selection.getRangeAt(0);
                const preRange = document.createRange();
                preRange.selectNodeContents(el);
                preRange.setEnd(range.startContainer, range.startOffset);
                cursorPos = preRange.toString().length;
            }

            let beforeText = fullText.substring(0, cursorPos);
            let afterText = fullText.substring(cursorPos);
            const sameType = e.shiftKey;

            if (block.type === 'parenthetical') {
                const cleanBefore = beforeText.replace(/[()]/g, '').trim();
                const cleanAfter = afterText.replace(/[()]/g, '').trim();
                beforeText = cleanBefore ? `(${cleanBefore})` : '()';
                afterText = cleanAfter;
            }

            onEnter(block.id, beforeText, afterText, sameType);
        } else if (e.key === 'Tab') {
            e.preventDefault();
            setShowAutoComplete(false);
            onTab(block.id);
        } else if (e.key === 'Backspace') {
            const el = ref.current;
            if (!el) return;

            const rawText = (el.innerText || '').replace(/[\u200B\r\n]/g, '');
            const isEmptyParenthetical = block.type === 'parenthetical' && rawText.replace(/[()]/g, '').trim() === '';

            if (rawText.length === 0 || isEmptyParenthetical) {
                e.preventDefault();
                lastBackspaceHandledRef.current = Date.now();
                onBackspaceAtStart(block.id);
                return;
            }

            const selection = window.getSelection();
            if (selection && selection.rangeCount > 0 && selection.isCollapsed) {
                const range = selection.getRangeAt(0);
                const preRange = document.createRange();
                preRange.selectNodeContents(el);
                preRange.setEnd(range.startContainer, range.startOffset);
                const caretPos = preRange.toString().replace(/[\u200B\r\n]/g, '').length;

                if (caretPos === 0) {
                    e.preventDefault();
                    lastBackspaceHandledRef.current = Date.now();
                    onBackspaceAtStart(block.id);
                }
            }
        }
    };

    // Fallback for mobile virtual keyboards (Android Gboard / iOS) where Backspace sends beforeinput deleteContentBackward
    const handleBeforeInput = (e: FormEvent<HTMLDivElement>) => {
        const nativeEvt = e.nativeEvent as InputEvent;
        if (nativeEvt.inputType !== 'deleteContentBackward') return;
        if (Date.now() - lastBackspaceHandledRef.current < 80) return;

        const el = ref.current;
        if (!el) return;

        const rawText = (el.innerText || '').replace(/[\u200B\r\n]/g, '');
        const isEmptyParenthetical = block.type === 'parenthetical' && rawText.replace(/[()]/g, '').trim() === '';

        if (rawText.length === 0 || isEmptyParenthetical) {
            e.preventDefault();
            lastBackspaceHandledRef.current = Date.now();
            onBackspaceAtStart(block.id);
            return;
        }

        const selection = window.getSelection();
        if (selection && selection.rangeCount > 0 && selection.isCollapsed) {
            const range = selection.getRangeAt(0);
            const preRange = document.createRange();
            preRange.selectNodeContents(el);
            preRange.setEnd(range.startContainer, range.startOffset);
            const caretPos = preRange.toString().replace(/[\u200B\r\n]/g, '').length;
            if (caretPos === 0) {
                e.preventDefault();
                lastBackspaceHandledRef.current = Date.now();
                onBackspaceAtStart(block.id);
            }
        }
    };

    const handleInput = () => {
        if (!ref.current) return;
        // Clean stray browser-inserted <br> or newline when user clears all text in a block
        let text = ref.current.innerText;
        if (text === '\n' || text === '\r\n') {
            text = '';
            ref.current.innerHTML = '';
        }
        isLocalEdit.current = true;

        if (block.type === 'parenthetical') {
            if (!text.startsWith('(') || !text.endsWith(')')) {
                const clean = text.replace(/[()]/g, '');
                const fixed = `(${clean})`;
                if (text !== fixed) {
                    const sel = window.getSelection();
                    const cursorOffset = sel?.anchorOffset ?? 0;
                    onUpdate(block.id, fixed);
                    requestAnimationFrame(() => {
                        if (!ref.current) return;
                        const textNode = ref.current.firstChild;
                        if (textNode && textNode.nodeType === Node.TEXT_NODE) {
                            const safeOffset = Math.min(cursorOffset + 1, (textNode.textContent?.length ?? 1) - 1);
                            const range = document.createRange();
                            range.setStart(textNode, Math.max(1, safeOffset));
                            range.setEnd(textNode, Math.max(1, safeOffset));
                            sel?.removeAllRanges();
                            sel?.addRange(range);
                        }
                    });
                    return;
                }
            }
        }

        onUpdate(block.id, text);

        if (typewriterScroll) {
            const container = ref.current.closest('.overflow-y-auto');
            if (container) {
                const rect = ref.current.getBoundingClientRect();
                if (window.innerWidth < 768) {
                    const vv = window.visualViewport;
                    const vvOffset = vv ? vv.offsetTop : 0;
                    const vvHeight = vv ? vv.height : window.innerHeight;
                    const elementVisualBottom = rect.bottom - vvOffset;

                    if (elementVisualBottom > vvHeight * 0.58) {
                        const el = ref.current;
                        setTimeout(() => {
                            el.scrollIntoView({ block: 'center', inline: 'nearest' });
                        }, 50);
                    }
                } else {
                    const containerRect = container.getBoundingClientRect();
                    if (rect.bottom > containerRect.top + containerRect.height * 0.58) {
                        ref.current.scrollIntoView({ block: 'center', inline: 'nearest' });
                    }
                }
            }
        }

        if ((block.type === 'character' || block.type === 'scene') && text.trim().length > 0) {
            setShowAutoComplete(true);
            setAcSelectedIndex(0);
        } else {
            setShowAutoComplete(false);
        }
    };

    // Industry-standard screenplay formatting margins (centered mobile proportions + desktop Hollywood inches)
    let responsiveClasses = '';
    if (block.type === 'scene' || block.type === 'action' || block.type === 'shot') {
        responsiveClasses = 'w-full max-w-full';
    } else if (block.type === 'character') {
        responsiveClasses = 'w-auto ml-[37%] mr-[8%] sm:ml-[37%] sm:mr-[10%] md:ml-[2.2in] md:mr-0 text-left';
    } else if (block.type === 'dialogue') {
        responsiveClasses = 'w-auto md:w-full ml-[16%] mr-[14%] sm:ml-[17%] sm:mr-[15%] md:ml-[1.0in] md:mr-[1.0in] max-w-full md:max-w-[4.0in] text-left';
    } else if (block.type === 'parenthetical') {
        responsiveClasses = 'w-auto md:w-full ml-[26%] mr-[18%] sm:ml-[27%] sm:mr-[18%] md:ml-[1.6in] md:mr-[1.0in] max-w-full md:max-w-[3.4in] text-left';
    } else if (block.type === 'transition') {
        responsiveClasses = 'w-fit text-right ml-auto mr-0.5 md:mr-0';
    }

    const handleBlur = () => {
        if (block.type === 'parenthetical') {
            const text = ref.current?.innerText || '';
            const clean = text.replace(/[()]/g, '').trim();
            const fixed = `(${clean})`;
            if (text !== fixed) {
                onUpdate(block.id, fixed);
            }
        }
        setShowAutoComplete(false);
        onBlurActive?.(block.id);
    };

    const enforceCursorGuard = () => {
        if (block.type !== 'parenthetical' || !ref.current) return;

        const sel = window.getSelection();
        if (!sel?.rangeCount) return;

        const rawLen = ref.current.innerText.length;
        if (rawLen < 2) return;

        let targetNode = sel.anchorNode;
        let targetOffset = sel.anchorOffset;

        if (targetNode === ref.current) {
            const textNode = ref.current.firstChild;
            if (textNode && textNode.nodeType === Node.TEXT_NODE) {
                targetNode = textNode;
                targetOffset = targetOffset > 0 ? textNode.textContent?.length || 0 : 0;
            }
        }

        if (targetNode && targetNode.nodeType === Node.TEXT_NODE && targetNode.parentElement === ref.current) {
            const textLen = targetNode.textContent?.length || 0;
            let newOffset = targetOffset;
            if (newOffset < 1) newOffset = 1;
            if (newOffset >= textLen) newOffset = textLen - 1;

            if (newOffset !== targetOffset) {
                const range = document.createRange();
                range.setStart(targetNode, newOffset);
                range.setEnd(targetNode, newOffset);
                sel.removeAllRanges();
                sel.addRange(range);
            }
        }
    };

    useEffect(() => {
        if (!ref.current) return;
        if (block.type === 'parenthetical' && document.activeElement === ref.current) {
            enforceCursorGuard();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [block.content]);

    const handleSelectType = (type: BlockType) => {
        onChangeType(block.id, type);
        setShowTypeMenu(false);
        setTimeout(() => ref.current?.focus({ preventScroll: true }), 50);
    };

    return (
        <div
            className={clsx(
                "group relative transition-opacity duration-200",
                (showTypeMenu || showAutoComplete) && "z-50",
                focusMode && !isFocused && "opacity-30 hover:opacity-75"
            )}
            data-block-id={block.id}
        >
            {/* Mobile Active Element Rail (zero layout shift, instant visual clarity) */}
            {isFocused && (
                <span
                    aria-hidden="true"
                    className={clsx(
                        'md:hidden absolute -left-3 top-0.5 bottom-0.5 w-[3px] rounded-full transition-colors',
                        TYPE_ACCENT_BAR[block.type]
                    )}
                />
            )}

            {/* Desktop Hover Type Selector Badge */}
            <div
                className="relative md:absolute md:right-full md:mr-3 md:top-0 z-30 hidden md:flex items-center mb-1 md:mb-0"
                ref={menuRef}
            >
                <button
                    type="button"
                    onClick={() => setShowTypeMenu(prev => !prev)}
                    className={clsx(
                        'flex items-center gap-1 rounded-md border text-[10px] font-bold uppercase tracking-wide px-1.5 py-0.5 cursor-pointer select-none transition-all duration-150 whitespace-nowrap shadow-sm',
                        isFocused ? 'opacity-100' : 'opacity-0 group-hover:opacity-100 focus:opacity-100',
                        TYPE_BADGE_SOLID[block.type]
                    )}
                    title="Change screenplay element type"
                >
                    {TYPE_MAP[block.type]}
                    <ChevronDown className="h-3 w-3 shrink-0 opacity-75" />
                </button>

                {showTypeMenu && (
                    <div className="absolute left-0 top-full mt-1.5 z-50 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl shadow-2xl py-1.5 min-w-[185px]">
                        {ALL_TYPES.map(t => {
                            const isActive = t === block.type;
                            return (
                                <button
                                    key={t}
                                    type="button"
                                    onClick={() => handleSelectType(t)}
                                    className={clsx(
                                        'w-full text-left px-3 py-2 text-xs font-semibold flex items-center gap-2.5 transition-colors cursor-pointer',
                                        isActive
                                            ? 'bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-white'
                                            : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800/60 hover:text-gray-900 dark:hover:text-gray-200'
                                    )}
                                >
                                    <span className={clsx(
                                        'w-2.5 h-2.5 rounded-full shrink-0',
                                        TYPE_ACCENT_BAR[t]
                                    )} />
                                    {TYPE_MAP[t]}
                                    {isActive && (
                                        <span className="ml-auto text-[11px] font-bold text-accent-500">✓</span>
                                    )}
                                </button>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* Content Editable Area */}
            <div
                ref={ref}
                contentEditable
                suppressContentEditableWarning
                spellCheck
                className={clsx(
                    'outline-none rounded-sm transition-colors duration-150',
                    responsiveClasses,
                    isFocused && (paperTheme === 'night' ? 'bg-white/[0.03]' : 'bg-accent-500/[0.03] md:bg-transparent'),
                    block.type === 'scene' ? 'uppercase font-bold mt-4 mb-2' : '',
                    block.type === 'action' ? 'mb-2' : '',
                    block.type === 'shot' ? 'uppercase font-bold mt-3 mb-2' : '',
                    block.type === 'character' ? 'uppercase font-semibold md:font-normal mt-4 mb-0' : '',
                    block.type === 'dialogue' ? 'mb-2' : '',
                    block.type === 'parenthetical' ? 'mb-0 lowercase italic' : '',
                    block.type === 'transition' ? 'uppercase mt-4 mb-2' : ''
                )}
                onKeyDown={handleKeyDown}
                onBeforeInput={handleBeforeInput}
                onInput={handleInput}
                onBlur={handleBlur}
                onFocus={() => {
                    onFocusActive?.(block.id);
                }}
                onKeyUp={enforceCursorGuard}
                onClick={enforceCursorGuard}
                data-placeholder={block.content === '' ? PLACEHOLDER_MAP[block.type] : ''}
            />

            {/* Smart Autocomplete Dropdown (Characters & Scene Headings) */}
            {(block.type === 'character' || block.type === 'scene') && showAutoComplete && acSuggestions.length > 0 && (
                <div
                    ref={acRef}
                    className={clsx(
                        "absolute z-50 mt-1.5 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl shadow-2xl py-1.5 min-w-[180px] max-w-[calc(100vw-48px)] overflow-hidden",
                        block.type === 'character'
                            ? "left-1/2 -translate-x-1/2 md:left-[2.2in] md:translate-x-0"
                            : "left-0"
                    )}
                >
                    {acSuggestions.map((item, i) => (
                        <button
                            key={item.value}
                            type="button"
                            onPointerDown={(e) => {
                                e.preventDefault();
                                applyAutocomplete(item.value);
                            }}
                            className={clsx(
                                'w-full text-left px-3 py-2.5 sm:py-1.5 text-xs font-mono font-semibold uppercase tracking-wide flex items-center gap-2.5 transition-colors cursor-pointer',
                                i === acSelectedIndex
                                    ? 'bg-accent-500/15 text-accent-700 dark:text-accent-300'
                                    : 'text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800'
                            )}
                        >
                            <span className={clsx(
                                "w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0",
                                block.type === 'character'
                                    ? "bg-violet-100 dark:bg-violet-900/40 text-violet-600 dark:text-violet-300"
                                    : "bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300"
                            )}>
                                {item.badge}
                            </span>
                            <span className="truncate">{item.label}</span>
                        </button>
                    ))}
                    <div className="hidden md:block px-3 py-1 border-t border-gray-100 dark:border-gray-800 mt-1">
                        <span className="text-[9px] text-gray-400">↑↓ navigate · Enter select · Esc close</span>
                    </div>
                </div>
            )}
        </div>
    );
}
