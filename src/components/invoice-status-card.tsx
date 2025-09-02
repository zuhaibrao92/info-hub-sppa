
"use client"

import { useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useDataContext } from '@/context/data-context';
import { useAuth } from '@/context/auth-context';
import { Receipt } from 'lucide-react';
import { useTheme } from '@/context/theme-context';
import { cn } from '@/lib/utils';

export function InvoiceStatusCard() {
  const { theme } = useTheme();
  const { user } = useAuth();
  const { chartData } = useDataContext();
  const isAdmin = user?.role === 'Admin';
  
  const isMultiTheme = theme === 'multi';

  const { paid, pending } = useMemo(() => {
    return {
      paid: chartData.paidPax || 0,
      pending: chartData.pendingPax || 0,
    };
  }, [chartData.paidPax, chartData.pendingPax]);

  const paidGrossAmount = paid * 60000;
  const readyForInvoiceCost = pending * 60000;
  
  const cardStyle = isMultiTheme ? { background: 'linear-gradient(to right, #4ca1af, #c4e0e5)' } : {};
  const textColorClass = isMultiTheme ? 'text-card-foreground' : '';

  const cardContent = (
    <Card
      style={cardStyle}
      className={cn(textColorClass, "flex flex-col", "raised-card")}
    >
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle>Invoice Status (by Pax)</CardTitle>
        <Receipt className="h-5 w-5 text-primary" />
      </CardHeader>
      <CardContent className="flex-grow flex flex-col justify-center">
        <div className="space-y-2">
            <div className="flex justify-between items-baseline">
                <p className="text-sm font-medium">Paid:</p>
                <p className="text-3xl font-bold">{paid.toLocaleString()}</p>
            </div>
            <div className="flex justify-between items-baseline">
                <p className="text-sm font-medium">Ready:</p>
                <p className="text-3xl font-bold">{pending.toLocaleString()}</p>
            </div>
        </div>
      </CardContent>
    </Card>
  );

  if (!isAdmin) {
    return cardContent;
  }

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>{cardContent}</TooltipTrigger>
        <TooltipContent className="p-2 bg-background/90 backdrop-blur-sm border-primary/20">
          <div>
            <h4 className="font-bold text-center text-primary mb-2">Financial Summary</h4>
            <div className="space-y-2 text-sm">
                <div className="p-2 rounded bg-green-100 dark:bg-green-900/50">
                    <p className="font-semibold text-green-800 dark:text-green-300">Paid Gross Amount (PKR)</p>
                    <p className="text-lg font-bold text-green-900 dark:text-green-200">{paidGrossAmount.toLocaleString()}</p>
                </div>
                 <div className="p-2 rounded bg-orange-100 dark:bg-orange-900/50">
                    <p className="font-semibold text-orange-800 dark:text-orange-300">Ready for Invoice (PKR)</p>
                    <p className="text-lg font-bold text-orange-900 dark:text-orange-200">{readyForInvoiceCost.toLocaleString()}</p>
                </div>
            </div>
          </div>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
