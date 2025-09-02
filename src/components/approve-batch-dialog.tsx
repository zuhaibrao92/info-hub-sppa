"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { RecordData } from "@/lib/firebase/firestore";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Popover, PopoverContent, PopoverTrigger } from "./ui/popover";
import { Calendar } from "./ui/calendar";
import { CalendarIcon } from "lucide-react";
import { LoadingSpinner } from "./loading-spinner";

interface ApproveBatchDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  record: RecordData | null;
  onUpdate: (data: { enrolled: number; start_date: Date; end_date: Date | null }) => Promise<void>;
}

const formSchema = z.object({
  enrolled: z.coerce.number().min(1, 'Enrolled must be greater than 0.'),
  start_date: z.date({ required_error: "Start date is required." }),
  end_date: z.date().optional(),
}).refine(data => {
    if (data.start_date && data.end_date) {
        return data.end_date > data.start_date;
    }
    return true;
}, {
    message: "End date must be after start date.",
    path: ["end_date"],
});

type FormValues = z.infer<typeof formSchema>;

export function ApproveBatchDialog({ open, onOpenChange, record, onUpdate }: ApproveBatchDialogProps) {
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [isConfirmOpen, setIsConfirmOpen] = React.useState(false);
  
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      enrolled: 0,
      start_date: undefined,
      end_date: undefined,
    },
  });
  
  React.useEffect(() => {
    if (record) {
      form.reset({
        enrolled: record.submitted || 0, // Default enrolled to submitted value
        start_date: record.start_date ? new Date(record.start_date) : new Date(),
        end_date: record.end_date ? new Date(record.end_date) : undefined,
      });
    }
  }, [record, form]);

  const handleFormSubmit = async (data: FormValues) => {
    setIsSubmitting(true);
    await onUpdate({ ...data, end_date: data.end_date || null });
    setIsSubmitting(false);
    setIsConfirmOpen(false);
    onOpenChange(false);
  };

  const onSubmit = () => {
    setIsConfirmOpen(true);
  };

  if (!record) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-md">
            <DialogHeader>
                <DialogTitle>Approve & Start Batch</DialogTitle>
                <DialogDescription>
                    Transition this batch from Submitted to Ongoing for: <span className="font-bold">{record.centre_code}</span>
                </DialogDescription>
            </DialogHeader>
            <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                     <FormField
                        control={form.control}
                        name="enrolled"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Enrolled Students</FormLabel>
                                <FormControl>
                                    <Input type="number" {...field} />
                                </FormControl>
                                <FormDescription>Confirm final number of enrolled students.</FormDescription>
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
                                  className={cn("w-full pl-3 text-left font-normal", !field.value && "text-muted-foreground")}
                                >
                                  {field.value ? format(new Date(field.value), "PPP") : <span>Pick a date</span>}
                                  <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                                </Button>
                              </FormControl>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0" align="start">
                              <Calendar mode="single" selected={field.value} onSelect={field.onChange} initialFocus />
                            </PopoverContent>
                          </Popover>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                     <FormField
                      control={form.control}
                      name="end_date"
                      render={({ field }) => (
                        <FormItem className="flex flex-col">
                          <FormLabel>End Date (Optional)</FormLabel>
                          <Popover>
                            <PopoverTrigger asChild>
                              <FormControl>
                                <Button
                                  variant={"outline"}
                                  className={cn("w-full pl-3 text-left font-normal", !field.value && "text-muted-foreground")}
                                >
                                  {field.value ? format(new Date(field.value), "PPP") : <span>Pick a date</span>}
                                  <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                                </Button>
                              </FormControl>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0" align="start">
                              <Calendar
                                mode="single"
                                selected={field.value}
                                onSelect={field.onChange}
                                disabled={(date) => form.getValues("start_date") ? date < form.getValues("start_date")! : false}
                                initialFocus
                              />
                            </PopoverContent>
                          </Popover>
                           <FormDescription>Leave blank if the batch is still ongoing.</FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <DialogFooter className="pt-4">
                        <Button type="submit" disabled={isSubmitting}>
                            {isSubmitting ? <LoadingSpinner /> : "Approve & Update Batch"}
                        </Button>
                    </DialogFooter>
                </form>
            </Form>
            
            <AlertDialog open={isConfirmOpen} onOpenChange={setIsConfirmOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Confirm Approval</AlertDialogTitle>
                        <AlertDialogDescription>
                            This will start the batch and move it to the "Ongoing" state. Are you sure?
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={form.handleSubmit(handleFormSubmit)} disabled={isSubmitting}>
                            {isSubmitting ? "Saving..." : "Continue"}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </DialogContent>
    </Dialog>
  );
}
