"use client"

import { useMemo, memo } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useDataContext } from '@/context/data-context';
import { Calendar } from 'lucide-react';
import { ChartContainer, ChartTooltipContent } from './ui/chart';
import { useTheme } from '@/context/theme-context';
import { cn } from '@/lib/utils';
import {
  Tooltip as ShadTooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { MapPin } from 'lucide-react';

interface NewlyStartedCentersCardProps {
  records: any[];
}

export const NewlyStartedCentersCard = memo(({ records }: NewlyStartedCentersCardProps) => {
  const { theme } = useTheme();
  const isMultiTheme = theme === 'multi';

  const { totalCenters, totalPax, districtBreakdown, recentCenters, chartData } = useMemo(() => {
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);
    
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    
    const dayBeforeYesterday = new Date(today);
    dayBeforeYesterday.setDate(dayBeforeYesterday.getDate() - 2);

    // Filter records for centers started in the last 3 days
    const newlyStartedRecords = records.filter(record => {
      if (!record.start_date) return false;
      
      const startDate = new Date(record.start_date);
      startDate.setUTCHours(0, 0, 0, 0);
      
      return startDate >= dayBeforeYesterday && startDate <= today;
    });

    // Calculate totals
    const totalCenters = newlyStartedRecords.length;
    const totalPax = newlyStartedRecords.reduce((sum, record) => sum + (record.enrolled || 0), 0);

    // Group by district
    const districtMap = new Map();
    newlyStartedRecords.forEach(record => {
      const district = record.district;
      if (!districtMap.has(district)) {
        districtMap.set(district, {
          district,
          centers: 0,
          pax: 0,
          trades: new Set()
        });
      }
      
      const entry = districtMap.get(district);
      entry.centers += 1;
      entry.pax += record.enrolled || 0;
      entry.trades.add(record.trade_name);
    });

    const districtBreakdown = Array.from(districtMap.values()).map(entry => ({
      ...entry,
      trades: Array.from(entry.trades)
    }));

    // Get recent centers for tooltip
    const recentCenters = newlyStartedRecords
      .sort((a, b) => new Date(b.start_date).getTime() - new Date(a.start_date).getTime())
      .slice(0, 10)
      .map(record => ({
        code: record.centre_code,
        district: record.district,
        trade: record.trade_name,
        pax: record.enrolled || 0,
        startDate: record.start_date
      }));

    // Create chart data for visualization
    const data = [
      { name: 'Centers', value: totalCenters, fill: 'hsl(var(--chart-1))' },
      { name: 'Pax', value: totalPax, fill: 'hsl(var(--chart-2))' },
    ];

    return { totalCenters, totalPax, districtBreakdown, recentCenters, chartData: data };
  }, [records]);

  const chartConfig = {
    Centers: { label: "Centers", color: "hsl(var(--chart-1))" },
    Pax: { label: "Pax", color: "hsl(var(--chart-2))" },
  };

  if (records.length === 0) {
    return (
        <Card className='raised-card h-full'>
             <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle>Newly Started Centers</CardTitle>
                <Calendar className="h-5 w-5 text-blue-500" />
            </CardHeader>
            <CardContent className="flex-grow flex items-center justify-center">
                <p className="text-muted-foreground">No data available.</p>
            </CardContent>
        </Card>
    )
  }

  const textColorClass = isMultiTheme ? 'text-white' : '';

  // Add gradient background for multi-theme like other cards
  const cardStyle = isMultiTheme ? { 
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 25%, #f093fb 50%, #f5576c 75%, #4facfe 100%)'
  } : {};

  const detailContent = (
    <div className="space-y-3">
      {districtBreakdown.length > 0 ? (
        <>
          <div className="space-y-2">
            <h4 className="font-semibold text-sm border-b pb-1">Newly Started Centers (Last 3 Days)</h4>
            {districtBreakdown.map((district) => (
              <div key={district.district} className="text-sm space-y-1">
                <div className="font-medium flex items-center gap-2 text-primary">
                  <MapPin className="h-3 w-3" />
                  {district.district}
                </div>
                <div className="ml-5 text-xs space-y-1">
                  <div className="flex justify-between">
                    <span>Centers: <span className="font-semibold">{district.centers}</span></span>
                    <span>Pax: <span className="font-semibold">{district.pax}</span></span>
                  </div>
                  <div className="text-xs text-muted-foreground">
                    Trades: {district.trades.join(', ')}
                  </div>
                </div>
              </div>
            ))}
          </div>
          
          <div className="space-y-2">
            <h4 className="font-semibold text-sm border-b pb-1">Recent Batch Details</h4>
            <div className="max-h-32 overflow-y-auto space-y-2">
              {recentCenters.map((center, index) => (
                <div key={index} className="text-xs space-y-1 p-2 bg-muted/30 rounded border-l-2 border-primary/30">
                  <div className="flex justify-between items-start">
                    <span className="font-mono font-semibold text-primary">{center.code}</span>
                    <span className="text-xs text-muted-foreground">{new Date(center.startDate).toLocaleDateString()}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div>District: <span className="font-medium">{center.district}</span></div>
                    <div>Trade: <span className="font-medium">{center.trade}</span></div>
                    <div>Pax: <span className="font-medium">{center.pax}</span></div>
                    <div>Batch: <span className="font-medium">#{index + 1}</span></div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      ) : (
        <p className="text-sm text-muted-foreground p-4 text-center">No newly started centers in the last 3 days.</p>
      )}
    </div>
  );

  return (
    <>
      {/* Desktop View with Tooltip */}
      <div className="hidden md:block h-full">
        <TooltipProvider>
          <ShadTooltip>
            <TooltipTrigger asChild>
              <Card 
                style={cardStyle}
                className={cn(textColorClass, "flex flex-col h-full", "raised-card")}
              >
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle>Newly Started Centers</CardTitle>
                  <Calendar className="h-5 w-5 text-current" />
                </CardHeader>
                <CardContent className="flex-grow flex items-center justify-between">
                  <div className="flex items-center justify-between gap-4 w-full">
                    <div className="flex-1 space-y-2">
                      <div className="text-center">
                        <p className="text-4xl font-bold">{totalCenters.toLocaleString()}</p>
                        <p className="text-sm text-current/80 font-medium">Total Centers</p>
                      </div>
                      
                      <div className="flex justify-center gap-4 text-xs">
                        <div className="text-center">
                          <p className="font-bold text-lg text-current">{Math.ceil(totalPax * 0.6)}</p>
                          <p className="text-current/70">Men</p>
                        </div>
                        <div className="text-center">
                          <p className="font-bold text-lg text-current">{Math.ceil(totalPax * 0.4)}</p>
                          <p className="text-current/70">Women</p>
                        </div>
                      </div>
                      
                      <div className="text-center pt-1">
                        <p className="text-lg font-semibold text-current">{totalPax.toLocaleString()}</p>
                        <p className="text-xs text-current/70">Total Pax</p>
                      </div>
                    </div>
                    {totalCenters > 0 && (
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
            </TooltipTrigger>
            <TooltipContent className="p-4 bg-background/90 backdrop-blur-sm border-primary/20 max-w-md">
              {detailContent}
            </TooltipContent>
          </ShadTooltip>
        </TooltipProvider>
      </div>

      {/* Mobile View - Just show the card */}
      <div className="block md:hidden h-full">
        <Card 
          style={cardStyle}
          className={cn(textColorClass, "flex flex-col h-full", "raised-card")}
        >
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle>Newly Started Centers</CardTitle>
            <Calendar className="h-5 w-5 text-current" />
          </CardHeader>
          <CardContent className="flex-grow flex items-center justify-between">
            <div className="flex items-center justify-between gap-4 w-full">
              <div className="flex-1 space-y-2">
                <div className="text-center">
                  <p className="text-4xl font-bold">{totalCenters.toLocaleString()}</p>
                  <p className="text-sm text-current/80 font-medium">Total Centers</p>
                </div>
                
                <div className="flex justify-center gap-4 text-xs">
                  <div className="text-center">
                    <p className="font-bold text-lg text-current">{Math.ceil(totalPax * 0.6)}</p>
                    <p className="text-current/70">Men</p>
                  </div>
                  <div className="text-center">
                    <p className="font-bold text-lg text-current">{Math.ceil(totalPax * 0.4)}</p>
                    <p className="text-current/70">Women</p>
                  </div>
                </div>
                
                <div className="text-center pt-1">
                  <p className="text-lg font-semibold text-current">{totalPax.toLocaleString()}</p>
                  <p className="text-xs text-current/70">Total Pax</p>
                </div>
              </div>
              {totalCenters > 0 && (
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
      </div>
    </>
  );
});

NewlyStartedCentersCard.displayName = 'NewlyStartedCentersCard';
