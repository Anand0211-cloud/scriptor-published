import { createContext, useContext, useEffect, useState } from "react";

export type Theme = "dark" | "light" | "system";
export type PaperTheme = "light" | "night";

type ThemeProviderProps = {
    children: React.ReactNode;
    defaultTheme?: Theme;
    storageKey?: string;
};

type ThemeProviderState = {
    theme: Theme;
    resolvedTheme: "dark" | "light";
    setTheme: (theme: Theme) => void;
    paperTheme: PaperTheme;
    setPaperTheme: (paperTheme: PaperTheme) => void;
    typewriterScroll: boolean;
    setTypewriterScroll: (enabled: boolean) => void;
};

const PAPER_STORAGE_KEY = "cinemar-paper-theme";
const TYPEWRITER_STORAGE_KEY = "cinemar-typewriter-scroll";

const initialState: ThemeProviderState = {
    theme: "system",
    resolvedTheme: "dark",
    setTheme: () => null,
    paperTheme: "light",
    setPaperTheme: () => null,
    typewriterScroll: true,
    setTypewriterScroll: () => null,
};

const ThemeProviderContext = createContext<ThemeProviderState>(initialState);

export function ThemeProvider({
    children,
    defaultTheme = "system",
    storageKey = "vite-ui-theme",
}: ThemeProviderProps) {
    const [theme, setThemeState] = useState<Theme>(
        () => (localStorage.getItem(storageKey) as Theme) || defaultTheme
    );

    const [resolvedTheme, setResolvedTheme] = useState<"dark" | "light">("dark");

    const [paperTheme, setPaperThemeState] = useState<PaperTheme>(() => {
        const stored = localStorage.getItem(PAPER_STORAGE_KEY);
        return stored === "night" ? "night" : "light";
    });

    const [typewriterScroll, setTypewriterScrollState] = useState<boolean>(() => {
        const stored = localStorage.getItem(TYPEWRITER_STORAGE_KEY);
        return stored === null ? true : stored === "true";
    });

    useEffect(() => {
        const root = window.document.documentElement;
        const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");

        const applyTheme = () => {
            root.classList.remove("light", "dark");
            const effective: "dark" | "light" =
                theme === "system"
                    ? mediaQuery.matches
                        ? "dark"
                        : "light"
                    : theme;
            root.classList.add(effective);
            setResolvedTheme(effective);
        };

        applyTheme();

        if (theme === "system") {
            mediaQuery.addEventListener("change", applyTheme);
            return () => mediaQuery.removeEventListener("change", applyTheme);
        }
    }, [theme]);

    const value: ThemeProviderState = {
        theme,
        resolvedTheme,
        setTheme: (nextTheme: Theme) => {
            localStorage.setItem(storageKey, nextTheme);
            setThemeState(nextTheme);
        },
        paperTheme,
        setPaperTheme: (nextPaper: PaperTheme) => {
            localStorage.setItem(PAPER_STORAGE_KEY, nextPaper);
            setPaperThemeState(nextPaper);
        },
        typewriterScroll,
        setTypewriterScroll: (enabled: boolean) => {
            localStorage.setItem(TYPEWRITER_STORAGE_KEY, String(enabled));
            setTypewriterScrollState(enabled);
        },
    };

    return (
        <ThemeProviderContext.Provider value={value}>
            {children}
        </ThemeProviderContext.Provider>
    );
}

// eslint-disable-next-line react-refresh/only-export-components
export const useTheme = () => {
    const context = useContext(ThemeProviderContext);

    if (context === undefined)
        throw new Error("useTheme must be used within a ThemeProvider");

    return context;
};
