'use client';

import React, { useState, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { 
    UploadCloud, 
    FileText, 
    Database, 
    Play, 
    Pause, 
    X, 
    RotateCcw, 
    CheckCircle, 
    AlertTriangle, 
    ChevronDown,
    ChevronUp,
    Target
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

import * as XLSX from 'xlsx';

interface MigrationType {
    id: string;
    name: string;
    description: string;
    icon: React.ReactNode;
    color: string;
    requiredHeaders: string[];
    columnMappings: { [key: string]: string[] };
    seedFunction: (data: any[], onProgress: (current: number, total: number) => void) => Promise<void>;
}

interface UniversalMigrationToolProps {
    migrationTypes: MigrationType[];
}

export function UniversalMigrationTool({ migrationTypes }: UniversalMigrationToolProps) {
    const { toast } = useToast();
    
    // State management
    const [selectedType, setSelectedType] = useState<MigrationType | null>(null);
    const [parsedData, setParsedData] = useState<any[]>([]);
    const [fileName, setFileName] = useState<string>('');
    const [isMigrating, setIsMigrating] = useState(false);
    const [migrationProgress, setMigrationProgress] = useState<{ current: number; total: number; percentage: number } | null>(null);
    const [isPaused, setIsPaused] = useState(false);
    const [isCancelled, setIsCancelled] = useState(false);
    const [migrationStartTime, setMigrationStartTime] = useState<Date | null>(null);
    const [estimatedTimeRemaining, setEstimatedTimeRemaining] = useState<string>('');
    const [error, setError] = useState<string | null>(null);
    const [isExpanded, setIsExpanded] = useState(false);
    const fileInputRef = useRef<HTMLInputElement | null>(null);





    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file || !selectedType) return;
        
        setFileName(file.name);
        setError(null);

        const reader = new FileReader();
        
        reader.onload = (e) => {
            try {
                const data = e.target?.result;
                const workbook = XLSX.read(data, { type: 'binary' });
                const sheetName = workbook.SheetNames[0];
                const worksheet = workbook.Sheets[sheetName];
                const json = XLSX.utils.sheet_to_json(worksheet) as any[];

                if (!json || json.length === 0) {
                    setError('The uploaded file contains no data. Please check your file and try again.');
                    return;
                }

                setParsedData(json);
                setError(null);
                toast({ 
                    title: 'File Parsed Successfully', 
                    description: `${json.length} records are ready for ${selectedType.name} migration.` 
                });
            } catch (error: any) {
                console.error('File processing error:', error);
                setError('Failed to process the uploaded file. Please check the file format and try again.');
            }
        };
        reader.readAsBinaryString(file);
    };

    const handleMigration = async () => {
        if (!selectedType) return;
        
        setIsMigrating(true);
        setIsPaused(false);
        setIsCancelled(false);
        setMigrationStartTime(new Date());
        setMigrationProgress({ current: 0, total: parsedData.length, percentage: 0 });
        setEstimatedTimeRemaining('');
        setError(null);
        
        try {
            toast({ 
                title: 'Migration Started', 
                description: `${selectedType.name} migration is running. Please stay on this page to monitor progress.` 
            });
            
            await startRealMigration();
        } catch (error: any) {
            console.error('Migration start error:', error);
            const errorMessage = error?.message || 'Failed to start migration';
            setError(errorMessage);
            setIsMigrating(false);
        }
    };

    const startRealMigration = async () => {
        if (!selectedType) return;
        
        try {
            await selectedType.seedFunction(parsedData, (current: number, total: number) => {
                if (isCancelled) {
                    throw new Error('Migration cancelled by user');
                }
                
                const percentage = Math.round((current / total) * 100);
                setMigrationProgress({ current, total, percentage });
                
                if (current > 0 && migrationStartTime) {
                    const elapsed = Date.now() - migrationStartTime.getTime();
                    const rate = current / elapsed;
                    const remaining = (total - current) / rate;
                    const minutes = Math.floor(remaining / 60000);
                    const seconds = Math.floor((remaining % 60000) / 1000);
                    setEstimatedTimeRemaining(`${minutes}m ${seconds}s`);
                }
            });
            
            setIsMigrating(false);
            setMigrationProgress({ current: parsedData.length, total: parsedData.length, percentage: 100 });
            toast({ 
                title: 'Migration Complete', 
                description: `All ${selectedType.name} records have been migrated successfully!` 
            });
            
            setParsedData([]);
            setFileName('');
            
        } catch (error: any) {
            setIsMigrating(false);
            console.error('Migration execution error:', error);
            const errorMessage = error?.message || 'Failed to complete migration';
            setError(errorMessage);
        }
    };

    const handlePauseResume = () => {
        if (isPaused) {
            setIsPaused(false);
            toast({ title: 'Migration Resumed', description: 'Migration has been resumed.' });
        } else {
            setIsPaused(true);
            toast({ title: 'Migration Paused', description: 'Migration has been paused. Click Resume to continue.' });
        }
    };

    const handleCancel = () => {
        setIsCancelled(true);
        toast({ title: 'Migration Cancelled', description: 'Migration is being cancelled. Please wait...' });
    };

    const resetMigration = () => {
        setIsMigrating(false);
        setIsPaused(false);
        setIsCancelled(false);
        setMigrationProgress(null);
        setMigrationStartTime(null);
        setEstimatedTimeRemaining('');
        setError(null);
    };

    const getMigrationTypeIcon = (type: MigrationType) => {
        return React.cloneElement(type.icon as React.ReactElement, { 
            className: `h-6 w-6 ${type.color}` 
        });
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 p-3">
            <div className="max-w-6xl mx-auto space-y-4">
                {/* Header */}
                <div className="flex items-center gap-3 mb-2">
                    <div className="flex items-center justify-center w-10 h-10 bg-gradient-to-r from-blue-600 to-purple-600 rounded-lg shadow-sm">
                        <Database className="h-5 w-5 text-white" />
                    </div>
                    <div>
                        <h1 className="text-xl font-bold bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-600 bg-clip-text text-transparent">
                            Universal Data Migration
                        </h1>
                        <p className="text-gray-500 text-xs">
                            Migrate your data to Firebase with our modern, universal migration system.
                        </p>
                    </div>
                </div>

                {/* Migration Type Selection */}
                <Card className="border-0 shadow-lg bg-white/90 backdrop-blur-sm">
                    <CardHeader className="text-center pb-3">
                        <CardTitle className="flex items-center justify-center gap-2 text-lg text-gray-800">
                            <Target className="h-5 w-5 text-blue-600" />
                            Select Migration Type
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="px-4 pb-4">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                            {migrationTypes.map((type) => (
                                <div
                                    key={type.id}
                                    onClick={() => setSelectedType(type)}
                                    className={`group p-3 rounded-lg border-2 cursor-pointer transition-all duration-200 hover:shadow-md ${
                                        selectedType?.id === type.id
                                            ? 'border-blue-500 bg-gradient-to-br from-blue-50 to-blue-100 shadow-sm'
                                            : 'border-gray-200 hover:border-blue-300 bg-white hover:bg-blue-50'
                                    }`}
                                >
                                    <div className="flex items-center gap-2 mb-1">
                                        <div className={`p-1.5 rounded-md ${selectedType?.id === type.id ? 'bg-blue-600' : 'bg-gray-100 group-hover:bg-blue-100'}`}>
                                            {getMigrationTypeIcon(type)}
                                        </div>
                                        <h3 className="font-semibold text-sm text-gray-900">{type.name}</h3>
                                    </div>
                                    <p className="text-gray-600 text-xs">{type.description}</p>
                                </div>
                            ))}
                        </div>
                    </CardContent>
                </Card>

                {/* File Upload */}
                {selectedType && (
                    <Card className="border-0 shadow-lg bg-white/90 backdrop-blur-sm">
                        <CardHeader className="text-center pb-3">
                            <CardTitle className="flex items-center justify-center gap-2 text-lg text-gray-800">
                                <UploadCloud className="h-5 w-5 text-green-600" />
                                Upload {selectedType.name} Data
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="px-4 pb-4 space-y-3">
                        {/* Error Display */}
                        {error && (
                            <div className="p-4 bg-red-50 border border-red-200 rounded-lg mb-4">
                                <div className="flex items-start gap-3">
                                    <AlertTriangle className="h-5 w-5 text-red-600 mt-0.5" />
                                    <div className="flex-1">
                                        <h4 className="text-sm font-medium text-red-900 mb-1">
                                            Error
                                        </h4>
                                        <p className="text-sm text-red-800 mb-2">
                                            {error}
                                        </p>
                                        <div className="flex gap-2">
                                            <Button
                                                size="sm"
                                                onClick={handleMigration}
                                                className="bg-red-600 hover:bg-red-700 text-white"
                                            >
                                                Retry
                                            </Button>
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                onClick={() => setError(null)}
                                            >
                                                Dismiss
                                            </Button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}



                        {/* File Input */}
                        <div className="border-2 border-dashed border-green-300 rounded-lg p-4 text-center hover:border-green-400 transition-all duration-200 bg-gradient-to-br from-green-50 to-blue-50 hover:from-green-100 hover:to-blue-100">
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept=".csv,.xlsx,.xls"
                                onChange={handleFileChange}
                                className="hidden"
                            />
                            <div className="mb-3">
                                <UploadCloud className="h-10 w-10 text-green-500 mx-auto mb-2" />
                                <h3 className="text-base font-semibold text-gray-900 mb-1">
                                    {fileName ? fileName : 'Choose a file or drag it here'}
                                </h3>
                                <p className="text-gray-600 text-xs">
                                    Supports CSV, XLS, and XLSX files
                                </p>
                            </div>
                            <Button
                                onClick={() => fileInputRef.current?.click()}
                                size="sm"
                                className="bg-green-600 hover:bg-green-700 text-white px-4 py-1.5 rounded-md font-medium"
                            >
                                Browse Files
                            </Button>
                        </div>

                                                                          {/* File Preview */}
                         {parsedData.length > 0 && (
                             <div className="bg-white border border-gray-200 rounded-lg shadow-sm">
                                 <div className="flex items-center justify-between p-3 border-b border-gray-200">
                                     <div className="flex items-center gap-2">
                                         <FileText className="h-4 w-4 text-green-600" />
                                         <h4 className="font-medium text-gray-900 text-sm">✔ Data Preview</h4>
                                     </div>
                                     <Badge variant="secondary" className="bg-green-100 text-green-800 text-xs">
                                         {parsedData.length} records
                                     </Badge>
                                 </div>
                                 
                                 <div className="overflow-x-auto">
                                     <table className="w-full">
                                         <thead>
                                             <tr className="bg-gray-50 border-b border-gray-200">
                                                 {Object.keys(parsedData[0] || {}).slice(0, 8).map((header) => (
                                                     <th key={header} className="px-3 py-2 text-left text-xs font-medium text-gray-700 capitalize">
                                                         {header.replace(/_/g, ' ')}
                                                     </th>
                                                 ))}
                                             </tr>
                                         </thead>
                                         <tbody>
                                             {parsedData.slice(0, 6).map((row, index) => (
                                                 <tr key={index} className="border-b border-gray-100 hover:bg-gray-50">
                                                     {Object.values(row).slice(0, 8).map((value, cellIndex) => (
                                                         <td key={cellIndex} className="px-3 py-2 text-xs text-gray-900">
                                                             {String(value || '-')}
                                                         </td>
                                                     ))}
                                                 </tr>
                                             ))}
                                         </tbody>
                                     </table>
                                 </div>
                                 
                                 {parsedData.length > 6 && (
                                     <div className="p-2 bg-gray-50 text-center border-t border-gray-200">
                                         <span className="text-xs text-gray-500">
                                             ... and {parsedData.length - 6} more records
                                         </span>
                                     </div>
                                 )}
                             </div>
                         )}

                        {/* Migration Progress */}
                        {isMigrating && migrationProgress && (
                            <div className="bg-gradient-to-r from-blue-50 to-purple-50 border border-blue-200 rounded-lg p-4 shadow-md">
                                <div className="space-y-3">
                                    {/* Progress Header */}
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-2">
                                            <div className="relative">
                                                <Database className="h-6 w-6 text-blue-600" />
                                                {migrationProgress.percentage === 100 && (
                                                    <CheckCircle className="h-3 w-3 text-green-600 absolute -top-1 -right-1" />
                                                )}
                                            </div>
                                            <div>
                                                <h3 className="font-semibold text-sm text-gray-900">
                                                    {selectedType.name} Migration
                                                </h3>
                                                <p className="text-xs text-gray-600">
                                                    {migrationProgress.percentage}% Complete
                                                </p>
                                            </div>
                                        </div>
                                        <Badge variant={isPaused ? "secondary" : "default"} className="bg-blue-100 text-blue-800 text-xs">
                                            {isPaused ? "Paused" : "Running"}
                                        </Badge>
                                    </div>

                                    {/* Progress Bar */}
                                    <div className="space-y-2">
                                        <div className="flex justify-between text-xs">
                                            <span>Progress</span>
                                            <span>{migrationProgress.percentage}%</span>
                                        </div>
                                        <Progress value={migrationProgress.percentage} className="h-2" />
                                        <div className="flex justify-between text-xs text-gray-500">
                                            <span>
                                                {migrationProgress.current.toLocaleString()} / {migrationProgress.total.toLocaleString()} records
                                            </span>
                                            {estimatedTimeRemaining && (
                                                <span>~{estimatedTimeRemaining} remaining</span>
                                            )}
                                        </div>
                                    </div>

                                    {/* Control Buttons */}
                                    <div className="flex gap-2 justify-center">
                                        {!isCancelled && (
                                            <Button
                                                variant={isPaused ? "default" : "outline"}
                                                size="sm"
                                                onClick={handlePauseResume}
                                                disabled={!isMigrating}
                                                className="text-xs px-3 py-1 h-8"
                                            >
                                                {isPaused ? (
                                                    <>
                                                        <Play className="h-3 w-3 mr-1" />
                                                        Resume
                                                    </>
                                                ) : (
                                                    <>
                                                        <Pause className="h-3 w-3 mr-1" />
                                                        Pause
                                                    </>
                                                )}
                                            </Button>
                                        )}
                                        
                                        <Button
                                            variant="destructive"
                                            size="sm"
                                            onClick={handleCancel}
                                            disabled={!isMigrating || isCancelled}
                                            className="text-xs px-3 py-1 h-8"
                                        >
                                            <X className="h-3 w-3 mr-1" />
                                            Cancel
                                        </Button>

                                        {isCancelled && (
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={resetMigration}
                                                className="text-xs px-3 py-1 h-8"
                                            >
                                                <RotateCcw className="h-3 w-3 mr-1" />
                                                Reset
                                            </Button>
                                        )}
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Migration Button */}
                        {parsedData.length > 0 && !isMigrating && (
                            <AlertDialog>
                                <AlertDialogTrigger asChild>
                                    <Button className="w-full h-10 text-base font-bold bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-600 hover:from-blue-700 hover:via-purple-700 hover:to-indigo-700 text-white rounded-lg shadow-sm hover:shadow-md transition-all duration-200">
                                        <Database className="h-4 w-4 mr-2" />
                                        Start {selectedType.name} Migration
                                    </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                    <AlertDialogHeader>
                                        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10">
                                            <AlertTriangle className="h-6 w-6 text-destructive" />
                                        </div>
                                        <AlertDialogTitle className="text-center">
                                            Confirm {selectedType.name} Migration
                                        </AlertDialogTitle>
                                        <AlertDialogDescription className="text-center">
                                            This will permanently replace all existing {selectedType.name} data. Please stay on this page to monitor the migration progress.
                                        </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter className="sm:justify-center">
                                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                                        <AlertDialogAction 
                                            onClick={handleMigration} 
                                            className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
                                        >
                                                                                    Yes, Start Migration
                                        </AlertDialogAction>
                                    </AlertDialogFooter>
                                </AlertDialogContent>
                            </AlertDialog>
                        )}
                    </CardContent>
                </Card>
            )}
            </div>
        </div>
    );
}
