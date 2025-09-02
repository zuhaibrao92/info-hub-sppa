
"use client";

import { memo, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Landmark } from 'lucide-react';
import { useTheme } from '@/context/theme-context';
import { cn } from '@/lib/utils';
import { Tooltip, TooltipProvider, TooltipTrigger, TooltipContent } from './ui/tooltip';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';

const formatAmount = (amount: number): string => {
    if (amount >= 1000000) {
        return `${(amount / 1000000).toFixed(1)}M`;
    }
    return amount.toLocaleString();
}

const StatBlock = ({ title, count, amount, isMultiTheme, isGrandTotal = false }: { 
    title: string; 
    count: number; 
    amount: number; 
    isMultiTheme: boolean; 
    isGrandTotal?: boolean; 
}) => (
    <div className={cn("text-center p-2 rounded-lg", isGrandTotal ? 'bg-black/20 col-span-1 sm:col-span-2' : 'bg-black/10')}>
        <h4 className={cn("text-sm font-semibold uppercase tracking-wider", isMultiTheme ? 'text-white/90' : 'text-primary')}>{title}</h4>
        <div className="grid grid-cols-2 divide-x divide-white/20 mt-1">
            <div className="px-1">
                <p className={cn("text-xs", isMultiTheme ? 'text-white/80' : 'text-muted-foreground')}>No(s)</p>
                <p className="font-bold text-lg">{count.toLocaleString()}</p>
            </div>
            <div className="px-1">
                <p className={cn("text-xs", isMultiTheme ? 'text-white/80' : 'text-muted-foreground')}>Amount</p>
                <p className="font-bold text-lg">{formatAmount(amount)}</p>
            </div>
        </div>
    </div>
);

export const RevolvingFundCard = memo(() => {
    const { theme } = useTheme();

    // Actual RF report data from the original report
    const actualRFData = [
        {
            district: "Bahwalnagar",
            agri_no: 1,
            agri_amount: 75000,
            livestock_no: 0,
            livestock_amount: 0,
            enterprise_no: 325,
            enterprise_amount: 20460000,
            passout_no: 306,
            passout_amount: 19130000,
            total_disbursement_no: 632,
            total_disbursement_amount: 39665000
        },
        {
            district: "DG Khan",
            agri_no: 887,
            agri_amount: 49870000,
            livestock_no: 464,
            livestock_amount: 23510000,
            enterprise_no: 41,
            enterprise_amount: 2080000,
            passout_no: 1205,
            passout_amount: 64260000,
            total_disbursement_no: 2597,
            total_disbursement_amount: 139720000
        },
        {
            district: "Bahawalpur",
            agri_no: 31,
            agri_amount: 2086000,
            livestock_no: 202,
            livestock_amount: 13418000,
            enterprise_no: 36,
            enterprise_amount: 2320000,
            passout_no: 454,
            passout_amount: 29923000,
            total_disbursement_no: 723,
            total_disbursement_amount: 47747000
        },
        {
            district: "Bhakkar",
            agri_no: 0,
            agri_amount: 0,
            livestock_no: 176,
            livestock_amount: 9430000,
            enterprise_no: 122,
            enterprise_amount: 6360000,
            passout_no: 328,
            passout_amount: 19175000,
            total_disbursement_no: 626,
            total_disbursement_amount: 34965000
        },
        {
            district: "Khushab",
            agri_no: 0,
            agri_amount: 0,
            livestock_no: 59,
            livestock_amount: 3020000,
            enterprise_no: 256,
            enterprise_amount: 13480000,
            passout_no: 325,
            passout_amount: 17235000,
            total_disbursement_no: 640,
            total_disbursement_amount: 33735000
        },
        {
            district: "Layyah",
            agri_no: 410,
            agri_amount: 25020000,
            livestock_no: 41,
            livestock_amount: 2755000,
            enterprise_no: 122,
            enterprise_amount: 7070000,
            passout_no: 270,
            passout_amount: 15900000,
            total_disbursement_no: 843,
            total_disbursement_amount: 50745000
        },
        {
            district: "Mianwali",
            agri_no: 0,
            agri_amount: 0,
            livestock_no: 320,
            livestock_amount: 15275000,
            enterprise_no: 49,
            enterprise_amount: 2355000,
            passout_no: 312,
            passout_amount: 17510000,
            total_disbursement_no: 681,
            total_disbursement_amount: 35140000
        },
        {
            district: "Muzaffargarh",
            agri_no: 70,
            agri_amount: 4160000,
            livestock_no: 1,
            livestock_amount: 40000,
            enterprise_no: 760,
            enterprise_amount: 35822000,
            passout_no: 923,
            passout_amount: 45068000,
            total_disbursement_no: 1754,
            total_disbursement_amount: 85090000
        },
        {
            district: "Rahimyar Khan",
            agri_no: 215,
            agri_amount: 15325000,
            livestock_no: 20,
            livestock_amount: 1100000,
            enterprise_no: 44,
            enterprise_amount: 2770000,
            passout_no: 330,
            passout_amount: 20560000,
            total_disbursement_no: 609,
            total_disbursement_amount: 39755000
        },
        {
            district: "Rajanpur",
            agri_no: 738,
            agri_amount: 37820000,
            livestock_no: 11,
            livestock_amount: 580000,
            enterprise_no: 192,
            enterprise_amount: 9395000,
            passout_no: 651,
            passout_amount: 32735000,
            total_disbursement_no: 1592,
            total_disbursement_amount: 80030000
        }
    ];

    const summary = useMemo(() => {
        const totals = actualRFData.reduce((acc, curr) => {
            acc.agri_no += curr.agri_no || 0;
            acc.agri_amount += curr.agri_amount || 0;
            acc.livestock_no += curr.livestock_no || 0;
            acc.livestock_amount += curr.livestock_amount || 0;
            acc.enterprise_no += curr.enterprise_no || 0;
            acc.enterprise_amount += curr.enterprise_amount || 0;
            acc.passout_no += curr.passout_no || 0;
            acc.passout_amount += curr.passout_amount || 0;
            return acc;
        }, {
            agri_no: 0, agri_amount: 0, livestock_no: 0, livestock_amount: 0,
            enterprise_no: 0, enterprise_amount: 0, passout_no: 0, passout_amount: 0
        });

        const grandTotalCount = totals.agri_no + totals.livestock_no + totals.enterprise_no + totals.passout_no;
        const grandTotalAmount = totals.agri_amount + totals.livestock_amount + totals.enterprise_amount + totals.passout_amount;
        
        return {
            agriculture: { count: totals.agri_no, amount: totals.agri_amount },
            livestock: { count: totals.livestock_no, amount: totals.livestock_amount },
            enterprise: { count: totals.enterprise_no, amount: totals.enterprise_amount },
            passout: { count: totals.passout_no, amount: totals.passout_amount },
            grandTotal: { count: grandTotalCount, amount: grandTotalAmount },
        };
    }, []);

    const isMultiTheme = theme === 'multi';
    const cardStyle = isMultiTheme ? { background: 'linear-gradient(to right, #00c6ff, #0072ff)' } : {};
    const textColorClass = isMultiTheme ? 'text-white' : '';

    const cardContent = (
        <Card
            style={cardStyle}
            className={cn(textColorClass, "flex flex-col", "raised-card")}
        >
            <CardHeader className="flex flex-row items-center justify-between p-4 pb-2">
                <CardTitle>Revolving Fund Disbursement</CardTitle>
                <Landmark className="h-5 w-5 text-current" />
            </CardHeader>
            <CardContent className="flex-grow p-4 pt-2 flex flex-col justify-center">
                <div className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 gap-2">
                        <StatBlock title="Agriculture" count={summary.agriculture.count} amount={summary.agriculture.amount} isMultiTheme={isMultiTheme} />
                        <StatBlock title="Livestock" count={summary.livestock.count} amount={summary.livestock.amount} isMultiTheme={isMultiTheme} />
                        <StatBlock title="Enterprises" count={summary.enterprise.count} amount={summary.enterprise.amount} isMultiTheme={isMultiTheme} />
                        <StatBlock title="IRM Pass-out" count={summary.passout.count} amount={summary.passout.amount} isMultiTheme={isMultiTheme} />
                    </div>
                    <div className="pt-2 grid grid-cols-1 sm:grid-cols-2">
                        <StatBlock title="Grand Total" count={summary.grandTotal.count} amount={summary.grandTotal.amount} isMultiTheme={isMultiTheme} isGrandTotal />
                    </div>
                </div>
            </CardContent>
        </Card>
    );

    return (
        <TooltipProvider>
            <Tooltip>
                <TooltipTrigger asChild>{cardContent}</TooltipTrigger>
                <TooltipContent className="p-2 bg-background/90 backdrop-blur-sm border-primary/20 w-auto max-w-lg">
                    <div className="max-h-80 overflow-y-auto">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="sticky top-0 bg-background/90">District</TableHead>
                                    <TableHead className="text-right sticky top-0 bg-background/90">Total No(s)</TableHead>
                                    <TableHead className="text-right sticky top-0 bg-background/90">Total Amount (PKR)</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {actualRFData.map((d) => (
                                    <TableRow key={d.district}>
                                        <TableCell className="font-medium">{d.district}</TableCell>
                                        <TableCell className="text-right font-mono">{d.total_disbursement_no?.toLocaleString() || '0'}</TableCell>
                                        <TableCell className="text-right font-mono">{d.total_disbursement_amount?.toLocaleString() || '0'}</TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </div>
                </TooltipContent>
            </Tooltip>
        </TooltipProvider>
    );
});

RevolvingFundCard.displayName = 'RevolvingFundCard';
