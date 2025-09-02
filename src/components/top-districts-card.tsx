
"use client"

import { memo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Award } from 'lucide-react';
import { useTheme } from '@/context/theme-context';
import { cn } from '@/lib/utils';

interface TopDistrictsCardProps {
    topDistrictsData: { name: string; value: number }[];
}

export const TopDistrictsCard = memo(({ topDistrictsData }: TopDistrictsCardProps) => {
  const { theme } = useTheme();
  
  const isMultiTheme = theme === 'multi';
  const cardStyle = isMultiTheme 
    ? { background: 'linear-gradient(to right, #f2709c, #ff9472)' } 
    : {};
  
  const textColorClass = isMultiTheme ? 'text-white' : '';


  return (
    <Card
      style={cardStyle}
      className={cn(textColorClass, "flex flex-col", "raised-card")}
    >
        <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle>Top 5 Districts</CardTitle>
            <Award className="h-5 w-5 text-current" />
        </CardHeader>
        <CardContent className="flex-grow flex flex-col">
            {topDistrictsData && topDistrictsData.length > 0 ? (
                <ol className="space-y-1 text-sm text-current/80">
                    {topDistrictsData.map((district, index) => (
                        <li key={index} className="flex justify-between items-center gap-2">
                            <span className="truncate">
                              <span className="font-semibold text-base">{index + 1}.</span> {district.name}
                            </span>
                            <span className="font-bold text-lg text-current">{district.value.toLocaleString()}</span>
                        </li>
                    ))}
                </ol>
            ) : (
                <p className="text-sm text-current/80 text-center py-4">No district data available.</p>
            )}
        </CardContent>
    </Card>
  );
});

TopDistrictsCard.displayName = 'TopDistrictsCard';
