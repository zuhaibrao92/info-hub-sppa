
"use client"

import { memo, useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Legend, Tooltip, LabelList } from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ChartContainer, ChartTooltipContent } from "@/components/ui/chart";
import { useTheme } from '@/context/theme-context';
import { cn } from '@/lib/utils';
import { districtSortOrder } from '@/lib/constants';


type ChartData = { 
    district: string;
    men: number;
    women: number;
};

interface ConsolidatedDistrictChartProps {
    chartData: ChartData[];
}

export const ConsolidatedDistrictChart = memo(({ chartData }: ConsolidatedDistrictChartProps) => {
  const { theme } = useTheme();

  const aggregatedData = useMemo(() => {
    const dataMap = new Map<string, { district: string, men: number, women: number }>();
    chartData.forEach(item => {
        const existing = dataMap.get(item.district) || { district: item.district, men: 0, women: 0 };
        existing.men += item.men || 0;
        existing.women += item.women || 0;
        dataMap.set(item.district, existing);
    });
    return Array.from(dataMap.values()).sort((a,b) => districtSortOrder.indexOf(a.district) - districtSortOrder.indexOf(b.district));
  }, [chartData]);


  const totalMen = aggregatedData.reduce((acc, curr) => acc + curr.men, 0);
  const totalWomen = aggregatedData.reduce((acc, curr) => acc + curr.women, 0);
  const totalStaff = totalMen + totalWomen;

  const chartConfig = {
    men: { label: 'Men', color: '#3b82f6' }, // Blue
    women: { label: 'Women', color: '#F43F5E' }, // Reddish-pink
  }

  const isMultiTheme = theme === 'multi';
  const cardStyle = isMultiTheme ? { background: 'linear-gradient(to right, #8e2de2, #4a00e0)' } : {};
  const textColorClass = isMultiTheme ? 'text-white' : '';
  const secondaryTextColorClass = isMultiTheme ? 'text-white/80' : 'text-muted-foreground';
  const axisColor = isMultiTheme ? '#E0E0E0' : 'hsl(var(--foreground))';


  return (
    <Card style={cardStyle} className={cn(textColorClass, "h-full flex flex-col", "raised-card")}>
      <CardHeader>
        <CardTitle>District-wise Achievements</CardTitle>
        <CardDescription className={cn(secondaryTextColorClass)}>
          Total Participants: {totalStaff.toLocaleString()}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex-grow">
        <ChartContainer config={chartConfig} className="h-[250px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart 
              data={aggregatedData} 
              margin={{ top: 5, right: 10, left: -20, bottom: 5 }}
            >
              <XAxis dataKey="district" tick={{ fontSize: 12, fill: axisColor }} interval={0} angle={-45} textAnchor="end" height={60} stroke={isMultiTheme ? 'white' : 'hsl(var(--border))'} />
              <YAxis tickFormatter={(value) => value.toLocaleString()} tick={{fontSize: 12, fill: axisColor }} stroke={isMultiTheme ? 'white' : 'hsl(var(--border))'} />
              <Tooltip
                cursor={false}
                content={<ChartTooltipContent indicator="dot" />}
              />
              <Legend wrapperStyle={{fontSize: "0.8rem", color: isMultiTheme ? 'white' : 'hsl(var(--foreground))'}} />
              <Bar dataKey="men" stackId="a" fill="var(--color-men)" radius={[0, 0, 0, 0]}>
                <LabelList dataKey="men" position="center" className="fill-primary-foreground" fontSize={10} formatter={(value: number) => value > 0 ? value : ''} />
              </Bar>
              <Bar dataKey="women" stackId="a" fill="var(--color-women)" radius={[4, 4, 0, 0]}>
                <LabelList dataKey="women" position="center" className="fill-primary-foreground" fontSize={10} formatter={(value: number) => value > 0 ? value : ''} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartContainer>
      </CardContent>
    </Card>
  );
});
ConsolidatedDistrictChart.displayName = 'ConsolidatedDistrictChart';
