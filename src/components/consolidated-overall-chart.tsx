
"use client"

import { useMemo, memo } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ChartContainer } from './ui/chart';
import { useTheme } from '@/context/theme-context';
import { cn } from '@/lib/utils';


const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
        const percentValue = (payload[0].percent * 100).toFixed(2);

        return (
            <div className="p-2 text-xs bg-background/90 border rounded-md shadow-lg">
                <p className="font-bold">{`${payload[0].name}: ${payload[0].value.toLocaleString()} (${percentValue}%)`}</p>
            </div>
        );
    }
    return null;
};


export const ConsolidatedOverallChart = memo(({ chartData }: { chartData: any }) => {
  const { theme } = useTheme();
  
  const { totalMen, totalWomen, totalPax, chartData: pieData } = useMemo(() => {
    const totalMen = chartData.men;
    const totalWomen = chartData.women;
    const totalPax = totalMen + totalWomen;
    
    const data = [
      { name: 'Men', value: totalMen, fill: '#3b82f6' }, 
      { name: 'Women', value: totalWomen, fill: '#F43F5E' },
    ];

    return { totalMen, totalWomen, totalPax, chartData: data };
  }, [chartData]);

  const chartConfig = {
      Men: { label: "Men" },
      Women: { label: "Women" },
  };
  
  const isMultiTheme = theme === 'multi';
  const cardStyle = isMultiTheme ? { background: 'linear-gradient(to right, #4facfe, #00f2fe)' } : {};
  const textColor = isMultiTheme ? 'text-white' : '';
  const secondaryTextColor = isMultiTheme ? 'text-white/90' : 'text-muted-foreground';


  return (
    <Card style={cardStyle} className={cn(textColor, "flex flex-col", "raised-card")}>
      <CardHeader>
        <CardTitle>Overall Achievements</CardTitle>
      </CardHeader>
      <CardContent className="flex-grow flex items-center">
        <div className="flex items-center justify-between gap-4 w-full">
            <div className="flex-1 space-y-2">
                <p className="text-3xl md:text-4xl font-bold">{totalPax.toLocaleString()}</p>
                 <div className={cn("flex flex-col text-sm", secondaryTextColor)}>
                    <div>Men: <span className="font-bold text-lg md:text-xl">{totalMen.toLocaleString()}</span></div>
                    <div>Women: <span className="font-bold text-lg md:text-xl">{totalWomen.toLocaleString()}</span></div>
                </div>
            </div>
             {totalPax > 0 && (
                <div className="h-24 w-24 flex-shrink-0">
                  <ChartContainer config={chartConfig} className="h-full w-full">
                    <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                        <Tooltip cursor={true} content={<CustomTooltip />} />
                        <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={25} outerRadius={35} strokeWidth={2}>
                            {pieData.map((entry) => (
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
ConsolidatedOverallChart.displayName = 'ConsolidatedOverallChart';
