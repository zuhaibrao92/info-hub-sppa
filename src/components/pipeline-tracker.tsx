
"use client";

import React from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Eye, RefreshCw, CalendarClock, Send, CheckCircle } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './ui/tooltip';

interface PipelineTrackerProps {
    upcomingCount: number;
    submittedCount: number;
    ongoingCount: number;
    passedOutCount: number;
}

const PipelineNode = ({ icon: Icon, title, count, color, tooltip, isLast = false }: { icon: React.ElementType, title: string, count: number, color: string, tooltip: string, isLast?: boolean }) => (
    <TooltipProvider>
        <Tooltip>
            <TooltipTrigger asChild>
                <div className={cn("relative flex items-center justify-center flex-1", !isLast && "pr-3 sm:pr-4 lg:pr-6")}>
                    <div className="flex flex-col items-center text-center z-10">
                        <div className={cn("flex items-center justify-center h-8 w-8 sm:h-10 sm:w-10 lg:h-12 lg:w-12 rounded-full text-white shadow-md border border-white/50", color)}>
                            <Icon className="h-3 w-3 sm:h-4 sm:w-4 lg:h-5 lg:w-5" />
                        </div>
                        <p className="mt-1 font-medium text-xs sm:text-sm text-muted-foreground">{title}</p>
                        <p className="text-sm sm:text-base lg:text-lg font-bold text-primary animate-pulse">{count}</p>
                    </div>
                    {!isLast && (
                        <div className={cn("absolute top-4 sm:top-5 lg:top-6 left-1/2 w-full h-0.5", color, "hidden sm:block")} />
                    )}
                </div>
            </TooltipTrigger>
            <TooltipContent>
                <p>{tooltip}</p>
            </TooltipContent>
        </Tooltip>
    </TooltipProvider>
);


export function PipelineTracker({ 
    upcomingCount, 
    submittedCount, 
    ongoingCount, 
    passedOutCount,
}: PipelineTrackerProps) {
    const pipelineStages = [
        { title: "Upcoming", count: upcomingCount, icon: CalendarClock, color: "bg-amber-400", tooltip: "Batches planned but not yet submitted for approval." },
        { title: "Submitted", count: submittedCount, icon: Send, color: "bg-amber-500", tooltip: "Batches submitted and awaiting approval to start." },
        { title: "Approval", count: ongoingCount, icon: CheckCircle, color: "bg-blue-500", tooltip: "Batches that are currently in approval state." },
    ];

    return (
        <div className="w-full">
            <div className="flex flex-col sm:flex-row items-stretch justify-between space-y-2 sm:space-y-0 sm:space-x-2 lg:space-x-3">
                {pipelineStages.map((stage, index) => (
                    <PipelineNode 
                        key={stage.title}
                        icon={stage.icon}
                        title={stage.title}
                        count={stage.count}
                        color={stage.color}
                        tooltip={stage.tooltip}
                        isLast={index === pipelineStages.length - 1}
                    />
                ))}
            </div>
        </div>
    );
}
