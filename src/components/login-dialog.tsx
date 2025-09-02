

"use client";

import { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from '@/context/auth-context';
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { School } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

interface LoginDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function LoginDialog({ open, onOpenChange }: LoginDialogProps) {
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  
  const { login } = useAuth();
  const { toast } = useToast();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      await login(loginUsername, loginPassword);
      onOpenChange(false); // Close dialog on successful login
      toast({
        title: "Login Successful",
        description: `Welcome back!`,
      });
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Login Failed",
        description: error.message,
      });
    } finally {
      setIsLoading(false);
    }
  };
  
  const handleForgotPassword = () => {
    toast({
      title: "Forgot Password",
      description: "Please contact the administrator to reset your password.",
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-md">
            <DialogHeader>
                <div className="flex flex-col items-center text-center">
                    <School className="h-10 w-10 text-primary mb-2" />
                    <DialogTitle className="text-2xl">VTO-SPPAP Hub</DialogTitle>
                </div>
            </DialogHeader>
             <Tabs defaultValue="login" className="w-full">
                <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="login">Login</TabsTrigger>
                    <TabsTrigger value="info">Info</TabsTrigger>
                </TabsList>
                <TabsContent value="login">
                     <form onSubmit={handleLogin}>
                        <div className="grid gap-4 py-4">
                          <div className="grid gap-2">
                            <Label htmlFor="username">Username / Email</Label>
                            <Input
                              id="username"
                              type="text"
                              placeholder="e.g., Khushab or admin@example.com"
                              required
                              value={loginUsername}
                              onChange={(e) => setLoginUsername(e.target.value)}
                              disabled={isLoading}
                            />
                          </div>
                          <div className="grid gap-2">
                            <Label htmlFor="password">Password</Label>
                            <Input 
                              id="password" 
                              type="password" 
                              required 
                              value={loginPassword}
                              onChange={(e) => setLoginPassword(e.target.value)}
                              disabled={isLoading}
                            />
                          </div>
                        </div>
                        <DialogFooter className="flex-col space-y-2">
                            <Button type="submit" className="w-full" disabled={isLoading}>
                                {isLoading ? 'Logging in...' : 'Login'}
                            </Button>
                            <Button type="button" variant="link" size="sm" onClick={handleForgotPassword}>
                                Forgot Password?
                            </Button>
                        </DialogFooter>
                    </form>
                </TabsContent>
                <TabsContent value="info">
                    <div className="space-y-4 text-sm text-muted-foreground p-4 text-center">
                        <p>For account creation or password resets, please contact the system administrator.</p>
                        <p>Admins have the ability to create and manage user accounts through the "User Management" section after logging in.</p>
                    </div>
                </TabsContent>
            </Tabs>
        </DialogContent>
    </Dialog>
  )
}
