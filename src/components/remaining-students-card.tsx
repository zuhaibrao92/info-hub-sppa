

"use client"

import { useMemo, memo } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useDataContext } from '@/context/data-context';
import { Target } from 'lucide-react';
import { ChartContainer, ChartTooltipContent } from './ui/chart';
import { useTheme } from '@/context/theme-context';
import { cn } from '@/lib/utils';
import { districtSortOrder, northDistricts, southDistricts } from '@/lib/constants';


export const RemainingStudentsCard = memo(() => {
  const { theme } = useTheme();
  const { chartData: allData, selectedDistricts, districtTargets } = useDataContext();
  const districtStaffData = allData.overallDistrict;

  const isMultiTheme = theme === 'multi';

  const { remainingMen, remainingWomen, remainingTotal, chartData } = useMemo(() => {
    const totalMen = districtStaffData.reduce((sum: any, item: any) => sum + (item.men || 0), 0);
    const totalWomen = districtStaffData.reduce((sum: any, item: any) => sum + (item.women || 0), 0);
    const totalPax = totalMen + totalWomen;
    
    let overallTarget, targetMen, targetWomen;

    const districtsForTarget = selectedDistricts.includes('All') 
      ? Object.keys(districtTargets) 
      : selectedDistricts.includes('North') 
      ? northDistricts 
      : selectedDistricts.includes('South')
      ? southDistricts
      : selectedDistricts;
      
    targetMen = districtsForTarget.reduce((sum, dist) => sum + (districtTargets[dist]?.men || 0), 0);
    targetWomen = districtsForTarget.reduce((sum, dist) => sum + (districtTargets[dist]?.women || 0), 0);
    overallTarget = targetMen + targetWomen;

    const remainingTotal = Math.max(0, overallTarget - totalPax);
    const remainingMen = Math.max(0, targetMen - totalMen);
    const remainingWomen = Math.max(0, targetWomen - totalWomen);
    

    const data = [
      { name: 'Men', value: remainingMen, fill: 'hsl(var(--chart-4))' },
      { name: 'Women', value: remainingWomen, fill: 'hsl(var(--chart-5))' },
    ];
    return { remainingMen, remainingWomen, remainingTotal, chartData: data };
  }, [districtStaffData, selectedDistricts, allData.districts, districtTargets]);

  const chartConfig = {
    Men: { label: "Men", color: "hsl(var(--chart-4))" },
    Women: { label: "Women", color: "hsl(var(--chart-5))" },
  };

  if (allData.districts.length > 0 && districtStaffData.length === 0) {
    return (
        <Card className='raised-card'>
             <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle>Remaining</CardTitle>
                <Target className="h-5 w-5 text-orange-500" />
            </CardHeader>
            <CardContent>
                <p className="text-muted-foreground">No data available.</p>
            </CardContent>
        </Card>
    )
  }

  const cardStyle = isMultiTheme ? { background: 'linear-gradient(to right, #ff416c, #ff4b2b)' } : {};
  const textColorClass = isMultiTheme ? 'text-white' : '';

  return (
    <Card 
      style={cardStyle}
      className={cn(textColorClass, "flex flex-col", "raised-card")}
    >
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle>Remaining</CardTitle>
        <Target className="h-5 w-5 text-current" />
      </CardHeader>
      <CardContent className="flex-grow flex items-center">
        <div className="flex items-center justify-between gap-4 w-full">
          <div className="flex-1 space-y-1">
            <p className="text-3xl font-bold">{remainingTotal.toLocaleString()}</p>
             <div className="flex flex-col text-sm text-current/80">
              <div>Men: <span className="font-bold text-lg text-current">{remainingMen.toLocaleString()}</span></div>
              <div>Women: <span className="font-bold text-lg text-current">{remainingWomen.toLocaleString()}</span></div>
            </div>
          </div>
          {remainingTotal > 0 && (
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

RemainingStudentsCard.displayName = 'RemainingStudentsCard';
