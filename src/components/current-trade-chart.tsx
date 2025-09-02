
"use client"

import { memo } from 'react';
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Legend, Tooltip, LabelList } from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ChartContainer, ChartTooltipContent } from "@/components/ui/chart";
import { useTheme } from '@/context/theme-context';
import { cn, getRecordStatus } from '@/lib/utils';
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { MoreVertical, Download } from 'lucide-react';
import * as XLSX from 'xlsx';
import { format } from 'date-fns';
import { districtSortOrder } from '@/lib/constants';


interface CurrentTradeChartProps {
    chartData: { name: string; men: number; women: number; pax: number }[];
    records: any[];
}


export const CurrentTradeChart = memo(({ chartData, records }: CurrentTradeChartProps) => {
  const { theme } = useTheme();
  
  const totalMen = chartData.reduce((acc, curr) => acc + curr.men, 0);
  const totalWomen = chartData.reduce((acc, curr) => acc + curr.women, 0);
  const totalParticipants = totalMen + totalWomen;
  
  const isMultiTheme = theme === 'multi';

  const chartConfig = {
    men: { label: 'Men', color: 'hsl(var(--chart-1))' },
    women: { label: 'Women', color: 'hsl(var(--chart-2))' },
  }

  const cardStyle = isMultiTheme ? { background: 'linear-gradient(to right, #6dd5fa, #b2fefa)' } : {};
  const textColorClass = isMultiTheme ? 'text-card-foreground' : '';

  const handleDownloadTradeWise = () => {
    // Aggregate data to ensure each trade is unique
    const aggregatedTrades = new Map<string, { men: number; women: number }>();

    chartData.forEach(item => {
        const tradeName = item.name;
        if (!aggregatedTrades.has(tradeName)) {
            aggregatedTrades.set(tradeName, { men: 0, women: 0 });
        }
        const current = aggregatedTrades.get(tradeName)!;
        current.men += item.men;
        current.women += item.women;
    });

    const dataToExport = Array.from(aggregatedTrades.entries()).map(([name, data], index) => ({
      'Sr. No.': index + 1,
      'Trade Name': name,
      'Men': data.men,
      'Women': data.women,
      'Total': data.men + data.women,
    }));
    
    const totals = dataToExport.reduce((acc, curr) => {
        acc.Men += curr.Men;
        acc.Women += curr.Women;
        acc.Total += curr.Total;
        return acc;
    }, { Men: 0, Women: 0, Total: 0 });

    const footerRow = ['', 'Grand Total', totals.Men, totals.Women, totals.Total];

    const ws = XLSX.utils.json_to_sheet(dataToExport, { header: ['Sr. No.', 'Trade Name', 'Men', 'Women', 'Total'] });
    XLSX.utils.sheet_add_aoa(ws, [footerRow], { origin: -1 });

    const boldStyle = { font: { bold: true } };
    const range = XLSX.utils.decode_range(ws['!ref'] as string);
    for(let C = range.s.c; C <= range.e.c; ++C) {
        const headerAddress = XLSX.utils.encode_cell({r: 0, c: C});
        if(ws[headerAddress]) ws[headerAddress].s = boldStyle;
    }
    const totalRowIndex = dataToExport.length + 1;
    for(let C = range.s.c; C <= range.e.c; ++C) {
         const totalCellAddress = XLSX.utils.encode_cell({r: totalRowIndex, c: C});
         if(ws[totalCellAddress]) ws[totalCellAddress].s = boldStyle;
    }

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'TradeAchievements');
    const today = format(new Date(), 'yyyy-MM-dd');
    XLSX.writeFile(wb, `Trade_Wise_Achievements_${today}.xlsx`);
  };
  
 const handleDownloadCombined = () => {
    // 1. Pivot the data
    const pivotData: { [trade: string]: { [district: string]: { men: number; women: number } } } = {};
    const allTrades = new Set<string>();

    records.forEach(rec => {
        const district = rec.district;
        const trade = rec.trade_name;
        allTrades.add(trade);

        if (!pivotData[trade]) {
            pivotData[trade] = {};
        }
        if (!pivotData[trade][district]) {
            pivotData[trade][district] = { men: 0, women: 0 };
        }
        
        let pax = 0;
        const status = getRecordStatus(rec);
        if (status === 'Passed Out') pax = (rec.enrolled || 0) - (rec.drop_out || 0);
        else if (status === 'Ongoing') pax = rec.ongoing || 0;
        else if (status === 'Submitted') pax = rec.submitted || 0;
        else if (status === 'Upcoming') pax = rec.proposed_pax || 0;

        if ((rec.gender || '').toLowerCase() === 'male') {
            pivotData[trade][district].men += pax;
        } else {
            pivotData[trade][district].women += pax;
        }
    });

    // 2. Build the worksheet structure
    const sortedTrades = Array.from(allTrades).sort((a,b) => a.localeCompare(b));
    const header1 = ["Trade Name"];
    const header2 = [""];
    
    districtSortOrder.forEach(district => {
        header1.push(district, "");
        header2.push("Male", "Female");
    });
    header1.push("Grand Total", "");
    header2.push("Male", "Female");

    const merges = [];
    for (let i = 0; i < districtSortOrder.length + 1; i++) {
        merges.push({ s: { r: 0, c: 1 + i * 2 }, e: { r: 0, c: 2 + i * 2 } });
    }
    merges.push({ s: {r:0, c:0}, e: {r:1, c:0}});


    const body = sortedTrades.map(trade => {
        const row: (string | number)[] = [trade];
        let totalMen = 0;
        let totalWomen = 0;

        districtSortOrder.forEach(district => {
            const data = pivotData[trade]?.[district] || { men: 0, women: 0 };
            row.push(data.men, data.women);
            totalMen += data.men;
            totalWomen += data.women;
        });

        row.push(totalMen, totalWomen);
        return row;
    });

    // 3. Calculate footer totals
    const footer = ["Grand Total"];
    let overallTotalMen = 0;
    let overallTotalWomen = 0;
    for (let i = 0; i < districtSortOrder.length; i++) {
        let districtTotalMen = 0;
        let districtTotalWomen = 0;
        body.forEach(row => {
            districtTotalMen += (row[1 + i * 2] as number);
            districtTotalWomen += (row[2 + i * 2] as number);
        });
        footer.push(districtTotalMen, districtTotalWomen);
        overallTotalMen += districtTotalMen;
        overallTotalWomen += districtTotalWomen;
    }
    footer.push(overallTotalMen, overallTotalWomen);

    // 4. Create worksheet and workbook
    const ws = XLSX.utils.aoa_to_sheet([header1, header2, ...body, footer]);
    ws["!merges"] = merges;
    
    // Styling
    const boldStyle = { font: { bold: true } };
    for (let C = 0; C < header1.length; C++) {
        const h1Cell = XLSX.utils.encode_cell({r: 0, c: C});
        if(ws[h1Cell]) ws[h1Cell].s = boldStyle;
        const h2Cell = XLSX.utils.encode_cell({r: 1, c: C});
        if(ws[h2Cell]) ws[h2Cell].s = boldStyle;
    }
    for (let C = 0; C < footer.length; C++) {
         const fCell = XLSX.utils.encode_cell({r: body.length + 2, c: C});
         if(ws[fCell]) ws[fCell].s = boldStyle;
    }


    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'CombinedDistrictTradeReport');
    const today = format(new Date(), 'yyyy-MM-dd');
    XLSX.writeFile(wb, `Combined_District_Trade_Achievements_${today}.xlsx`);
  };

  return (
    <Card 
      style={cardStyle}
      className={cn(textColorClass, "flex flex-col", "raised-card")}
    >
      <CardHeader>
         <div className="flex justify-between items-start">
            <div>
                <CardTitle>Trade Wise Current Achievements</CardTitle>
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
                    <DropdownMenuItem onClick={handleDownloadTradeWise}>
                        <Download className="mr-2 h-4 w-4" />
                        Download Trade-wise
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={handleDownloadCombined}>
                        <Download className="mr-2 h-4 w-4" />
                        Download Combined
                    </DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>
        </div>
      </CardHeader>
      <CardContent className="flex-grow">
        <ChartContainer config={chartConfig} className="h-[250px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart 
              data={chartData} 
              layout="vertical"
              margin={{ top: 5, right: 10, left: 10, bottom: 5 }}
            >
              <XAxis type="number" hide />
              <YAxis 
                dataKey="name" 
                type="category" 
                tick={{ fontSize: 10, fill: 'hsl(var(--foreground))' }} 
                stroke={'hsl(var(--foreground))'}
                width={80}
                interval={0}
              />
              <Tooltip
                cursor={{fill: 'rgba(0,0,0,0.1)'}}
                content={<ChartTooltipContent indicator="dot" />}
              />
              <Legend wrapperStyle={{
                  fontSize: "0.8rem", 
                  paddingTop: '10px', 
                  color: 'hsl(var(--foreground))'
              }}/>
              <Bar dataKey="men" stackId="a" fill="var(--color-men)">
                 <LabelList dataKey="men" position="center" className="fill-primary-foreground" fontSize={10} formatter={(value: number) => value > 0 ? value : ''} />
              </Bar>
              <Bar dataKey="women" stackId="a" fill="var(--color-women)">
                 <LabelList dataKey="women" position="center" className="fill-primary-foreground" fontSize={10} formatter={(value: number) => value > 0 ? value : ''} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartContainer>
      </CardContent>
    </Card>
  );
});
CurrentTradeChart.displayName = 'CurrentTradeChart';
