

'use client';

import React, { createContext, useState, useContext, ReactNode, useEffect, useCallback, useRef } from 'react';
import { getRecords, RecordData, clearRecordsCache, getTargetsConfig, updateTargetsConfig, ConfigData, DistrictTargets, getPhaseSummaries, PhaseSummary, getRevolvingFundData, RevolvingFundData } from '@/lib/firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { districtSortOrder } from '@/lib/constants';

type ViewMode = 'overall' | 'district';

/**
 * Defines the shape of the aggregated data used for rendering charts across the dashboard.
 * This ensures type safety and consistency for chart components.
 */
export interface ChartData {
  districts: { name: string, target_men: number, target_women: number }[];
  overallDistrict: any[];
  overallTrade: any[];
  passOutDistrict: any[];
  passOutTrade: any[];
  ongoingDistrict: any[];
  ongoingTrade: any[];
  submittedDistrict: any[];
  submittedTrade: any[];
  enrolledDistrict: any[];
  enrolledTrade: any[];
  dropoutDistrict: any[];
  dropoutTrade: any[];
  upcomingDistrict: any[];
  upcomingTrade: any[];
  expectedPassoutsThisMonth: any[];
  expectedPassoutsNextMonth: any[];
  expectedPassoutsAfterNextMonth: any[];
  totalOngoingEvents: number;
  totalSubmittedEvents: number;
  paidPax: number;
  pendingPax: number;
  currentPhaseTrendingTrades: any[];
  totalOngoingPax: number;
  attendanceData: {
      enrolled: number;
      absent: number;
      onLeave: number;
      dropouts: number;
      dailyAttendance: number;
  };
  visitRecords: any[];
   quarterlyData: {
    q1: { achievement: number; target: number; breakdown: any[] };
    q2: { achievement: number; target: number; breakdown: any[] };
    q3: { achievement: number; target: number; breakdown: any[] };
    q4: { achievement: number; target: number; breakdown: any[] };
  };
}

const initialChartData: ChartData = {
    districts: [],
    overallDistrict: [],
    overallTrade: [],
    passOutDistrict: [],
    passOutTrade: [],
    ongoingDistrict: [],
    ongoingTrade: [],
    submittedDistrict: [],
    submittedTrade: [],
    enrolledDistrict: [],
    enrolledTrade: [],
    dropoutDistrict: [],
    dropoutTrade: [],
    upcomingDistrict: [],
    upcomingTrade: [],
    expectedPassoutsThisMonth: [],
    expectedPassoutsNextMonth: [],
    expectedPassoutsAfterNextMonth: [],
    totalOngoingEvents: 0,
    totalSubmittedEvents: 0,
    paidPax: 0,
    pendingPax: 0,
    currentPhaseTrendingTrades: [],
    totalOngoingPax: 0,
    attendanceData: {
        enrolled: 0,
        absent: 0,
        onLeave: 0,
        dropouts: 0,
        dailyAttendance: 0
    },
    visitRecords: [],
    quarterlyData: {
        q1: { achievement: 0, target: 1500, breakdown: [] },
        q2: { achievement: 0, target: 1500, breakdown: [] },
        q3: { achievement: 0, target: 1500, breakdown: [] },
        q4: { achievement: 0, target: 1500, breakdown: [] },
    },
};

interface DataContextType {
  chartData: ChartData;
  setChartData: (data: ChartData) => void;
  selectedDistricts: string[];
  setSelectedDistricts: (districts: string[]) => void;
  allRecords: RecordData[];
  setAllRecords: (records: RecordData[]) => void;
  phaseSummaries: PhaseSummary[];
  revolvingFundData: RevolvingFundData[];
  viewMode: ViewMode;
  setViewMode: (mode: ViewMode) => void;
  loading: boolean;
  initialDataLoaded: boolean;
  refreshRecords: (options?: { silent?: boolean; useCache?: boolean }) => Promise<void>;
  isSidebarOpen: boolean;
  setIsSidebarOpen: (isOpen: boolean) => void;
  isCommDrawerOpen: boolean;
  setIsCommDrawerOpen: (isOpen: boolean) => void;
  fetchError: string | null;
  lastRefreshed: Date | null;
  targetDate: string;
  setTargetDate: (date: string) => void;
  districtTargets: DistrictTargets;
  updateOverallTargets: (totalMen: number, totalWomen: number) => void;
}

const DataContext = createContext<DataContextType | undefined>(undefined);

// --- Global State for Data Persistence ---
let globalRecords: RecordData[] | null = null;
let globalPhaseSummaries: PhaseSummary[] | null = null;
let globalRevolvingFundData: RevolvingFundData[] | null = null;
let globalConfig: ConfigData | null = null;
let globalDataLoaded = false;
let isRefreshing = false;


export const DataProvider = ({ children }: { children: ReactNode }) => {
  const [chartData, setChartData] = useState<ChartData>(initialChartData);
  const [selectedDistricts, setSelectedDistricts] = useState<string[]>(['All']);
  const [allRecords, setAllRecords] = useState<RecordData[]>(globalRecords || []);
  const [phaseSummaries, setPhaseSummaries] = useState<PhaseSummary[]>(globalPhaseSummaries || []);
  const [revolvingFundData, setRevolvingFundData] = useState<RevolvingFundData[]>(globalRevolvingFundData || []);
  const [viewMode, setViewMode] = useState<ViewMode>('overall');
  const [loading, setLoading] = useState(!globalDataLoaded);
  const [initialDataLoaded, setInitialDataLoaded] = useState(globalDataLoaded);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isCommDrawerOpen, setIsCommDrawerOpen] = useState(false);
  const [lastRefreshed, setLastRefreshed] = useState<Date | null>(null);
  
  const [targetDate, setTargetDateState] = useState(globalConfig?.targetDate || "2026-03-15T00:00:00");
  const [districtTargets, setDistrictTargets] = useState<DistrictTargets>(globalConfig?.districtTargets || {});
  
  const { toast } = useToast();
  const backgroundRefreshRef = useRef<NodeJS.Timeout | null>(null);

  const setAndPersistConfig = (config: ConfigData) => {
      setTargetDateState(config.targetDate);
      setDistrictTargets(config.districtTargets);
      globalConfig = config;
  };
  
  const setAndPersistRecords = (records: RecordData[]) => {
      setAllRecords(records);
      globalRecords = records;
  };

  const setAndPersistSummaries = (summaries: PhaseSummary[]) => {
      setPhaseSummaries(summaries);
      globalPhaseSummaries = summaries;
  }
  
  const setAndPersistRevolvingFund = (data: RevolvingFundData[]) => {
      setRevolvingFundData(data);
      globalRevolvingFundData = data;
  }

  const updateOverallTargets = async (totalMen: number, totalWomen: number) => {
    const newTargets: DistrictTargets = {};
    const menPerDistrict = Math.round(totalMen / districtSortOrder.length);
    const womenPerDistrict = Math.round(totalWomen / districtSortOrder.length);
    
    districtSortOrder.forEach(district => {
        newTargets[district] = { men: menPerDistrict, women: womenPerDistrict };
    });

    try {
        await updateTargetsConfig({ districtTargets: newTargets });
        setDistrictTargets(newTargets);
        toast({
            title: "Project Targets Updated",
            description: `The new targets have been distributed across all districts.`,
        });
    } catch (error) {
        toast({ variant: "destructive", title: "Update Failed", description: "Could not save new targets." });
    }
  };

  const setTargetDate = async (date: string) => {
    try {
        await updateTargetsConfig({ targetDate: date });
        setTargetDateState(date);
        toast({
            title: "Deadline Updated",
            description: "The project target date has been changed.",
        });
    } catch (error) {
        toast({ variant: "destructive", title: "Update Failed", description: "Could not save the new deadline." });
    }
  };

  const refreshRecords = useCallback(async (options?: { silent?: boolean; useCache?: boolean }) => {
    if (isRefreshing) return;
    isRefreshing = true;
    
    if (!options?.silent) setLoading(true);
    setFetchError(null);
    const startTime = Date.now();

    try {
        const [records, config, summaries, revolvingFund] = await Promise.all([
            getRecords(options?.useCache),
            getTargetsConfig(),
            getPhaseSummaries(),
            getRevolvingFundData(),
        ]);
        
        setAndPersistSummaries(summaries);
        setAndPersistRecords(records);
        setAndPersistConfig(config);
        setAndPersistRevolvingFund(revolvingFund);

        if (!initialDataLoaded) {
           setInitialDataLoaded(true);
           globalDataLoaded = true;
        }
        setLastRefreshed(new Date());

        if (!options?.silent) {
            toast({
                title: "Data Refreshed",
                description: "The dashboard data has been successfully updated.",
            });
        }
    } catch (error: any) {
        console.error("Failed to fetch data from Firestore", error);
        let errorMessage = "An unknown network error occurred. Please check your connection and try again.";
        if (typeof error.message === 'string' && error.message.includes("Cloud Firestore backend")) {
            errorMessage = "Unable to connect to the database. This may be due to a network issue.";
        }
        
        setFetchError(errorMessage);
        if (!options?.silent) {
            toast({
                variant: "destructive",
                title: "Data Load Failed",
                description: "Could not fetch the latest data from the database.",
            });
        }
    } finally {
        const elapsedTime = Date.now() - startTime;
        const minLoadingTime = 500;
        if (!options?.silent) {
            if (elapsedTime < minLoadingTime) {
                await new Promise(resolve => setTimeout(resolve, minLoadingTime - elapsedTime));
            }
            setLoading(false);
        }
        isRefreshing = false;
    }
  }, [toast, initialDataLoaded]);


  useEffect(() => {
    if (!initialDataLoaded) {
      refreshRecords({ silent: false, useCache: true });
    }
    
    if (backgroundRefreshRef.current) clearInterval(backgroundRefreshRef.current);
    backgroundRefreshRef.current = setInterval(() => {
        refreshRecords({ silent: true, useCache: false });
    }, 2 * 60 * 1000); // every 2 minutes

    return () => {
        if (backgroundRefreshRef.current) clearInterval(backgroundRefreshRef.current);
    };
  }, [initialDataLoaded, refreshRecords]);
  
  return (
    <DataContext.Provider value={{ 
      chartData, setChartData, 
      selectedDistricts, setSelectedDistricts,
      allRecords, setAllRecords,
      phaseSummaries,
      revolvingFundData,
      viewMode, setViewMode,
      loading,
      initialDataLoaded,
      refreshRecords,
      isSidebarOpen, setIsSidebarOpen,
      isCommDrawerOpen, setIsCommDrawerOpen,
      fetchError,
      lastRefreshed,
      targetDate, setTargetDate,
      districtTargets, updateOverallTargets
    }}>
      {children}
    </DataContext.Provider>
  );
};

export const useDataContext = () => {
  const context = useContext(DataContext);
  if (context === undefined) {
    throw new Error('useDataContext must be used within a DataProvider');
  }
  return context;
};
