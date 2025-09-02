
'use client';

import * as React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import * as z from 'zod';
import { format } from 'date-fns';
import { cn, toTitleCase } from '@/lib/utils';
import { districtSortOrder, districtCodeMap } from '@/lib/constants';
import { useToast } from '@/hooks/use-toast';
import { useDataContext } from '@/context/data-context';
import { useAuth } from '@/context/auth-context';
import { useRouter, useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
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
import { Calendar } from '@/components/ui/calendar';
import { CalendarIcon, School, ArrowLeft, Briefcase, Download } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { addOrUpdateRecord, RecordData, addLog } from '@/lib/firebase/firestore';
import { MainLayout } from '@/components/main-layout';
import { Separator } from '@/components/ui/separator';
import { Textarea } from '@/components/ui/textarea';
import Image from 'next/image';
import { generateMonitoringReport } from '@/lib/monitoring-report';
import { LoadingSpinner } from '@/components/loading-spinner';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Trade, getTrades } from '@/lib/trades';
import { AddTradeDialog } from '@/components/add-trade-dialog';

const formSchema = z.object({
  id: z.string().optional(),
  centre_code: z.string().min(1, 'Centre code is required.'),
  centre_venue_location: z.string().min(1, 'Venue location is required.'),
  district: z.string().min(1, 'District is required.'),
  tehsil: z.string().min(1, 'Tehsil is required.'),
  union_council: z.string().min(1, 'Union council is required.'),
  trade_name: z.string().min(1, 'Trade name is required.'),
  gender: z.enum(['Male', 'Female'], { required_error: "Gender is required." }),
  enrolled: z.coerce.number().min(0, 'Enrolled cannot be negative.'),
  ongoing: z.coerce.number().min(0, 'Ongoing cannot be negative.'),
  submitted: z.coerce.number().min(0, 'Submitted cannot be negative.'),
  drop_out: z.coerce.number().min(0, 'Drop out cannot be negative.'),
  absent: z.coerce.number().min(0, 'Absent cannot be negative.'),
  on_leave: z.coerce.number().min(0, 'On Leave cannot be negative.'),
  start_date: z.date().optional(),
  end_date: z.date().optional(),
  status: z.string().optional(),
  proposed_pax: z.coerce.number().min(0, 'Proposed Pax cannot be negative.').optional(),
  proposed_date: z.date().optional(),
}).refine(data => {
    // If start_date exists, end_date must also exist and be after start_date
    if (data.start_date && data.end_date) {
        return data.end_date > data.start_date;
    }
    return true;
}, {
    message: "End date must be after start date.",
    path: ["end_date"],
}).refine(data => {
    // For active batches (not just submitted), enrolled must equal ongoing + drop_out
    if (data.start_date) {
        const ongoingVal = Number(data.ongoing || 0);
        const dropOutVal = Number(data.drop_out || 0);
        const enrolledVal = Number(data.enrolled || 0);
        return enrolledVal === (ongoingVal + dropOutVal);
    }
    return true;
}, {
    message: "Enrolled students must equal the sum of ongoing and dropouts for active batches.",
    path: ["enrolled"],
}).refine(data => {
    // At least one of the pax states must be greater than 0
    return (data.submitted || 0) > 0 || (data.enrolled || 0) > 0 || (data.ongoing || 0) > 0 || (data.proposed_pax || 0) > 0;
}, {
    message: "At least one state (Submitted, Enrolled, Ongoing, or Proposed) must have a value greater than 0.",
    path: ["submitted"], // You can attach this error to any of the fields
}).refine(data => {
    // If a start date is set, enrolled must be greater than 0
    if (data.start_date) {
      return (data.enrolled || 0) > 0;
    }
    return true;
}, {
    message: "Enrolled must be greater than 0 for active batches.",
    path: ["enrolled"],
}).refine(data => {
  // If it's an upcoming batch, proposed_pax and proposed_date are required.
  if (!data.start_date && !data.submitted && data.proposed_pax) {
    return !!data.proposed_date;
  }
  return true;
}, {
  message: "Proposed Date is required for an upcoming batch.",
  path: ["proposed_date"],
}).refine(data => {
  // If a start date is set, proposed_pax must be 0
  if (data.start_date) {
    return !data.proposed_pax || data.proposed_pax === 0;
  }
  return true;
}, {
    message: "Proposed Pax must be 0 if a Start Date is set.",
    path: ["proposed_pax"],
});

type FormValues = z.infer<typeof formSchema>;

const DataEntryFormContent = () => {
  const { toast } = useToast();
  const { allRecords, refreshRecords } = useDataContext();
  const { user } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const recordId = searchParams.get('id');
  const isViewMode = searchParams.get('view') === 'true';
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [isDialogOpen, setIsDialogOpen] = React.useState(false);
  const [isDownloading, setIsDownloading] = React.useState(false);
  
  const isEditing = !!recordId;
  const isDistrictUser = user?.role === 'District';
  const isAdminUser = user?.role === 'Admin';
  
  const [trades, setTrades] = React.useState<Trade[]>([]);
  const [isAddTradeOpen, setIsAddTradeOpen] = React.useState(false);

  React.useEffect(() => {
    const fetchTrades = async () => {
      const fetchedTrades = await getTrades();
      setTrades(fetchedTrades);
    };
    fetchTrades();
  }, []);


  const recordToEdit = React.useMemo(() => {
    return isEditing ? allRecords.find(r => r.id === recordId) : null;
  }, [isEditing, allRecords, recordId]);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      centre_code: '',
      centre_venue_location: '',
      district: isDistrictUser ? user.district : '',
      tehsil: '',
      union_council: '',
      trade_name: '',
      gender: undefined,
      enrolled: 0,
      ongoing: 0,
      submitted: 0,
      drop_out: 0,
      absent: 0,
      on_leave: 0,
      start_date: undefined,
      end_date: undefined,
      status: '',
      proposed_pax: 0,
      proposed_date: undefined,
    },
  });

  const startDate = useWatch({ control: form.control, name: 'start_date' });
  const dropOutValue = useWatch({ control: form.control, name: 'drop_out' });
  const enrolledValue = useWatch({ control: form.control, name: 'enrolled' });
  const selectedDistrict = useWatch({ control: form.control, name: 'district' });
  const selectedTradeName = useWatch({ control: form.control, name: 'trade_name' });
  const isBatchActive = !!startDate;
  
  React.useEffect(() => {
    if (selectedDistrict) {
        const tehsilMap: { [key: string]: string } = {
            "Khushab": "Noorpur Thal",
            "Bhakkar": "Darya Khan",
            "Bahawalnagar": "Bahawalnagar",
            "Bahawalpur": "Ahmadpur East",
            "Rahimyar Khan": "Liaqat Pur",
            "Muzaffargarh": "Jatoi",
            "Mianwali": "Essa Khel",
            "DG Khan(Tribal Area)": "Tounsa",
            "Layyah": "Layyah",
            "Rajanpur": "Rajanpur"
        };
        const newTehsil = tehsilMap[selectedDistrict] || '';
        if (form.getValues('tehsil') !== newTehsil) {
            form.setValue('tehsil', newTehsil, { shouldValidate: true });
        }
    }
  }, [selectedDistrict, form]);

  React.useEffect(() => {
    if (isEditing) return;

    if (selectedDistrict && selectedTradeName) {
      const selectedTrade = trades.find(t => t.name === selectedTradeName);
      if (!selectedTrade) return;

      const tradeAcronym = selectedTrade.acronym;
      const districtCode = districtCodeMap[selectedDistrict as keyof typeof districtCodeMap];
      if (!districtCode) return;

      const districtPattern = new RegExp(`^${districtCode}-([A-Z]{2,5})-(\\d{2})-2025-26$`);
      let maxSerial = 0;

      allRecords.forEach(record => {
        if (record.district === selectedDistrict && record.centre_code) {
          const match = record.centre_code.match(districtPattern);
          if (match) {
            const serial = parseInt(match[2], 10);
            if (serial > maxSerial) {
              maxSerial = serial;
            }
          }
        }
      });
      
      const newSerial = (maxSerial + 1).toString().padStart(2, '0');
      const newCode = `${districtCode}-${tradeAcronym}-${newSerial}-2025-26`;
      
      if (form.getValues('centre_code') !== newCode) {
        form.setValue('centre_code', newCode, { shouldValidate: true });
      }
    }
  }, [selectedDistrict, selectedTradeName, trades, allRecords, form, isEditing]);


  React.useEffect(() => {
    if (isBatchActive) {
      form.setValue('submitted', 0, { shouldValidate: true });
      form.setValue('proposed_pax', 0, { shouldValidate: true });
      form.setValue('proposed_date', undefined, { shouldValidate: true });
    } else {
      form.setValue('enrolled', 0, { shouldValidate: true });
      form.setValue('ongoing', 0, { shouldValidate: true });
      form.setValue('drop_out', 0, { shouldValidate: true });
      form.setValue('absent', 0, { shouldValidate: true });
      form.setValue('on_leave', 0, { shouldValidate: true });
    }
  }, [isBatchActive, form]);

  React.useEffect(() => {
    if (isBatchActive) {
      const newOngoing = (enrolledValue || 0) - (dropOutValue || 0);
      if (form.getValues('ongoing') !== newOngoing) {
        form.setValue('ongoing', Math.max(0, newOngoing), { shouldValidate: true });
      }
    }
  }, [enrolledValue, dropOutValue, isBatchActive, form]);

  React.useEffect(() => {
    if (!user) {
      router.push('/');
      return;
    }

    if (isEditing && allRecords.length > 0) {
      const recordToEdit = allRecords.find(r => r.id === recordId);
      if (recordToEdit) {
        const formData: FormValues = {
          id: recordToEdit.id,
          centre_code: recordToEdit.centre_code || '',
          centre_venue_location: recordToEdit.centre_venue_location || '',
          district: recordToEdit.district || '',
          tehsil: recordToEdit.tehsil || '',
          union_council: recordToEdit.union_council || '',
          trade_name: recordToEdit.trade_name || '',
          gender: (recordToEdit.gender === 'Male' || recordToEdit.gender === 'Female') ? recordToEdit.gender : undefined,
          enrolled: recordToEdit.enrolled || 0,
          ongoing: recordToEdit.ongoing || 0,
          submitted: recordToEdit.submitted || 0,
          drop_out: recordToEdit.drop_out || 0,
          absent: recordToEdit.absent || 0,
          on_leave: recordToEdit.on_leave || 0,
          start_date: recordToEdit.start_date ? new Date(recordToEdit.start_date) : undefined,
          end_date: recordToEdit.end_date ? new Date(recordToEdit.end_date) : undefined,
          status: recordToEdit.status || '',
          proposed_pax: recordToEdit.proposed_pax || 0,
          proposed_date: recordToEdit.proposed_date ? new Date(recordToEdit.proposed_date) : undefined,
        };
        form.reset(formData);
      }
    } else if (user?.role === 'District') {
      form.setValue('district', user.district || '');
    }

  }, [user, router, form, isEditing, recordId, allRecords]);
  
  const isFormDisabledForDistrictUser = isViewMode;
  

  const onSubmit = React.useCallback(async (data: FormValues) => {
    if (isViewMode || isSubmitting || !user) return;

    setIsSubmitting(true);
    setIsDialogOpen(false); 

    try {
        const dataToSave: Partial<RecordData> = {
            ...data,
            centre_code: data.centre_code,
            centre_venue_location: toTitleCase(data.centre_venue_location),
            tehsil: toTitleCase(data.tehsil),
            union_council: toTitleCase(data.union_council),
            trade_name: data.trade_name,
        };

        const docId = dataToSave.centre_code!;
        
        delete (dataToSave as any).id;

        if (dataToSave.start_date === undefined) dataToSave.start_date = null;
        if (dataToSave.end_date === undefined) dataToSave.end_date = null;
        if (dataToSave.proposed_date === undefined) dataToSave.proposed_date = null;

        await addOrUpdateRecord(docId, dataToSave as Omit<RecordData, 'id'>);
        const logAction = isEditing 
            ? `updated record '${docId}'.` 
            : `created new record '${docId}'.`;
        await addLog(user.name, logAction);

        
        toast({
            title: isEditing ? 'Record Updated Successfully!' : 'Record Added Successfully!',
            description: `The record for ${data.centre_code} has been saved.`,
        });

        await refreshRecords(); 
        router.push('/data-table');

    } catch (error: any) {
        toast({
            variant: "destructive",
            title: 'Operation Failed',
            description: error.message || 'There was an error saving the record.',
        });
    } finally {
        setIsSubmitting(false);
    }
  }, [isViewMode, isSubmitting, isEditing, toast, refreshRecords, router, allRecords, user]);
  
  const handleDialogSubmit = async () => {
    const isValid = await form.trigger();
    if (isValid) {
      onSubmit(form.getValues());
    } else {
        setIsDialogOpen(false);
    }
  };

  const handleAdminDownload = async () => {
      if (!recordToEdit || !user || !isAdminUser) return;
      
      setIsDownloading(true);
      try {
          const comments = recordToEdit.monitoring_comments || '';
          const imageUrl = recordToEdit.monitoring_image_urls || null; // Changed from imageUrl to imageUrls
          
          await generateMonitoringReport(recordToEdit, comments, imageUrl);
          
          await addLog(user.name, `downloaded monitoring report for '${recordToEdit.centre_code}'.`);
          
          toast({
              title: "Report Generated",
              description: `The monitoring report for ${recordToEdit.centre_code} has been downloaded.`,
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

  const onTradeAdded = async (newTradeName: string) => {
    const fetchedTrades = await getTrades();
    setTrades(fetchedTrades);
    form.setValue('trade_name', newTradeName, { shouldValidate: true });
  };

  const handleTradeChange = (value: string) => {
    if (value === '__add_new__') {
        setIsAddTradeOpen(true);
    } else {
        form.setValue('trade_name', value, { shouldValidate: true });
    }
  };


  if (!user) {
    return (
        <div className="flex flex-col items-center justify-center p-12 text-center bg-background h-screen">
            <LoadingSpinner />
        </div>
    );
  }

  return (
    <div className="container mx-auto py-10">
       <div className="flex justify-start mb-4">
          <Button variant="outline" onClick={() => router.push('/data-table')}>
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back
          </Button>
       </div>
       <Card className="max-w-4xl mx-auto">
        <CardHeader className="text-center">
            <div className="mx-auto bg-primary text-primary-foreground rounded-full h-12 w-12 flex items-center justify-center mb-4">
               <School className="h-6 w-6" />
            </div>
          <CardTitle>{isViewMode ? 'View Record' : (isEditing ? 'Edit Record' : 'Data Entry Form')}</CardTitle>
          <CardDescription>
            { isViewMode ? `Viewing record for ${recordToEdit?.district}` :
              isEditing ? `Updating record for ${recordToEdit?.district}` : 
              (isDistrictUser ? `Add a new record for ${user.district}` : 'Add a new record for any district.')}
          </CardDescription>
        </CardHeader>
        <CardContent>
            <Form {...form}>
              <form onSubmit={(e) => e.preventDefault()}>
               <fieldset disabled={isSubmitting} className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <FormField
                      control={form.control}
                      name="centre_code"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Centre Code</FormLabel>
                          <FormControl>
                            <Input placeholder="Auto-generated upon district & trade selection" {...field} disabled={!isEditing || !isAdminUser} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="centre_venue_location"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Centre Venue Location</FormLabel>
                          <FormControl>
                            <Input placeholder="e.g., Chak 27MB" {...field} disabled={isFormDisabledForDistrictUser} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                     <FormField
                      control={form.control}
                      name="district"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>District</FormLabel>
                            <Select onValueChange={field.onChange} value={field.value} disabled={isDistrictUser || isViewMode || (isEditing && !isAdminUser) }>
                                <FormControl>
                                <SelectTrigger>
                                    <SelectValue placeholder="Select a district" />
                                </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                {districtSortOrder.map(d => (
                                    <SelectItem key={d} value={d}>
                                    {d}
                                    </SelectItem>
                                ))}
                                </SelectContent>
                            </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="tehsil"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Tehsil</FormLabel>
                          <FormControl>
                            <Input placeholder="e.g., Noorpur Thal" {...field} disabled={isFormDisabledForDistrictUser} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="union_council"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Union Council</FormLabel>
                          <FormControl>
                            <Input placeholder="e.g., Chak 14MB" {...field} disabled={isFormDisabledForDistrictUser} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                     <FormField
                        control={form.control}
                        name="trade_name"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Trade Name</FormLabel>
                            <Select onValueChange={handleTradeChange} value={field.value} disabled={isFormDisabledForDistrictUser}>
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="Select a trade" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                {trades.map(trade => (
                                  <SelectItem key={trade.id} value={trade.name}>
                                    {trade.name}
                                  </SelectItem>
                                ))}
                                {isAdminUser && (
                                  <>
                                    <Separator />
                                    <SelectItem value="__add_new__">
                                        + Add new trade...
                                    </SelectItem>
                                  </>
                                )}
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    <FormField
                      control={form.control}
                      name="gender"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Gender</FormLabel>
                           <Select onValueChange={field.onChange} value={field.value} disabled={isViewMode}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select gender" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="Male">Male</SelectItem>
                              <SelectItem value="Female">Female</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="proposed_pax"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Proposed Pax</FormLabel>
                          <FormControl>
                            <Input type="number" {...field} onChange={e => field.onChange(parseInt(e.target.value) || 0)} disabled={isViewMode} />
                          </FormControl>
                           <FormDescription>
                             Status: Upcoming.
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                     <FormField
                      control={form.control}
                      name="proposed_date"
                      render={({ field }) => (
                        <FormItem className="flex flex-col">
                          <FormLabel>Proposed Date</FormLabel>
                           <Popover>
                            <PopoverTrigger asChild>
                              <FormControl>
                                <Button
                                  variant={"outline"}
                                  className={cn(
                                    "w-full pl-3 text-left font-normal",
                                    !field.value && "text-muted-foreground"
                                  )}
                                  disabled={isViewMode}
                                >
                                  {field.value ? (
                                    format(new Date(field.value), "PPP")
                                  ) : (
                                    <span>Pick a date</span>
                                  )}
                                  <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                                </Button>
                              </FormControl>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0" align="start">
                              <Calendar
                                mode="single"
                                selected={field.value}
                                onSelect={field.onChange}
                                initialFocus
                                disabled={isViewMode}
                              />
                               <div className="p-2 border-t border-border">
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    className="w-full"
                                    onClick={() => form.setValue('proposed_date', undefined, { shouldValidate: true })}
                                    disabled={isViewMode}
                                >
                                    Reset
                                </Button>
                               </div>
                            </PopoverContent>
                          </Popover>
                          <FormDescription>
                            The intended start date for an upcoming batch.
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="submitted"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Submitted Applications</FormLabel>
                          <FormControl>
                            <Input type="number" {...field} onChange={e => field.onChange(parseInt(e.target.value) || 0)} disabled={isViewMode || !isAdminUser} />
                          </FormControl>
                           <FormDescription>
                             Status: Submitted.
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                     <FormField
                      control={form.control}
                      name="enrolled"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Enrolled</FormLabel>
                          <FormControl>
                             <Input type="number" {...field} onChange={e => field.onChange(parseInt(e.target.value) || 0)} disabled={isViewMode || !isAdminUser} />
                          </FormControl>
                          <FormDescription>
                             Status: Ongoing/Passed-out. (Enabled if Start Date is set).
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                     <FormField
                      control={form.control}
                      name="absent"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Absent</FormLabel>
                          <FormControl>
                            <Input type="number" {...field} onChange={e => field.onChange(parseInt(e.target.value) || 0)} disabled={isViewMode || (!isBatchActive && !isAdminUser)} />
                          </FormControl>
                          <FormDescription>
                            Enter number of absent students.
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                     <FormField
                      control={form.control}
                      name="on_leave"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>On Leave</FormLabel>
                          <FormControl>
                            <Input type="number" {...field} onChange={e => field.onChange(parseInt(e.target.value) || 0)} disabled={isViewMode || (!isBatchActive && !isAdminUser)} />
                          </FormControl>
                          <FormDescription>
                            Enter number of students on leave.
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                     <FormField
                      control={form.control}
                      name="drop_out"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Drop Out</FormLabel>
                          <FormControl>
                            <Input type="number" {...field} onChange={e => field.onChange(parseInt(e.target.value) || 0)} disabled={isViewMode || (!isBatchActive && !isAdminUser)} />
                          </FormControl>
                           <FormDescription>
                             Enter drop-outs for the batch.
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                     <FormField
                      control={form.control}
                      name="ongoing"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Ongoing (Enrolled - Dropouts)</FormLabel>
                          <FormControl>
                            <Input type="number" {...field} readOnly disabled className="bg-muted" />
                          </FormControl>
                           <FormDescription>
                            Auto-calculated: Enrolled - Drop-out
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="start_date"
                      render={({ field }) => (
                        <FormItem className="flex flex-col">
                          <FormLabel>Start Date</FormLabel>
                           <Popover>
                            <PopoverTrigger asChild>
                              <FormControl>
                                <Button
                                  variant={"outline"}
                                  className={cn(
                                    "w-full pl-3 text-left font-normal",
                                    !field.value && "text-muted-foreground"
                                  )}
                                  disabled={isViewMode || !isAdminUser}
                                >
                                  {field.value ? (
                                    format(new Date(field.value), "PPP")
                                  ) : (
                                    <span>Pick a date</span>
                                  )}
                                  <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                                </Button>
                              </FormControl>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0" align="start">
                              <Calendar
                                mode="single"
                                selected={field.value}
                                onSelect={field.onChange}
                                initialFocus
                                disabled={isViewMode || !isAdminUser}
                              />
                               <div className="p-2 border-t border-border">
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    className="w-full"
                                    onClick={() => form.setValue('start_date', undefined, { shouldValidate: true })}
                                    disabled={isViewMode || !isAdminUser}
                                >
                                    Reset
                                </Button>
                               </div>
                            </PopoverContent>
                          </Popover>
                          <FormDescription>
                            Leave blank for 'Submitted' status. Only Admin can set.
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="end_date"
                      render={({ field }) => (
                        <FormItem className="flex flex-col">
                          <FormLabel>End Date</FormLabel>
                          <Popover>
                            <PopoverTrigger asChild>
                              <FormControl>
                                <Button
                                  variant={"outline"}
                                  className={cn(
                                    "w-full pl-3 text-left font-normal",
                                    !field.value && "text-muted-foreground"
                                  )}
                                  disabled={isViewMode || !isAdminUser}
                                >
                                  {field.value ? (
                                    format(new Date(field.value), "PPP")
                                  ) : (
                                    <span>Pick a date</span>
                                  )}
                                  <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                                </Button>
                              </FormControl>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0" align="start">
                              <Calendar
                                mode="single"
                                selected={field.value}
                                onSelect={field.onChange}
                                disabled={(date) =>
                                  form.getValues("start_date") ? date < form.getValues("start_date")! : false || isViewMode || !isAdminUser
                                }
                                initialFocus
                              />
                              <div className="p-2 border-t border-border">
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    className="w-full"
                                    onClick={() => form.setValue('end_date', undefined, { shouldValidate: true })}
                                    disabled={isViewMode || !isAdminUser}
                                >
                                    Reset
                                </Button>
                               </div>
                            </PopoverContent>
                          </Popover>
                           <FormDescription>
                            Leave blank for 'Ongoing' status. Only Admin can set.
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                </fieldset>

                {/* Monitoring Details Section */}
                {isEditing && recordToEdit?.monitoring_comments && (
                  <>
                    <Separator className="my-8" />
                    <div className="space-y-4">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <Briefcase className="h-5 w-5 text-primary" />
                                <h3 className="text-xl font-semibold">Monitoring Details</h3>
                            </div>
                            {isAdminUser && (
                               <TooltipProvider>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                      <Button 
                                          variant="secondary"
                                          size="sm"
                                          onClick={handleAdminDownload}
                                          disabled={isDownloading}
                                      >
                                          {isDownloading ? <LoadingSpinner className="mr-2 h-4 w-4" /> : <Download className="mr-2 h-4 w-4" />}
                                          {isDownloading ? 'Generating...' : 'Download Visit Report'}
                                      </Button>
                                  </TooltipTrigger>
                                  <TooltipContent>
                                    <p>Download Monitoring Visit Report</p>
                                  </TooltipContent>
                                </Tooltip>
                               </TooltipProvider>
                            )}
                        </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <div className="space-y-2">
                          <FormLabel>Visitor Comments</FormLabel>
                          <Textarea
                            value={recordToEdit.monitoring_comments}
                            readOnly
                            disabled
                            className="h-40 bg-muted"
                          />
                           <p className="text-sm text-muted-foreground">
                            Visit on: {recordToEdit.monitoring_visit_date ? format(new Date(recordToEdit.monitoring_visit_date), 'PPP') : 'N/A'}
                           </p>
                        </div>
                        <div className="space-y-2">
                           <FormLabel>Visitor Photo</FormLabel>
                          {recordToEdit.monitoring_image_urls && recordToEdit.monitoring_image_urls.length > 0 ? (
                             <div className="relative w-full h-48 rounded-md overflow-hidden border">
                                <Image 
                                    src={recordToEdit.monitoring_image_urls[0]} 
                                    alt="Monitoring visit photo" 
                                    layout="fill"
                                    objectFit="cover"
                                />
                             </div>
                          ) : (
                            <div className="flex items-center justify-center w-full h-48 border-2 border-dashed rounded-lg bg-muted">
                                <p className="text-muted-foreground">No image uploaded.</p>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </>
                )}


                <div className="flex justify-end space-x-4 mt-8">
                    <Button type="button" variant="ghost" onClick={() => router.push('/data-table')} disabled={isSubmitting}>
                        Cancel
                    </Button>
                    {!isViewMode && (
                         <AlertDialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                            <AlertDialogTrigger asChild>
                                <Button type="button" disabled={isSubmitting}>{isSubmitting ? 'Saving...' : (isEditing ? 'Update Record' : 'Add Record')}</Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                                <AlertDialogHeader>
                                <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                <AlertDialogDescription>
                                    This will save the current data to the database. Please confirm that all information is correct before proceeding.
                                </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction onClick={handleDialogSubmit} disabled={isSubmitting}>
                                    {isSubmitting ? 'Saving...' : 'Continue'}
                                </AlertDialogAction>
                                </AlertDialogFooter>
                            </AlertDialogContent>
                        </AlertDialog>
                    )}
                </div>
              </form>
            </Form>
        </CardContent>
       </Card>
       <AddTradeDialog open={isAddTradeOpen} onOpenChange={setIsAddTradeOpen} onTradeAdded={onTradeAdded} />
    </div>
  );
}

export default function DataEntryPage() {
    return (
      <MainLayout>
        <DataEntryFormContent />
      </MainLayout>
    );
}
