import { type InputHTMLAttributes, forwardRef, type ReactNode, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { cn } from '../../lib/utils';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
    startIcon?: ReactNode;
    endIcon?: ReactNode;
    wrapperClassName?: string;
    variant?: 'default' | 'glass';
    label?: string;
    enablePasswordToggle?: boolean;
}

const Input = forwardRef<HTMLInputElement, InputProps>(
    ({
        className,
        type,
        startIcon,
        endIcon,
        wrapperClassName,
        variant = 'default',
        label,
        id,
        enablePasswordToggle = true,
        ...props
    }, ref) => {
        const [showPassword, setShowPassword] = useState(false);
        const isPasswordField = type === 'password' && enablePasswordToggle && !endIcon;
        const resolvedType = isPasswordField ? (showPassword ? 'text' : 'password') : type;

        // text-base on mobile prevents iOS Safari automatic viewport zoom on input focus
        const baseStyles =
            "flex h-11 sm:h-10 w-full rounded-xl px-3.5 py-2 text-base sm:text-sm file:border-0 file:bg-transparent file:text-sm file:font-medium focus-visible:outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-50 transition-all duration-200";

        const variants = {
            default:
                "border border-gray-200 dark:border-gray-700/80 bg-white dark:bg-bg-tertiary placeholder:text-gray-400 dark:placeholder:text-gray-500 focus-visible:ring-accent-500/40 focus-visible:border-accent-500 text-gray-900 dark:text-gray-100",
            glass:
                "bg-gray-100/70 dark:bg-white/5 border border-gray-200 dark:border-white/10 text-gray-900 dark:text-white placeholder:text-gray-400 dark:placeholder:text-gray-500 focus-visible:ring-accent-500/35 focus-visible:border-accent-500/60 backdrop-blur-md"
        };

        return (
            <div className={cn("relative w-full space-y-1.5", wrapperClassName)}>
                {label && (
                    <label htmlFor={id} className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                        {label}
                    </label>
                )}
                <div className="relative">
                    {startIcon && (
                        <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-400 pointer-events-none z-10 flex items-center">
                            {startIcon}
                        </div>
                    )}
                    <input
                        id={id}
                        type={resolvedType}
                        className={cn(
                            baseStyles,
                            variants[variant],
                            startIcon && "pl-10",
                            (endIcon || isPasswordField) && "pr-11",
                            className
                        )}
                        ref={ref}
                        {...props}
                    />
                    {isPasswordField && (
                        <button
                            type="button"
                            onClick={() => setShowPassword(prev => !prev)}
                            className="absolute right-1.5 top-1/2 -translate-y-1/2 h-8 w-8 rounded-lg flex items-center justify-center text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-200/60 dark:hover:bg-white/10 transition-colors cursor-pointer z-10"
                            aria-label={showPassword ? 'Hide password' : 'Show password'}
                            tabIndex={-1}
                        >
                            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                    )}
                    {endIcon && (
                        <div className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-500 dark:text-gray-400 z-10 flex items-center">
                            {endIcon}
                        </div>
                    )}
                </div>
            </div>
        );
    }
);
Input.displayName = "Input";

export { Input };
