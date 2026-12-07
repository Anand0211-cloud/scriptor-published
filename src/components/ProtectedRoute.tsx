import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from './AuthProvider';
import { Loader2 } from 'lucide-react';

export default function ProtectedRoute() {
    const { user, loading } = useAuth();

    if (loading) {
        return (
            <div className="h-[100dvh] flex flex-col items-center justify-center gap-3 bg-gray-50 dark:bg-bg-primary">
                <div className="h-12 w-12 rounded-2xl bg-accent-500/10 border border-accent-500/20 flex items-center justify-center">
                    <Loader2 className="animate-spin h-6 w-6 text-accent-500" />
                </div>
                <p className="text-xs font-medium text-gray-500 dark:text-gray-400">Opening studio…</p>
            </div>
        );
    }

    if (!user) {
        return <Navigate to="/login" replace />;
    }

    return <Outlet />;
}
