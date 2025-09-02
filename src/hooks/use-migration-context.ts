import { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';

export interface MigrationContext {
    isOnMigrationPage: boolean;
    hasNavigatedAway: boolean;
    shouldUseBackgroundMode: boolean;
    currentPage: string;
}

export function useMigrationContext(): MigrationContext {
    const router = useRouter();
    const [currentPage, setCurrentPage] = useState<string>('');
    const [hasNavigatedAway, setHasNavigatedAway] = useState(false);
    const migrationPageRef = useRef<string>('');

    useEffect(() => {
        // Get current page path
        const path = window.location.pathname;
        setCurrentPage(path);

        // Check if this is a migration page
        if (path.includes('/settings') || path.includes('/migration')) {
            migrationPageRef.current = path;
            setHasNavigatedAway(false);
        } else if (migrationPageRef.current && path !== migrationPageRef.current) {
            // User has navigated away from migration page
            setHasNavigatedAway(true);
        }

        // Listen for route changes
        const handleRouteChange = (url: string) => {
            setCurrentPage(url);
            
            if (migrationPageRef.current && url !== migrationPageRef.current) {
                setHasNavigatedAway(true);
            } else if (url === migrationPageRef.current) {
                setHasNavigatedAway(false);
            }
        };

        // Listen for popstate (back/forward navigation)
        const handlePopState = () => {
            const path = window.location.pathname;
            setCurrentPage(path);
            
            if (migrationPageRef.current && path !== migrationPageRef.current) {
                setHasNavigatedAway(true);
            } else if (path === migrationPageRef.current) {
                setHasNavigatedAway(false);
            }
        };

        window.addEventListener('popstate', handlePopState);

        return () => {
            window.removeEventListener('popstate', handlePopState);
        };
    }, [router]);

    const isOnMigrationPage = currentPage.includes('/settings') || currentPage.includes('/migration');
    const shouldUseBackgroundMode = hasNavigatedAway && migrationPageRef.current !== '';

    return {
        isOnMigrationPage,
        hasNavigatedAway,
        shouldUseBackgroundMode,
        currentPage
    };
}
