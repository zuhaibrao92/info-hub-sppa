
"use client";

import { memo, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useDataContext } from '@/context/data-context';
import { Briefcase, Star, User, CalendarCheck } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { format, isToday } from 'date-fns';
import { getRatingCategory } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { useRouter } from 'next/navigation';
import Link from 'next/link';


const DistrictScoreboardRow = ({ district, avgRating, totalVisits, visitsToday, lastVisitor }: { district: string; avgRating: number; totalVisits: number; visitsToday: number, lastVisitor: string }) => {
    const { colorClass } = getRatingCategory(avgRating);

    return (
        <Link href={`/data-table?status=Ongoing&district=${encodeURIComponent(district)}`} className="block w-full">
            <div className={cn("flex items-center justify-between p-1 rounded-md transition-colors hover:bg-white/20 cursor-pointer", colorClass)}>
                <div className="flex-1">
                    <p className="font-semibold text-sm text-white">{district}</p>
                    <div className="flex items-center gap-2 text-xs text-white/80">
                        <p>
                            {totalVisits} Visit{totalVisits > 1 ? 's' : ''}
                        </p>
                        <p className="flex items-center gap-1">
                            <User className="h-3 w-3" /> {lastVisitor}
                        </p>
                    </div>
                </div>
                {visitsToday > 0 && (
                    <Badge variant="secondary" className="bg-blue-400 text-blue-900 mx-2 text-xs">
                        <CalendarCheck className="h-3 w-3 mr-1" /> {visitsToday} Today
                    </Badge>
                )}
                <div className="flex items-center gap-1 font-bold text-lg text-white">
                    <Star className="h-4 w-4 text-yellow-300" />
                    {avgRating.toFixed(1)}
                </div>
            </div>
        </Link>
    );
};


export const FieldVisitCard = memo(() => {
    const { chartData } = useDataContext();
    const { visitRecords } = chartData;

    const { 
        districtSummary, 
        totalVisits,
        hasPoorRatings,
        tooltipDetails
    } = useMemo(() => {
        if (!visitRecords || visitRecords.length === 0) {
            return { districtSummary: [], totalVisits: 0, hasPoorRatings: false, tooltipDetails: [] };
        }

        const districtData: Record<string, { ratings: number[]; count: number; visitsToday: number; lastVisitor: string; lastVisitDate: Date | null }> = {};
        
        visitRecords.forEach(rec => {
            if (!districtData[rec.district]) {
                districtData[rec.district] = { ratings: [], count: 0, visitsToday: 0, lastVisitor: 'N/A', lastVisitDate: null };
            }
            if (typeof rec.monitoring_rating === 'number') {
                districtData[rec.district].ratings.push(rec.monitoring_rating);
            }
            if (rec.monitoring_visit_date) {
                const visitDate = new Date(rec.monitoring_visit_date);
                if (isToday(visitDate)) {
                    districtData[rec.district].visitsToday++;
                }
                if (!districtData[rec.district].lastVisitDate || visitDate > districtData[rec.district].lastVisitDate!) {
                    districtData[rec.district].lastVisitDate = visitDate;
                    districtData[rec.district].lastVisitor = rec.monitoring_visitor_name || rec.district;
                }
            }
            districtData[rec.district].count++;
        });

        const summary = Object.entries(districtData)
            .map(([district, data]) => {
                const avgRating = data.ratings.length > 0
                    ? data.ratings.reduce((a, b) => a + b, 0) / data.ratings.length
                    : 0;
                return {
                    district,
                    averageRating: avgRating,
                    totalVisits: data.count,
                    visitsToday: data.visitsToday,
                    lastVisitor: data.lastVisitor,
                };
            })
            .sort((a, b) => a.averageRating - b.averageRating); // Sort ascending by rating

        const details = visitRecords
            .map(rec => ({
                district: rec.district,
                centreCode: rec.centre_code,
                rating: rec.monitoring_rating || 0,
                colorClass: getRatingCategory(rec.monitoring_rating).colorClass,
                visitDate: rec.monitoring_visit_date ? new Date(rec.monitoring_visit_date) : new Date(0),
                visitorName: rec.monitoring_visitor_name || 'N/A',
            }))
            .sort((a, b) => a.rating - b.rating);

        const totalVisitCount = summary.reduce((acc, curr) => acc + curr.totalVisits, 0);
        const poorRatingsExist = summary.some(d => getRatingCategory(d.averageRating).category === 'Poor');
        
        return { districtSummary: summary, totalVisits: totalVisitCount, hasPoorRatings: poorRatingsExist, tooltipDetails: details };

    }, [visitRecords]);

    const cardContent = (
         <Card 
            className={cn(
                "raised-card text-white flex flex-col transition-all duration-300",
                 hasPoorRatings 
                    ? "bg-gradient-to-r from-orange-500 to-red-600" 
                    : "bg-gradient-to-r from-slate-700 to-slate-900"
            )}
        >
            <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle>District Scoreboard (Visits: {totalVisits})</CardTitle>
                <Briefcase className="h-5 w-5 text-white" />
            </CardHeader>
            <CardContent className="pt-1 flex-grow space-y-0.5">
                 {districtSummary.length > 0 ? (
                    districtSummary.slice(0, 4).map(d => ( // Show max 4
                        <DistrictScoreboardRow 
                            key={d.district}
                            district={d.district}
                            avgRating={d.averageRating}
                            totalVisits={d.totalVisits}
                            visitsToday={d.visitsToday}
                            lastVisitor={d.lastVisitor}
                        />
                    ))
                 ) : (
                    <div className="flex items-center justify-center h-full py-4">
                        <p className="text-white/80 text-sm">No field visits logged.</p>
                    </div>
                 )}
            </CardContent>
        </Card>
    );

    return (
        <TooltipProvider>
            <Tooltip>
                <TooltipTrigger asChild>{cardContent}</TooltipTrigger>
                <TooltipContent className="p-2 bg-background/90 backdrop-blur-sm border-primary/20 w-auto max-w-lg">
                    {tooltipDetails.length > 0 ? (
                         <div className="max-h-80 overflow-y-auto">
                           <Table>
                             <TableHeader>
                               <TableRow>
                                 <TableHead className="sticky top-0 bg-background/90">Centre Details</TableHead>
                                 <TableHead className="text-center sticky top-0 bg-background/90">Visitor</TableHead>
                                 <TableHead className="text-center sticky top-0 bg-background/90">Rating</TableHead>
                               </TableRow>
                             </TableHeader>
                             <TableBody>
                               {tooltipDetails.map((d, i) => (
                                 <TableRow key={i} className={cn(d.colorClass, "transition-colors")}>
                                   <TableCell className="font-medium">
                                       <div>{d.centreCode}</div>
                                       <div className="text-xs text-muted-foreground">{d.district}</div>
                                       <div className="text-xs text-muted-foreground">{format(d.visitDate, 'dd MMM, yyyy')}</div>
                                   </TableCell>
                                   <TableCell className="text-center">{d.visitorName}</TableCell>
                                   <TableCell className="text-center font-bold">{d.rating.toFixed(1)} / 10</TableCell>
                                 </TableRow>
                               ))}
                             </TableBody>
                           </Table>
                         </div>
                    ) : (
                         <p className="text-sm text-muted-foreground p-4 text-center">No field visits have been logged yet.</p>
                    )}
                </TooltipContent>
            </Tooltip>
        </TooltipProvider>
    );
});

FieldVisitCard.displayName = 'FieldVisitCard';
