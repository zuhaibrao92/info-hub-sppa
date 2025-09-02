
"use client";

import { memo } from 'react';
import { ConsolidatedOverallChart } from '@/components/consolidated-overall-chart';
import { ConsolidatedDistrictChart } from '@/components/consolidated-district-chart';
import { TopDistrictsCard } from '@/components/top-districts-card';
import { ConsolidatedTradeChart } from '@/components/consolidated-trade-chart';
import { Badge } from '@/components/ui/badge';


/**
 * Renders the consolidated summary view, showing data across all historical project phases.
 * This component is typically displayed to all users, including those not logged in.
 * @param {object} props - The component props.
 * @param {any} props.consolidatedData - The aggregated data for all project phases.
 */
export const PublicConsolidatedView = memo(({ consolidatedData }: { consolidatedData: any }) => {
    return (
        <div className="flex flex-col gap-4 p-4 bg-primary/5 rounded-lg border">
             <div className="flex justify-between items-center mb-2">
                <h2 className="text-2xl font-bold tracking-tight">Consolidated Summary (All Phases)</h2>
                <Badge variant="default" className="text-sm shadow-md">
                    Historical View
                </Badge>
            </div>
             <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <ConsolidatedOverallChart chartData={consolidatedData.overall} />
                <TopDistrictsCard topDistrictsData={consolidatedData.topDistricts} />
                <ConsolidatedDistrictChart chartData={consolidatedData.districtData} />
                <ConsolidatedTradeChart tradeData={consolidatedData.tradeData} />
            </div>
        </div>
    );
});
PublicConsolidatedView.displayName = 'PublicConsolidatedView';
