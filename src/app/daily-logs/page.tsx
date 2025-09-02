
'use client';

import * as React from 'react';
import { getLogs, LogData } from '@/lib/firebase/firestore';
import { useAuth } from '@/context/auth-context';
import { MainLayout } from '@/components/main-layout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, RefreshCw, BookOpen, FileDown, ShieldAlert } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { format } from 'date-fns';
import { LoadingSpinner } from '@/components/loading-spinner';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

function DailyLogsContent() {
  const [logs, setLogs] = React.useState<LogData[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const { user } = useAuth();
  const router = useRouter();
  const { toast } = useToast();

  const fetchLogs = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const fetchedLogs = await getLogs();
      setLogs(fetchedLogs);
    } catch (e) {
      setError('Failed to fetch logs. Please try again.');
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    if (user) {
      if (user.role !== 'Admin') {
        toast({
          variant: "destructive",
          title: "Access Denied",
          description: "You do not have permission to view this page.",
        });
        router.push('/');
      } else {
        fetchLogs();
      }
    } else if (user === null) { // Explicitly check for null to know auth check is complete
        router.push('/');
    }
  }, [user, router, fetchLogs, toast]);

  const handleDownloadLogs = () => {
      if (logs.length === 0) {
        toast({
            variant: "destructive",
            title: "No Logs to Download",
            description: "There are currently no log entries to download.",
        });
        return;
      }

      const formattedLogs = logs
        .map(log => {
          const date = format(new Date(log.timestamp), "dd MMM yyyy, hh:mm:ss a");
          return `[${date}] - User: ${log.user} - Action: ${log.action}`;
        })
        .join('\n');

      const blob = new Blob([formattedLogs], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      const today = format(new Date(), 'yyyy-MM-dd');
      link.download = `daily-logs-${today}.txt`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    };

  if (!user || user.role !== 'Admin') {
    return (
       <div className="flex flex-col items-center justify-center p-12 text-center h-full">
            <ShieldAlert className="h-16 w-16 text-destructive mb-4" />
            <h2 className="text-2xl font-bold text-destructive">Access Denied</h2>
            <p className="text-muted-foreground mt-2">You do not have permission to view this page.</p>
        </div>
    );
  }

  return (
    <div className="container mx-auto py-10">
      <div className="flex justify-between items-center mb-4">
        <Button variant="outline" onClick={() => router.push('/')}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Dashboard
        </Button>
         <div className="flex items-center gap-2">
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                    <Button variant="outline" size="icon" onClick={handleDownloadLogs} disabled={loading || logs.length === 0}>
                        <FileDown className="h-4 w-4" />
                        <span className="sr-only">Download Logs</span>
                    </Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>Download Logs</p>
                </TooltipContent>
              </Tooltip>
              <Tooltip>
                <TooltipTrigger asChild>
                    <Button variant="outline" size="icon" onClick={fetchLogs} disabled={loading}>
                        <RefreshCw className={cn('h-4 w-4', loading && 'animate-spin')} />
                        <span className="sr-only">Refresh Logs</span>
                    </Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>Refresh Logs</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
         </div>
      </div>
      <Card className="max-w-4xl mx-auto">
        <CardHeader className="text-center">
          <div className="mx-auto bg-primary text-primary-foreground rounded-full h-16 w-16 flex items-center justify-center mb-4">
            <BookOpen className="h-8 w-8" />
          </div>
          <CardTitle>Daily Activity Logs</CardTitle>
          <CardDescription>
            A chronological record of all significant actions within the application.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center p-8">
              <LoadingSpinner />
            </div>
          ) : error ? (
            <div className="text-center text-destructive p-8">{error}</div>
          ) : (
            <ScrollArea className="h-[60vh] pr-4">
              <div className="relative border-l-2 border-primary/20 ml-4 py-4">
                {logs.length > 0 ? (
                  logs.map((log) => (
                    <div key={log.id} className="mb-8 flex items-start">
                        <div className="absolute -left-[11px] h-5 w-5 rounded-full bg-primary ring-4 ring-background" />
                        <div className="pl-10 w-full">
                            <div className="flex justify-between items-center">
                                <p className="font-semibold text-primary">{log.user}</p>
                                <p className="text-xs text-muted-foreground">
                                    {format(new Date(log.timestamp), "dd MMM yyyy, hh:mm a")}
                                </p>
                            </div>
                            <p className="text-sm text-muted-foreground mt-1">{log.action}</p>
                        </div>
                    </div>
                  ))
                ) : (
                  <p className="text-center text-muted-foreground">No log entries found.</p>
                )}
              </div>
            </ScrollArea>
          )}
        </CardContent>
      </Card>
    </div>
  );
}


export default function DailyLogsPage() {
    return (
      <MainLayout>
        <DailyLogsContent />
      </MainLayout>
    );
}
