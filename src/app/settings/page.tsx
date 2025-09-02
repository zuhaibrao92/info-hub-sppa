
'use client';

import * as React from 'react';
import { useAuth } from '@/context/auth-context';
import { useRouter } from 'next/navigation';
import { MainLayout } from '@/components/main-layout';
import { Button } from '@/components/ui/button';
import { ArrowLeft, ShieldAlert } from 'lucide-react';
import { UniversalMigrationTool } from '@/components/universal-migration-tool';
import { seedAllDetails, seedPhaseSummaries, seedRevolvingFundData } from '@/lib/firebase/firestore';
import { Users, TrendingUp, DollarSign } from 'lucide-react';

function DataMigrationContent() {
  const { user, loading } = useAuth();
  const router = useRouter();

  React.useEffect(() => {
    if (!loading && !user?.permissions.canManageUsers) {
      router.push('/');
    }
  }, [user, loading, router]);

  if (loading || !user?.permissions.canManageUsers) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center h-full">
        <ShieldAlert className="h-16 w-16 text-destructive mb-4" />
        <h2 className="text-2xl font-bold text-destructive">Access Denied</h2>
        <p className="text-muted-foreground mt-2">You do not have permission to view this page.</p>
      </div>
    );
  }

  const migrationTypes = [
    {
      id: 'phase_summaries',
      name: 'Phase Summaries',
      description: 'Migrate phase summary data with district-wise enrollment statistics',
      icon: <TrendingUp />,
      color: 'text-blue-600',
      requiredHeaders: ['phase', 'district', 'men', 'women'],
      columnMappings: {
        'phase': ['phase', 'Phase', 'PHASE'],
        'district': ['district', 'District', 'DISTRICT'],
        'men': ['men', 'Men', 'MEN', 'male', 'Male', 'MALE'],
        'women': ['women', 'Women', 'WOMEN', 'female', 'Female', 'FEMALE']
      },
      seedFunction: seedPhaseSummaries
    },
    {
      id: 'revolving_fund',
      name: 'Revolving Fund',
      description: 'Migrate revolving fund data with financial transaction records',
      icon: <DollarSign />,
      color: 'text-green-600',
      requiredHeaders: ['amount', 'description', 'date', 'type'],
      columnMappings: {
        'amount': ['amount', 'Amount', 'AMOUNT', 'value', 'Value', 'VALUE'],
        'description': ['description', 'Description', 'DESCRIPTION', 'desc', 'Desc', 'DESC'],
        'date': ['date', 'Date', 'DATE', 'transaction_date', 'Transaction Date'],
        'type': ['type', 'Type', 'TYPE', 'transaction_type', 'Transaction Type']
      },
      seedFunction: seedRevolvingFundData
    },
    {
      id: 'all_details',
      name: 'All Details',
      description: 'Migrate comprehensive participant data with batch and personal information',
      icon: <Users />,
      color: 'text-purple-600',
      requiredHeaders: ['dbatch_number', 'trainee_name', 'district', 'cnic'],
      columnMappings: {
        'dbatch_number': ['dbatch_number', 'Dbatch Number', 'Batch No', 'Batch Number', 'BATCH_NO', 'BATCH_NUMBER'],
        'unique_code': ['unique_code', 'Unique Code', 'UNIQUE_CODE', 'code', 'Code', 'CODE'],
        'trade_name': ['trade_name', 'Trade Name', 'TRADE_NAME', 'trade', 'Trade', 'TRADE'],
        'trainee_name': ['trainee_name', 'Trainee Name', 'TRAINEE_NAME', 'name', 'Name', 'NAME', 'participant_name', 'Participant Name'],
        'district': ['district', 'District', 'DISTRICT'],
        'cnic': ['cnic', 'CNIC', 'Cnic', 'national_id', 'National ID', 'NATIONAL_ID'],
        'dws_o': ['dws_o', 'DWS O', 'DWS_O', 'dws_officer', 'DWS Officer'],
        'psc': ['psc', 'PSC', 'Psc', 'psc_number', 'PSC Number'],
        'age': ['age', 'Age', 'AGE'],
        'co_name': ['co_name', 'CO Name', 'CO_NAME', 'co_name', 'Community Organization', 'community_organization'],
        'uc': ['uc', 'UC', 'Uc', 'union_council', 'Union Council'],
        'village_name': ['village_name', 'Village Name', 'VILLAGE_NAME', 'village', 'Village'],
        'head_relation': ['head_relation', 'Head Relation', 'HEAD_RELATION', 'relation', 'Relation'],
        'selfship_status': ['selfship_status', 'Selfship Status', 'SELFSHIP_STATUS', 'status', 'Status'],
        'gender': ['gender', 'Gender', 'GENDER', 'sex', 'Sex', 'SEX'],
        'tehsil': ['tehsil', 'Tehsil', 'TEHSIL'],
        'invoice_no': ['invoice_no', 'Invoice No', 'INVOICE_NO', 'invoice', 'Invoice'],
        'cheque_no': ['cheque_no', 'Cheque No', 'CHEQUE_NO', 'cheque', 'Cheque'],
        'cheque_date': ['cheque_date', 'Cheque Date', 'CHEQUE_DATE', 'date', 'Date'],
        'fy_invoice': ['fy_invoice', 'FY Invoice', 'FY_INVOICE', 'fiscal_year', 'Fiscal Year'],
        'phase': ['phase', 'Phase', 'PHASE']
      },
      seedFunction: seedAllDetails
    }
  ];

  return (
    <div className="container mx-auto py-10">
      <div className="flex justify-start mb-4">
        <Button variant="outline" onClick={() => router.push('/')}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Dashboard
        </Button>
      </div>
      <UniversalMigrationTool migrationTypes={migrationTypes} />
    </div>
  );
}

export default function SettingsPage() {
    return (
        <MainLayout>
            <DataMigrationContent />
        </MainLayout>
  );
}
