

"use client"

import { useMemo, memo } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useDataContext } from '@/context/data-context';
import { ChartContainer, ChartTooltipContent } from './ui/chart';
import { useTheme } from '@/context/theme-context';
import { cn } from '@/lib/utils';
import { Dialog, DialogTrigger } from './ui/dialog';
import { UpdateTargetDialog } from './update-target-dialog';
import { useAuth } from '@/context/auth-context';
import { northDistricts, southDistricts } from '@/lib/constants';


export const OverallEnrolledChart = memo(() => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const { chartData: allData, selectedDistricts, districtTargets } = useDataContext();
  const districtStaffData = allData.overallDistrict;

  const isMultiTheme = theme === 'multi';
  const isAdmin = user?.role === 'Admin';
  
  const { totalMen, totalWomen, totalPax, remainingMen, remainingWomen, remainingTotal, overallTarget, chartData } = useMemo(() => {
    const totalMen = districtStaffData.reduce((sum, item: any) => sum + (item.men || 0), 0);
    const totalWomen = districtStaffData.reduce((sum, item: any) => sum + (item.women || 0), 0);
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
      { name: 'Men', value: totalMen, fill: 'hsl(var(--chart-1))' },
      { name: 'Women', value: totalWomen, fill: 'hsl(var(--chart-2))' },
    ];

    return { totalMen, totalWomen, totalPax, remainingMen, remainingWomen, remainingTotal, overallTarget, chartData: data };
  }, [districtStaffData, selectedDistricts, allData.districts, districtTargets]);

  const chartConfig = {
      Men: { label: "Men", color: "hsl(var(--chart-1))" },
      Women: { label: "Women", color: "hsl(var(--chart-2))" },
  };

  if (allData.districts.length > 0 && districtStaffData.length === 0) {
    return (
        <Card className="flex flex-col raised-card">
             <CardHeader className="p-4 pb-2">
                <CardTitle>Overall Achievements</CardTitle>
            </CardHeader>
            <CardContent className="p-4 pt-0 flex-grow flex items-center justify-center">
                <p className="text-muted-foreground">No data available.</p>
            </CardContent>
        </Card>
    )
  }
  
  const cardStyle = isMultiTheme ? { background: 'linear-gradient(to right, #4facfe, #00f2fe)' } : {};
  const textColor = isMultiTheme ? 'text-white' : '';

  const TargetDisplay = () => (
    <p className={cn("pt-1 font-semibold text-sm text-current/80", isAdmin && "cursor-pointer hover:underline")}>
        Target 🎯: {overallTarget.toLocaleString()}
    </p>
  );

  return (
    <Card 
      style={cardStyle}
      className={cn(textColor, "flex flex-col", "raised-card")}
    >
      <CardHeader className="p-4 pb-2">
        <CardTitle>Overall Achievements</CardTitle>
        {isAdmin ? (
            <Dialog>
                <DialogTrigger asChild>
                    <div><TargetDisplay /></div>
                </DialogTrigger>
                <UpdateTargetDialog />
            </Dialog>
        ) : (
            <TargetDisplay />
        )}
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
});
OverallEnrolledChart.displayName = 'OverallEnrolledChart';
