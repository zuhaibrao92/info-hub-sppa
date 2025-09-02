

"use client"

import { useState, useEffect, useRef } from "react";
import { MainHeader } from "./main-header";
import { Sidebar } from "./sidebar";
import { useDataContext } from "@/context/data-context";
import Link from "next/link";
import { useTheme } from "@/context/theme-context";
import { cn } from "@/lib/utils";
import { CommunicationDrawer } from "./communication-drawer";
import { PageTransitionWrapper } from "./page-transition-wrapper";
import { SessionTimeoutDialog } from "./session-timeout-dialog";
import { useAuth } from "@/context/auth-context";
import { LoadingSpinner } from "./loading-spinner";


export function MainLayout({ children }: { children: React.ReactNode }) {
  const { isSidebarOpen, setIsSidebarOpen, isCommDrawerOpen, setIsCommDrawerOpen } = useDataContext();
  const { user, loading } = useAuth();
  const mainContentRef = useRef<HTMLElement>(null);
  const { theme } = useTheme();

  const footerClasses = cn(
    "text-center p-2 text-sm text-white/80 rounded-b-2xl transition-all duration-300",
    theme === 'multi' ? 'multi-theme-credit-bar' : 'credit-bar',
  );

  // If auth is still loading, show a loading state instead of rendering the layout
  // This prevents components from trying to access a null user object prematurely
  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <LoadingSpinner />
      </div>
    );
  }
  
  // If loading is finished but there is no user, it means the user is logged out.
  // The page content itself (e.g. Dashboard) will handle rendering the public view.
  if (!user) {
    return (
       <>
         {children}
         <SessionTimeoutDialog />
      </>
    );
  }

  return (
    <div className="flex h-screen bg-background p-2 md:p-6 lg:p-8 gap-4">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        <MainHeader isSidebarOpen={isSidebarOpen} setIsSidebarOpen={setIsSidebarOpen} />
        <main ref={mainContentRef} className="flex-1 overflow-y-auto bg-card rounded-b-2xl">
            <PageTransitionWrapper>
              {children}
            </PageTransitionWrapper>
           <footer className={footerClasses}>
              <Link href="/help">Designed & Developed by Zee Solution & Software</Link>
           </footer>
        </main>
      </div>
      <CommunicationDrawer open={isCommDrawerOpen} onOpenChange={setIsCommDrawerOpen} />
      <SessionTimeoutDialog />
    </div>
  );
}
