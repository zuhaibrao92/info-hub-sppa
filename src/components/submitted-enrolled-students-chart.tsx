
"use client"

import { useMemo, memo, useState } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useDataContext } from '@/context/data-context';
import { ChartContainer, ChartTooltipContent } from './ui/chart';
import { useTheme } from '@/context/theme-context';
import { cn } from '@/lib/utils';
import {
  Tooltip as ShadTooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Sheet, SheetTrigger, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { districtSortOrder } from '@/lib/constants';


interface SubmittedEnrolledStudentsChartProps {
  events: number;
}

export const SubmittedEnrolledStudentsChart = memo(({ events }: SubmittedEnrolledStudentsChartProps) => {
  const { theme } = useTheme();
  const { chartData: allData } = useDataContext();
  const submittedDistrictStaffData = allData.submittedDistrict;
  const [isSheetOpen, setIsSheetOpen] = useState(false);

  const isMultiTheme = theme === 'multi';

  const { totalMen, totalWomen, totalPax, chartData, districtBreakdown } = useMemo(() => {
    const totalMen = submittedDistrictStaffData.reduce((sum: number, item: any) => sum + (item.men || 0), 0);
    const totalWomen = submittedDistrictStaffData.reduce((sum: number, item: any) => sum + (item.women || 0), 0);
    const totalPax = totalMen + totalWomen;
    
    const data = [
      { name: 'Men', value: totalMen, fill: 'hsl(var(--chart-1))' },
      { name: 'Women', value: totalWomen, fill: 'hsl(var(--chart-2))' },
    ];

    const breakdown = submittedDistrictStaffData
        .filter((d: any) => d.events > 0 || d.men > 0 || d.women > 0)
        .map((d: any) => ({
            district: d.district,
            events: d.events || 0,
            pax: (d.men || 0) + (d.women || 0),
        }))
        .sort((a: any, b: any) => districtSortOrder.indexOf(a.district) - districtSortOrder.indexOf(b.district));

    return { totalMen, totalWomen, totalPax, chartData: data, districtBreakdown: breakdown };
  }, [submittedDistrictStaffData]);
  
  const chartConfig = {
      Men: { label: "Men", color: "hsl(var(--chart-1))" },
      Women: { label: "Women", color: "hsl(var(--chart-2))" },
  };

  const cardStyle = isMultiTheme ? { background: 'linear-gradient(to right, #ffb75e, #ed8f03)' } : {};
  const textColorClass = isMultiTheme ? 'text-white' : '';

  const cardContent = (
    <Card 
      style={cardStyle}
      className={cn(textColorClass, "flex flex-col", "raised-card")}
    >
      <CardHeader className="p-4 pb-2">
        <CardTitle>Submitted</CardTitle>
        <CardDescription className={cn(isMultiTheme ? 'text-white/80' : 'text-muted-foreground')}>Applications received for enrollment</CardDescription>
      </CardHeader>
      <CardContent className="p-4 pt-0 flex-grow flex items-center">
        <div className="flex items-center justify-between gap-4 w-full">
          <div className="flex-1 space-y-1">
            <p className="text-4xl font-bold">{totalPax.toLocaleString()}</p>
             <div className="flex flex-col text-sm text-current/80">
              <div>Men: <span className="font-bold text-lg text-current">{totalMen.toLocaleString()}</span></div>
              <div>Women: <span className="font-bold text-lg text-current">{totalWomen.toLocaleString()}</span></div>
            </div>
          </div>
          {totalPax > 0 && (
            <div className="h-20 w-20 flex-shrink-0">
               <ChartContainer config={chartConfig} className="h-full w-full">
                 <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Tooltip cursor={false} content={<ChartTooltipContent indicator="dot" hideLabel />} />
                    <Pie data={chartData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={25} outerRadius={35} strokeWidth={2}>
                      {chartData.map((entry) => (
                        <Cell key={`cell-${entry.name}`} fill={entry.fill} stroke={entry.fill} />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
              </ChartContainer>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );

  const detailContent = (
    districtBreakdown.length > 0 ? (
         <div>
           <Table>
             <TableHeader>
               <TableRow>
                 <TableHead>District</TableHead>
                 <TableHead className="text-center">Events</TableHead>
                 <TableHead className="text-center">Submitted Pax</TableHead>
               </TableRow>
             </TableHeader>
             <TableBody>
               {districtBreakdown.map((d: any) => (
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
         <p className="text-sm text-muted-foreground p-4 text-center">No submitted batches to display.</p>
       )
  );

  return (
    <>
      {/* Desktop View with Tooltip */}
      <div className="hidden md:block">
        <TooltipProvider>
          <ShadTooltip>
            <TooltipTrigger asChild>{cardContent}</TooltipTrigger>
            <TooltipContent className="p-2 bg-background/90 backdrop-blur-sm border-primary/20">
                {detailContent}
            </TooltipContent>
          </ShadTooltip>
        </TooltipProvider>
      </div>

       {/* Mobile View with Sheet */}
       <div className="block md:hidden">
          <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
            <SheetTrigger asChild>
              {cardContent}
            </SheetTrigger>
            <SheetContent side="bottom" className="rounded-t-lg">
                <SheetHeader>
                    <SheetTitle>Submitted Batches Breakdown</SheetTitle>
                    <SheetDescription>
                        A district-wise breakdown of all submitted batches.
                    </SheetDescription>
                </SheetHeader>
                <div className="py-4">
                    {detailContent}
                </div>
            </SheetContent>
        </Sheet>
       </div>
    </>
  )
});

SubmittedEnrolledStudentsChart.displayName = 'SubmittedEnrolledStudentsChart';
