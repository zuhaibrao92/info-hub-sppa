

'use client';

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, Controller } from "react-hook-form";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { addOrUpdateCredential, CredentialData, UserPermissions, defaultPermissions, adminPermissions } from "@/lib/firebase/firestore";
import { LoadingSpinner } from "./loading-spinner";
import { officerRoles, districtSortOrder } from "@/lib/constants";
import { Switch } from "./ui/switch";
import { useAuth } from "@/context/auth-context";
import { addLog } from "@/lib/firebase/firestore";
import { Separator } from "./ui/separator";
import { ScrollArea } from "./ui/scroll-area";

interface UserFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userToEdit: CredentialData | null;
  onSuccess: () => void;
}

const formSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(3, "Name must be at least 3 characters."),
  email: z.string().email("Invalid email address."),
  designation: z.string().min(1, "Designation is required."),
  password: z.string().min(6, "Password must be at least 6 characters.").optional().or(z.literal('')),
  retypePassword: z.string().optional(),
  permissions: z.object({
    canEditRecords: z.boolean(),
    canDeleteRecords: z.boolean(),
    canApproveBatches: z.boolean(),
    canManageInvoices: z.boolean(),
    canViewLogs: z.boolean(),
    canManageUsers: z.boolean(),
  }),
}).refine(data => data.password === data.retypePassword, {
  message: "Passwords don't match",
  path: ["retypePassword"],
}).refine(data => {
    // If it's a new user, password is required
    if (!data.id) {
        return !!data.password;
    }
    return true;
}, {
    message: "Password is required for new users.",
    path: ["password"]
});


type FormValues = z.infer<typeof formSchema>;

export function UserFormDialog({ open, onOpenChange, userToEdit, onSuccess }: UserFormDialogProps) {
  const { user: adminUser } = useAuth();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const isEditing = !!userToEdit;

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      email: "",
      designation: "",
      password: "",
      retypePassword: "",
      permissions: { ...defaultPermissions }
    },
  });

  React.useEffect(() => {
    if (userToEdit) {
      form.reset({
        id: userToEdit.id,
        name: userToEdit.name,
        email: userToEdit.email,
        designation: userToEdit.designation,
        password: '', // Don't pre-fill password for security
        retypePassword: '',
        permissions: { ...defaultPermissions, ...userToEdit.permissions },
      });
    } else {
      form.reset({
        id: undefined,
        name: "",
        email: "",
        designation: "",
        password: "",
        retypePassword: "",
        permissions: { ...defaultPermissions },
      });
    }
  }, [userToEdit, open, form]);
  
  const handleDesignationChange = (designation: string) => {
    form.setValue('designation', designation);
    if (designation === 'Admin') {
        form.setValue('permissions', adminPermissions);
    } else {
        form.setValue('permissions', defaultPermissions);
    }
  }

  const handleSubmit = async (data: FormValues) => {
    if (!adminUser) return;
    setIsSubmitting(true);
    try {
      await addOrUpdateCredential(data);
      const action = isEditing ? `updated user '${data.name}'` : `created new user '${data.name}'`;
      await addLog(adminUser.name, action);
      
      toast({
        title: isEditing ? "User Updated" : "User Created",
        description: `Account for ${data.name} has been successfully saved.`,
      });
      onSuccess();
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Operation Failed",
        description: error.message || "An error occurred.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };
  
  const allDesignations = [...officerRoles, ...districtSortOrder, 'Admin'];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit User" : "Create New User"}</DialogTitle>
          <DialogDescription>
            {isEditing ? `Update the details for ${userToEdit?.name}.` : "Add a new user and set their permissions."}
          </DialogDescription>
        </DialogHeader>
        <ScrollArea className="max-h-[70vh] pr-6">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField control={form.control} name="name" render={({ field }) => (
                      <FormItem><FormLabel>Full Name</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                  <FormField control={form.control} name="email" render={({ field }) => (
                      <FormItem><FormLabel>Email (Username)</FormLabel><FormControl><Input type="email" {...field} disabled={isEditing} /></FormControl><FormMessage /></FormItem>
                  )} />
              </div>

              <FormField control={form.control} name="designation" render={({ field }) => (
                  <FormItem>
                      <FormLabel>Designation / Role</FormLabel>
                      <Select onValueChange={handleDesignationChange} value={field.value}>
                          <FormControl><SelectTrigger><SelectValue placeholder="Select a role" /></SelectTrigger></FormControl>
                          <SelectContent><SelectItem value="Admin">Admin</SelectItem>{officerRoles.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}{districtSortOrder.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectContent>
                      </Select>
                      <FormMessage />
                  </FormItem>
              )} />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField control={form.control} name="password" render={({ field }) => (
                      <FormItem><FormLabel>Password</FormLabel><FormControl><Input type="password" {...field} placeholder={isEditing ? 'Leave blank to keep unchanged' : ''} /></FormControl><FormMessage /></FormItem>
                  )} />
                  <FormField control={form.control} name="retypePassword" render={({ field }) => (
                      <FormItem><FormLabel>Retype Password</FormLabel><FormControl><Input type="password" {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
              </div>
              
              <Separator />
              
              <div>
                  <h3 className="text-lg font-medium">Permissions</h3>
                  <FormDescription>Control what this user can see and do.</FormDescription>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-lg border">
                  {Object.keys(defaultPermissions).map((key) => {
                      const permissionKey = key as keyof UserPermissions;
                      return (
                          <FormField
                              key={permissionKey}
                              control={form.control}
                              name={`permissions.${permissionKey}`}
                              render={({ field }) => (
                                  <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
                                      <div className="space-y-0.5">
                                          <FormLabel>{permissionKey.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())}</FormLabel>
                                      </div>
                                      <FormControl>
                                          <Switch
                                              checked={field.value}
                                              onCheckedChange={field.onChange}
                                              disabled={form.watch('designation') === 'Admin'}
                                          />
                                      </FormControl>
                                  </FormItem>
                              )}
                          />
                      );
                  })}
              </div>
              <DialogFooter className="pt-4 sticky bottom-0 bg-background py-4">
                <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? <LoadingSpinner /> : (isEditing ? "Save Changes" : "Create User")}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
