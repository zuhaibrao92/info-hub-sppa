
"use client";

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Timer } from 'lucide-react';
import { useTheme } from '@/context/theme-context';
import { cn } from '@/lib/utils';
import { format, differenceInMonths, differenceInDays, addMonths as addMonthsFns } from 'date-fns';
import { useDataContext } from '@/context/data-context';
import { useAuth } from '@/context/auth-context';
import { Dialog, DialogTrigger } from '@/components/ui/dialog';
import { UpdateDeadlineDialog } from './update-deadline-dialog';


const TimeBlock = ({ value, label }: { value: number, label: string }) => (
    <div className="flex flex-col items-center justify-center p-4 rounded-lg bg-white/10 text-center backdrop-blur-sm">
      <div className="h-16 overflow-hidden">
        <p key={value} className="text-5xl font-bold animate-move-up text-red-500">{String(value).padStart(2, '0')}</p>
      </div>
      <p className="text-sm uppercase tracking-wider font-semibold text-red-400">{label}</p>
    </div>
);


export function CountdownTimer() {
  const { theme } = useTheme();
  const { user } = useAuth();
  const { targetDate } = useDataContext();
  const [timeLeft, setTimeLeft] = useState({
    months: 0,
    days: 0,
  });

  useEffect(() => {
    const calculateTimeLeft = () => {
      const now = new Date();
      const end = new Date(targetDate);
      let newTimeLeft = { months: 0, days: 0 };

      if (end > now) {
        const totalMonths = differenceInMonths(end, now);
        const monthMark = addMonthsFns(now, totalMonths);
        const totalDays = differenceInDays(end, monthMark);
        
        newTimeLeft = {
          months: totalMonths,
          days: totalDays,
        };
      }
      return newTimeLeft;
    };

    setTimeLeft(calculateTimeLeft());
    const timer = setInterval(() => {
      setTimeLeft(calculateTimeLeft());
    }, 1000 * 60 * 60); // Update once an hour is enough for month/day

    return () => clearInterval(timer);
  }, [targetDate]);
  
  const isMultiTheme = theme === 'multi';
  const cardStyle = isMultiTheme ? { background: 'linear-gradient(to right, #4facfe, #00f2fe)' } : {};
  const textColor = isMultiTheme ? 'text-white' : '';
  const benchmarkDate = format(new Date(targetDate), "do MMMM, yyyy");
  const isAdmin = user?.role === 'Admin';

  const cardContent = (
    <Card 
      style={cardStyle}
      className={cn(textColor, "flex flex-col raised-card")}
    >
      <CardHeader className="flex flex-row items-center justify-between p-4 md:p-6 pb-2">
        <div>
          <CardTitle className="text-red-500 animate-blink">Time to Hit Target</CardTitle>
           {isAdmin ? (
             <Dialog>
                <DialogTrigger asChild>
                    <CardDescription className="pt-1 font-bold text-red-500 cursor-pointer hover:underline">
                        Benchmark Date: {benchmarkDate}
                    </CardDescription>
                </DialogTrigger>
                <UpdateDeadlineDialog />
             </Dialog>
           ) : (
             <CardDescription className="pt-1 font-bold text-red-500">
                Benchmark Date: {benchmarkDate}
             </CardDescription>
           )}
        </div>
        <Timer className={cn("h-6 w-6", isMultiTheme ? 'text-white' : 'text-primary')} />
      </CardHeader>
      <CardContent className="p-4 md:p-6 pt-0 flex-grow flex flex-col justify-center">
        <div className="grid grid-cols-2 gap-4">
           <TimeBlock value={timeLeft.months} label="Months" />
           <TimeBlock value={timeLeft.days} label="Days" />
        </div>
      </CardContent>
    </Card>
  );

  return cardContent;
}
