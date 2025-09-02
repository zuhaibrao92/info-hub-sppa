

import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"
import { districtSortOrder, northDistricts, southDistricts } from './constants';
import { startOfMonth, endOfMonth, isWithinInterval, addMonths } from 'date-fns';
import { RecordData, PhaseSummary } from "./firebase/firestore";


export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export const toTitleCase = (str: string) => {
  if (!str) return '';
  return str
    .trim()
    .replace(/\s+/g, ' ') // Replace multiple spaces with a single space
    .replace(
      /\w\S*/g,
      (txt) => txt.charAt(0).toUpperCase() + txt.substr(1).toLowerCase()
    );
};

/**
 * Generates a two-letter acronym from a trade name.
 * e.g., "Dress Designing" becomes "DD"
 * e.g., "Handicraft" becomes "HA"
 * @param tradeName The full name of the trade.
 * @returns A two-letter uppercase acronym.
 */
export const generateAcronym = (tradeName: string): string => {
    if (!tradeName) return '';
    const words = tradeName.trim().split(/\s+/);
    if (words.length > 1) {
        return (words[0].charAt(0) + words[1].charAt(0)).toUpperCase();
    }
    // For single-word trades, take the first two letters.
    return tradeName.substring(0, 2).toUpperCase();
};


// --- Business Logic ---
/**
 * Determines the current status of a record based on its dates and pax counts.
 * This is the single source of truth for batch status calculation.
 * @param record - The record object to evaluate.
 * @returns 'Passed Out', 'Ongoing', 'Submitted', or 'Upcoming'.
 */
export const getRecordStatus = (record: Partial<RecordData>): 'Passed Out' | 'Ongoing' | 'Submitted' | 'Upcoming' => {
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);

    if (record.start_date) {
        const dStartDate = new Date(record.start_date);
        const dEndDate = record.end_date ? new Date(record.end_date) : null;
        if (dEndDate && today >= dEndDate) {
            return "Passed Out";
        }
        return "Ongoing";
    }

    if (record.proposed_pax && record.proposed_pax > 0) {
        return "Upcoming";
    }

    return "Submitted";
};


// --- Calculation Cache ---
const calculationCache = new Map<string, { timestamp: number; data: any }>();
const CALC_CACHE_TTL = 5 * 60 * 1000; // 5 minutes

const cacheManager = {
    get: (key: string) => {
        const entry = calculationCache.get(key);
        if (entry && (Date.now() - entry.timestamp < CALC_CACHE_TTL)) {
            return entry.data;
        }
        calculationCache.delete(key);
        return null;
    },
    set: (key: string, data: any) => {
        if (calculationCache.size > 100) { // Auto-cleanup
            const oldestKey = calculationCache.keys().next().value;
            calculationCache.delete(oldestKey);
        }
        calculationCache.set(key, { timestamp: Date.now(), data });
    },
    clear: () => calculationCache.clear()
};

// Helper to aggregate data for a given set of records
const aggregateRecords = (records: any[]) => {
    const districtMap: Map<string, { district: string; men: number; women: number }> = new Map();
    const tradeMap: Map<string, { name: string; men: number; women: number }> = new Map();

    records.forEach(item => {
        const districtName = item.district === 'Dera Ghazi Khan' ? 'DG Khan(Tribal Area)' : item.district;
        const tradeName = toTitleCase(item.trade_name || 'Unknown');

        // Aggregate by district
        if (!districtMap.has(districtName)) {
            districtMap.set(districtName, { district: districtName, men: 0, women: 0 });
        }
        const districtEntry = districtMap.get(districtName)!;
        districtEntry.men += item.men || 0;
        districtEntry.women += item.women || 0;

        // Aggregate by trade
        if (!tradeMap.has(tradeName)) {
            tradeMap.set(tradeName, { name: tradeName, men: 0, women: 0 });
        }
        const tradeEntry = tradeMap.get(tradeName)!;
        tradeEntry.men += item.men || 0;
        tradeEntry.women += item.women || 0;
    });

    return { districtMap, tradeMap };
};


/**
 * Calculates and returns aggregated data for the consolidated (historical) view.
 * @param {PhaseSummary[]} phaseSummaries - The historical data fetched from the database.
 * @param {any[]} allRecords - All records from the database, used for calculating current phase pass-outs.
 * @param {string[]} selectedDistricts - The currently selected districts/region filter.
 * @returns {object} An object containing aggregated data for overall stats, districts, trades, and trending trades.
 */
export const getConsolidatedData = (phaseSummaries: PhaseSummary[], allRecords: any[], selectedDistricts: string[] = ['All']) => {
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);

    // Current phase pass-out data from live records
    const currentPhasePassOuts = allRecords.map(row => {
        const startDate = row.start_date ? new Date(row.start_date) : null;
        if (!startDate) return { district: row.district, men: 0, women: 0, trade_name: row.trade_name };

        const endDate = row.end_date ? new Date(row.end_date) : null;
        if (endDate && today >= endDate) { // Passed Out
            const passOutValue = (row.enrolled || 0) - (row.drop_out || 0);
            const isMale = (row.gender || '').toLowerCase() === 'male';
            const isFemale = (row.gender || '').toLowerCase() === 'female';
            return {
                district: row.district,
                men: isMale ? passOutValue : 0,
                women: isFemale ? passOutValue : 0,
                trade_name: row.trade_name
            };
        }
        return { district: row.district, men: 0, women: 0, trade_name: row.trade_name };
    }).filter(d => d.men > 0 || d.women > 0);

    // Combine historical and current pass-outs
    let combinedData = [...phaseSummaries, ...currentPhasePassOuts];
    
    // Filter combined data based on selectedDistricts
    if (selectedDistricts && !selectedDistricts.includes('All')) {
        const districtsToFilter = selectedDistricts.includes('North') ? northDistricts : selectedDistricts.includes('South') ? southDistricts : selectedDistricts;
        combinedData = combinedData.filter(r => districtsToFilter.includes(r.district));
    }
    
    const { districtMap, tradeMap } = aggregateRecords(combinedData);
        
    const districtData = Array.from(districtMap.values());
    
    const tradeData = Array.from(tradeMap.values()).map(d => ({ ...d, value: d.men + d.women })).sort((a,b) => b.value - a.value);

    const topDistricts = districtData
        .map(d => ({ name: d.district, value: d.men + d.women }))
        .sort((a, b) => b.value - a.value)
        .slice(0, 5);

    const overall = districtData.reduce((acc, curr) => {
        acc.men += curr.men;
        acc.women += curr.women;
        return acc;
    }, { men: 0, women: 0 });
    
    return {
        districtData: districtData.sort((a,b) => districtSortOrder.indexOf(a.district) - districtSortOrder.indexOf(b.district)),
        tradeData: tradeData,
        topDistricts: topDistricts,
        overall,
    };
};

/**
 * Gets a qualitative category and corresponding CSS class for a numerical rating.
 * @param {number | null | undefined} rating - The numerical rating from 1 to 10.
 * @returns An object with the category ("Good", "Satisfactory", "Poor") and a TailwindCSS color class.
 */
export const getRatingCategory = (rating: number | null | undefined) => {
    if (rating === null || rating === undefined) {
      return { category: 'N/A', colorClass: '' };
    }
    if (rating <= 4) {
      return { category: 'Poor', colorClass: 'bg-red-500/20' };
    }
    if (rating <= 7) {
      return { category: 'Satisfactory', colorClass: 'bg-yellow-500/20' };
    }
    return { category: 'Good', colorClass: 'bg-green-500/20' };
};


/**
 * Processes raw records to calculate all necessary aggregated data for the main dashboard.
 * @param {any[]} filteredRecords - The records filtered by the current district/region selection.
 * @param {any[]} allRecords - All records, used for calculating total district count.
 * @param {string[]} selectedDistricts - The currently selected districts/region filter.
 * @returns {object} A comprehensive ChartData object for the dashboard.
 */
export const processDashboardData = (filteredRecords: any[], allRecords: any[], selectedDistricts: string[]) => {
    const dataFingerprint = filteredRecords.reduce((acc, r) => acc + (r.id || '') + (r.end_date || '') + (r.ongoing || 0) + (r.submitted || 0), '');
    const cacheKey = `dashboardData-${selectedDistricts.join('-')}-${filteredRecords.length}-${dataFingerprint}`;
    const cachedData = cacheManager.get(cacheKey);
    if (cachedData) {
        return cachedData;
    }
    
    const submittedRecords: any[] = [];
    const ongoingRecords: any[] = [];
    const passOutRecords: any[] = [];
    const upcomingRecords: any[] = [];
    const visitRecords: any[] = [];
    
    const expectedPassoutsThisMonth: any[] = [];
    const expectedPassoutsNextMonth: any[] = [];
    const expectedPassoutsAfterNextMonth: any[] = [];

    const now = new Date();
    const thisMonth = { start: startOfMonth(now), end: endOfMonth(now) };
    const nextMonth = { start: startOfMonth(addMonths(now, 1)), end: endOfMonth(addMonths(now, 1)) };
    const afterNextMonth = { start: startOfMonth(addMonths(now, 2)), end: endOfMonth(addMonths(now, 2)) };
    
    let paidPax = 0;
    let pendingPax = 0;
    
    let enrolledInOngoing = 0;
    let absentInOngoing = 0;
    let onLeaveInOngoing = 0;
    let dropOutsInOngoing = 0;

    const quarterlyAchievements: { [key: string]: { achievement: number; target: number; breakdown: Map<string, { pax: number; target: number }> } } = {
        q1: { achievement: 0, target: 1500, breakdown: new Map() }, // Jul-Sep
        q2: { achievement: 0, target: 1500, breakdown: new Map() }, // Oct-Dec
        q3: { achievement: 0, target: 1500, breakdown: new Map() }, // Jan-Mar
        q4: { achievement: 0, target: 1500, breakdown: new Map() }, // Apr-Jun
    };

    filteredRecords.forEach(row => {
        const status = getRecordStatus(row);
        let pax = 0;
        let relevantDate: Date | null = null;
        
        switch(status) {
            case 'Passed Out':
                pax = (row.enrolled || 0) - (row.drop_out || 0);
                passOutRecords.push(row);
                if (row.invoice_status === 'Paid') {
                    paidPax += pax;
                } else {
                    pendingPax += pax;
                }
                relevantDate = row.start_date ? new Date(row.start_date) : null;
                break;
            case 'Ongoing':
                pax = row.ongoing || 0;
                ongoingRecords.push(row);
                enrolledInOngoing += row.enrolled || 0;
                absentInOngoing += row.absent || 0;
                onLeaveInOngoing += row.on_leave || 0;
                dropOutsInOngoing += row.drop_out || 0;
                relevantDate = row.start_date ? new Date(row.start_date) : null;
                if (row.end_date) {
                    const endDate = new Date(row.end_date);
                    if (isWithinInterval(endDate, thisMonth)) expectedPassoutsThisMonth.push(row);
                    else if (isWithinInterval(endDate, nextMonth)) expectedPassoutsNextMonth.push(row);
                    else if (isWithinInterval(endDate, afterNextMonth)) expectedPassoutsAfterNextMonth.push(row);
                }
                break;
            case 'Submitted':
                pax = row.submitted || 0;
                submittedRecords.push(row);
                relevantDate = row.proposed_date ? new Date(row.proposed_date) : new Date(); // Fallback to now
                break;
             case 'Upcoming':
                upcomingRecords.push(row);
                break;
        }
        
        if(row.monitoring_visit_date) {
            visitRecords.push(row);
        }
        
        if (relevantDate && status !== 'Upcoming') {
            const month = relevantDate.getMonth(); // 0-11
            let quarterKey: keyof typeof quarterlyAchievements | null = null;
            if (month >= 6 && month <= 8) quarterKey = 'q1';
            else if (month >= 9 && month <= 11) quarterKey = 'q2';
            else if (month >= 0 && month <= 2) quarterKey = 'q3';
            else if (month >= 3 && month <= 5) quarterKey = 'q4';

            if (quarterKey) {
                const quarter = quarterlyAchievements[quarterKey];
                quarter.achievement += pax;
                const districtBreakdown = quarter.breakdown;
                if (!districtBreakdown.has(row.district)) {
                    districtBreakdown.set(row.district, { pax: 0, target: 150 });
                }
                districtBreakdown.get(row.district)!.pax += pax;
            }
        }
    });
    
    const enrolledRecords = [...ongoingRecords, ...passOutRecords];
    const dropoutRecords = [...ongoingRecords, ...passOutRecords];

    const aggregateDataForStatus = (data: any[], status: 'pass_out' | 'ongoing' | 'submitted' | 'enrolled' | 'drop_out' | 'upcoming' | 'expected_passout') => {
      const districtMap = new Map<string, { men: number; women: number; events: number; pax: number }>();
      const tradeMap = new Map<string, { men: number; women: number; pax: number }>();

      data.forEach(row => {
        const districtName = row.district;
        const tradeName = toTitleCase((row.trade_name || 'Unknown').trim());
        const isMale = (row.gender || '').toLowerCase() === 'male';
        
        if (!districtMap.has(districtName)) {
            districtMap.set(districtName, { men: 0, women: 0, events: 0, pax: 0 });
        }
        if (!tradeMap.has(tradeName)) {
            tradeMap.set(tradeName, { men: 0, women: 0, pax: 0 });
        }
        
        const districtEntry = districtMap.get(districtName)!;
        const tradeEntry = tradeMap.get(tradeName)!;

        let men = 0;
        let women = 0;
        let events = 1;
        let pax = 0;
        
        switch (status) {
            case 'pass_out':
            case 'expected_passout':
                pax = (row.enrolled || 0) - (row.drop_out || 0);
                if (isMale) men = pax; else women = pax;
                break;
            case 'upcoming':
                 pax = row.proposed_pax || 0;
                 if(isMale) men = pax; else women = pax;
                break;
            case 'submitted':
                pax = row.submitted || 0;
                if (isMale) men = pax; else women = pax;
                break;
            case 'ongoing':
                pax = row.ongoing || 0;
                if (isMale) men = pax; else women = pax;
                break;
            case 'enrolled':
                pax = row.enrolled || 0;
                if (isMale) men = pax; else women = pax;
                events = 0;
                break;
            case 'drop_out':
                pax = row.drop_out || 0;
                if (isMale) men = pax; else women = pax;
                events = 0;
                break;
        }
         
        districtEntry.men += men;
        districtEntry.women += women;
        districtEntry.events += events;
        districtEntry.pax += pax;

        tradeEntry.men += men;
        tradeEntry.women += women;
        tradeEntry.pax += pax;
      });

      return {
        districtData: Array.from(districtMap.entries()).map(([district, data]) => ({ district, ...data })),
        tradeData: Array.from(tradeMap.entries()).map(([name, data]) => ({ name, ...data })),
      };
    };
    
    const { districtData: passOutDistrict, tradeData: passOutTrade } = aggregateDataForStatus(passOutRecords, 'pass_out');
    const { districtData: ongoingDistrict, tradeData: ongoingTrade } = aggregateDataForStatus(ongoingRecords, 'ongoing');
    const { districtData: submittedDistrict, tradeData: submittedTrade } = aggregateDataForStatus(submittedRecords, 'submitted');
    const { districtData: enrolledDistrict, tradeData: enrolledTrade } = aggregateDataForStatus(enrolledRecords, 'enrolled');
    const { districtData: dropoutDistrict, tradeData: dropoutTrade } = aggregateDataForStatus(dropoutRecords, 'drop_out');
    const { districtData: upcomingDistrict, tradeData: upcomingTrade } = aggregateDataForStatus(upcomingRecords, 'upcoming');
    
    const { districtData: expectedPassoutsThisMonthData } = aggregateDataForStatus(expectedPassoutsThisMonth, 'expected_passout');
    const { districtData: expectedPassoutsNextMonthData } = aggregateDataForStatus(expectedPassoutsNextMonth, 'expected_passout');
    const { districtData: expectedPassoutsAfterNextMonthData } = aggregateDataForStatus(expectedPassoutsAfterNextMonth, 'expected_passout');


    const aggregateOverall = (datasets: any[][], key: 'district' | 'name') => {
        const aggregationMap = new Map<string, { men: number; women: number; pax: number }>();

        datasets.flat().forEach(item => {
            const identifier = item[key] || 'Unknown';
            if (!aggregationMap.has(identifier)) {
                aggregationMap.set(identifier, { men: 0, women: 0, pax: 0 });
            }
            const existing = aggregationMap.get(identifier)!;
            existing.men += item.men || 0;
            existing.women += item.women || 0;
            existing.pax += item.pax || 0;
        });

        return Array.from(aggregationMap.entries()).map(([identifier, values]) => ({
            [key]: identifier,
            ...values
        })).sort((a, b) => {
            if (key === 'district') {
                 const indexA = districtSortOrder.indexOf(a.district);
                 const indexB = districtSortOrder.indexOf(b.district);
                 if (indexA !== -1 && indexB !== -1) return indexA - indexB;
                 return (a[key] as string).localeCompare(b[key] as string);
            }
            return (b.pax || 0) - (a.pax || 0); // Sort trades by pax descending
        });
    };
    
    const overallDistrict = aggregateOverall([passOutDistrict, ongoingDistrict, submittedDistrict], 'district');
    const overallTrade = aggregateOverall([passOutTrade, ongoingTrade, submittedTrade], 'name');
    
    const currentPhaseAllTrades = aggregateOverall([passOutTrade, ongoingTrade, submittedTrade, upcomingTrade], 'name');

    const currentPhaseTrendingTrades = currentPhaseAllTrades.map(trade => ({
      name: trade.name,
      value: trade.pax
    }))
    .filter(t => t.name !== 'Various' && t.name !== 'Unknown')
    .sort((a, b) => b.value - a.value)
    .slice(0, 5);
    
    const totalOngoingEvents = ongoingDistrict.reduce((sum, row) => sum + (row.events || 0), 0);
    const totalSubmittedEvents = submittedDistrict.reduce((sum, row) => sum + (row.events || 0), 0);
    
    const districts = [...new Set(allRecords.map(r => r.district))].sort((a,b) => districtSortOrder.indexOf(a) - districtSortOrder.indexOf(b));
    
    const totalOngoingPax = ongoingDistrict.reduce((sum, d) => sum + d.men + d.women, 0);

    const attendanceData = {
        enrolled: enrolledInOngoing,
        absent: absentInOngoing,
        onLeave: onLeaveInOngoing,
        dropouts: dropOutsInOngoing,
        dailyAttendance: enrolledInOngoing - (absentInOngoing + onLeaveInOngoing + dropOutsInOngoing)
    };
    
    const quarterlyData = {
        q1: { achievement: quarterlyAchievements.q1.achievement, target: quarterlyAchievements.q1.target, breakdown: Array.from(quarterlyAchievements.q1.breakdown.entries()).map(([district, data]) => ({ district, ...data })) },
        q2: { achievement: quarterlyAchievements.q2.achievement, target: quarterlyAchievements.q2.target, breakdown: Array.from(quarterlyAchievements.q2.breakdown.entries()).map(([district, data]) => ({ district, ...data })) },
        q3: { achievement: quarterlyAchievements.q3.achievement, target: quarterlyAchievements.q3.target, breakdown: Array.from(quarterlyAchievements.q3.breakdown.entries()).map(([district, data]) => ({ district, ...data })) },
        q4: { achievement: quarterlyAchievements.q4.achievement, target: quarterlyAchievements.q4.target, breakdown: Array.from(quarterlyAchievements.q4.breakdown.entries()).map(([district, data]) => ({ district, ...data })) },
    };

    const result = {
      districts,
      overallDistrict,
      overallTrade,
      passOutDistrict,
      passOutTrade,
      ongoingDistrict,
      ongoingTrade,
      submittedDistrict,
      submittedTrade,
      enrolledDistrict,
      enrolledTrade,
      dropoutDistrict,
      dropoutTrade,
      upcomingDistrict,
      upcomingTrade,
      expectedPassoutsThisMonth: expectedPassoutsThisMonthData,
      expectedPassoutsNextMonth: expectedPassoutsNextMonthData,
      expectedPassoutsAfterNextMonth: expectedPassoutsAfterNextMonthData,
      totalOngoingEvents,
      totalSubmittedEvents,
      paidPax,
      pendingPax,
      currentPhaseTrendingTrades,
      totalOngoingPax,
      attendanceData,
      visitRecords,
      quarterlyData,
    };
    
    cacheManager.set(cacheKey, result);
    return result;
};
