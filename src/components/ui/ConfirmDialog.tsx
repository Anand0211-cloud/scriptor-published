import { useEffect } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { Button } from './Button';

interface ConfirmDialogProps {
    isOpen: boolean;
    title: string;
    description: string;
    confirmLabel?: string;
    cancelLabel?: string;
    variant?: 'danger' | 'primary';
    onConfirm: () => void;
    onCancel: () => void;
}

export function ConfirmDialog({
    isOpen,
    title,
    description,
    confirmLabel = 'Confirm',
    cancelLabel = 'Cancel',
    variant = 'danger',
    onConfirm,
    onCancel,
}: ConfirmDialogProps) {
    useEffect(() => {
        if (!isOpen) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onCancel();
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [isOpen, onCancel]);

    if (!isOpen) return null;

    return (
        <div
            className="fixed inset-0 z-[90] flex items-end sm:items-center justify-center sm:p-4 bg-black/60 backdrop-blur-sm animate-fade-in"
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-dialog-title"
            onClick={onCancel}
        >
            <div
                onClick={(e) => e.stopPropagation()}
                className="w-full sm:max-w-md bg-white dark:bg-bg-secondary border-t sm:border border-gray-200 dark:border-gray-800 rounded-t-3xl sm:rounded-2xl shadow-2xl overflow-hidden animate-sheet-up sm:animate-slide-up pb-safe"
            >
                {/* Mobile Drag Handle */}
                <div className="flex justify-center pt-3 pb-1 sm:hidden">
                    <div className="w-10 h-1 rounded-full bg-gray-300 dark:bg-gray-700" />
                </div>

                <div className="p-5 sm:p-6">
                    <div className="flex items-start gap-3.5">
                        <div className={`h-11 w-11 rounded-2xl flex items-center justify-center shrink-0 ${
                            variant === 'danger'
                                ? 'bg-red-500/10 text-red-500 border border-red-500/20'
                                : 'bg-accent-500/10 text-accent-500 border border-accent-500/20'
                        }`}>
                            <AlertTriangle className="h-5 w-5" />
                        </div>
                        <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2">
                                <h3
                                    id="confirm-dialog-title"
                                    className="text-base sm:text-lg font-bold text-gray-900 dark:text-white leading-snug"
                                >
                                    {title}
                                </h3>
                                <button
                                    type="button"
                                    onClick={onCancel}
                                    className="hidden sm:flex p-1.5 -mr-1.5 -mt-1 rounded-lg text-gray-400 hover:text-gray-700 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors cursor-pointer"
                                    aria-label="Close"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            </div>
                            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1.5 leading-relaxed">
                                {description}
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5 mt-6">
                        <Button
                            type="button"
                            variant="secondary"
                            onClick={onCancel}
                            className="w-full sm:w-auto"
                        >
                            {cancelLabel}
                        </Button>
                        <Button
                            type="button"
                            variant={variant === 'danger' ? 'danger' : 'primary'}
                            onClick={onConfirm}
                            className={variant === 'danger'
                                ? 'w-full sm:w-auto bg-red-600 hover:bg-red-500 text-white border-transparent shadow-lg shadow-red-600/20'
                                : 'w-full sm:w-auto'
                            }
                        >
                            {confirmLabel}
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    );
}
