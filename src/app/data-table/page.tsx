

"use client"

import * as React from "react"
import {
  ColumnDef,
  ColumnFiltersState,
  SortingState,
  VisibilityState,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table"
import { ArrowLeft, ArrowUpDown, ChevronDown, MoreHorizontal, PlusCircle, Trash, Edit, Eye, FileDown, FileText, RefreshCw, Calendar as CalendarIcon, Filter, Send, Undo2, Printer, AlertTriangle, Briefcase, Download, UserCheck, CheckCircle } from "lucide-react"
import { DateRange } from "react-day-picker"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TableFooter
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { useDataContext } from "@/context/data-context"
import { useAuth } from "@/context/auth-context"
import { useRouter, useSearchParams } from "next/navigation"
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
} from "@/components/ui/alert-dialog"
import * as XLSX from 'xlsx';
import { deleteRecord, RecordData, addOrUpdateRecord, addLog } from "@/lib/firebase/firestore"
import { useToast } from "@/hooks/use-toast"
import { format, startOfMonth, endOfMonth } from "date-fns"
import { InvoiceDialog } from "@/components/invoice-dialog"
import { AttendanceDialog } from "@/components/attendance-dialog"
import { ApproveBatchDialog } from "@/components/approve-batch-dialog"
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover"
import { Calendar } from "@/components/ui/calendar"
import { cn, toTitleCase, getRecordStatus } from "@/lib/utils"
import { northDistricts, southDistricts, districtSortOrder } from "@/lib/constants"
import { LoadingSpinner } from "@/components/loading-spinner"
import { DistrictSlicerPanel } from "@/components/district-slicer-panel";
import { MainLayout } from "@/components/main-layout"
import { Sheet, SheetTrigger, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet"
import { generateSubmissionLetter } from "@/lib/submission-letter"
import { generateApprovalLetter } from "@/lib/approval-letter"
import { Card } from "@/components/ui/card"
import { generateInvoiceLetter } from "@/lib/invoice-letter"
import { generateStipendLetter } from '@/lib/stipend-letter';
import { generateSalesTaxInvoice } from "@/lib/sales-tax-invoice";
import { generateMonitoringReport } from "@/lib/monitoring-report";


type StatusFilter = 'All' | 'Passed Out' | 'Ongoing' | 'Submitted' | 'Upcoming' | 'Paid' | 'Ready for Invoice' | 'This Month Pass-outs' | 'Daily Attendance';

type ActionType = 'delete' | 'resetInvoice' | 'revertSubmission';

function DataTableContent() {
  const { allRecords, refreshRecords, loading, initialDataLoaded, selectedDistricts, setSelectedDistricts, fetchError } = useDataContext();
  const { user } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();
  
  const [sorting, setSorting] = React.useState<SortingState>([])
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>([])
  const [columnVisibility, setColumnVisibility] = React.useState<VisibilityState>({
    proposed_pax: false, // Hidden by default on all screens
    invoice_no: false,
  })
  const [rowSelection, setRowSelection] = React.useState({})
  const [globalFilter, setGlobalFilter] = React.useState('')
  
  const getInitialStatusFilter = (): StatusFilter => {
    const statusFromQuery = searchParams.get('status');
    const validStatuses: StatusFilter[] = ['Ongoing', 'Submitted', 'Passed Out', 'Upcoming', 'Daily Attendance'];
    if (statusFromQuery && validStatuses.includes(statusFromQuery as StatusFilter)) {
        return statusFromQuery as StatusFilter;
    }
    return 'All';
  };
  
  const [statusFilter, setStatusFilter] = React.useState<StatusFilter>(getInitialStatusFilter());
  const [isInvoiceDialogOpen, setIsInvoiceDialogOpen] = React.useState(false);
  const [selectedRecordForInvoice, setSelectedRecordForInvoice] = React.useState<RecordData | null>(null);
  
  const [isAttendanceDialogOpen, setIsAttendanceDialogOpen] = React.useState(false);
  const [selectedRecordForAttendance, setSelectedRecordForAttendance] = React.useState<RecordData | null>(null);

  const [isApproveDialogOpen, setIsApproveDialogOpen] = React.useState(false);
  const [selectedRecordForApproval, setSelectedRecordForApproval] = React.useState<RecordData | null>(null);


  const [invoiceNoFilter, setInvoiceNoFilter] = React.useState('');
  const [dateRange, setDateRange] = React.useState<DateRange | undefined>(undefined);
  const [isSubmittingBatches, setIsSubmittingBatches] = React.useState(false);
  const [isDownloading, setIsDownloading] = React.useState(false);


  const [dialogAction, setDialogAction] = React.useState<ActionType | null>(null);
  const [selectedRecordForAction, setSelectedRecordForAction] = React.useState<RecordData | null>(null);
  const [isConfirmOpen, setIsConfirmOpen] = React.useState(false);

  const isFieldVisitMode = searchParams.get('status') === 'Ongoing';

  const isAdminUser = user?.role === 'Admin';
  const isDistrictUser = user?.role === 'District';
  
  React.useEffect(() => {
    const districtFromQuery = searchParams.get('district');
    if (districtFromQuery && districtSortOrder.includes(districtFromQuery)) {
        setSelectedDistricts([districtFromQuery]);
    }
  }, [searchParams, setSelectedDistricts]);
  

  const dataForUserRole = React.useMemo(() => {
    if (!user) return [];
    
    // District user only ever sees their own district's data. This overrides the slicer.
    if (user.role === 'District') {
        return allRecords.filter(rec => rec.district === user.district);
    }
    
    // Admin can see everything, respecting the slicer.
    if (selectedDistricts.includes('All')) return allRecords;
    if (selectedDistricts.includes('North')) return allRecords.filter(r => northDistricts.includes(r.district));
    if (selectedDistricts.includes('South')) return allRecords.filter(r => southDistricts.includes(r.district));
    
    // Handle multi-select for admin
    return allRecords.filter(r => selectedDistricts.includes(r.district));

  }, [allRecords, user, selectedDistricts]);
  
  const statusCounts = React.useMemo(() => {
    const counts = {
      'Passed Out': 0,
      'Ongoing': 0,
      'Submitted': 0,
      'Upcoming': 0,
      'Paid': 0,
      'Ready for Invoice': 0,
      'This Month Pass-outs': 0,
      'Daily Attendance': 0,
    };
    
    const now = new Date();
    const currentMonthStart = startOfMonth(now);
    const currentMonthEnd = endOfMonth(now);

    dataForUserRole.forEach(rec => {
        const batchStatus = getRecordStatus(rec);
        if (counts[batchStatus] !== undefined) {
          counts[batchStatus]++;
        }
        if (batchStatus === 'Ongoing') {
            counts['Daily Attendance']++;
        }
        if (rec.invoice_status === 'Paid') {
            counts['Paid']++;
        }
        if (batchStatus === 'Passed Out' && rec.invoice_status !== 'Paid') {
            counts['Ready for Invoice']++;
        }
        if (rec.end_date) {
            const endDate = new Date(rec.end_date);
            if(endDate >= currentMonthStart && endDate <= currentMonthEnd) {
                counts['This Month Pass-outs']++;
            }
        }
    });
    return counts;
  }, [dataForUserRole]);


  const filteredData = React.useMemo(() => {
    let data = dataForUserRole;
    
    const invoiceFilterLower = invoiceNoFilter.toLowerCase();

    return data.filter(rec => {
        // Invoice Number Filter
        if (invoiceFilterLower && !rec.invoice_no?.toLowerCase().includes(invoiceFilterLower)) {
            return false;
        }

        // Date Range Filter
        if (dateRange?.from && dateRange?.to) {
            if (!rec.cheque_received_date) return false;
            const chequeDate = new Date(rec.cheque_received_date);
            if (chequeDate < dateRange.from || chequeDate > dateRange.to) {
                return false;
            }
        }
        
        // Status Filter
        if (statusFilter !== 'All') {
            const batchStatus = getRecordStatus(rec);
            switch (statusFilter) {
                case 'Daily Attendance':
                    if (batchStatus !== 'Ongoing') return false;
                    break;
                case 'Paid':
                    if (rec.invoice_status !== 'Paid') return false;
                    break;
                case 'Ready for Invoice':
                    if (!(batchStatus === 'Passed Out' && rec.invoice_status !== 'Paid')) return false;
                    break;
                case 'This Month Pass-outs':
                    if (!rec.end_date) return false;
                    const now = new Date();
                    const currentMonthStart = startOfMonth(now);
                    const currentMonthEnd = endOfMonth(now);
                    const endDate = new Date(rec.end_date);
                    if (endDate < currentMonthStart || endDate > currentMonthEnd) return false;
                    break;
                case 'Passed Out':
                case 'Ongoing':
                case 'Submitted':
                case 'Upcoming':
                    if (batchStatus !== statusFilter) return false;
                    break;
            }
        }

        return true;
    });
  }, [dataForUserRole, statusFilter, invoiceNoFilter, dateRange]);

  const handleDelete = React.useCallback(async (id: string) => {
    if (!user) return;
    try {
        await deleteRecord(id);
        await addLog(user.name, `deleted record '${id}'.`);
        toast({ title: "Record Deleted", description: `Record ${id} has been permanently deleted.` });
        await refreshRecords({ useCache: false });
    } catch (error) {
        toast({ variant: "destructive", title: "Deletion Failed", description: "Could not delete the record." });
    }
  }, [toast, refreshRecords, user]);

  const handleResetInvoice = React.useCallback(async (record: RecordData) => {
    if (!record.id || !user) return;
    try {
        await addOrUpdateRecord(record.id, {
            cheque_no: null,
            cheque_received_date: null,
            invoice_status: null,
            invoice_no: null,
        });
        await addLog(user.name, `reset invoice for record '${record.id}'.`);
        toast({ title: "Invoice Reset", description: `Invoice for ${record.centre_code} has been reset.` });
        await refreshRecords({ useCache: false });
    } catch (error) {
         toast({ variant: "destructive", title: "Reset Failed", description: "Could not reset the invoice." });
    }
  }, [toast, refreshRecords, user]);
  
  const handleRevertToUpcoming = React.useCallback(async (record: RecordData) => {
      if (!record.id || !user) return;
      try {
          await addOrUpdateRecord(record.id, {
              proposed_pax: record.submitted || 0,
              submitted: 0,
              proposed_date: new Date(),
              start_date: null,
              end_date: null,
              enrolled: 0,
              ongoing: 0,
              drop_out: 0,
              absent: 0,
              on_leave: 0,
          });
          await addLog(user.name, `reverted record '${record.id}' from Submitted to Upcoming.`);
          toast({ title: "Reverted to Upcoming", description: `Record ${record.centre_code} has been moved back to 'Upcoming' state.` });
          await refreshRecords({ useCache: false });
      } catch(error: any) {
          toast({ variant: "destructive", title: "Revert Failed", description: error.message || "Could not revert the record." });
      }
  }, [toast, refreshRecords, user]);


  const handleEdit = React.useCallback((id: string) => {
    router.push(`/data-entry?id=${id}`);
  }, [router]);

  const handleView = React.useCallback((id: string) => {
    router.push(`/data-entry?id=${id}&view=true`);
  }, [router]);
  
  const handleVisit = React.useCallback((id: string) => {
    router.push(`/monitoring?id=${id}`);
  }, [router]);
  
  const handleInvoiceClick = React.useCallback((record: RecordData) => {
      setSelectedRecordForInvoice(record);
      setIsInvoiceDialogOpen(true);
  }, []);
  
  const handleAttendanceClick = React.useCallback((record: RecordData) => {
      setSelectedRecordForAttendance(record);
      setIsAttendanceDialogOpen(true);
  }, []);
  
  const handleApproveClick = React.useCallback((record: RecordData) => {
      setSelectedRecordForApproval(record);
      setIsApproveDialogOpen(true);
  }, []);

  const handleInvoiceUpdate = async (invoiceData: { invoice_no: string; cheque_no: string; cheque_received_date: Date }) => {
    if (!selectedRecordForInvoice?.id || !user) return;
    try {
        await addOrUpdateRecord(selectedRecordForInvoice.id, {
            ...invoiceData,
            invoice_status: 'Paid'
        });
        await addLog(user.name, `updated invoice for record '${selectedRecordForInvoice.id}' to 'Paid' with invoice no ${invoiceData.invoice_no}.`);
        toast({ title: "Invoice Updated", description: `Invoice details for ${selectedRecordForInvoice.centre_code} have been saved.` });
        await refreshRecords({ useCache: false });
        setIsInvoiceDialogOpen(false);
        setSelectedRecordForInvoice(null);
    } catch (error) {
        toast({ variant: "destructive", title: "Update Failed", description: "Could not save invoice details." });
    }
  };
  
  const handleAttendanceUpdate = async (attendanceData: { absent: number; drop_out: number; on_leave: number; }) => {
     if (!selectedRecordForAttendance?.id || !user) return;
     try {
         await addOrUpdateRecord(selectedRecordForAttendance.id, attendanceData);
         await addLog(user.name, `updated daily attendance for '${selectedRecordForAttendance.centre_code}'.`);
         toast({ title: "Attendance Updated", description: `Attendance for ${selectedRecordForAttendance.centre_code} saved.` });
         await refreshRecords({ useCache: false });
         setIsAttendanceDialogOpen(false);
         setSelectedRecordForAttendance(null);
     } catch (error) {
         toast({ variant: "destructive", title: "Update Failed", description: "Could not save attendance." });
     }
  };

  const handleBatchApproval = async (approvalData: { enrolled: number; start_date: Date; end_date: Date | null }) => {
     if (!selectedRecordForApproval?.id || !user) return;
     try {
         const dataToSave: Partial<RecordData> = {
            ...approvalData,
            submitted: 0, // Reset submitted pax on approval
            ongoing: approvalData.enrolled, // Initially, ongoing is same as enrolled
         };
         await addOrUpdateRecord(selectedRecordForApproval.id, dataToSave);
         await addLog(user.name, `approved batch and moved to Ongoing: '${selectedRecordForApproval.centre_code}'.`);
         toast({ title: "Batch Approved", description: `Batch ${selectedRecordForApproval.centre_code} is now ongoing.` });
         await refreshRecords({ useCache: false });
         setIsApproveDialogOpen(false);
         setSelectedRecordForApproval(null);
     } catch (error) {
         toast({ variant: "destructive", title: "Approval Failed", description: "Could not approve the batch." });
     }
  };


  const handleAdminDownload = async (recordToDownload: RecordData) => {
      if (!user || !isAdminUser) return;
      
      setIsDownloading(true);
      try {
          const comments = recordToDownload.monitoring_comments || '';
          const imageUrl = recordToDownload.monitoring_image_urls || null;
          
          await generateMonitoringReport(recordToDownload, comments, imageUrl);
          
          await addLog(user.name, `downloaded monitoring report for '${recordToDownload.centre_code}'.`);
          
          toast({
              title: "Report Generated",
              description: `The monitoring report for ${recordToDownload.centre_code} has been downloaded.`,
          });
      } catch (error: any) {
          toast({
              variant: "destructive",
              title: "Download Failed",
              description: error.message || "An error occurred while generating the report.",
          });
      } finally {
          setIsDownloading(false);
      }
  };


  const handleDownloadDetails = React.useCallback(() => {
    const recordsToExport = filteredData;
    
    if (recordsToExport.length === 0) {
        toast({
            variant: 'destructive',
            title: "No Data",
            description: "There is no data available to export for the current filter.",
        });
        return;
    }
    
    const wb = XLSX.utils.book_new();
    const todayStr = format(new Date(), 'yyyy-MM-dd');
    const boldStyle = { font: { bold: true } };

    const createSheet = (title: string, headers: string[], data: any[], totalRow?: any[]) => {
      const ws = XLSX.utils.aoa_to_sheet([]);
      XLSX.utils.sheet_add_aoa(ws, [[title]], { origin: 'A1' });
      ws['A1'].s = { ...boldStyle, font: { ...boldStyle.font, sz: 14 }, alignment: { horizontal: 'center' } };
      
      const headerRange = XLSX.utils.decode_range(`A1:${XLSX.utils.encode_col(headers.length - 1)}1`);
      if (!ws['!merges']) ws['!merges'] = [];
      ws['!merges'].push({ s: { r: 0, c: 0 }, e: { r: 0, c: headerRange.e.c } });
      
      XLSX.utils.sheet_add_aoa(ws, [headers], { origin: 'A3' });
      XLSX.utils.sheet_add_json(ws, data, { origin: 'A4', skipHeader: true });

      for(let C = 0; C < headers.length; C++) {
        const cell = ws[XLSX.utils.encode_cell({r: 2, c: C})];
        if (cell) cell.s = boldStyle;
      }
      
      if (totalRow) {
        const totalRowIndex = data.length + 4;
        XLSX.utils.sheet_add_aoa(ws, [totalRow], { origin: -1 });
        for(let C = 0; C < totalRow.length; C++) {
            const cell = ws[XLSX.utils.encode_cell({r: totalRowIndex-1, c: C})];
            if (cell) cell.s = boldStyle;
        }
      }

      return ws;
    };
    
    let reportTitle = "";
    let sheetName = "";
    let ws: XLSX.WorkSheet;

    if (statusFilter === 'Daily Attendance') {
        reportTitle = `Daily Attendance Report - ${todayStr}`;
        sheetName = "Daily Attendance";
        const headers = [ 'Sr. No.', 'centre_code', 'district', 'trade_name', 'enrolled', 'ongoing', 'absent', 'on_leave', 'drop_out', 'today_present' ];
        
        let srNo = 1;
        const formattedRecords = recordsToExport.map(rec => ({
            'Sr. No.': srNo++,
            ...rec,
            today_present: (rec.enrolled || 0) - (rec.drop_out || 0) - (rec.absent || 0) - (rec.on_leave || 0)
        }));

        const totals = formattedRecords.reduce((acc, rec) => {
            acc.enrolled += rec.enrolled || 0;
            acc.ongoing += rec.ongoing || 0;
            acc.absent += rec.absent || 0;
            acc.on_leave += rec.on_leave || 0;
            acc.drop_out += rec.drop_out || 0;
            acc.today_present += rec.today_present;
            return acc;
        }, { enrolled: 0, ongoing: 0, absent: 0, on_leave: 0, drop_out: 0, today_present: 0 });
        
        const totalRow = ["", "Grand Total", "", "", totals.enrolled, totals.ongoing, totals.absent, totals.on_leave, totals.drop_out, totals.today_present];
        const dataForSheet = formattedRecords.map(r => [r['Sr. No.'], r.centre_code, r.district, r.trade_name, r.enrolled, r.ongoing, r.absent, r.on_leave, r.drop_out, r.today_present]);
        ws = createSheet(reportTitle, headers, dataForSheet, totalRow);

    } else if (statusFilter === 'Paid' || statusFilter === 'Ready for Invoice') {
        const isPaid = statusFilter === 'Paid';
        reportTitle = isPaid ? `Paid Records Report - ${todayStr}` : `Ready for Invoice Report - ${todayStr}`;
        sheetName = isPaid ? "Paid Records" : "Ready_for_Invoice";
        
        const headers = isPaid
          ? ['Sr. No.', 'centre_code', 'district', 'tehsil', 'union_council', 'trade_name', 'gender', 'passed_out', 'invoice_no', 'Training Cost', 'Stipend Cost', 'Total Amount', 'cheque_no', 'cheque_received_date']
          : ['Sr. No.', 'centre_code', 'district', 'tehsil', 'union_council', 'trade_name', 'gender', 'passed_out', 'Gross Amount'];

        let srNo = 1;
        const formattedRecords = recordsToExport
          .map(rec => {
            const passed_out = (rec.enrolled || 0) - (rec.drop_out || 0);
            if (isPaid) {
              return {
                'Sr. No.': srNo++, centre_code: rec.centre_code, district: rec.district, tehsil: rec.tehsil, union_council: rec.union_council, trade_name: rec.trade_name, gender: rec.gender,
                passed_out, invoice_no: rec.invoice_no, 'Training Cost': passed_out * 60000, 'Stipend Cost': passed_out * 6000, 'Total Amount': passed_out * 66000,
                cheque_no: rec.cheque_no, cheque_received_date: rec.cheque_received_date ? format(new Date(rec.cheque_received_date), 'dd-MM-yyyy') : ''
              };
            } else {
                return {
                    'Sr. No.': srNo++, centre_code: rec.centre_code, district: rec.district, tehsil: rec.tehsil, union_council: rec.union_council, trade_name: rec.trade_name, gender: rec.gender,
                    passed_out, 'Gross Amount': passed_out * 60000
                };
            }
          });
        
        const totals = formattedRecords.reduce((acc, rec) => {
            acc.passed_out += rec.passed_out;
            if(isPaid) {
                acc['Training Cost'] += rec['Training Cost'];
                acc['Stipend Cost'] += rec['Stipend Cost'];
                acc['Total Amount'] += rec['Total Amount'];
            } else {
                 acc['Gross Amount'] += rec['Gross Amount'];
            }
            return acc;
        }, { passed_out: 0, 'Training Cost': 0, 'Stipend Cost': 0, 'Total Amount': 0, 'Gross Amount': 0 });
        
        const totalRow = headers.map(h => {
            if (h === 'district') return "Grand Total";
            return (totals as any)[h] ?? "";
        });
        
        const dataForSheet = formattedRecords.map(r => Object.values(r));
        ws = createSheet(reportTitle, headers, dataForSheet, totalRow);
    
    } else {
        reportTitle = `${statusFilter} Records Report - ${todayStr}`;
        sheetName = "Filtered Records";
        const headers = [ 'Sr. No.', 'centre_code', 'centre_venue_location', 'district', 'tehsil', 'union_council', 'trade_name', 'gender', 'proposed_pax', 'enrolled', 'ongoing', 'passed_out', 'submitted', 'drop_out', 'absent', 'on_leave', 'proposed_date', 'start_date', 'end_date', 'status'];
        
        let srNo = 1;
        const formattedRecords = recordsToExport.map(rec => {
            const status = getRecordStatus(rec);
            let passed_out = 0, ongoing = rec.ongoing || 0, submitted = rec.submitted || 0, proposed_pax = rec.proposed_pax || 0;
            if (status === 'Passed Out') { passed_out = (rec.enrolled || 0) - (rec.drop_out || 0); ongoing = 0; submitted = 0; proposed_pax = 0; }
            else if (status === 'Ongoing') { submitted = 0; proposed_pax = 0; }
            else if (status === 'Submitted') { ongoing = 0; passed_out = 0; proposed_pax = 0; }
            else if (status === 'Upcoming') { ongoing = 0; passed_out = 0; submitted = 0; }

            return {
                'Sr. No.': srNo++,
                centre_code: rec.centre_code,
                centre_venue_location: rec.centre_venue_location,
                district: rec.district,
                tehsil: rec.tehsil,
                union_council: rec.union_council,
                trade_name: rec.trade_name,
                gender: rec.gender,
                proposed_pax,
                enrolled: rec.enrolled || 0,
                ongoing,
                passed_out,
                submitted,
                drop_out: rec.drop_out || 0,
                absent: rec.absent || 0,
                on_leave: rec.on_leave || 0,
                proposed_date: rec.proposed_date ? format(new Date(rec.proposed_date), 'dd-MM-yyyy') : '',
                start_date: rec.start_date ? format(new Date(rec.start_date), 'dd-MM-yyyy') : '',
                end_date: rec.end_date ? format(new Date(rec.end_date), 'dd-MM-yyyy') : '',
                status
            };
        });

        const totals = formattedRecords.reduce((acc, rec) => {
            acc.proposed_pax += rec.proposed_pax; acc.enrolled += rec.enrolled; acc.ongoing += rec.ongoing; acc.passed_out += rec.passed_out;
            acc.submitted += rec.submitted; acc.drop_out += rec.drop_out; acc.absent += rec.absent; acc.on_leave += rec.on_leave;
            return acc;
        }, { proposed_pax: 0, enrolled: 0, ongoing: 0, passed_out: 0, submitted: 0, drop_out: 0, absent: 0, on_leave: 0 });

        const totalRow = [ "", "", "", "", "", "", "", "Grand Total", totals.proposed_pax, totals.enrolled, totals.ongoing, totals.passed_out, totals.submitted, totals.drop_out, totals.absent, totals.on_leave, "", "", "", "" ];
        const dataForSheet = formattedRecords.map(r => Object.values(r));
        ws = createSheet(reportTitle, headers, dataForSheet, totalRow);
    }
    
    XLSX.utils.book_append_sheet(wb, ws, sheetName);
    const userText = user?.role === 'District' ? user.district : 'All_Districts';
    let filterText = statusFilter === 'All' ? 'All' : statusFilter.replace(/ /g, '_');
    if (invoiceNoFilter) {
      filterText = `Invoice_${invoiceNoFilter}`;
    } else if (dateRange?.from) {
      filterText = `DateRange_${format(dateRange.from, 'yyyy-MM-dd')}`;
    }
    const fileName = `${userText}_${filterText}_Report_${todayStr}.xlsx`;
    XLSX.writeFile(wb, fileName);
  }, [filteredData, user, toast, getRecordStatus, statusFilter, invoiceNoFilter, dateRange]);
  
  const handleBatchSubmit = async () => {
      const selectedRows = table.getFilteredSelectedRowModel().rows;
      if (selectedRows.length === 0 || !user) {
          toast({ variant: "destructive", title: "No selection", description: "Please select at least one upcoming batch to submit." });
          return;
      }

      setIsSubmittingBatches(true);
      const recordsToUpdate = selectedRows.map(row => row.original);

      try {
          const promises = recordsToUpdate.map(record => {
              const updatedData: Partial<RecordData> = {
                  submitted: record.proposed_pax || 0,
                  proposed_pax: 0,
                  proposed_date: null,
              };
              return addOrUpdateRecord(record.id!, updatedData);
          });
          await Promise.all(promises);
          
          const recordIds = recordsToUpdate.map(r => r.centre_code).join(', ');
          await addLog(user.name, `submitted ${recordsToUpdate.length} batch(es): ${recordIds}.`);

          // Auto-download ONLY the submission letter
          await generateSubmissionLetter(recordsToUpdate);
          
          toast({
              title: "Batches Submitted",
              description: `The submission letter for ${recordsToUpdate.length} batch(es) has been downloaded.`,
          });
          
          setRowSelection({}); // Clear selection
          await refreshRecords({ useCache: false });
      } catch (error) {
          toast({ variant: "destructive", title: "Submission Failed", description: "An error occurred while submitting batches." });
      } finally {
          setIsSubmittingBatches(false);
      }
  };

  const handleApprovalLetterDownload = async () => {
    const selectedRows = table.getFilteredSelectedRowModel().rows;
    if (selectedRows.length === 0) {
      toast({ variant: "destructive", title: "No selection", description: "Please select at least one submitted batch to generate a letter." });
      return;
    }

    const recordsToProcess = selectedRows.map(row => row.original);

    try {
      await generateApprovalLetter(recordsToProcess);
      toast({
        title: "Approval Letter Generated",
        description: `The approval letter for ${recordsToProcess.length} batch(es) has been downloaded.`,
      });
      setRowSelection({});
    } catch (error) {
      toast({ variant: "destructive", title: "Download Failed", description: "An error occurred while generating the approval letter." });
    }
  };
  
  const handleInvoiceLetterDownload = async () => {
    const selectedRows = table.getFilteredSelectedRowModel().rows;
    if (selectedRows.length === 0) {
      toast({ variant: "destructive", title: "No selection", description: "Please select at least one batch for the invoice letter." });
      return;
    }
    const recordsToProcess = selectedRows.map(row => row.original);
    try {
        // Await all promises to run concurrently
        await Promise.all([
          generateInvoiceLetter(recordsToProcess),
          generateStipendLetter(recordsToProcess),
          generateSalesTaxInvoice(recordsToProcess),
        ]);

        toast({
            title: "Documents Generated",
            description: `The Invoice, Stipend, and Sales Tax documents for ${recordsToProcess.length} batch(es) have been downloaded.`
        });
        setRowSelection({});
    } catch (error: any) {
        toast({ variant: "destructive", title: "Download Failed", description: error.message || "An error occurred while generating the documents." });
    }
  }

  const handleActionConfirm = () => {
      if (!selectedRecordForAction || !dialogAction) return;

      if (dialogAction === 'delete') {
          handleDelete(selectedRecordForAction.id!);
      } else if (dialogAction === 'resetInvoice') {
          handleResetInvoice(selectedRecordForAction);
      } else if (dialogAction === 'revertSubmission') {
          handleRevertToUpcoming(selectedRecordForAction);
      }

      setIsConfirmOpen(false);
      setSelectedRecordForAction(null);
      setDialogAction(null);
  };

  const openConfirmationDialog = (action: ActionType, record: RecordData) => {
      setDialogAction(action);
      setSelectedRecordForAction(record);
      setIsConfirmOpen(true);
  };

  const getDialogDescription = () => {
      switch (dialogAction) {
          case 'delete':
              return 'This action cannot be undone. This will permanently delete the record.';
          case 'resetInvoice':
              return 'This will reset the invoice details for this record. Are you sure?';
          case 'revertSubmission':
              return 'This will revert the submitted batch back to the "Upcoming" state. Are you sure?';
          default:
              return 'Are you sure you want to proceed?';
      }
  };


  const columns: ColumnDef<RecordData>[] = React.useMemo(() => [
    {
        id: "select",
        header: ({ table }) => {
            const isVisible = table.getFilteredRowModel().rows.some(row => {
                const status = getRecordStatus(row.original);
                const batchStatus = getRecordStatus(row.original);
                const isReadyForInvoice = batchStatus === 'Passed Out' && row.original.invoice_status !== 'Paid';
                return status === 'Upcoming' || status === 'Submitted' || isReadyForInvoice;
            });
            return isVisible && isAdminUser ? (
                <Checkbox
                    checked={table.getIsAllPageRowsSelected()}
                    onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
                    aria-label="Select all"
                />
            ) : null;
        },
        cell: ({ row }) => {
            const status = getRecordStatus(row.original);
            const isReadyForInvoice = status === 'Passed Out' && row.original.invoice_status !== 'Paid';
            const isSelectable = status === 'Upcoming' || status === 'Submitted' || isReadyForInvoice;
            
            return isSelectable && isAdminUser ? (
                <Checkbox
                    checked={row.getIsSelected()}
                    onCheckedChange={(value) => row.toggleSelected(!!value)}
                    aria-label="Select row"
                />
            ) : null;
        },
        enableSorting: false,
        enableHiding: false,
    },
    {
      accessorKey: "centre_code",
      header: "Centre Code",
      cell: ({ row }) => <div className="capitalize">{row.getValue("centre_code")}</div>,
    },
    {
      accessorKey: "district",
      header: ({ column }) => (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          District
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      ),
      cell: ({ row }) => <div className="lowercase">{row.getValue("district")}</div>,
    },
    {
      accessorKey: "trade_name",
      header: "Trade Name",
      cell: ({ row }) => <div>{row.getValue("trade_name")}</div>,
    },
    {
        accessorKey: "proposed_pax",
        header: "Proposed Pax",
        cell: ({ row }) => {
            const status = getRecordStatus(row.original);
            if (status !== 'Upcoming') return null;
            return <div className="text-center font-medium">{row.original.proposed_pax || 0}</div>
        },
        enableHiding: true,
    },
    {
        accessorKey: "total_pax",
        header: ({ column }) => (
            <Button
                variant="ghost"
                onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            >
                Total Pax
                <ArrowUpDown className="ml-2 h-4 w-4" />
            </Button>
        ),
        cell: ({ row }) => {
            const status = getRecordStatus(row.original);
            const { submitted, enrolled, ongoing, drop_out, proposed_pax } = row.original;
            let total = 0;

            if (status === 'Submitted') {
                total = submitted || 0;
            } else if (status === 'Passed Out') {
                total = (enrolled || 0) - (drop_out || 0);
            } else if (status === 'Ongoing') {
                total = ongoing || 0;
            } else if (status === 'Upcoming') {
                total = proposed_pax || 0;
            }
            return <div className="text-center font-medium">{total}</div>
        },
        footer: ({ table }) => {
            const total = table.getFilteredRowModel().rows.reduce((sum, row) => {
                const record = row.original;
                const status = getRecordStatus(record);
                let pax = 0;
                if (status === 'Submitted') pax = record.submitted || 0;
                else if (status === 'Passed Out') pax = (record.enrolled || 0) - (record.drop_out || 0);
                else if (status === 'Ongoing') pax = record.ongoing || 0;
                else if (status === 'Upcoming') pax = record.proposed_pax || 0;
                return sum + pax;
            }, 0);
            return <div className="text-center font-bold">Total: {total}</div>;
        },
        sortingFn: (rowA, rowB, columnId) => {
            const getPax = (row: any) => {
                 const status = getRecordStatus(row.original);
                 const { submitted, enrolled, ongoing, drop_out, proposed_pax } = row.original;
                 if (status === 'Submitted') return submitted || 0;
                 if (status === 'Passed Out') return (enrolled || 0) - (drop_out || 0);
                 if (status === 'Ongoing') return ongoing || 0;
                 if (status === 'Upcoming') return proposed_pax || 0;
                 return 0;
            }
            const paxA = getPax(rowA);
            const paxB = getPax(rowB);
            return paxA - paxB;
        }
    },
    {
        accessorKey: "status",
        header: "Status",
        cell: ({ row }) => {
            const status = getRecordStatus(row.original);
            return <div className="font-medium">{status}</div>
        }
    },
    {
      accessorKey: "invoice_no",
      header: "Invoice No",
      cell: ({ row }) => {
        const invoiceNo = row.original.invoice_no;
        return invoiceNo ? <Badge variant="outline">{invoiceNo}</Badge> : null;
      },
      enableHiding: true,
    },
    {
      accessorKey: "invoice_status",
      header: "Invoice",
      cell: ({ row }) => {
        const batchStatus = getRecordStatus(row.original);
        const invoiceStatus = row.original.invoice_status;

        if (invoiceStatus === 'Paid') {
            return <Badge className={'bg-green-600'}>Paid</Badge>;
        }
        
        if (batchStatus === 'Passed Out') {
            return <Badge variant="destructive">Ready for Invoice</Badge>;
        }

        return <Badge variant="outline">Pending</Badge>;
      }
    },
    {
      id: "actions",
      enableHiding: false,
      cell: ({ row }) => {
        const record = row.original;

        if (isFieldVisitMode) {
            return (
                <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={() => handleVisit(record.id!)}
                >
                    <Briefcase className="mr-2 h-4 w-4" />
                    Log Visit
                </Button>
            );
        }

        const status = getRecordStatus(record);
        const isOngoing = status === 'Ongoing';
        const isInvoiceEligible = status === 'Passed Out';
        const isPaid = record.invoice_status === 'Paid';
        const isDeletable = status === 'Upcoming' || status === 'Submitted';
        const isSubmitted = status === 'Submitted';
        
        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="h-8 w-8 p-0">
                <span className="sr-only">Open menu</span>
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>Actions</DropdownMenuLabel>
              <DropdownMenuItem onClick={() => handleView(record.id!)}>
                  <Eye className="mr-2 h-4 w-4" />
                  View
              </DropdownMenuItem>

               {isDistrictUser && isOngoing ? (
                  <DropdownMenuItem onClick={() => handleAttendanceClick(record)}>
                      <UserCheck className="mr-2 h-4 w-4" />
                      Update Attendance
                  </DropdownMenuItem>
                ) : !isDistrictUser ? ( // Admins (and other non-district) see Edit instead of Attendance
                  <DropdownMenuItem onClick={() => handleEdit(record.id!)}>
                    <Edit className="mr-2 h-4 w-4" />
                    Edit
                  </DropdownMenuItem>
                ) : null }

               {isAdminUser && isSubmitted && (
                    <DropdownMenuItem onSelect={(e) => { e.preventDefault(); handleApproveClick(record); }}>
                        <CheckCircle className="mr-2 h-4 w-4" />
                        Approve & Start
                    </DropdownMenuItem>
               )}

               {isAdminUser && (
                <DropdownMenuItem 
                    onSelect={(e) => { e.preventDefault(); handleAdminDownload(record); }}
                    disabled={!record.monitoring_comments || isDownloading}
                >
                    <Download className="mr-2 h-4 w-4" />
                    Download Visit Report
                </DropdownMenuItem>
               )}
              
              {(isAdminUser || (isDistrictUser && isDeletable)) && (
                  <DropdownMenuItem 
                      className="text-red-600 focus:text-red-700 focus:bg-red-50" 
                      disabled={!isDeletable}
                      onSelect={(e) => { e.preventDefault(); openConfirmationDialog('delete', record); }}
                  >
                      <Trash className="mr-2 h-4 w-4" />
                      Delete
                  </DropdownMenuItem>
              )}

              {isAdminUser && (
                  <>
                  <DropdownMenuSeparator />
                   <DropdownMenuItem onClick={() => handleInvoiceClick(record)} disabled={!isInvoiceEligible}>
                      <FileText className="mr-2 h-4 w-4" />
                      Update Invoice
                  </DropdownMenuItem>
                   <DropdownMenuItem 
                      disabled={!isPaid} 
                      className="text-orange-600 focus:text-orange-700 focus:bg-orange-50"
                      onSelect={(e) => { e.preventDefault(); openConfirmationDialog('resetInvoice', record); }}
                    >
                      <RefreshCw className="mr-2 h-4 w-4" />
                      Reset Invoice
                  </DropdownMenuItem>
                  <DropdownMenuItem
                        disabled={!isSubmitted}
                        className="text-blue-600 focus:text-blue-700 focus:bg-blue-50"
                        onSelect={(e) => { e.preventDefault(); openConfirmationDialog('revertSubmission', record); }}
                    >
                        <Undo2 className="mr-2 h-4 w-4" />
                        Revert to Upcoming
                    </DropdownMenuItem>
                  </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        )
      },
    },
  ], [isAdminUser, isDistrictUser, handleView, handleEdit, openConfirmationDialog, isFieldVisitMode, handleAdminDownload, isDownloading, handleAttendanceClick, handleApproveClick]);
  
  const table = useReactTable({
    data: filteredData,
    columns,
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    onColumnVisibilityChange: setColumnVisibility,
    onRowSelectionChange: setRowSelection,
    onGlobalFilterChange: setGlobalFilter,
    initialState: {
        columnVisibility: {
          proposed_pax: false,
          invoice_no: false,
        }
    },
    state: {
      sorting,
      columnFilters,
      columnVisibility,
      rowSelection,
      globalFilter,
    },
    getRowId: (row) => row.id!,
    // Only enable row selection for rows that match the current filter
    enableRowSelection: row => {
        const status = getRecordStatus(row.original);
        if (statusFilter === 'Upcoming') return status === 'Upcoming';
        if (statusFilter === 'Submitted') return status === 'Submitted';
        if (statusFilter === 'Ready for Invoice') {
            const batchStatus = getRecordStatus(row.original);
            return batchStatus === 'Passed Out' && row.original.invoice_status !== 'Paid';
        }
        return false;
    }
  })
  
  React.useEffect(() => {
    if (!user) {
        router.push('/');
    }
  }, [user, router]);

  React.useEffect(() => {
    // Clear row selection when status filter changes
    setRowSelection({});
  }, [statusFilter]);

  if (loading && !initialDataLoaded) {
    return (
        <div className="flex flex-col items-center justify-center p-12 text-center bg-background h-screen">
            <LoadingSpinner />
        </div>
    );
  }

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
    );
  }
  
  const downloadButtonText = statusFilter === 'All' ? 'Download All Details' : `Download ${statusFilter} Details`;
  
  const getViewTitle = () => {
    if (selectedDistricts.includes('All')) return 'All Districts';
    if (selectedDistricts.includes('North')) return 'North Region';
    if (selectedDistricts.includes('South')) return 'South Region';
    return selectedDistricts.join(', ');
  }

  const FilterControls = () => (
    <div className="space-y-4">
        <div>
            <h3 className="font-semibold mb-2">Filter by Status</h3>
            <div className="flex flex-col gap-2">
                {(['All', 'Passed Out', 'Ongoing', 'Submitted', 'Upcoming', 'This Month Pass-outs', 'Daily Attendance'] as StatusFilter[]).map(status => (
                  <Button
                    key={status}
                    variant={statusFilter === status ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setStatusFilter(status)}
                    className="w-full justify-start"
                  >
                    {status} {status !== 'All' && `(${statusCounts[status] || 0})`}
                  </Button>
                ))}
            </div>
        </div>
        <div>
            <h3 className="font-semibold mb-2">Filter by Invoice</h3>
            <div className="flex flex-col gap-2">
                 {(['Paid', 'Ready for Invoice'] as StatusFilter[]).map(status => (
                  <Button
                    key={status}
                    variant={statusFilter === status ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setStatusFilter(status)}
                    className="w-full justify-start"
                  >
                     {status} ({statusCounts[status] || 0})
                  </Button>
                ))}
                <Input
                    placeholder="Search Invoice No..."
                    value={invoiceNoFilter}
                    onChange={(e) => setInvoiceNoFilter(e.target.value)}
                    className="h-9"
                    disabled={!isAdminUser}
                />
                 <Popover>
                    <PopoverTrigger asChild>
                        <Button
                            id="date"
                            variant={"outline"}
                            size="sm"
                            className={cn(
                                "w-full justify-start text-left font-normal",
                                !dateRange && "text-muted-foreground"
                            )}
                             disabled={!isAdminUser}
                        >
                            <CalendarIcon className="mr-2 h-4 w-4" />
                            {dateRange?.from ? (
                                dateRange.to ? (
                                    <>
                                        {format(dateRange.from, "LLL dd, y")} -{" "}
                                        {format(dateRange.to, "LLL dd, y")}
                                    </>
                                ) : (
                                    format(dateRange.from, "LLL dd, y")
                                )
                            ) : (
                                <span>Pick a date range</span>
                            )}
                        </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                            initialFocus
                            mode="range"
                            defaultMonth={dateRange?.from}
                            selected={dateRange}
                            onSelect={setDateRange}
                            numberOfMonths={1}
                        />
                    </PopoverContent>
                </Popover>
            </div>
        </div>
    </div>
  );


  return (
    <>
      <DistrictSlicerPanel />
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-4 p-4 md:p-6">
          <div className="flex flex-col items-start gap-2 md:flex-row md:items-center md:gap-4">
               <Button variant="outline" size="sm" onClick={() => router.push('/')}>
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Back to Dashboard
              </Button>
              <div>
                <h1 className="text-2xl font-bold">{isFieldVisitMode ? 'Field Visit' : 'Data Management'}</h1>
                <p className="text-muted-foreground">
                  {isFieldVisitMode 
                    ? `Showing ongoing centers for visit logging in ${getViewTitle()}.` 
                    : (isAdminUser ? `View, search, and manage all records for ${getViewTitle()}.` : `View and manage records for ${user?.district}.`)}
                </p>
              </div>
          </div>
          {!isFieldVisitMode && (
            <Button onClick={() => router.push('/data-entry')}>
                <PlusCircle className="mr-2 h-4 w-4" />
                Add New Record
            </Button>
          )}
      </div>

      <div className="bg-card p-4 rounded-lg border mx-4 md:mx-6">
        {!isFieldVisitMode ? (
            <>
                {/* Mobile Filter Sheet */}
                <div className="md:hidden mb-4">
                  <Sheet>
                    <SheetTrigger asChild>
                       <Button variant="outline" className="w-full">
                          <Filter className="mr-2 h-4 w-4" />
                          Filters
                       </Button>
                    </SheetTrigger>
                    <SheetContent side="left">
                       <SheetHeader>
                          <SheetTitle>Filter Data</SheetTitle>
                          <SheetDescription>Select filters to refine the data table.</SheetDescription>
                       </SheetHeader>
                       <div className="py-4">
                          <FilterControls />
                       </div>
                    </SheetContent>
                  </Sheet>
                </div>

                {/* Desktop Filter Tabs */}
                <div className="hidden md:block">
                     <div className="flex flex-col md:flex-row md:items-start gap-4 lg:gap-8 py-4">
                        {/* Status Filters */}
                        <div className="flex-1">
                            <h3 className="text-sm font-medium mb-2 text-muted-foreground">Filter by Status</h3>
                            <div className="flex items-center gap-2 flex-wrap">
                                {(['All', 'Passed Out', 'Ongoing', 'Submitted', 'Upcoming', 'This Month Pass-outs', 'Daily Attendance'] as StatusFilter[]).map(status => (
                                <Button
                                    key={status}
                                    variant={statusFilter === status ? 'default' : 'outline'}
                                    size="sm"
                                    onClick={() => setStatusFilter(status)}
                                >
                                    {status} {status !== 'All' && `(${statusCounts[status] || 0})`}
                                </Button>
                                ))}
                            </div>
                        </div>

                        {/* Invoice & Date Filters */}
                        <div className="flex-1">
                           <h3 className="text-sm font-medium mb-2 text-muted-foreground">Filter by Invoice</h3>
                           <div className="flex items-center gap-2 flex-wrap">
                                {(['Paid', 'Ready for Invoice'] as StatusFilter[]).map(status => (
                                <Button
                                    key={status}
                                    variant={statusFilter === status ? 'default' : 'outline'}
                                    size="sm"
                                    onClick={() => setStatusFilter(status)}
                                >
                                    {status} ({statusCounts[status] || 0})
                                </Button>
                                ))}
                                <Input
                                    placeholder="Search Invoice No..."
                                    value={invoiceNoFilter}
                                    onChange={(e) => setInvoiceNoFilter(e.target.value)}
                                    className="h-9 max-w-xs"
                                    disabled={!isAdminUser}
                                />
                                <Popover>
                                    <PopoverTrigger asChild>
                                        <Button
                                            id="date"
                                            variant={"outline"}
                                            size="sm"
                                            className={cn(
                                                "w-[240px] justify-start text-left font-normal text-foreground",
                                                !dateRange && "text-muted-foreground"
                                            )}
                                            disabled={!isAdminUser}
                                        >
                                            <CalendarIcon className="mr-2 h-4 w-4" />
                                            {dateRange?.from ? (
                                                dateRange.to ? (
                                                    <>
                                                        {format(dateRange.from, "LLL dd, y")} -{" "}
                                                        {format(dateRange.to, "LLL dd, y")}
                                                    </>
                                                ) : (
                                                    format(dateRange.from, "LLL dd, y")
                                                )
                                            ) : (
                                                <span>Pick a date range</span>
                                            )}
                                        </Button>
                                    </PopoverTrigger>
                                    <PopoverContent className="w-auto p-0" align="start">
                                        <Calendar
                                            initialFocus
                                            mode="range"
                                            defaultMonth={dateRange?.from}
                                            selected={dateRange}
                                            onSelect={setDateRange}
                                            numberOfMonths={2}
                                        />
                                    </PopoverContent>
                                </Popover>
                           </div>
                        </div>
                    </div>
                </div>

                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 py-4 border-t">
                  <Input
                    placeholder="Filter by Centre Code, District, etc..."
                    value={globalFilter ?? ""}
                    onChange={(event) => setGlobalFilter(event.target.value)}
                    className="w-full md:max-w-sm"
                  />
                  <div className="flex items-center gap-2 flex-wrap justify-end">
                     {isAdminUser && statusFilter === 'Upcoming' && (
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button size="sm" disabled={table.getFilteredSelectedRowModel().rows.length === 0 || isSubmittingBatches}>
                                <Send className="mr-2 h-4 w-4" />
                                {isSubmittingBatches ? 'Submitting...' : 'Submit Selected'}
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                              <AlertDialogHeader>
                                  <AlertDialogTitle>Confirm Batch Submission</AlertDialogTitle>
                                  <AlertDialogDescription>
                                      Are you sure you want to submit {table.getFilteredSelectedRowModel().rows.length} selected batch(es)? This will move their proposed PAX to the submitted state. This action cannot be undone.
                                  </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                                  <AlertDialogAction onClick={handleBatchSubmit}>
                                      Continue
                                  </AlertDialogAction>
                              </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                    )}
                     {isAdminUser && statusFilter === 'Submitted' && (
                        <Button size="sm" onClick={handleApprovalLetterDownload} disabled={table.getFilteredSelectedRowModel().rows.length === 0}>
                            <Printer className="mr-2 h-4 w-4" />
                            Download Approval Letter
                        </Button>
                     )}
                      {isAdminUser && statusFilter === 'Ready for Invoice' && (
                        <Button size="sm" onClick={handleInvoiceLetterDownload} disabled={table.getFilteredSelectedRowModel().rows.length === 0}>
                            <FileText className="mr-2 h-4 w-4" />
                            Download Invoice Documents
                        </Button>
                     )}
                    <Button variant="outline" size="sm" onClick={handleDownloadDetails} disabled={!user}>
                        <FileDown className="mr-2 h-4 w-4" />
                        <span className="hidden sm:inline">{downloadButtonText}</span>
                        <span className="sm:hidden">Download</span>
                    </Button>
                     <Button variant="outline" size="icon" onClick={() => refreshRecords({ silent: false, useCache: false })} disabled={loading}>
                        <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} />
                    </Button>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="outline" className="ml-auto">
                          Columns <ChevronDown className="ml-2 h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        {table
                          .getAllColumns()
                          .filter((column) => column.getCanHide())
                          .map((column) => {
                            return (
                              <DropdownMenuCheckboxItem
                                key={column.id}
                                className="capitalize"
                                checked={column.getIsVisible()}
                                onCheckedChange={(value) =>
                                  column.toggleVisibility(!!value)
                                }
                              >
                                {column.id}
                              </DropdownMenuCheckboxItem>
                            )
                          })}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>
            </>
        ) : null}
        
        <div className="rounded-md border">
        {loading ? (
             <div className="flex items-center justify-center h-48">
                <LoadingSpinner />
            </div>
        ) : (
          <div className="relative w-full overflow-auto">
            <Table>
              <TableHeader>
                {table.getHeaderGroups().map((headerGroup) => (
                  <TableRow key={headerGroup.id}>
                    {headerGroup.headers.map((header) => {
                      return (
                        <TableHead key={header.id}>
                          {header.isPlaceholder
                            ? null
                            : flexRender(
                                header.column.columnDef.header,
                                header.getContext()
                              )}
                        </TableHead>
                      )
                    })}
                  </TableRow>
                ))}
              </TableHeader>
              <TableBody>
                {table.getRowModel().rows?.length ? (
                  table.getRowModel().rows.map((row) => (
                    <TableRow
                      key={row.id}
                      data-state={row.getIsSelected() && "selected"}
                    >
                      {row.getVisibleCells().map((cell) => (
                        <TableCell key={cell.id}>
                          {flexRender(
                            cell.column.columnDef.cell,
                            cell.getContext()
                          )}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell
                      colSpan={columns.length}
                      className="h-24 text-center"
                    >
                      No results.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
              <TableFooter>
                {table.getFooterGroups().map(footerGroup => (
                  <TableRow key={footerGroup.id}>
                    {footerGroup.headers.map(header => (
                      <TableCell key={header.id} colSpan={header.colSpan}>
                        {header.isPlaceholder
                          ? null
                          : flexRender(
                              header.column.columnDef.footer,
                              header.getContext()
                            )}
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableFooter>
            </Table>
          </div>
        )}
        </div>
        <div className="flex items-center justify-end space-x-2 py-4">
          <div className="flex-1 text-sm text-muted-foreground">
            {table.getFilteredSelectedRowModel().rows.length} of{" "}
            {table.getFilteredRowModel().rows.length} row(s) selected.
          </div>
          <div className="space-x-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
            >
              Next
            </Button>
          </div>
        </div>
      </div>
       {selectedRecordForInvoice && (
          <InvoiceDialog
              open={isInvoiceDialogOpen}
              onOpenChange={setIsInvoiceDialogOpen}
              record={selectedRecordForInvoice}
              onUpdate={handleInvoiceUpdate}
          />
       )}
        {selectedRecordForAttendance && (
            <AttendanceDialog
                open={isAttendanceDialogOpen}
                onOpenChange={setIsAttendanceDialogOpen}
                record={selectedRecordForAttendance}
                onUpdate={handleAttendanceUpdate}
            />
        )}
        {selectedRecordForApproval && (
            <ApproveBatchDialog
                open={isApproveDialogOpen}
                onOpenChange={setIsApproveDialogOpen}
                record={selectedRecordForApproval}
                onUpdate={handleBatchApproval}
            />
        )}
       <AlertDialog open={isConfirmOpen} onOpenChange={setIsConfirmOpen}>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                    <AlertDialogDescription>
                        {getDialogDescription()}
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={handleActionConfirm}>
                        Continue
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    </>
  )
}

export default function DataTablePage() {
    return (
        <MainLayout>
            <DataTableContent />
        </MainLayout>
    )
}

    

    




    