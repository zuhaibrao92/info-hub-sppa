
"use client";

import { memo, useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Users, UserCheck, UserX, CalendarOff, UserMinus, Clock, ListTree } from 'lucide-react';
import { useTheme } from '@/context/theme-context';
import { cn } from '@/lib/utils';
import { format, subDays } from 'date-fns';

interface AttendanceData {
    enrolled: number;
    absent: number;
    onLeave: number;
    dropouts: number;
    dailyAttendance: number;
}

interface DailyAttendanceCardProps {
    attendanceData: AttendanceData;
    events: number;
    ongoingPax: number;
}

const StatItem = ({ icon: Icon, label, value, tooltipContent, textColorClass, secondaryTextColorClass }: { icon: React.ElementType, label: string, value: number, tooltipContent: string, textColorClass?: string, secondaryTextColorClass?: string }) => (
    <TooltipProvider>
        <Tooltip>
            <TooltipTrigger asChild>
                 <div className="flex items-center gap-2">
                    <Icon className={cn("h-4 w-4", secondaryTextColorClass)} />
                    <div className="flex-1">
                        <p className={cn("text-xs", secondaryTextColorClass)}>{label}</p>
                        <p className={cn("font-bold text-lg", textColorClass)}>{value.toLocaleString()}</p>
                    </div>
                </div>
            </TooltipTrigger>
            <TooltipContent>
                <p>{tooltipContent}</p>
            </TooltipContent>
        </Tooltip>
    </TooltipProvider>
);

export const DailyAttendanceCard = memo(({ attendanceData, events, ongoingPax }: DailyAttendanceCardProps) => {
    const { theme } = useTheme();
    const { enrolled, absent, onLeave, dropouts, dailyAttendance } = attendanceData;
    const [currentDate, setCurrentDate] = useState(new Date());

    useEffect(() => {
        const timer = setInterval(() => setCurrentDate(new Date()), 60000); // Update every minute
        return () => clearInterval(timer);
    }, []);
    
    const isSunday = currentDate.getDay() === 0;
    const displayDate = isSunday ? subDays(currentDate, 1) : currentDate;
    const attendanceLabel = isSunday ? 'OFF Today' : "Today's Attendance";

    const isMultiTheme = theme === 'multi';
    const cardStyle = isMultiTheme ? { background: 'linear-gradient(to right, #4e54c8, #8f94fb)' } : {};
    const textColorClass = isMultiTheme ? 'text-white' : '';
    const secondaryTextColorClass = isMultiTheme ? 'text-white/80' : 'text-muted-foreground';
    const iconColorClass = isMultiTheme ? 'text-white' : 'text-primary';

    const cardTooltip = "Go in data management to see details.";

    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <Card style={cardStyle} className={cn(textColorClass, "flex flex-col", "raised-card")}>
                  <CardHeader className="flex flex-row items-center justify-between p-4 pb-2">
                      <div className="flex flex-col">
                        <CardTitle>Daily Attendance</CardTitle>
                        <p className={cn("text-xs mt-1", secondaryTextColorClass)}>{format(displayDate, "EEEE, dd MMM")}</p>
                      </div>
                      <UserCheck className={cn("h-5 w-5", iconColorClass)} />
                  </CardHeader>
                   <CardContent className="p-4 pt-0 flex-grow grid grid-cols-3 gap-x-2">
                      <div className="col-span-2 grid grid-cols-2 grid-rows-3 gap-y-3 gap-x-2">
                        <StatItem icon={Users} label="Enrolled" value={enrolled} tooltipContent={`Total enrolled students in ongoing batches: ${enrolled}`} textColorClass={textColorClass} secondaryTextColorClass={secondaryTextColorClass} />
                        <StatItem icon={ListTree} label="Events" value={events} tooltipContent={`Total ongoing events/batches: ${events}`} textColorClass={textColorClass} secondaryTextColorClass={secondaryTextColorClass} />
                        <StatItem icon={UserX} label="Absent" value={absent} tooltipContent={`Total absent students: ${absent}`} textColorClass={textColorClass} secondaryTextColorClass={secondaryTextColorClass} />
                        <StatItem icon={CalendarOff} label="On Leave" value={onLeave} tooltipContent={`Total students on leave: ${onLeave}`} textColorClass={textColorClass} secondaryTextColorClass={secondaryTextColorClass} />
                        <StatItem icon={UserMinus} label="Drop-outs" value={dropouts} tooltipContent={`Total drop-out students from ongoing batches: ${dropouts}`} textColorClass={textColorClass} secondaryTextColorClass={secondaryTextColorClass} />
                      </div>

                      <div className="col-span-1 flex flex-col justify-center items-center gap-4 pl-2 border-l border-white/20">
                           <div className="text-center">
                              <p className={cn("text-xs", secondaryTextColorClass)}>Ongoing</p>
                              <p className={cn("font-bold text-2xl", textColorClass)}>{ongoingPax.toLocaleString()}</p>
                          </div>
                           <div className="text-center">
                              <p className={cn("text-xs", secondaryTextColorClass)}>{attendanceLabel}</p>
                              <p className={cn("font-bold text-2xl", textColorClass)}>{dailyAttendance.toLocaleString()}</p>
                          </div>
                      </div>
                  </CardContent>
              </Card>
          </TooltipTrigger>
          <TooltipContent>
            <p>{cardTooltip}</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
});

DailyAttendanceCard.displayName = 'DailyAttendanceCard';
