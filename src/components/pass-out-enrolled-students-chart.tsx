
"use client"

import { useMemo, memo } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useDataContext } from '@/context/data-context';
import { ChartContainer, ChartTooltipContent } from './ui/chart';
import { useTheme } from '@/context/theme-context';
import { cn } from '@/lib/utils';


export const PassOutEnrolledStudentsChart = memo(() => {
  const { theme } = useTheme();
  const { chartData: allData } = useDataContext();
  const passOutDistrictStaffData = allData.passOutDistrict;
  
  const isMultiTheme = theme === 'multi';

  const { totalMen, totalWomen, totalPax, chartData } = useMemo(() => {
    const totalMen = passOutDistrictStaffData.reduce((sum: number, item: any) => sum + (item.men || 0), 0);
    const totalWomen = passOutDistrictStaffData.reduce((sum: number, item: any) => sum + (item.women || 0), 0);
    const totalPax = totalMen + totalWomen;
    const data = [
      { name: 'Men', value: totalMen, fill: 'hsl(var(--chart-1))' },
      { name: 'Women', value: totalWomen, fill: 'hsl(var(--chart-2))' },
    ];
    return { totalMen, totalWomen, totalPax, chartData: data };
  }, [passOutDistrictStaffData]);

  const chartConfig = {
      Men: { label: "Men", color: "hsl(var(--chart-1))" },
      Women: { label: "Women", color: "hsl(var(--chart-2))" },
  };

  const cardStyle = isMultiTheme ? { background: 'linear-gradient(to right, #a1ffce, #faffd1)' } : {};
  const textColorClass = isMultiTheme ? 'text-card-foreground' : '';

  return (
    <Card
      style={cardStyle}
      className={cn(textColorClass, "flex flex-col", "raised-card")}
    >
      <CardHeader className='pb-2'>
        <CardTitle>Passed Out</CardTitle>
        <CardDescription className={cn(isMultiTheme ? 'text-card-foreground/80' : '')}>Students who completed training</CardDescription>
      </CardHeader>
      <CardContent className="flex-grow flex items-center">
        <div className="flex items-center justify-between gap-4 w-full">
          <div className="flex-1 space-y-1">
            <p className="text-3xl font-bold">{totalPax.toLocaleString()}</p>
             <div className={cn("flex flex-col text-sm", isMultiTheme ? 'text-card-foreground/80' : 'text-muted-foreground')}>
                <div>Men: <span className="font-bold text-lg text-card-foreground">{totalMen.toLocaleString()}</span></div>
                <div>Women: <span className="font-bold text-lg text-card-foreground">{totalWomen.toLocaleString()}</span></div>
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
});
PassOutEnrolledStudentsChart.displayName = 'PassOutEnrolledStudentsChart';
