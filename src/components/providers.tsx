
"use client";

import { Toaster } from '@/components/ui/toaster';
import { DataProvider } from '@/context/data-context';
import { AuthProvider } from '@/context/auth-context';
import { ThemeProvider } from '@/context/theme-context';
import { MessagingProvider } from '@/hooks/use-messaging';
import { UserStatusProvider } from '@/hooks/use-user-status';

export function Providers({ children }: { children: React.ReactNode }) {
    return (
        <ThemeProvider>
          <AuthProvider>
            <DataProvider>
              <UserStatusProvider>
                <MessagingProvider>
                  {children}
                </MessagingProvider>
              </UserStatusProvider>
              <Toaster />
            </DataProvider>
          </AuthProvider>
        </ThemeProvider>
    );
}
