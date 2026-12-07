import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import { CheckCircle2, AlertCircle, Info, AlertTriangle, X } from 'lucide-react';
import { cn } from '../../lib/utils';

export type ToastVariant = 'success' | 'error' | 'info' | 'warning';

interface ToastItem {
    id: string;
    message: string;
    description?: string;
    variant: ToastVariant;
}

interface ToastContextType {
    toast: (message: string, options?: { variant?: ToastVariant; description?: string; duration?: number }) => void;
    dismiss: (id: string) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export function ToastProvider({ children }: { children: ReactNode }) {
    const [toasts, setToasts] = useState<ToastItem[]>([]);

    const dismiss = useCallback((id: string) => {
        setToasts(prev => prev.filter(t => t.id !== id));
    }, []);

    const toast = useCallback((
        message: string,
        options?: { variant?: ToastVariant; description?: string; duration?: number }
    ) => {
        const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        const variant = options?.variant ?? 'info';
        const duration = options?.duration ?? 3200;

        setToasts(prev => [...prev.slice(-2), { id, message, description: options?.description, variant }]);

        if (duration > 0) {
            window.setTimeout(() => {
                setToasts(prev => prev.filter(t => t.id !== id));
            }, duration);
        }
    }, []);

    const icons: Record<ToastVariant, ReactNode> = {
        success: <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />,
        error: <AlertCircle className="h-4 w-4 text-red-500 shrink-0" />,
        warning: <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0" />,
        info: <Info className="h-4 w-4 text-accent-500 shrink-0" />,
    };

    const borderColors: Record<ToastVariant, string> = {
        success: 'border-emerald-500/30',
        error: 'border-red-500/30',
        warning: 'border-amber-500/30',
        info: 'border-accent-500/30',
    };

    return (
        <ToastContext.Provider value={{ toast, dismiss }}>
            {children}
            {/* Top-center on mobile (avoids virtual keyboards & bottom docks), bottom-right on desktop */}
            <div
                aria-live="polite"
                className="fixed z-[100] pointer-events-none top-3 left-3 right-3 sm:top-auto sm:left-auto sm:bottom-6 sm:right-6 flex flex-col items-center sm:items-end gap-2 pt-safe"
            >
                {toasts.map(item => (
                    <div
                        key={item.id}
                        role="status"
                        className={cn(
                            "pointer-events-auto w-full max-w-sm rounded-2xl border bg-white/95 dark:bg-gray-900/95 backdrop-blur-xl shadow-2xl px-4 py-3 flex items-start gap-3 animate-fade-in",
                            borderColors[item.variant]
                        )}
                    >
                        <div className="mt-0.5">{icons[item.variant]}</div>
                        <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-gray-900 dark:text-white leading-snug">
                                {item.message}
                            </p>
                            {item.description && (
                                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 leading-relaxed">
                                    {item.description}
                                </p>
                            )}
                        </div>
                        <button
                            type="button"
                            onClick={() => dismiss(item.id)}
                            className="p-1 -mr-1 -mt-0.5 rounded-lg text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors cursor-pointer"
                            aria-label="Dismiss notification"
                        >
                            <X className="h-3.5 w-3.5" />
                        </button>
                    </div>
                ))}
            </div>
        </ToastContext.Provider>
    );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useToast() {
    const ctx = useContext(ToastContext);
    if (!ctx) {
        throw new Error('useToast must be used within a ToastProvider');
    }
    return ctx;
}
