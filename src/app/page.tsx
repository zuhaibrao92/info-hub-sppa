

"use client";

import { useMemo, useState } from 'react';
import { useDataContext, ChartData } from '@/context/data-context';
import { getConsolidatedData, processDashboardData } from '@/lib/utils';
import { useAuth } from '@/context/auth-context';
import { MainLayout } from '@/components/main-layout';
import { DistrictSlicerPanel } from '@/components/district-slicer-panel';
import { MainHeader } from '@/components/main-header';
import Link from 'next/link';
import { northDistricts, southDistricts } from '@/lib/constants';
import { DashboardSkeleton } from '@/components/dashboard-skeleton';
import { useTheme } from '@/context/theme-context';
import { cn } from '@/lib/utils';
import { AlertTriangle, WifiOff, UploadCloud } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { LoadingSpinner } from '@/components/loading-spinner';
import dynamic from 'next/dynamic';
import { Suspense } from 'react';
const PublicConsolidatedView = dynamic(() => import('@/components/public-consolidated-view').then(m => m.PublicConsolidatedView), { ssr: false });
const CurrentPhaseDashboard = dynamic(() => import('@/components/current-phase-dashboard').then(m => m.CurrentPhaseDashboard), { ssr: false, loading: () => <DashboardSkeleton /> });
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useToast } from '@/hooks/use-toast';
import { seedPhaseSummaries } from '@/lib/firebase/firestore';


function DashboardContent() {
  const { selectedDistricts, allRecords, fetchError, loading, refreshRecords, initialDataLoaded, phaseSummaries } = useDataContext();
  const { user } = useAuth();
  const { theme } = useTheme();

  const filteredRecords = useMemo(() => {
    if (!initialDataLoaded || selectedDistricts.length === 0) return allRecords;
    if (selectedDistricts.includes('All')) return allRecords;
    if (selectedDistricts.includes('North')) return allRecords.filter(r => northDistricts.includes(r.district));
    if (selectedDistricts.includes('South')) return allRecords.filter(r => southDistricts.includes(r.district));

    return allRecords.filter(r => selectedDistricts.includes(r.district));
  }, [selectedDistricts, allRecords, initialDataLoaded]);


  const processedData = useMemo(() => {
    if (!initialDataLoaded) return null;
    return processDashboardData(filteredRecords, allRecords, selectedDistricts);
  }, [filteredRecords, allRecords, selectedDistricts, initialDataLoaded]);
  
  const consolidatedData = useMemo(() => {
    if (!initialDataLoaded) return null;
    return getConsolidatedData(phaseSummaries, allRecords, selectedDistricts);
  }, [phaseSummaries, allRecords, selectedDistricts, initialDataLoaded]);
  
  if (fetchError) {
    return (
       <div className="flex flex-col items-center justify-center p-12 text-center bg-background h-screen">
            <Card className="p-8 max-w-lg text-center">
                <AlertTriangle className="mx-auto h-12 w-12 text-destructive mb-4" />
                <h2 className="text-2xl font-bold text-destructive">Connection Error</h2>
                <p className="text-muted-foreground mt-2 mb-6">{fetchError}</p>
                <Button onClick={() => refreshRecords({ silent: false, useCache: false })} disabled={loading}>
                    {loading ? <LoadingSpinner /> : 'Retry Connection'}
                </Button>
            </Card>
        </div>
    )
  }

  const PageContent = (
    <div className="p-4 space-y-4">
       <DistrictSlicerPanel />
      
      {loading || !initialDataLoaded || !processedData || !consolidatedData ? (
        <DashboardSkeleton />
      ) : (
        <>
          <Suspense fallback={<DashboardSkeleton />}>
            <PublicConsolidatedView consolidatedData={consolidatedData} />
          </Suspense>
          <Suspense fallback={<DashboardSkeleton />}>
            <CurrentPhaseDashboard 
              chartData={processedData as ChartData} 
              records={filteredRecords}
            />
          </Suspense>
        </>
      )}
    </div>
  );

  if (!user) {
    const footerClasses = cn(
        "text-center p-2 text-sm text-white/80",
        theme === 'multi' ? 'multi-theme-credit-bar' : 'credit-bar'
    );
    return (
      <div className="flex flex-col min-h-screen bg-background">
          <MainHeader isSidebarOpen={false} setIsSidebarOpen={() => {}} />
          <main className="flex-1">
            {PageContent}
          </main>
          <footer className={footerClasses}>
             <Link href="/help">Designed & Developed by Zee Solution & Software</Link>
          </footer>
      </div>
    );
  }

  return (
    <MainLayout>
        {PageContent}
    </MainLayout>
  );
}

export default function Dashboard() {
  return <DashboardContent />;
}
