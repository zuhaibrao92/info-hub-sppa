
"use client";

import { memo, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useDataContext } from '@/context/data-context';
import { CalendarClock } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { districtSortOrder } from '@/lib/constants';

export const UpcomingBatchesCard = memo(() => {
    const { chartData } = useDataContext();

    const { totalBatches, totalPax, districtBreakdown } = useMemo(() => {
        const breakdown = (chartData.upcomingDistrict || [])
            .filter(d => d.events > 0 || d.pax > 0)
            .sort((a,b) => districtSortOrder.indexOf(a.district) - districtSortOrder.indexOf(b.district));
        
        const totals = breakdown.reduce((acc, curr) => {
            acc.totalBatches += curr.events;
            acc.totalPax += curr.pax;
            return acc;
        }, { totalBatches: 0, totalPax: 0 });

        return { ...totals, districtBreakdown: breakdown };
    }, [chartData.upcomingDistrict]);
    
    const cardContent = (
         <Card 
            className={cn("raised-card text-white flex flex-col")}
            style={{background: 'linear-gradient(to right, #00467F, #A5CC82)'}}
        >
            <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle>Upcoming Batches</CardTitle>
                <CalendarClock className="h-4 w-4 text-white" />
            </CardHeader>
            <CardContent className="flex-grow flex flex-col justify-center">
                <div className="space-y-1">
                    <div className="flex justify-between items-baseline">
                        <p className="text-sm">Total Batches:</p>
                        <p className="text-2xl font-bold">{totalBatches}</p>
                    </div>
                     <div className="flex justify-between items-baseline">
                        <p className="text-sm">Proposed Pax:</p>
                        <p className="text-2xl font-bold">{totalPax.toLocaleString()}</p>
                    </div>
                </div>
            </CardContent>
        </Card>
    );

    return (
        <TooltipProvider>
            <Tooltip>
                <TooltipTrigger asChild>
                    {cardContent}
                </TooltipTrigger>
                <TooltipContent className="p-2 bg-background/90 backdrop-blur-sm border-primary/20">
                    {districtBreakdown.length > 0 ? (
                         <div>
                           <Table>
                             <TableHeader>
                               <TableRow>
                                 <TableHead>District</TableHead>
                                 <TableHead className="text-center">Events</TableHead>
                                 <TableHead className="text-center">Pax</TableHead>
                               </TableRow>
                             </TableHeader>
                             <TableBody>
                               {districtBreakdown.map((d) => (
                                 <TableRow key={d.district}>
                                   <TableCell className="font-medium">{d.district}</TableCell>
                                   <TableCell className="text-center">{d.events}</TableCell>
                                   <TableCell className="text-center">{d.pax}</TableCell>
                                 </TableRow>
                               ))}
                             </TableBody>
                           </Table>
                         </div>
                    ) : (
                         <p className="text-sm text-muted-foreground p-4 text-center">No upcoming batches.</p>
                    )}
                </TooltipContent>
            </Tooltip>
        </TooltipProvider>
    );
});

UpcomingBatchesCard.displayName = 'UpcomingBatchesCard';
