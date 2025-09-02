

"use client";

import { memo, useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useDataContext, ChartData } from '@/context/data-context';
import { useAuth } from '@/context/auth-context';
import { Eye, TrendingUp, Activity, RefreshCw, MapPin, ListTree, CalendarCheck } from 'lucide-react';
const OverallEnrolledChart = dynamic(() => import('@/components/overall-enrolled-chart').then(m => m.OverallEnrolledChart), { ssr: false, loading: () => <Skeleton className="h-full w-full" /> });
const PassOutEnrolledStudentsChart = dynamic(() => import('@/components/pass-out-enrolled-students-chart').then(m => m.PassOutEnrolledStudentsChart), { ssr: false, loading: () => <Skeleton className="h-full w-full" /> });
const OngoingEnrolledStudentsChart = dynamic(() => import('@/components/ongoing-enrolled-students-chart').then(m => m.OngoingEnrolledStudentsChart), { ssr: false, loading: () => <Skeleton className="h-full w-full" /> });
const SubmittedEnrolledStudentsChart = dynamic(() => import('@/components/submitted-enrolled-students-chart').then(m => m.SubmittedEnrolledStudentsChart), { ssr: false, loading: () => <Skeleton className="h-full w-full" /> });
import { RemainingStudentsCard } from '@/components/remaining-students-card';
import { DropoutChart } from '@/components/dropout-chart';
import { InvoiceStatusCard } from '@/components/invoice-status-card';
import { TopDistrictsCard } from '@/components/top-districts-card';
import { CountdownTimer } from '@/components/countdown-timer';
import { DailyAttendanceCard } from '@/components/daily-attendance-card';
const CurrentTradeChart = dynamic(() => import('@/components/current-trade-chart').then(m => m.CurrentTradeChart), { ssr: false, loading: () => <Skeleton className="h-64 w-full" /> });
const CurrentDistrictChart = dynamic(() => import('@/components/current-district-chart').then(m => m.CurrentDistrictChart), { ssr: false, loading: () => <Skeleton className="h-64 w-full" /> });
import { UpcomingBatchesCard } from '@/components/upcoming-batches-card';
import { ExpectedPassoutsCard } from '@/components/expected-passouts-card';
import { FieldVisitCard } from '@/components/field-visit-card';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { formatDistanceToNow } from 'date-fns';
import { Skeleton } from './ui/skeleton';
import { QuarterlyPerformanceCard } from './quarterly-performance-card';
import { RevolvingFundCard } from './revolving-fund-card';
import { PipelineTracker } from './pipeline-tracker';
import { Tooltip, TooltipProvider, TooltipContent, TooltipTrigger } from './ui/tooltip';
import { NewlyStartedCentersCard } from '@/components/newly-started-centers-card';

const MapCard = dynamic(() => import('@/components/MapCard').then(mod => mod.MapCard), {
    ssr: false,
    loading: () => <Skeleton className="h-full w-full" />,
});


/**
 * Renders the dashboard content for the current project phase (Phase-5).
 * It includes various charts and metric cards summarizing the current state.
 * @param {object} props - The component props.
 * @param {ChartData} props.chartData - The processed data for rendering charts.
 * @param {any[]} props.records - The filtered records for the current view.
 */
export const CurrentPhaseDashboard = memo(({ chartData, records }: { chartData: ChartData, records: any[] }) => {
    const { user } = useAuth();
    const { selectedDistricts: selectedDistrict, allRecords, setChartData, refreshRecords, loading, lastRefreshed } = useDataContext();
    const [timeAgo, setTimeAgo] = useState('');
    const isAdminUser = user?.role === 'Admin';
    const totalOngoingEvents = chartData.totalOngoingEvents || 0;
    const totalSubmittedEvents = chartData.totalSubmittedEvents || 0;
    const totalUpcomingEvents = chartData.upcomingDistrict.reduce((sum, d) => sum + d.events, 0);
    const totalPassedOutEvents = chartData.passOutDistrict.reduce((sum, d) => sum + d.events, 0);


    useEffect(() => {
      if (chartData) {
        setChartData(chartData);
      }
    }, [chartData, setChartData]);

    useEffect(() => {
        const updateTimaAgo = () => {
            if (lastRefreshed) {
                setTimeAgo(formatDistanceToNow(lastRefreshed, { addSuffix: true }));
            }
        };
        
        updateTimaAgo(); // Initial call
        const intervalId = setInterval(updateTimaAgo, 60000); // Update every minute

        return () => clearInterval(intervalId);
    }, [lastRefreshed]);


    // Show a "No Data" message if logged in but no records exist for the current phase.
    if (allRecords.length === 0 && user) {
       return (
          <div className="text-center p-6">
              <Card className="flex flex-col items-center justify-center p-12 text-center bg-card border-dashed border-2">
                  <h2 className="text-2xl font-bold text-primary/80">No Data Available For Current Phase</h2>
                  <p className="text-muted-foreground mb-6">There is currently no data in the database for Phase-5. Please use the "Manage Data" section to add new records.</p>
                   <div className="animate-pulse text-primary/50">
                      <svg className="w-12 h-12" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                  </div>
              </Card>
          </div>
        )
    }
    
    const getViewTitle = () => {
        if (selectedDistrict.includes('All')) return 'All Districts';
        if (selectedDistrict.includes('North')) return 'North Region';
        if (selectedDistrict.includes('South')) return 'South Region';
        return selectedDistrict.join(', ');
    }

    return (
        <div className="flex flex-col gap-4">
            <Card className="p-3 bg-muted/30 border">
                 <div className="flex flex-col lg:flex-row lg:justify-between lg:items-center gap-3">
                    <div className="flex-1">
                        <div className="flex items-center gap-4">
                            <h2 className="text-xl font-bold tracking-tight">Current Phase (Phase-5)</h2>
                            <div className="flex-1">
                                <PipelineTracker
                                    upcomingCount={totalUpcomingEvents}
                                    submittedCount={totalSubmittedEvents}
                                    ongoingCount={totalOngoingEvents}
                                    passedOutCount={totalPassedOutEvents}
                                />
                            </div>
                        </div>
                        {lastRefreshed && (
                          <p className="text-xs text-muted-foreground mt-1">
                            Last updated: {timeAgo}
                          </p>
                        )}
                    </div>
                     <div className="flex items-center gap-4">
                        <div className="flex items-center gap-2 bg-gradient-to-r from-purple-400 to-pink-500 text-white px-3 py-1 rounded-full shadow-md animate-blink">
                            <Eye className="h-4 w-4" />
                            <p className="text-sm font-semibold tracking-wide">
                                View: {getViewTitle()}
                            </p>
                        </div>
                         <TooltipProvider>
                            <Tooltip>
                                <TooltipTrigger asChild>
                                     <Button variant="ghost" size="icon" onClick={() => refreshRecords({ silent: true, useCache: false })} disabled={loading}>
                                       <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} />
                                    </Button>
                                </TooltipTrigger>
                                <TooltipContent>
                                    <p>Refresh Data</p>
                                </TooltipContent>
                            </Tooltip>
                         </TooltipProvider>
                    </div>
                 </div>
            </Card>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4" style={{gridAutoRows: 'minmax(150px, auto)'}}>
                <OverallEnrolledChart />
                <PassOutEnrolledStudentsChart />
                <OngoingEnrolledStudentsChart events={totalOngoingEvents} />
                <SubmittedEnrolledStudentsChart events={totalSubmittedEvents} />
                <NewlyStartedCentersCard records={records} />
                <RemainingStudentsCard />
                <DropoutChart />
                <TopDistrictsCard topDistrictsData={chartData.currentPhaseTrendingTrades} />
                {isAdminUser && <InvoiceStatusCard />}
                <CountdownTimer />
                <DailyAttendanceCard attendanceData={chartData.attendanceData} events={totalOngoingEvents} ongoingPax={chartData.totalOngoingPax} />
                <UpcomingBatchesCard />
                <ExpectedPassoutsCard />
                <FieldVisitCard />
                <QuarterlyPerformanceCard />
                <RevolvingFundCard />
                <Card className="flex flex-col p-0 overflow-hidden lg:col-span-2 min-h-[380px] raised-card">
                   <MapCard records={chartData.ongoingDistrict} />
                </Card>
            </div>

             <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mt-4">
                <CurrentTradeChart chartData={chartData.overallTrade} records={records} />
                <CurrentDistrictChart chartData={chartData.overallDistrict} />
            </div>
        </div>
    );
});
CurrentPhaseDashboard.displayName = 'CurrentPhaseDashboard';
