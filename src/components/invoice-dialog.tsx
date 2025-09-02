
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
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { CalendarIcon } from "lucide-react";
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
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";


interface InvoiceDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  record: RecordData;
  onUpdate: (data: { invoice_no: string; cheque_no: string; cheque_received_date: Date }) => Promise<void>;
}

const formSchema = z.object({
  invoice_no: z.string().min(1, "Invoice number is required."),
  cheque_no: z.string().min(1, "Cheque number is required."),
  cheque_received_date: z.date({
    required_error: "Cheque received date is required.",
  }),
});

type FormValues = z.infer<typeof formSchema>;

export function InvoiceDialog({ open, onOpenChange, record, onUpdate }: InvoiceDialogProps) {
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [isConfirmOpen, setIsConfirmOpen] = React.useState(false);
  
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      invoice_no: record.invoice_no || "",
      cheque_no: record.cheque_no || "",
      cheque_received_date: record.cheque_received_date || undefined,
    },
  });
  
  React.useEffect(() => {
    if (record) {
      form.reset({
        invoice_no: record.invoice_no || "",
        cheque_no: record.cheque_no || "",
        cheque_received_date: record.cheque_received_date ? new Date(record.cheque_received_date) : undefined,
      });
    }
  }, [record, form]);

  const handleFormSubmit = async (data: FormValues) => {
    setIsSubmitting(true);
    await onUpdate(data);
    setIsSubmitting(false);
    setIsConfirmOpen(false); // Close confirmation dialog
    onOpenChange(false); // Close main dialog
  };

  const onSubmit = (data: FormValues) => {
    // Open confirmation dialog before submitting
    setIsConfirmOpen(true);
  };


  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-md">
            <DialogHeader>
                <DialogTitle>Update Invoice Details</DialogTitle>
                <DialogDescription>
                    Enter cheque details for centre: {record.centre_code}
                </DialogDescription>
            </DialogHeader>
            <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                     <FormField
                        control={form.control}
                        name="invoice_no"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Invoice No</FormLabel>
                                <FormControl>
                                    <Input placeholder="Enter invoice number" {...field} />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                    <FormField
                        control={form.control}
                        name="cheque_no"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Cheque No</FormLabel>
                                <FormControl>
                                    <Input placeholder="Enter cheque number" {...field} />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                    <FormField
                        control={form.control}
                        name="cheque_received_date"
                        render={({ field }) => (
                            <FormItem className="flex flex-col">
                                <FormLabel>Cheque Received Date</FormLabel>
                                <Popover>
                                    <PopoverTrigger asChild>
                                        <FormControl>
                                            <Button
                                                variant={"outline"}
                                                className={cn(
                                                    "w-full pl-3 text-left font-normal",
                                                    !field.value && "text-muted-foreground"
                                                )}
                                            >
                                                {field.value ? (
                                                    format(field.value, "PPP")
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
                                        />
                                    </PopoverContent>
                                </Popover>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                    <div className="flex justify-end pt-4">
                        <Button type="submit" disabled={isSubmitting}>
                            {isSubmitting ? "Updating..." : "Update Invoice"}
                        </Button>
                    </div>
                </form>
            </Form>
            
            <AlertDialog open={isConfirmOpen} onOpenChange={setIsConfirmOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Confirm Update</AlertDialogTitle>
                        <AlertDialogDescription>
                            Are you sure you want to save these invoice details? This action will mark the invoice as paid.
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
