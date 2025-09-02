
"use client";

import * as React from 'react';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useAuth } from '@/context/auth-context';
import { LogOut, Timer } from 'lucide-react';
import { Button } from './ui/button';

export function SessionTimeoutDialog() {
    const { isIdle, resetIdleTimer, logout, idleTimeRemaining } = useAuth();
    const [countdown, setCountdown] = React.useState(0);

    React.useEffect(() => {
        if (isIdle) {
            const interval = setInterval(() => {
                setCountdown(prev => {
                    const newTime = Math.ceil(idleTimeRemaining / 1000);
                    if (newTime <= 0) {
                        clearInterval(interval);
                        // The main hook will handle logout, but as a fallback:
                        logout();
                        return 0;
                    }
                    return newTime;
                });
            }, 1000);

            return () => clearInterval(interval);
        }
    }, [isIdle, idleTimeRemaining, logout]);

    const handleStayLoggedIn = () => {
        resetIdleTimer();
    };

    const handleLogout = () => {
        logout();
    };
    
    if (!isIdle) return null;

    return (
        <AlertDialog open={isIdle}>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-yellow-100 dark:bg-yellow-900/50 mb-4">
                        <Timer className="h-6 w-6 text-yellow-600 dark:text-yellow-400" />
                    </div>
                    <AlertDialogTitle className="text-center">Are you still there?</AlertDialogTitle>
                    <AlertDialogDescription className="text-center">
                        You've been inactive for a while. For your security, you will be logged out automatically in...
                        <div className="text-2xl font-bold text-primary my-2">
                           {countdown} seconds
                        </div>
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter className="sm:justify-center gap-2">
                    <Button variant="outline" onClick={handleLogout}>
                        <LogOut className="mr-2 h-4 w-4" />
                        Logout Now
                    </Button>
                    <AlertDialogAction onClick={handleStayLoggedIn}>
                        Stay Logged In
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
}
