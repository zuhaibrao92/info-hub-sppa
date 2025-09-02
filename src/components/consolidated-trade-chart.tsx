
"use client"

import { memo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useTheme } from '@/context/theme-context';
import { cn } from '@/lib/utils';

export const ConsolidatedTradeChart = memo(({ tradeData }: { tradeData: any[] }) => {
  const { theme } = useTheme();
  
  const isMultiTheme = theme === 'multi';
  const cardStyle = isMultiTheme ? { background: 'linear-gradient(to right, #6a11cb, #2575fc)' } : {};
  const textColorClass = isMultiTheme ? 'text-white' : '';
  const secondaryTextColorClass = isMultiTheme ? 'text-white/80' : 'text-muted-foreground';


  return (
    <Card style={cardStyle} className={cn(textColorClass, "flex flex-col", "raised-card")}>
      <CardHeader>
        <CardTitle>Trade-wise Achievements</CardTitle>
        <CardDescription className={cn(secondaryTextColorClass)}>
          Top performing trades across all historical phases.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex-grow flex items-center justify-center p-4">
        {tradeData && tradeData.length > 0 ? (
            <div className="w-full space-y-2">
                {tradeData.slice(0, 5).map((trade, index) => (
                    <div key={index} className="flex items-center gap-4 text-sm">
                        <span className={cn("font-semibold w-6", textColorClass)}>{index + 1}.</span>
                        <div className="flex-1">
                            <p className={cn("font-medium", textColorClass)}>{trade.name}</p>
                        </div>
                        <p className={cn("font-bold text-lg", textColorClass)}>{trade.value.toLocaleString()}</p>
                    </div>
                ))}
            </div>
        ) : (
             <p className={cn("text-center text-sm", isMultiTheme ? 'text-white/90' : 'text-muted-foreground')}>
                Trade analysis will be available soon.
             </p>
        )}
      </CardContent>
    </Card>
  );
});
ConsolidatedTradeChart.displayName = 'ConsolidatedTradeChart';
