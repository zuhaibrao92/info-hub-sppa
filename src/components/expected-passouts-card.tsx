
"use client";

import { memo, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useDataContext } from '@/context/data-context';
import { GraduationCap } from 'lucide-react';
import { cn } from '@/lib/utils';
import { format, addMonths } from 'date-fns';
import { districtSortOrder } from '@/lib/constants';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";


type MonthData = {
    totalBatches: number;
    totalPax: number;
    breakdown: { district: string; events: number; pax: number }[];
};

const MonthView = ({ title, data }: { title: string, data: MonthData }) => (
    <div className="flex flex-col items-center justify-center gap-1 text-center p-1 rounded-lg bg-white/10">
        <h4 className="font-semibold text-xs uppercase tracking-wider text-white/90">{title}</h4>
        <div>
            <p className="text-xs text-white/80">Batches</p>
            <p className="text-lg font-bold">{data.totalBatches}</p>
        </div>
        <div>
            <p className="text-xs text-white/80">Pax</p>
            <p className="text-lg font-bold">{data.totalPax}</p>
        </div>
    </div>
);

export const ExpectedPassoutsCard = memo(() => {
    const { chartData } = useDataContext();
    
    const { monthlyData, tooltipData } = useMemo(() => {
        const processMonth = (data: any[]): MonthData => {
            if (!data || data.length === 0) return { totalBatches: 0, totalPax: 0, breakdown: [] };
            
            const breakdown = data
                .filter(d => d.events > 0 || d.pax > 0)
                .sort((a,b) => districtSortOrder.indexOf(a.district) - districtSortOrder.indexOf(b.district));
            
            const totals = breakdown.reduce((acc, curr) => {
                acc.totalBatches += curr.events || 0;
                acc.totalPax += curr.pax || 0;
                return acc;
            }, { totalBatches: 0, totalPax: 0 });

            return { ...totals, breakdown };
        };
        
        const mData = [
            processMonth(chartData.expectedPassoutsThisMonth),
            processMonth(chartData.expectedPassoutsNextMonth),
            processMonth(chartData.expectedPassoutsAfterNextMonth),
        ];

        const tDataMap = new Map<string, { month1: number; month2: number; month3: number }>();

        mData[0].breakdown.forEach(d => tDataMap.set(d.district, { month1: d.pax, month2: 0, month3: 0 }));
        mData[1].breakdown.forEach(d => {
            const entry = tDataMap.get(d.district) || { month1: 0, month2: 0, month3: 0 };
            entry.month2 = d.pax;
            tDataMap.set(d.district, entry);
        });
        mData[2].breakdown.forEach(d => {
            const entry = tDataMap.get(d.district) || { month1: 0, month2: 0, month3: 0 };
            entry.month3 = d.pax;
            tDataMap.set(d.district, entry);
        });

        const sortedTooltipData = Array.from(tDataMap.entries())
            .map(([district, data]) => ({ district, ...data }))
            .sort((a,b) => districtSortOrder.indexOf(a.district) - districtSortOrder.indexOf(b.district));

        return { monthlyData: mData, tooltipData: sortedTooltipData };

    }, [chartData.expectedPassoutsThisMonth, chartData.expectedPassoutsNextMonth, chartData.expectedPassoutsAfterNextMonth]);
    

    const now = new Date();
    const monthNames = [
        format(now, 'MMM'),
        format(addMonths(now, 1), 'MMM'),
        format(addMonths(now, 2), 'MMM'),
    ];

    const cardContent = (
         <Card 
            className={cn("raised-card text-white flex flex-col")}
            style={{background: 'linear-gradient(to right, #DA4453, #89216B)'}}
        >
            <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle>Expected Pass-outs</CardTitle>
                <GraduationCap className="h-5 w-5 text-white" />
            </CardHeader>
            <CardContent className="flex-grow flex flex-col justify-center">
                <div className="grid grid-cols-3 gap-1">
                    {monthlyData.map((data, index) => (
                        <MonthView key={monthNames[index]} title={monthNames[index]} data={data} />
                    ))}
                </div>
            </CardContent>
        </Card>
    );

    return (
        <TooltipProvider>
            <Tooltip>
                <TooltipTrigger asChild>{cardContent}</TooltipTrigger>
                <TooltipContent className="p-2 bg-background/90 backdrop-blur-sm border-primary/20 w-80">
                    {tooltipData.length > 0 ? (
                         <div>
                           <Table>
                             <TableHeader>
                               <TableRow>
                                 <TableHead>District</TableHead>
                                 <TableHead className="text-center">{monthNames[0]}</TableHead>
                                 <TableHead className="text-center">{monthNames[1]}</TableHead>
                                 <TableHead className="text-center">{monthNames[2]}</TableHead>
                               </TableRow>
                             </TableHeader>
                             <TableBody>
                               {tooltipData.map((d) => (
                                 <TableRow key={d.district}>
                                   <TableCell className="font-medium">{d.district}</TableCell>
                                   <TableCell className="text-center">{d.month1 > 0 ? d.month1 : '-'}</TableCell>
                                   <TableCell className="text-center">{d.month2 > 0 ? d.month2 : '-'}</TableCell>
                                   <TableCell className="text-center">{d.month3 > 0 ? d.month3 : '-'}</TableCell>
                                 </TableRow>
                               ))}
                             </TableBody>
                           </Table>
                         </div>
                    ) : (
                         <p className="text-sm text-muted-foreground p-4 text-center">No expected pass-outs for the next three months.</p>
                    )}
                </TooltipContent>
            </Tooltip>
        </TooltipProvider>
    );
});

ExpectedPassoutsCard.displayName = 'ExpectedPassoutsCard';
