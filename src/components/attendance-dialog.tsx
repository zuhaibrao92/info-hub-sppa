
"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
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
import { LoadingSpinner } from "./loading-spinner";

interface AttendanceDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  record: RecordData | null;
  onUpdate: (data: { absent: number; drop_out: number; on_leave: number }) => Promise<void>;
}

const formSchema = z.object({
  absent: z.coerce.number().min(0, 'Cannot be negative.'),
  drop_out: z.coerce.number().min(0, 'Cannot be negative.'),
  on_leave: z.coerce.number().min(0, 'Cannot be negative.'),
});

type FormValues = z.infer<typeof formSchema>;

export function AttendanceDialog({ open, onOpenChange, record, onUpdate }: AttendanceDialogProps) {
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [isConfirmOpen, setIsConfirmOpen] = React.useState(false);
  
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      absent: 0,
      drop_out: 0,
      on_leave: 0,
    },
  });
  
  React.useEffect(() => {
    if (record) {
      form.reset({
        absent: record.absent || 0,
        drop_out: record.drop_out || 0,
        on_leave: record.on_leave || 0,
      });
    }
  }, [record, form]);

  const handleFormSubmit = async (data: FormValues) => {
    setIsSubmitting(true);
    await onUpdate(data);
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
                <DialogTitle>Update Daily Attendance</DialogTitle>
                <DialogDescription>
                    Quickly update attendance for: <span className="font-bold">{record.centre_code}</span>
                </DialogDescription>
            </DialogHeader>
            <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                     <FormField
                        control={form.control}
                        name="absent"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Absent Today</FormLabel>
                                <FormControl>
                                    <Input type="number" {...field} />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                    <FormField
                        control={form.control}
                        name="drop_out"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Drop Outs (Cumulative)</FormLabel>
                                <FormControl>
                                    <Input type="number" {...field} />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                    <FormField
                        control={form.control}
                        name="on_leave"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>On Leave Today</FormLabel>
                                <FormControl>
                                    <Input type="number" {...field} />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                    <DialogFooter className="pt-4">
                        <Button type="submit" disabled={isSubmitting}>
                            {isSubmitting ? <LoadingSpinner /> : "Update Attendance"}
                        </Button>
                    </DialogFooter>
                </form>
            </Form>
            
            <AlertDialog open={isConfirmOpen} onOpenChange={setIsConfirmOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Confirm Update</AlertDialogTitle>
                        <AlertDialogDescription>
                            Are you sure you want to save these attendance figures?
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
