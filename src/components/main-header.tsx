
"use client";

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/context/auth-context';
import { useTheme } from '@/context/theme-context';
import { cn } from '@/lib/utils';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from '@/components/ui/dropdown-menu';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { LoginDialog } from './login-dialog';
import { LogIn, LogOut, Search, Menu, School, Paintbrush, Bell } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { Input } from './ui/input';
import { useMessaging } from '@/hooks/use-messaging';
import { useDataContext } from '@/context/data-context';

export function MainHeader({ isSidebarOpen, setIsSidebarOpen }: { isSidebarOpen: boolean, setIsSidebarOpen: (isOpen: boolean) => void }) {
  const { user, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const { hasUnread } = useMessaging(null);
  const { setIsCommDrawerOpen } = useDataContext();
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  
  const isMultiTheme = theme === 'multi';

  if (!user) {
    const headerStyle = isMultiTheme ? { background: 'linear-gradient(to right, #434343, #000000)' } : {};
    return (
      <header className="sticky top-0 z-30 w-full rounded-2xl bg-card" style={headerStyle}>
         <div className="container flex h-16 items-center justify-between px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-2">
                <School className="h-6 w-6 text-primary" />
                <h1 className={cn("text-lg md:text-xl font-bold tracking-tight", isMultiTheme && 'text-white')}>VTO-SPPAP Info Hub</h1>
            </div>
            <div className="flex items-center gap-2">
                 <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className={cn(isMultiTheme && 'text-white hover:bg-white/10 hover:text-white')}>
                        <Paintbrush className="h-5 w-5" />
                        <span className="sr-only">Change Theme</span>
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                       <DropdownMenuLabel>Select Theme</DropdownMenuLabel>
                       <DropdownMenuSeparator />
                       <DropdownMenuItem onClick={() => setTheme('multi')}>Multi</DropdownMenuItem>
                       <DropdownMenuItem onClick={() => setTheme('vintage')}>3D Look</DropdownMenuItem>
                       <DropdownMenuItem onClick={() => setTheme('general')}>General</DropdownMenuItem>
                       <DropdownMenuItem onClick={() => setTheme('emerald')}>Emerald</DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>

               <Button onClick={() => setIsLoginOpen(true)}>
                 <LogIn className="mr-2 h-4 w-4" />
                 Login
               </Button>
            </div>
           <LoginDialog open={isLoginOpen} onOpenChange={setIsLoginOpen} />
         </div>
      </header>
    )
  }
  
  const headerStyle = isMultiTheme ? { background: 'linear-gradient(to right, #434343, #000000)' } : theme === 'vintage' ? { backgroundColor: 'var(--card-color)' } : {};
  const buttonStyle = isMultiTheme ? { background: 'rgba(255, 255, 255, 0.1)', color: 'white' } : {};

  return (
    <>
    <header className="bg-card rounded-t-2xl" style={headerStyle}>
      <div className="container flex h-16 items-center gap-4 px-4 sm:px-6 lg:px-8">
        
         <div className="flex items-center gap-4">
             <Button variant="ghost" size="icon" onClick={() => setIsSidebarOpen(!isSidebarOpen)} className={cn('md:hidden', isMultiTheme && 'text-white hover:bg-white/10')}>
                <Menu className="h-6 w-6" />
                <span className="sr-only">Toggle menu</span>
             </Button>
             <h1 className={cn("hidden md:block text-lg md:text-xl font-bold tracking-tight", (isMultiTheme || theme === 'vintage') && 'text-white')}>VTO-SPPAP Info Hub</h1>
         </div>

        <div className="flex flex-1 items-center justify-end gap-2 md:gap-4">
            <div className="relative hidden md:block w-full max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search..." className={cn("pl-9", (isMultiTheme || theme === 'vintage') ? "bg-white/10 border-white/20 text-white placeholder:text-white/70" : "bg-muted/40")} />
            </div>
            
            <Button variant="ghost" size="icon" className={cn("rounded-full md:hidden", (isMultiTheme || theme === 'vintage') && 'text-white hover:bg-white/10')}>
                <Search className="h-5 w-5" />
                <span className="sr-only">Search</span>
            </Button>
            
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className={cn("relative", (isMultiTheme || theme === 'vintage') && 'text-white hover:bg-white/10')}>
                  <Bell className={cn("h-5 w-5", hasUnread && "animate-blink-soft")} />
                   {hasUnread && (
                    <span className="absolute top-1.5 right-1.5 flex h-2.5 w-2.5">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
                    </span>
                  )}
                  <span className="sr-only">Notifications</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                 <DropdownMenuLabel>Notifications</DropdownMenuLabel>
                 <DropdownMenuSeparator />
                 {hasUnread ? (
                    <DropdownMenuItem onSelect={() => setIsCommDrawerOpen(true)}>
                      You have new messages.
                    </DropdownMenuItem>
                 ) : (
                    <DropdownMenuItem disabled>No new notifications</DropdownMenuItem>
                 )}
              </DropdownMenuContent>
            </DropdownMenu>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="relative h-10 w-10 rounded-full" style={buttonStyle}>
                <Avatar className="h-10 w-10 border-2 border-white/30">
                  <AvatarImage src={`https://i.pravatar.cc/150?u=${user.email}`} alt={user.name} />
                  <AvatarFallback>{user.name.charAt(0)}</AvatarFallback>
                </Avatar>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>
                <div className="flex flex-col space-y-1">
                  <p className="text-sm font-medium leading-none">{user.name}</p>
                  <p className="text-xs leading-none text-muted-foreground">
                    {user.email}
                  </p>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <AlertDialog>
                  <AlertDialogTrigger asChild>
                      <DropdownMenuItem onSelect={(e) => e.preventDefault()} className="text-red-500 cursor-pointer">
                          <LogOut className="mr-2 h-4 w-4" />
                          Logout
                      </DropdownMenuItem>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                      <AlertDialogHeader>
                          <AlertDialogTitle>Are you sure you want to logout?</AlertDialogTitle>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction onClick={logout}>Continue</AlertDialogAction>
                      </AlertDialogFooter>
                  </AlertDialogContent>
              </AlertDialog>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
    </>
  );
}
