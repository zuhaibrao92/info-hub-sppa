
"use client"

import { memo, useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Legend, Tooltip, LabelList } from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ChartContainer, ChartTooltipContent } from "@/components/ui/chart";
import { useTheme } from '@/context/theme-context';
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { MoreVertical, Download } from 'lucide-react';
import * as XLSX from 'xlsx';
import { format } from 'date-fns';
import { districtSortOrder } from '@/lib/constants';
import { cn } from '@/lib/utils';


interface CurrentDistrictChartProps {
    chartData: { district: string; men: number; women: number }[];
}

export const CurrentDistrictChart = memo(({ chartData }: CurrentDistrictChartProps) => {
  const { theme } = useTheme();

  const aggregatedData = useMemo(() => {
    const dataMap = new Map<string, { district: string; men: number; women: number }>();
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
  const totalParticipants = totalMen + totalWomen;
  
  const chartConfig = {
    Men: { label: 'Men', color: 'hsl(var(--chart-1))' },
    Women: { label: 'Women', color: 'hsl(var(--chart-2))' },
  }
  
  const isMultiTheme = theme === 'multi';
  const cardStyle = isMultiTheme ? { background: 'linear-gradient(to right, #D4FC79, #96E6A1)' } : {};
  const textColorClass = isMultiTheme ? 'text-card-foreground' : '';

  const handleDownload = () => {
    const dataToExport = aggregatedData.map((item, index) => ({
      'Sr. No.': index + 1,
      'District': item.district,
      'Men': item.men,
      'Women': item.women,
      'Total': item.men + item.women,
    }));

    const totals = dataToExport.reduce((acc, curr) => {
        acc.Men += curr.Men;
        acc.Women += curr.Women;
        acc.Total += curr.Total;
        return acc;
    }, { Men: 0, Women: 0, Total: 0 });

    const footerRow = ['', 'Grand Total', totals.Men, totals.Women, totals.Total];

    const ws = XLSX.utils.json_to_sheet(dataToExport);
    XLSX.utils.sheet_add_aoa(ws, [footerRow], { origin: -1 });

    // Style header and footer
    const range = XLSX.utils.decode_range(ws['!ref'] as string);
    const boldStyle = { font: { bold: true } };
    for(let C = range.s.c; C <= range.e.c; ++C) {
        const headerAddress = XLSX.utils.encode_cell({r: 0, c: C});
        if(ws[headerAddress]) ws[headerAddress].s = boldStyle;
    }
    const totalRowIndex = dataToExport.length + 1;
    for(let C = 0; C < footerRow.length; ++C) {
         const totalCellAddress = XLSX.utils.encode_cell({r: totalRowIndex, c: C});
         if(ws[totalCellAddress]) ws[totalCellAddress].s = boldStyle;
    }

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'DistrictAchievements');
    const today = format(new Date(), 'yyyy-MM-dd');
    XLSX.writeFile(wb, `District_Wise_Achievements_${today}.xlsx`);
  };

  return (
    <Card style={cardStyle} className={cn(textColorClass, "flex flex-col", "raised-card")}>
      <CardHeader>
        <div className="flex justify-between items-start">
            <div>
                <CardTitle>District Wise Achievements (Current)</CardTitle>
                <CardDescription className={cn(isMultiTheme ? 'text-card-foreground/90' : '')}>
                  Total Participants (Pass Out + Ongoing + Submitted): {totalParticipants.toLocaleString()}
                </CardDescription>
            </div>
             <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-8 w-8">
                        <MoreVertical className="h-4 w-4" />
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={handleDownload}>
                        <Download className="mr-2 h-4 w-4" />
                        Download Details
                    </DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>
        </div>
      </CardHeader>
      <CardContent className="flex-grow">
        <ChartContainer config={chartConfig} className="h-[250px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart 
              data={aggregatedData} 
              margin={{ top: 5, right: 10, left: -20, bottom: 5 }}
            >
              <XAxis dataKey="district" tick={{ fontSize: 12, fill: 'hsl(var(--foreground))' }} interval={0} angle={-45} textAnchor="end" height={60} stroke={'hsl(var(--foreground))'}/>
              <YAxis tickFormatter={(value) => value.toLocaleString()} tick={{fontSize: 12, fill: 'hsl(var(--foreground))' }} stroke={'hsl(var(--foreground))'} />
              <Tooltip
                cursor={false}
                content={<ChartTooltipContent indicator="dot" />}
              />
              <Legend wrapperStyle={{fontSize: "0.8rem", color: 'hsl(var(--foreground))'}}/>
              <Bar dataKey="men" stackId="a" fill="var(--color-Men)" radius={[0, 0, 0, 0]}>
                 <LabelList dataKey="men" position="center" className="fill-primary-foreground" fontSize={10} formatter={(value: number) => value > 0 ? value : ''} />
              </Bar>
              <Bar dataKey="women" stackId="a" fill="var(--color-Women)" radius={[4, 4, 0, 0]}>
                 <LabelList dataKey="women" position="center" className="fill-card-foreground" fontSize={10} formatter={(value: number) => value > 0 ? value : ''} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartContainer>
      </CardContent>
    </Card>
  );
});
CurrentDistrictChart.displayName = 'CurrentDistrictChart';
