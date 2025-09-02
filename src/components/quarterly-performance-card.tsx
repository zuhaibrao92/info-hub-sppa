
"use client";

import { memo, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useDataContext } from '@/context/data-context';
import { TrendingUp } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { districtSortOrder } from '@/lib/constants';
import { useTheme } from '@/context/theme-context';

const QuarterBar = ({ title, value, target, breakdown, isMultiTheme }: { title: string; value: number; target: number; breakdown: any[]; isMultiTheme: boolean }) => {
    const percentage = target > 0 ? (value / target) * 100 : 0;
    const sortedBreakdown = breakdown.sort((a,b) => districtSortOrder.indexOf(a.district) - districtSortOrder.indexOf(b.district));
    
    const tooltipContent = (
      <div>
        <p className="font-bold text-base mb-2">{title} District Breakdown</p>
        <Table>
            <TableHeader>
                <TableRow>
                    <TableHead>District</TableHead>
                    <TableHead className="text-right">Achievement</TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                {sortedBreakdown.length > 0 ? sortedBreakdown.map(d => (
                    <TableRow key={d.district}>
                        <TableCell>{d.district}</TableCell>
                        <TableCell className="text-right font-mono">{d.pax.toLocaleString()} / {d.target.toLocaleString()}</TableCell>
                    </TableRow>
                )) : (
                    <TableRow>
                        <TableCell colSpan={2} className="text-center">No data for this quarter.</TableCell>
                    </TableRow>
                )}
            </TableBody>
        </Table>
      </div>
    );

    return (
        <TooltipProvider>
            <Tooltip>
                <TooltipTrigger asChild>
                    <div className="w-full">
                        <div className="flex justify-between items-baseline mb-1">
                            <span className={cn("text-sm font-semibold", isMultiTheme ? 'text-white/90' : 'text-muted-foreground')}>{title}</span>
                            <span className={cn("text-sm font-mono", isMultiTheme ? 'text-white' : '')}>{value.toLocaleString()} / {target.toLocaleString()}</span>
                        </div>
                        <div className={cn("w-full h-4 rounded-full overflow-hidden", isMultiTheme ? 'bg-white/20' : 'bg-primary/20')}>
                            <div
                                className={cn("h-full rounded-full transition-all duration-500", isMultiTheme ? 'bg-white' : 'bg-primary')}
                                style={{ width: `${Math.min(percentage, 100)}%` }}
                            />
                        </div>
                    </div>
                </TooltipTrigger>
                <TooltipContent className="p-2 bg-background/90 backdrop-blur-sm border-primary/20 w-64">
                    {tooltipContent}
                </TooltipContent>
            </Tooltip>
        </TooltipProvider>
    );
};

export const QuarterlyPerformanceCard = memo(() => {
    const { theme } = useTheme();
    const { chartData } = useDataContext();
    const { quarterlyData } = chartData;

    const isMultiTheme = theme === 'multi';
    const cardStyle = isMultiTheme ? { background: 'linear-gradient(to right, #4568DC, #B06AB3)' } : {};
    const textColorClass = isMultiTheme ? 'text-white' : '';

    if (!quarterlyData) {
        return null; // or a loading skeleton
    }

    return (
        <Card style={cardStyle} className={cn(textColorClass, "flex flex-col", "raised-card")}>
            <CardHeader className="flex flex-row items-center justify-between p-4 pb-2">
                <CardTitle>Quarterly Performance</CardTitle>
                <TrendingUp className="h-5 w-5 text-current" />
            </CardHeader>
            <CardContent className="p-4 pt-2 flex-grow flex flex-col justify-center space-y-4">
               <QuarterBar title="Quarter 1 (Jul-Sep)" value={quarterlyData.q1.achievement} target={quarterlyData.q1.target} breakdown={quarterlyData.q1.breakdown} isMultiTheme={isMultiTheme} />
               <QuarterBar title="Quarter 2 (Oct-Dec)" value={quarterlyData.q2.achievement} target={quarterlyData.q2.target} breakdown={quarterlyData.q2.breakdown} isMultiTheme={isMultiTheme} />
               <QuarterBar title="Quarter 3 (Jan-Mar)" value={quarterlyData.q3.achievement} target={quarterlyData.q3.target} breakdown={quarterlyData.q3.breakdown} isMultiTheme={isMultiTheme} />
               <QuarterBar title="Quarter 4 (Apr-Jun)" value={quarterlyData.q4.achievement} target={quarterlyData.q4.target} breakdown={quarterlyData.q4.breakdown} isMultiTheme={isMultiTheme} />
            </CardContent>
        </Card>
    );
});

QuarterlyPerformanceCard.displayName = 'QuarterlyPerformanceCard';
