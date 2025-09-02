

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { LayoutDashboard, Database, HelpCircle, LogOut, Settings, Paintbrush, FileText, School, Briefcase, Check, Users, ChevronLeft, Menu, UserCog, ChevronRight, Search } from "lucide-react";
import { useAuth } from "@/context/auth-context";
import { generatePMUReport, summaryReportGenerator, generateRFReport } from "@/lib/summary-report-generator";
import { useDataContext } from "@/context/data-context";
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
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { useTheme } from "@/context/theme-context";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { useUserStatus } from "@/hooks/use-user-status";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "./ui/tooltip";
import { Sheet, SheetTrigger, SheetContent, SheetHeader, SheetTitle } from "./ui/sheet";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger, DropdownMenuTrigger } from "./ui/dropdown-menu";


const ThemeSwitcher = () => {
    const { theme, setTheme } = useTheme();

    const themes = [
        { name: 'multi', color: 'bg-gradient-to-r from-indigo-500 to-pink-500' },
        { name: 'vintage', color: 'bg-[#f4a261]' },
        { name: 'general', color: 'bg-[#202741]' },
        { name: 'emerald', color: 'bg-emerald-500' },
    ];

    return (
        <div className="space-y-2">
            <Label className="px-3 text-xs font-normal text-white/70">Theme</Label>
            <div className="flex items-center justify-around px-2 py-1.5 bg-black/20 rounded-lg">
                {themes.map((t) => (
                    <button
                        key={t.name}
                        onClick={() => setTheme(t.name as any)}
                        className={cn(
                            "h-6 w-6 rounded-full transition-all duration-200 ease-in-out ring-offset-2 ring-offset-black/20",
                            "flex items-center justify-center",
                            t.color,
                            theme === t.name && "ring-2 ring-white"
                        )}
                        aria-label={`Select ${t.name} theme`}
                    >
                        {theme === t.name && <Check className="h-4 w-4 text-white" />}
                    </button>
                ))}
            </div>
        </div>
    );
};

const NavLink = ({ href, icon: Icon, label, isSidebarOpen }: { href: string; icon: React.ElementType; label: string, isSidebarOpen: boolean }) => {
    const pathname = usePathname();
    const isActive = pathname === href;

    const linkContent = (
        <span
            className={cn(
                "flex items-center gap-3 py-2 px-3 rounded-lg transition-colors",
                "cursor-pointer",
                isActive ? "bg-black/20 text-white font-semibold" : "text-white/80 hover:bg-black/10 hover:text-white"
            )}
        >
            <Icon className="h-5 w-5 flex-shrink-0" />
            <span className={cn("text-sm transition-opacity duration-200", !isSidebarOpen && "opacity-0 hidden")}>{label}</span>
        </span>
    );

    return (
        <TooltipProvider>
            <Tooltip>
                <TooltipTrigger asChild>
                    <Link href={href}>
                       {linkContent}
                    </Link>
                </TooltipTrigger>
                { !isSidebarOpen && (
                    <TooltipContent side="right">
                        <p>{label}</p>
                    </TooltipContent>
                )}
            </Tooltip>
        </TooltipProvider>
    );
};

const SidebarContent = () => {
    const { user, logout } = useAuth();
    const { allRecords, phaseSummaries, revolvingFundData, isSidebarOpen, setIsSidebarOpen, districtTargets } = useDataContext();
    const { theme } = useTheme();

    if (!user) return null;

    const handleReportDownload = (reportType: string, format: 'xlsx' | 'pdf' = 'xlsx') => {
        if (reportType === 'PMU') {
           generatePMUReport(allRecords, districtTargets);
        } else if (reportType === 'RF') {
           generateRFReport(revolvingFundData, format);
        } else {
           summaryReportGenerator(phaseSummaries, format, reportType);
        }
    }
    
    const isAdmin = user.role === 'Admin';
    const canViewLogs = user?.permissions?.canViewLogs ?? false;
    const canManageUsers = user?.permissions?.canManageUsers ?? false;

    const sidebarThemeClass = () => {
      switch (theme) {
        case 'multi':
          return "bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500";
        case 'emerald':
          return "bg-gradient-to-b from-primary to-emerald-800";
        case 'general':
          return "bg-gradient-to-b from-[#202741] to-[#121624]";
        case 'vintage':
            return "bg-[#2d3748]"; // A dark gray that complements the vintage look
        default:
          return "bg-gradient-to-b from-[#5C6BC0] to-[#3F51B5]";
      }
    };
    
    const handleDesktopToggle = () => {
      if (window.innerWidth >= 768) { // Only allow toggle on desktop
        setIsSidebarOpen(!isSidebarOpen);
      }
    };
  
    return (
        <div className={cn("h-full text-white flex flex-col p-4", sidebarThemeClass())}>
            <div className="flex-shrink-0 flex items-center justify-between p-2">
                <div className="flex items-center gap-3">
                    <School className="h-8 w-8"/>
                    <h1 className={cn("text-xl font-bold transition-opacity duration-200", !isSidebarOpen && "opacity-0 hidden")}>VTO-SPPAP</h1>
                </div>
                 <Button variant="ghost" size="icon" onClick={handleDesktopToggle} className={cn("text-white/80 hover:bg-black/20 hover:text-white h-8 w-8 hidden md:flex", !isSidebarOpen && "rotate-180")}>
                    <ChevronLeft className="h-5 w-5" />
                 </Button>
            </div>
            
            <nav className="flex flex-col h-full mt-8">
                <ul className="flex-1 space-y-1.5">
                    <li onClick={() => setIsSidebarOpen(false)}>
                        <NavLink href="/" icon={LayoutDashboard} label="Dashboard" isSidebarOpen={isSidebarOpen} />
                    </li>
                    <li onClick={() => setIsSidebarOpen(false)}>
                       <NavLink href="/data-table" icon={Database} label="Manage Data" isSidebarOpen={isSidebarOpen} />
                    </li>
                    <li onClick={() => setIsSidebarOpen(false)}>
                        <NavLink href="/data-table?status=Ongoing" icon={Briefcase} label="Field Visit" isSidebarOpen={isSidebarOpen} />
                    </li>
                    {canViewLogs && (
                       <li onClick={() => setIsSidebarOpen(false)}>
                          <NavLink href="/daily-logs" icon={FileText} label="Daily Logs" isSidebarOpen={isSidebarOpen} />
                      </li>
                    )}
                     {canManageUsers && (
                       <>
                        <li onClick={() => setIsSidebarOpen(false)}>
                            <NavLink href="/user-management" icon={UserCog} label="User Management" isSidebarOpen={isSidebarOpen} />
                        </li>
                        <li onClick={() => setIsSidebarOpen(false)}>
                            <NavLink href="/settings" icon={Settings} label="Data Migration" isSidebarOpen={isSidebarOpen} />
                        </li>
                        <li onClick={() => setIsSidebarOpen(false)}>
                            <NavLink href="/all-details" icon={Search} label="All Details Search" isSidebarOpen={isSidebarOpen} />
                        </li>
                       </>
                    )}
                    {isAdmin && (
                      <li>
                        <Accordion type="single" collapsible className="w-full">
                          <AccordionItem value="reports" className="border-none">
                             <AccordionTrigger className={cn(
                                "flex items-center gap-3 py-2 px-3 text-white/80 hover:text-white rounded-lg transition-colors hover:no-underline [&>svg]:ml-auto",
                                !isSidebarOpen && "justify-center"
                             )}>
                              <FileText className="h-5 w-5 flex-shrink-0" />
                              <span className={cn("text-sm transition-opacity duration-200", !isSidebarOpen && "opacity-0 hidden")}>Download Reports</span>
                            </AccordionTrigger>
                            <AccordionContent className="pt-1 pl-4 space-y-1">
                                <Button variant="ghost" size="sm" className="w-full justify-start text-white/80 hover:text-white" onClick={() => handleReportDownload('PMU')}>PMU Report</Button>
                               
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <Button variant="ghost" size="sm" className="w-full justify-start text-white/80 hover:text-white">
                                            RF Report
                                            <ChevronRight className="h-4 w-4 ml-auto" />
                                        </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent side="right">
                                        <DropdownMenuItem onClick={() => handleReportDownload('RF', 'xlsx')}>Excel</DropdownMenuItem>
                                        <DropdownMenuItem onClick={() => handleReportDownload('RF', 'pdf')}>PDF</DropdownMenuItem>
                                    </DropdownMenuContent>
                                </DropdownMenu>

                               <Button variant="ghost" size="sm" className="w-full justify-start text-white/80 hover:text-white" onClick={() => handleReportDownload('AllPhasesInOne')}>All Phases Summary</Button>
                               <Button variant="ghost" size="sm" className="w-full justify-start text-white/80 hover:text-white" onClick={() => handleReportDownload('Consolidated')}>Consolidated Report</Button>
                            </AccordionContent>
                          </AccordionItem>
                        </Accordion>
                      </li>
                    )}
                    <li onClick={() => setIsSidebarOpen(false)}>
                         <NavLink href="/help" icon={HelpCircle} label="Help & Support" isSidebarOpen={isSidebarOpen}/>
                    </li>
                </ul>
        
                <div className="mt-auto space-y-2">
                    <div className={cn("transition-opacity duration-200", !isSidebarOpen && "opacity-0 hidden")}>
                      <ThemeSwitcher />
                    </div>
                    <AlertDialog>
                        <AlertDialogTrigger asChild>
                            <button className={cn(
                                "w-full flex items-center gap-3 py-2 px-3 text-white/80 hover:bg-black/10 hover:text-white rounded-lg transition-colors text-left",
                                !isSidebarOpen && "justify-center"
                            )}>
                                <LogOut className="h-5 w-5 flex-shrink-0" />
                                <span className={cn("text-sm font-medium transition-opacity duration-200", !isSidebarOpen && "opacity-0 hidden")}>Logout</span>
                            </button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                            <AlertDialogHeader>
                                <AlertDialogTitle>Are you sure you want to logout?</AlertDialogTitle>
                                <AlertDialogDescription>
                                    You will be returned to the login page.
                                </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction onClick={logout}>Continue</AlertDialogAction>
                            </AlertDialogFooter>
                        </AlertDialogContent>
                    </AlertDialog>
                </div>
            </nav>
        </div>
    );
}


export function Sidebar() {
    const { user } = useAuth();
    const { isSidebarOpen, setIsSidebarOpen } = useDataContext();
  
    if (!user) return null;

    return (
        <>
            {/* Mobile View: Sheet */}
            <div className="md:hidden">
                <Sheet open={isSidebarOpen} onOpenChange={setIsSidebarOpen}>
                     <SheetContent side="left" className="p-0 w-64">
                       <SheetHeader>
                          <SheetTitle className="sr-only">Main Menu</SheetTitle>
                       </SheetHeader>
                       <SidebarContent />
                     </SheetContent>
                </Sheet>
            </div>

            {/* Desktop View: Collapsible */}
            <aside className={cn(
                "hidden md:block relative h-full rounded-2xl transition-all duration-300 ease-in-out",
                isSidebarOpen ? "w-64" : "w-20"
            )}>
               <SidebarContent />
            </aside>
        </>
    );
}
