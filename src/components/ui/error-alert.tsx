'use client';

import React, { useState } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { 
    AlertTriangle, 
    Info, 
    X, 
    ChevronDown, 
    ChevronUp, 
    RefreshCw, 
    HelpCircle,
    ExternalLink,
    Copy,
    CheckCircle
} from 'lucide-react';
import { UserFriendlyError } from '@/lib/error-handler';
import { useToast } from '@/hooks/use-toast';

interface ErrorAlertProps {
    error: UserFriendlyError;
    onRetry?: () => void;
    onDismiss?: () => void;
    showTechnicalDetails?: boolean;
    className?: string;
}

export function ErrorAlert({ 
    error, 
    onRetry, 
    onDismiss, 
    showTechnicalDetails = false,
    className = '' 
}: ErrorAlertProps) {
    const { toast } = useToast();
    const [isExpanded, setIsExpanded] = useState(showTechnicalDetails);
    const [copied, setCopied] = useState(false);

    const getSeverityIcon = () => {
        switch (error.severity) {
            case 'info': return <Info className="h-5 w-5 text-blue-600" />;
            case 'warning': return <AlertTriangle className="h-5 w-5 text-yellow-600" />;
            case 'error': return <AlertTriangle className="h-5 w-5 text-red-600" />;
            case 'critical': return <AlertTriangle className="h-5 w-5 text-red-800" />;
            default: return <AlertTriangle className="h-5 w-5 text-gray-600" />;
        }
    };

    const getSeverityColor = () => {
        switch (error.severity) {
            case 'info': return 'border-blue-200 bg-blue-50';
            case 'warning': return 'border-yellow-200 bg-yellow-50';
            case 'error': return 'border-red-200 bg-red-50';
            case 'critical': return 'border-red-300 bg-red-100';
            default: return 'border-gray-200 bg-gray-50';
        }
    };

    const getSeverityBadgeColor = () => {
        switch (error.severity) {
            case 'info': return 'bg-blue-100 text-blue-800 border-blue-200';
            case 'warning': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
            case 'error': return 'bg-red-100 text-red-800 border-red-200';
            case 'critical': return 'bg-red-200 text-red-900 border-red-300';
            default: return 'bg-gray-100 text-gray-800 border-gray-200';
        }
    };

    const handleCopyError = async () => {
        const errorText = `Error: ${error.title}\nMessage: ${error.message}\nCode: ${error.code || 'N/A'}\nAction: ${error.action || 'N/A'}`;
        
        try {
            await navigator.clipboard.writeText(errorText);
            setCopied(true);
            toast({ title: 'Copied!', description: 'Error details copied to clipboard.' });
            setTimeout(() => setCopied(false), 2000);
        } catch (err) {
            toast({ title: 'Copy Failed', description: 'Unable to copy error details.', variant: 'destructive' });
        }
    };

    const handleContactSupport = () => {
        // You can customize this to open a support form or redirect to support page
        const supportEmail = 'support@yourcompany.com';
        const subject = encodeURIComponent(`Error Report: ${error.title}`);
        const body = encodeURIComponent(`
Error Details:
- Title: ${error.title}
- Message: ${error.message}
- Code: ${error.code || 'N/A'}
- Action: ${error.action || 'N/A'}
- Help Text: ${error.helpText || 'N/A'}

Please describe what you were trying to do when this error occurred:
`);
        
        window.open(`mailto:${supportEmail}?subject=${subject}&body=${body}`);
    };

    return (
        <div className={`w-full ${className}`}>
            <Card className={`border-2 ${getSeverityColor()} shadow-lg`}>
                <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                        <div className="flex items-start gap-3 flex-1">
                            <div className="mt-1">
                                {getSeverityIcon()}
                            </div>
                            <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 mb-2">
                                    <CardTitle className="text-lg font-semibold text-gray-900">
                                        {error.title}
                                    </CardTitle>
                                    <Badge variant="outline" className={`text-xs font-medium ${getSeverityBadgeColor()}`}>
                                        {error.severity.toUpperCase()}
                                    </Badge>
                                    {error.code && (
                                        <Badge variant="secondary" className="text-xs font-mono bg-gray-100 text-gray-700">
                                            {error.code}
                                        </Badge>
                                    )}
                                </div>
                                <p className="text-gray-700 mb-2">
                                    {error.message}
                                </p>
                                {error.action && (
                                    <p className="text-sm text-gray-600 font-medium">
                                        💡 {error.action}
                                    </p>
                                )}
                            </div>
                        </div>
                        <div className="flex gap-1 ml-2">
                            {onRetry && (
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={onRetry}
                                    className="h-8 px-3 text-xs"
                                >
                                    <RefreshCw className="h-3 w-3 mr-1" />
                                    Retry
                                </Button>
                            )}
                            {onDismiss && (
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={onDismiss}
                                    className="h-8 w-8 p-0"
                                >
                                    <X className="h-4 w-4" />
                                </Button>
                            )}
                        </div>
                    </div>
                </CardHeader>

                <CardContent className="pt-0">
                    {/* Help Text */}
                    {error.helpText && (
                        <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                            <div className="flex items-start gap-2">
                                <HelpCircle className="h-4 w-4 text-blue-600 mt-0.5 flex-shrink-0" />
                                <div className="text-sm text-blue-800">
                                    <strong>Help:</strong> {error.helpText}
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Technical Details (Collapsible) */}
                    <Collapsible open={isExpanded} onOpenChange={setIsExpanded}>
                        <CollapsibleTrigger asChild>
                            <Button variant="ghost" size="sm" className="w-full justify-between p-2 h-auto">
                                <span className="text-xs text-gray-600">
                                    {isExpanded ? 'Hide' : 'Show'} Technical Details
                                </span>
                                {isExpanded ? (
                                    <ChevronUp className="h-4 w-4" />
                                ) : (
                                    <ChevronDown className="h-4 w-4" />
                                )}
                            </Button>
                        </CollapsibleTrigger>
                        <CollapsibleContent className="mt-2">
                            <div className="p-3 bg-gray-50 border border-gray-200 rounded-lg space-y-3">
                                <div className="flex items-center justify-between">
                                    <span className="text-xs font-medium text-gray-700">Error Code:</span>
                                    <div className="flex items-center gap-2">
                                        <code className="text-xs bg-gray-100 px-2 py-1 rounded">
                                            {error.code || 'N/A'}
                                        </code>
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={handleCopyError}
                                            className="h-6 w-6 p-0"
                                        >
                                            {copied ? (
                                                <CheckCircle className="h-3 w-3 text-green-600" />
                                            ) : (
                                                <Copy className="h-3 w-3" />
                                            )}
                                        </Button>
                                    </div>
                                </div>
                                
                                <div className="flex items-center justify-between">
                                    <span className="text-xs font-medium text-gray-700">Severity:</span>
                                    <Badge variant="outline" className="text-xs">
                                        {error.severity}
                                    </Badge>
                                </div>

                                <div className="flex items-center justify-between">
                                    <span className="text-xs font-medium text-gray-700">Timestamp:</span>
                                    <span className="text-xs text-gray-600">
                                        {new Date().toLocaleString()}
                                    </span>
                                </div>
                            </div>
                        </CollapsibleContent>
                    </Collapsible>

                    {/* Action Buttons */}
                    <div className="flex gap-2 mt-4 pt-3 border-t border-gray-200">
                        {onRetry && (
                            <Button
                                variant="default"
                                size="sm"
                                onClick={onRetry}
                                className="flex-1"
                            >
                                <RefreshCw className="h-4 w-4 mr-2" />
                                Try Again
                            </Button>
                        )}
                        
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={handleContactSupport}
                            className="flex-1"
                        >
                            <ExternalLink className="h-4 w-4 mr-2" />
                            Contact Support
                        </Button>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
