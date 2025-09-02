'use client';

import * as React from 'react';
import { useAuth } from '@/context/auth-context';
import { useRouter } from 'next/navigation';
import { MainLayout } from '@/components/main-layout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { 
    ArrowLeft, 
    Search, 
    Download, 
    Filter, 
    FileText, 
    Users, 
    MapPin, 
    Calendar,
    Building,
    User,
    Hash,
    Phone,
    Mail,
    Home,
    FileDown,
    RefreshCw,
    Eye,
    EyeOff
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { getAllDetails, getAllDetailsBatches, AllDetailsRecord, AllDetailsBatch } from '@/lib/firebase/firestore';
import { LoadingSpinner } from '@/components/loading-spinner';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Checkbox } from '@/components/ui/checkbox';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar as CalendarIcon } from 'lucide-react';
import { format } from 'date-fns';
import { Calendar as CalendarComponent } from '@/components/ui/calendar';
import * as XLSX from 'xlsx';

interface SearchFilters {
    searchTerm: string;
    district: string;
    trade: string;
    gender: string;
    phase: string;
    startDate: Date | null;
    endDate: Date | null;
    ageRange: string;
    status: string;
}

export default function AllDetailsPage() {
    const { user, loading: authLoading } = useAuth();
    const router = useRouter();
    const { toast } = useToast();
    
    const [allData, setAllData] = React.useState<AllDetailsRecord[]>([]);
    const [filteredData, setFilteredData] = React.useState<AllDetailsRecord[]>([]);
    const [batchData, setBatchData] = React.useState<AllDetailsBatch[]>([]);
    const [loading, setLoading] = React.useState(true);
    const [searchLoading, setSearchLoading] = React.useState(false);
    const [selectedRows, setSelectedRows] = React.useState<Set<string>>(new Set());
    const [showFilters, setShowFilters] = React.useState(false);
    const [currentPage, setCurrentPage] = React.useState(1);
    const [itemsPerPage] = React.useState(50);
    
    const [filters, setFilters] = React.useState<SearchFilters>({
        searchTerm: '',
        district: '',
        trade: '',
        gender: '',
        phase: '',
        startDate: null,
        endDate: null,
        ageRange: '',
        status: ''
    });

    // Fetch all data on component mount
    React.useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            setLoading(true);
            const [participants, batches] = await Promise.all([
                getAllDetails(),
                getAllDetailsBatches()
            ]);
            
            setAllData(participants);
            setFilteredData(participants);
            setBatchData(batches);
            
            toast({
                title: 'Data Loaded',
                description: `${participants.length.toLocaleString()} participants in ${batches.length} batches loaded successfully.`
            });
        } catch (error: any) {
            toast({
                variant: 'destructive',
                title: 'Failed to Load Data',
                description: error.message || 'An error occurred while loading data.'
            });
        } finally {
            setLoading(false);
        }
    };

    // Apply filters when filters change
    React.useEffect(() => {
        applyFilters();
    }, [filters, allData]);

    const applyFilters = () => {
        setSearchLoading(true);
        
        let filtered = [...allData];

        // Search term filter (searches across multiple fields)
        if (filters.searchTerm) {
            const term = filters.searchTerm.toLowerCase();
            filtered = filtered.filter(item => 
                item.trainee_name?.toLowerCase().includes(term) ||
                item.dbatch_number?.toLowerCase().includes(term) ||
                item.unique_code?.toLowerCase().includes(term) ||
                item.cnic?.toLowerCase().includes(term) ||
                item.trade_name?.toLowerCase().includes(term) ||
                item.district?.toLowerCase().includes(term) ||
                item.tehsil?.toLowerCase().includes(term) ||
                item.uc?.toLowerCase().includes(term) ||
                item.village_name?.toLowerCase().includes(term) ||
                item.co_name?.toLowerCase().includes(term)
            );
        }

        // District filter
        if (filters.district) {
            filtered = filtered.filter(item => item.district === filters.district);
        }

        // Trade filter
        if (filters.trade) {
            filtered = filtered.filter(item => item.trade_name === filters.trade);
        }

        // Gender filter
        if (filters.gender) {
            filtered = filtered.filter(item => item.gender === filters.gender);
        }

        // Phase filter
        if (filters.phase) {
            filtered = filtered.filter(item => String(item.phase) === filters.phase);
        }

        // Date range filter
        if (filters.startDate) {
            filtered = filtered.filter(item => 
                item.start_date && new Date(item.start_date) >= filters.startDate!
            );
        }

        if (filters.endDate) {
            filtered = filtered.filter(item => 
                item.start_date && new Date(item.start_date) <= filters.endDate!
            );
        }

        // Age range filter
        if (filters.ageRange) {
            const [min, max] = filters.ageRange.split('-').map(Number);
            filtered = filtered.filter(item => {
                if (!item.age) return false;
                return item.age >= min && item.age <= max;
            });
        }

        setFilteredData(filtered);
        setCurrentPage(1);
        setSearchLoading(false);
    };

    const clearFilters = () => {
        setFilters({
            searchTerm: '',
            district: '',
            trade: '',
            gender: '',
            phase: '',
            startDate: null,
            endDate: null,
            ageRange: '',
            status: ''
        });
        setSelectedRows(new Set());
    };

    const exportToExcel = (data: AllDetailsRecord[], filename: string) => {
        const worksheet = XLSX.utils.json_to_sheet(data.map(item => ({
            'Batch Number': item.dbatch_number,
            'Unique Code': item.unique_code,
            'Trade Name': item.trade_name,
            'Start Date': item.start_date ? format(new Date(item.start_date), 'yyyy-MM-dd') : '',
            'End Date': item.end_date ? format(new Date(item.end_date), 'yyyy-MM-dd') : '',
            'Trainee Name': item.trainee_name,
            'D/W/S/O': item.dws_o,
            'CNIC': item.cnic,
            'PSC': item.psc,
            'Age': item.age,
            'CO Name': item.co_name,
            'UC': item.uc,
            'Village Name': item.village_name,
            'Head Relation': item.head_relation,
            'Selfship Status': item.selfship_status,
            'Gender': item.gender,
            'Tehsil': item.tehsil,
            'District': item.district,
            'Invoice No.': item.invoice_no,
            'Cheque No.': item.cheque_no,
            'Cheque Date': item.cheque_date ? format(new Date(item.cheque_date), 'yyyy-MM-dd') : '',
            'FY-Invoice': item.fy_invoice,
            'Phase': item.phase
        })));

        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, 'All Details');
        
        XLSX.writeFile(workbook, `${filename}.xlsx`);
    };

    const handleExport = () => {
        const dataToExport = selectedRows.size > 0 
            ? filteredData.filter(item => selectedRows.has(item.id!))
            : filteredData;
        
        const filename = `all_details_export_${format(new Date(), 'yyyy-MM-dd_HH-mm')}`;
        exportToExcel(dataToExport, filename);
        
        toast({
            title: 'Export Successful',
            description: `${dataToExport.length.toLocaleString()} records exported to ${filename}.xlsx`
        });
    };

    const toggleRowSelection = (id: string) => {
        const newSelected = new Set(selectedRows);
        if (newSelected.has(id)) {
            newSelected.delete(id);
        } else {
            newSelected.add(id);
        }
        setSelectedRows(newSelected);
    };

    const toggleAllRows = () => {
        if (selectedRows.size === currentPageData.length) {
            setSelectedRows(new Set());
        } else {
            setSelectedRows(new Set(currentPageData.map(item => item.id!)));
        }
    };

    // Get unique values for filter dropdowns
    const districts = [...new Set(allData.map(item => item.district).filter(Boolean))].sort();
    const trades = [...new Set(allData.map(item => item.trade_name).filter(Boolean))].sort();
    const genders = [...new Set(allData.map(item => item.gender).filter(Boolean))].sort();
    const phases = [...new Set(allData.map(item => String(item.phase)).filter(Boolean))].sort();

    // Pagination
    const totalPages = Math.ceil(filteredData.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const currentPageData = filteredData.slice(startIndex, endIndex);

    if (loading) {
        return (
            <MainLayout>
                <div className="flex items-center justify-center h-64">
                    <LoadingSpinner />
                </div>
            </MainLayout>
        );
    }

    return (
        <MainLayout>
            <div className="container mx-auto py-6 space-y-6">
                {/* Header */}
                <div className="flex justify-between items-center">
                    <div>
                        <Button variant="outline" onClick={() => router.push('/')}>
                            <ArrowLeft className="mr-2 h-4 w-4" />
                            Back to Dashboard
                        </Button>
                    </div>
                    <div className="flex items-center gap-2">
                        <Badge variant="secondary">
                            {filteredData.length.toLocaleString()} records
                        </Badge>
                        <Button onClick={fetchData} variant="outline" size="sm">
                            <RefreshCw className="h-4 w-4" />
                        </Button>
                    </div>
                </div>

                {/* Batch Summary */}
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Users className="h-5 w-5" />
                            Batch Summary
                        </CardTitle>
                        <CardDescription>
                            Overview of {batchData.length} batches with total participants
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div className="text-center p-4 bg-blue-50 rounded-lg">
                                <div className="text-2xl font-bold text-blue-600">{batchData.length}</div>
                                <div className="text-sm text-blue-600">Total Batches</div>
                            </div>
                            <div className="text-center p-4 bg-green-50 rounded-lg">
                                <div className="text-2xl font-bold text-green-600">{allData.length.toLocaleString()}</div>
                                <div className="text-sm text-green-600">Total Participants</div>
                            </div>
                            <div className="text-center p-4 bg-purple-50 rounded-lg">
                                <div className="text-2xl font-bold text-purple-600">
                                    {batchData.length > 0 ? Math.round(allData.length / batchData.length) : 0}
                                </div>
                                <div className="text-sm text-purple-600">Avg Participants/Batch</div>
                            </div>
                        </div>
                        
                        {/* Top Batches by Participant Count */}
                        {batchData.length > 0 && (
                            <div className="mt-4">
                                <h4 className="font-medium mb-2">Top Batches by Participant Count</h4>
                                <div className="space-y-2">
                                    {batchData
                                        .sort((a, b) => b.total_participants - a.total_participants)
                                        .slice(0, 5)
                                        .map((batch) => (
                                            <div key={batch.batch_number} className="flex justify-between items-center p-2 bg-gray-50 rounded">
                                                <span className="font-mono text-sm">{batch.batch_number}</span>
                                                <Badge variant="secondary">{batch.total_participants} participants</Badge>
                                            </div>
                                        ))}
                                </div>
                            </div>
                        )}
                    </CardContent>
                </Card>

                {/* Search and Filters */}
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Search className="h-5 w-5" />
                            Search & Filter All Details
                        </CardTitle>
                        <CardDescription>
                            Search through {allData.length.toLocaleString()} participants with advanced filters
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        {/* Main Search */}
                        <div className="flex gap-4">
                            <div className="flex-1">
                                <Label htmlFor="search">Search (Name, Batch, CNIC, Trade, etc.)</Label>
                                <Input
                                    id="search"
                                    placeholder="Search by trainee name, batch number, CNIC, trade, district..."
                                    value={filters.searchTerm}
                                    onChange={(e) => setFilters(prev => ({ ...prev, searchTerm: e.target.value }))}
                                />
                            </div>
                            <div className="flex items-end">
                                <Button 
                                    variant="outline" 
                                    onClick={() => setShowFilters(!showFilters)}
                                >
                                    <Filter className="h-4 w-4 mr-2" />
                                    {showFilters ? 'Hide' : 'Show'} Filters
                                </Button>
                            </div>
                        </div>

                        {/* Advanced Filters */}
                        {showFilters && (
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 pt-4 border-t">
                                <div>
                                    <Label>District</Label>
                                    <Select value={filters.district} onValueChange={(value) => setFilters(prev => ({ ...prev, district: value }))}>
                                        <SelectTrigger>
                                            <SelectValue placeholder="All Districts" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="">All Districts</SelectItem>
                                            {districts.map(district => (
                                                <SelectItem key={district} value={district}>{district}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div>
                                    <Label>Trade</Label>
                                    <Select value={filters.trade} onValueChange={(value) => setFilters(prev => ({ ...prev, trade: value }))}>
                                        <SelectTrigger>
                                            <SelectValue placeholder="All Trades" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="">All Trades</SelectItem>
                                            {trades.map(trade => (
                                                <SelectItem key={trade} value={trade}>{trade}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div>
                                    <Label>Gender</Label>
                                    <Select value={filters.gender} onValueChange={(value) => setFilters(prev => ({ ...prev, gender: value }))}>
                                        <SelectTrigger>
                                            <SelectValue placeholder="All Genders" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="">All Genders</SelectItem>
                                            {genders.map(gender => (
                                                <SelectItem key={gender} value={gender}>{gender}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div>
                                    <Label>Phase</Label>
                                    <Select value={filters.phase} onValueChange={(value) => setFilters(prev => ({ ...prev, phase: value }))}>
                                        <SelectTrigger>
                                            <SelectValue placeholder="All Phases" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="">All Phases</SelectItem>
                                            {phases.map(phase => (
                                                <SelectItem key={phase} value={phase}>{phase}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div>
                                    <Label>Age Range</Label>
                                    <Select value={filters.ageRange} onValueChange={(value) => setFilters(prev => ({ ...prev, ageRange: value }))}>
                                        <SelectTrigger>
                                            <SelectValue placeholder="All Ages" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="">All Ages</SelectItem>
                                            <SelectItem value="18-25">18-25 years</SelectItem>
                                            <SelectItem value="26-35">26-35 years</SelectItem>
                                            <SelectItem value="36-45">36-45 years</SelectItem>
                                            <SelectItem value="46-55">46-55 years</SelectItem>
                                            <SelectItem value="56-65">56-65 years</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div>
                                    <Label>Start Date</Label>
                                    <Popover>
                                        <PopoverTrigger asChild>
                                            <Button variant="outline" className="w-full justify-start text-left font-normal">
                                                <CalendarIcon className="mr-2 h-4 w-4" />
                                                {filters.startDate ? format(filters.startDate, 'PPP') : 'Select date'}
                                            </Button>
                                        </PopoverTrigger>
                                        <PopoverContent className="w-auto p-0">
                                            <CalendarComponent
                                                mode="single"
                                                selected={filters.startDate}
                                                onSelect={(date) => setFilters(prev => ({ ...prev, startDate: date }))}
                                                initialFocus
                                            />
                                        </PopoverContent>
                                    </Popover>
                                </div>

                                <div>
                                    <Label>End Date</Label>
                                    <Popover>
                                        <PopoverTrigger asChild>
                                            <Button variant="outline" className="w-full justify-start text-left font-normal">
                                                <CalendarIcon className="mr-2 h-4 w-4" />
                                                {filters.endDate ? format(filters.endDate, 'PPP') : 'Select date'}
                                            </Button>
                                        </PopoverTrigger>
                                        <PopoverContent className="w-auto p-0">
                                            <CalendarComponent
                                                mode="single"
                                                selected={filters.endDate}
                                                onSelect={(date) => setFilters(prev => ({ ...prev, endDate: date }))}
                                                initialFocus
                                            />
                                        </PopoverContent>
                                    </Popover>
                                </div>

                                <div className="flex items-end">
                                    <Button variant="outline" onClick={clearFilters} className="w-full">
                                        Clear Filters
                                    </Button>
                                </div>
                            </div>
                        )}
                    </CardContent>
                </Card>

                {/* Export Controls */}
                <div className="flex justify-between items-center">
                    <div className="flex items-center gap-2">
                        <Checkbox 
                            checked={selectedRows.size === currentPageData.length && currentPageData.length > 0}
                            onCheckedChange={toggleAllRows}
                        />
                        <span className="text-sm text-muted-foreground">
                            {selectedRows.size} of {currentPageData.length} selected
                        </span>
                    </div>
                    <div className="flex gap-2">
                        <Button 
                            onClick={handleExport} 
                            disabled={filteredData.length === 0}
                            className="flex items-center gap-2"
                        >
                            <Download className="h-4 w-4" />
                            Export {selectedRows.size > 0 ? selectedRows.size : filteredData.length} Records
                        </Button>
                    </div>
                </div>

                {/* Results Table */}
                <Card>
                    <CardHeader>
                        <CardTitle>Search Results</CardTitle>
                        <CardDescription>
                            Showing {currentPageData.length} of {filteredData.length} records
                            {searchLoading && <LoadingSpinner className="ml-2" />}
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="rounded-md border">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead className="w-12"></TableHead>
                                        <TableHead>Batch #</TableHead>
                                        <TableHead>Participant ID</TableHead>
                                        <TableHead>Trainee Name</TableHead>
                                        <TableHead>Trade</TableHead>
                                        <TableHead>District</TableHead>
                                        <TableHead>CNIC</TableHead>
                                        <TableHead>Age</TableHead>
                                        <TableHead>Gender</TableHead>
                                        <TableHead>Phase</TableHead>
                                        <TableHead>Start Date</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {currentPageData.map((item) => (
                                        <TableRow key={item.id}>
                                            <TableCell>
                                                <Checkbox 
                                                    checked={selectedRows.has(item.id!)}
                                                    onCheckedChange={() => toggleRowSelection(item.id!)}
                                                />
                                            </TableCell>
                                            <TableCell className="font-mono text-sm">{item.dbatch_number}</TableCell>
                                            <TableCell className="font-mono text-xs text-blue-600">{item.participant_id || item.id}</TableCell>
                                            <TableCell className="font-medium">{item.trainee_name}</TableCell>
                                            <TableCell>{item.trade_name}</TableCell>
                                            <TableCell>{item.district}</TableCell>
                                            <TableCell className="font-mono text-sm">{item.cnic}</TableCell>
                                            <TableCell>{item.age}</TableCell>
                                            <TableCell>{item.gender}</TableCell>
                                            <TableCell>{item.phase}</TableCell>
                                            <TableCell>
                                                {item.start_date ? format(new Date(item.start_date), 'MMM dd, yyyy') : '-'}
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>

                        {/* Pagination */}
                        {totalPages > 1 && (
                            <div className="flex items-center justify-between mt-4">
                                <div className="text-sm text-muted-foreground">
                                    Page {currentPage} of {totalPages}
                                </div>
                                <div className="flex gap-2">
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                                        disabled={currentPage === 1}
                                    >
                                        Previous
                                    </Button>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                                        disabled={currentPage === totalPages}
                                    >
                                        Next
                                    </Button>
                                </div>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </MainLayout>
    );
}
