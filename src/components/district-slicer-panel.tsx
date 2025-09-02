

"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription, SheetTrigger } from "@/components/ui/sheet";
import { Filter, RefreshCw, MessageSquare, Check, X } from "lucide-react";
import { useDataContext } from "@/context/data-context";
import { useAuth } from "@/context/auth-context";
import { northDistricts, southDistricts, districtSortOrder } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { useMessaging } from "@/hooks/use-messaging";
import { useTheme } from "@/context/theme-context";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "./ui/tooltip";
import { Checkbox } from "./ui/checkbox";
import { Label } from "./ui/label";
import { Separator } from "./ui/separator";

export function DistrictSlicerPanel() {
  const { selectedDistricts, setSelectedDistricts, refreshRecords, loading, setIsCommDrawerOpen } = useDataContext();
  const { user } = useAuth();
  const { hasUnread } = useMessaging(null);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const { theme } = useTheme();

  const handleDistrictSelect = (district: string) => {
    // Any user can select 'All' districts
    if (district === 'All') {
      setSelectedDistricts([district]);
      setIsFilterOpen(false);
      return;
    }
    
    // Admin users can select any district or multiple districts
    if (user?.role === 'Admin') {
      const currentSelection = selectedDistricts.filter(d => !['All', 'North', 'South'].includes(d));
      let newSelection;

      if (currentSelection.includes(district)) {
        newSelection = currentSelection.filter(d => d !== district);
      } else {
        newSelection = [...currentSelection, district];
      }
      
      if (newSelection.length === 0) {
        setSelectedDistricts(['All']);
      } else {
        setSelectedDistricts(newSelection);
      }
      return;
    }
    
    // Non-admin users (including public) can select any district
    setSelectedDistricts([district]);
    setIsFilterOpen(false);
  };
  
  const panelThemeClass = () => {
    switch(theme) {
        case 'multi':
            return 'bg-gradient-to-br from-indigo-400 via-purple-400 to-pink-400';
        case 'emerald':
            return 'bg-gradient-to-b from-emerald-500 to-emerald-700';
        case 'general':
            return 'bg-gradient-to-b from-[#3a4468] to-[#202741]';
        default:
            return 'bg-gradient-to-b from-indigo-300 to-blue-500';
    }
  };
  
  const handleRegionSelect = (region: 'All' | 'North' | 'South') => {
      if(region === 'North') setSelectedDistricts(northDistricts);
      else if (region === 'South') setSelectedDistricts(southDistricts);
      else setSelectedDistricts(['All']);
  }
  
  const handleClear = () => {
      setSelectedDistricts(['All']);
  }

  const renderAdminView = () => (
    <div className="flex flex-col gap-4">
       <div>
            <h4 className="font-semibold text-white/90 text-center mb-2">Region Views</h4>
             <div className="grid grid-cols-3 gap-2">
                <Button variant="ghost" size="sm" onClick={() => handleRegionSelect('All')} className={cn("text-white/80 hover:bg-white/20 hover:text-white", selectedDistricts.includes('All') && "bg-white/30 text-white")}>All</Button>
                <Button variant="ghost" size="sm" onClick={() => handleRegionSelect('North')} className={cn("text-white/80 hover:bg-white/20 hover:text-white", selectedDistricts.every(d => northDistricts.includes(d)) && selectedDistricts.length === northDistricts.length && "bg-white/30 text-white")}>North</Button>
                <Button variant="ghost" size="sm" onClick={() => handleRegionSelect('South')} className={cn("text-white/80 hover:bg-white/20 hover:text-white", selectedDistricts.every(d => southDistricts.includes(d)) && selectedDistricts.length === southDistricts.length && "bg-white/30 text-white")}>South</Button>
            </div>
       </div>

        <Separator className="bg-white/20" />

       <div>
         <div className="flex justify-between items-center mb-2">
            <h4 className="font-semibold text-white/90 text-center">Individual Districts</h4>
            <Button variant="ghost" size="sm" onClick={handleClear} className="text-white/80 hover:text-white"><X className="h-3 w-3 mr-1" /> Clear</Button>
         </div>
         <div className="space-y-2">
            {districtSortOrder.map(d => (
                <div key={d} className="flex items-center space-x-2 p-2 rounded-md hover:bg-white/10 transition-colors">
                    <Checkbox 
                        id={d} 
                        checked={selectedDistricts.includes(d)}
                        onCheckedChange={() => handleDistrictSelect(d)}
                        className="border-white/50 data-[state=checked]:bg-white data-[state=checked]:text-primary"
                    />
                    <Label htmlFor={d} className="text-sm font-medium leading-none text-white/90 cursor-pointer">
                        {d}
                    </Label>
                </div>
            ))}
         </div>
       </div>
    </div>
  );

  const renderDistrictView = () => (
    <div className="space-y-3">
      <h4 className="font-semibold text-white/90 text-center">My Views</h4>
       <div className="flex flex-col space-y-2 items-center">
        {user?.district && (
           <Button
              key={user.district}
              variant={'ghost'}
              size="sm"
              onClick={() => handleDistrictSelect(user.district!)}
              className={cn(
                "transition-all duration-200 w-full justify-center",
                 selectedDistricts.includes(user.district) 
                  ? "bg-white/30 text-white" 
                  : "text-white/80 hover:bg-white/20 hover:text-white"
              )}
            >
              {user.district}
            </Button>
        )}
      </div>
    </div>
  );

  const renderPublicView = () => (
    <div className="space-y-3">
      <h4 className="font-semibold text-white/90 text-center">Public View</h4>
      
      {/* Region Views */}
      <div>
        <h4 className="font-semibold text-white/90 text-center mb-2">Region Views</h4>
        <div className="grid grid-cols-3 gap-2">
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={() => setSelectedDistricts(['All'])} 
            className={cn("text-white/80 hover:bg-white/20 hover:text-white", selectedDistricts.includes('All') && "bg-white/30 text-white")}
          >
            All
          </Button>
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={() => setSelectedDistricts(northDistricts)} 
            className={cn("text-white/80 hover:bg-white/20 hover:text-white", selectedDistricts.every(d => northDistricts.includes(d)) && selectedDistricts.length === northDistricts.length && "bg-white/30 text-white")}
          >
            North
          </Button>
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={() => setSelectedDistricts(southDistricts)} 
            className={cn("text-white/80 hover:bg-white/20 hover:text-white", selectedDistricts.every(d => southDistricts.includes(d)) && selectedDistricts.length === southDistricts.length && "bg-white/30 text-white")}
          >
            South
          </Button>
        </div>
      </div>

      <Separator className="bg-white/20" />

      {/* Individual Districts */}
      <div>
        <h4 className="font-semibold text-white/90 text-center mb-2">Individual Districts</h4>
        <div className="space-y-2">
          {districtSortOrder.map(d => (
            <div key={d} className="flex items-center space-x-2 p-2 rounded-md hover:bg-white/10 transition-colors">
              <Checkbox 
                id={d} 
                checked={selectedDistricts.includes(d)}
                onCheckedChange={() => handleDistrictSelect(d)}
                className="border-white/50 data-[state=checked]:bg-white data-[state=checked]:text-primary"
              />
              <Label htmlFor={d} className="text-sm font-medium leading-none text-white/90 cursor-pointer">
                {d}
              </Label>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  const FilterSheetContent = () => (
     <SheetContent 
        side="right" 
        className={cn(
          "text-white border-none w-72 rounded-l-2xl flex flex-col", 
          panelThemeClass()
        )}
    >
      <SheetHeader className="text-center flex-shrink-0">
        <SheetTitle className="text-white">Filter Dashboard View</SheetTitle>
        <SheetDescription className="text-white/80">
          {user?.role === 'Admin' ? "Select a region or multiple districts." : "Select a view to filter the dashboard."}
        </SheetDescription>
      </SheetHeader>
       <div className="flex-grow space-y-4 py-4 overflow-y-auto">
          {user?.role === 'Admin' ? renderAdminView() : 
           user ? renderDistrictView() : renderPublicView()}
       </div>
    </SheetContent>
  );

  return (
    <TooltipProvider>
      {/* Unified Responsive Controls */}
      <div className={cn(
          "fixed z-40 flex flex-col items-center gap-2",
          // Mobile: Bottom right floating group
          "bottom-4 right-4 md:bottom-auto",
          // Desktop: Right side vertical strip
          "md:top-1/2 md:right-0 md:-translate-y-1/2 md:p-2 md:space-y-1 md:rounded-l-xl md:shadow-lg",
          "md:bg-opacity-80 md:backdrop-blur-sm",
          panelThemeClass()
      )}>
        <Sheet open={isFilterOpen} onOpenChange={setIsFilterOpen}>
          <Tooltip>
            <TooltipTrigger asChild>
                <SheetTrigger asChild>
                   <Button
                      variant="ghost"
                      size="icon"
                      className={cn(
                        "text-white hover:bg-white/20 hover:text-white",
                        "md:h-9 md:w-9", // Desktop size
                        "h-14 w-14 rounded-full shadow-lg md:h-9 md:w-9 md:rounded-md md:shadow-none" // Mobile size & shape
                      )}
                    >
                      <Filter className="h-5 md:h-5" />
                      <span className="sr-only">Filter Districts</span>
                    </Button>
                </SheetTrigger>
            </TooltipTrigger>
            <TooltipContent side="left">
              <p>Filter Districts</p>
            </TooltipContent>
          </Tooltip>
          <FilterSheetContent />
        </Sheet>
        
        <Tooltip>
            <TooltipTrigger asChild>
                <Button
                    variant="ghost"
                    size="icon"
                    className={cn(
                      "relative text-white hover:bg-white/20 hover:text-white",
                      "md:h-9 md:w-9", // Desktop size
                      "h-12 w-12 rounded-full shadow-lg md:h-9 md:w-9 md:rounded-md md:shadow-none" // Mobile size & shape
                    )}
                    onClick={() => setIsCommDrawerOpen(true)}
                >
                    <MessageSquare className={cn("h-5 md:h-5", hasUnread && "animate-blink-soft")} />
                    {hasUnread && (
                    <span className="absolute top-1.5 right-1.5 flex h-2.5 w-2.5">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
                    </span>
                    )}
                    <span className="sr-only">Open Messages</span>
                </Button>
            </TooltipTrigger>
            <TooltipContent side="left">
                <p>Messages</p>
            </TooltipContent>
        </Tooltip>

         <Tooltip>
              <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className={cn(
                        "text-white hover:bg-white/20 hover:text-white hidden md:flex", // Hidden on mobile
                        "md:h-9 md:w-9"
                    )}
                    onClick={() => refreshRecords({ silent: false, useCache: false })}
                    disabled={loading}
                  >
                    <RefreshCw className={cn("h-5 w-5", loading && "animate-spin")} />
                    <span className="sr-only">Refresh Data</span>
                  </Button>
              </TooltipTrigger>
              <TooltipContent side="left">
                  <p>Refresh Data</p>
              </TooltipContent>
          </Tooltip>
      </div>
    </TooltipProvider>
  );
}
