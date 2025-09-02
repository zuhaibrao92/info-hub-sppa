export interface UserFriendlyError {
    title: string;
    message: string;
    severity: 'info' | 'warning' | 'error' | 'critical';
    action?: string;
    helpText?: string;
    code?: string;
}

export interface ErrorContext {
    operation: string;
    component?: string;
    dataSize?: number;
    retryCount?: number;
}

class ErrorHandler {
    private static readonly FIREBASE_ERRORS = {
        'resource-exhausted': {
            title: 'Service Temporarily Unavailable',
            message: 'Our database service has reached its current capacity limit. This is a temporary issue that will resolve automatically.',
            severity: 'warning' as const,
            action: 'Please try again in a few minutes, or contact support if the issue persists.',
            helpText: 'This typically happens during peak usage times or when processing very large files. The system will automatically retry your request.'
        },
        'permission-denied': {
            title: 'Access Denied',
            message: 'You don\'t have permission to perform this operation. Please check your account privileges.',
            severity: 'error' as const,
            action: 'Contact your administrator to request the necessary permissions.',
            helpText: 'This could be due to insufficient account permissions or expired access tokens.'
        },
        'unauthenticated': {
            title: 'Authentication Required',
            message: 'Your session has expired or you need to log in again.',
            severity: 'warning' as const,
            action: 'Please refresh the page and log in again.',
            helpText: 'This usually happens after being inactive for a while or when your login token expires.'
        },
        'not-found': {
            title: 'Resource Not Found',
            message: 'The requested data or resource could not be located.',
            severity: 'warning' as const,
            action: 'Please check if the data exists or try refreshing the page.',
            helpText: 'This might occur if the data was recently deleted or moved.'
        },
        'already-exists': {
            title: 'Duplicate Entry',
            message: 'This data already exists in the system.',
            severity: 'info' as const,
            action: 'Please check if you\'re trying to import duplicate information.',
            helpText: 'The system prevents duplicate entries to maintain data integrity.'
        },
        'invalid-argument': {
            title: 'Invalid Data Format',
            message: 'The data you\'re trying to process is not in the expected format.',
            severity: 'warning' as const,
            action: 'Please check your file format and ensure all required fields are present.',
            helpText: 'Common issues include missing columns, incorrect data types, or malformed CSV files.'
        },
        'deadline-exceeded': {
            title: 'Operation Timed Out',
            message: 'The operation took longer than expected and timed out.',
            severity: 'warning' as const,
            action: 'Please try again. For large files, consider breaking them into smaller chunks.',
            helpText: 'This can happen with very large files or when the system is under heavy load.'
        },
        'unavailable': {
            title: 'Service Unavailable',
            message: 'The database service is temporarily unavailable.',
            severity: 'warning' as const,
            action: 'Please wait a few minutes and try again.',
            helpText: 'This is usually a temporary issue that resolves automatically.'
        },
        'internal': {
            title: 'Internal System Error',
            message: 'An unexpected system error occurred. Our team has been notified.',
            severity: 'error' as const,
            action: 'Please try again in a few minutes. If the problem persists, contact support.',
            helpText: 'This is a system-level issue that our technical team will investigate.'
        },
        'data-loss': {
            title: 'Data Processing Error',
            message: 'There was an issue processing your data. Some information may not have been saved.',
            severity: 'error' as const,
            action: 'Please check your data and try again. Contact support if you need help.',
            helpText: 'This could be due to data corruption, network issues, or system problems.'
        }
    };

    private static readonly MIGRATION_ERRORS = {
        'file-too-large': {
            title: 'File Too Large',
            message: 'The file you\'re trying to upload exceeds the maximum allowed size.',
            severity: 'warning' as const,
            action: 'Please split your file into smaller parts (recommended: under 10MB per file).',
            helpText: 'Large files can cause timeouts and processing issues. Consider breaking them into manageable chunks.'
        },
        'invalid-format': {
            title: 'Invalid File Format',
            message: 'The file format is not supported or contains invalid data.',
            severity: 'warning' as const,
            action: 'Please ensure you\'re uploading a valid CSV or Excel file with the correct column headers.',
            helpText: 'Supported formats: CSV, XLS, XLSX. Check that all required columns are present.'
        },
        'network-error': {
            title: 'Network Connection Error',
            message: 'Unable to connect to our servers. Please check your internet connection.',
            severity: 'warning' as const,
            action: 'Check your internet connection and try again.',
            helpText: 'This can happen due to poor network connectivity or firewall restrictions.'
        },
        'quota-exceeded': {
            title: 'System Capacity Reached',
            message: 'Our system has reached its current processing capacity. Please try again later.',
            severity: 'warning' as const,
            action: 'Please wait 15-30 minutes before trying again, or contact support for assistance.',
            helpText: 'This is a temporary limitation that will resolve automatically as system resources become available.'
        }
    };

    private static readonly GENERAL_ERRORS = {
        'unknown': {
            title: 'Unexpected Error',
            message: 'An unexpected error occurred. Please try again.',
            severity: 'error' as const,
            action: 'If the problem persists, please contact our support team.',
            helpText: 'We\'ve logged this error and our team will investigate.'
        },
        'validation-failed': {
            title: 'Data Validation Failed',
            message: 'Some of your data doesn\'t meet our requirements.',
            severity: 'warning' as const,
            action: 'Please review the highlighted fields and correct any errors.',
            helpText: 'Common issues include missing required fields, invalid formats, or data type mismatches.'
        },
        'timeout': {
            title: 'Operation Timeout',
            message: 'The operation took too long to complete.',
            severity: 'warning' as const,
            action: 'Please try again. For large operations, consider breaking them into smaller parts.',
            helpText: 'This can happen with complex operations or when the system is busy.'
        }
    };

    /**
     * Convert any error into a user-friendly message
     */
    static handleError(error: any, context?: ErrorContext): UserFriendlyError {
        // Safely log the error without causing issues
        try {
            if (error && typeof error === 'object') {
                console.error('Error occurred:', { 
                    error: {
                        message: error.message || 'No message',
                        code: error.code || 'No code',
                        name: error.name || 'No name',
                        stack: error.stack ? 'Has stack trace' : 'No stack trace'
                    }, 
                    context 
                });
            } else {
                console.error('Error occurred:', { 
                    error: error || 'No error object', 
                    context 
                });
            }
        } catch (logError) {
            console.error('Failed to log error:', logError);
        }

        // Ensure we have a valid error object to work with
        if (!error || typeof error !== 'object') {
            return this.createDefaultError({ message: 'Unknown error occurred' }, context);
        }

        // Handle Firebase errors
        if (this.isFirebaseError(error)) {
            return this.handleFirebaseError(error, context);
        }

        // Handle migration-specific errors
        if (this.isMigrationError(error)) {
            return this.handleMigrationError(error, context);
        }

        // Handle network errors
        if (this.isNetworkError(error)) {
            return this.handleNetworkError(error, context);
        }

        // Handle validation errors
        if (this.isValidationError(error)) {
            return this.handleValidationError(error, context);
        }

        // Handle timeout errors
        if (this.isTimeoutError(error)) {
            return this.handleTimeoutError(error, context);
        }

        // Default error handling
        return this.createDefaultError(error, context);
    }

    /**
     * Handle Firebase-specific errors
     */
    private static handleFirebaseError(error: any, context?: ErrorContext): UserFriendlyError {
        const errorCode = error && typeof error === 'object' ? (error.code || 'unknown') : 'unknown';
        const firebaseError = this.FIREBASE_ERRORS[errorCode as keyof typeof this.FIREBASE_ERRORS];

        if (firebaseError) {
            return {
                ...firebaseError,
                code: errorCode,
                helpText: this.enhanceHelpText(firebaseError.helpText!, context)
            };
        }

        // Handle quota exceeded specifically
        if (errorCode === 'resource-exhausted' || (error && typeof error === 'object' && error.message && error.message.includes('quota'))) {
            return {
                title: 'System Capacity Reached',
                message: 'Our database service has reached its current capacity limit. This is a temporary issue.',
                severity: 'warning',
                action: 'Please wait 15-30 minutes before trying again, or contact support for assistance.',
                helpText: 'This typically happens during peak usage times or when processing very large files. The system will automatically retry your request.',
                code: errorCode
            };
        }

        return this.createDefaultError(error, context);
    }

    /**
     * Handle migration-specific errors
     */
    private static handleMigrationError(error: any, context?: ErrorContext): UserFriendlyError {
        const errorMessage = error && typeof error === 'object' && error.message ? error.message.toLowerCase() : '';

        if (errorMessage.includes('file too large') || errorMessage.includes('size limit')) {
            return {
                ...this.MIGRATION_ERRORS['file-too-large'],
                helpText: this.enhanceHelpText(this.MIGRATION_ERRORS['file-too-large'].helpText!, context)
            };
        }

        if (errorMessage.includes('invalid format') || errorMessage.includes('parse')) {
            return {
                ...this.MIGRATION_ERRORS['invalid-format'],
                helpText: this.enhanceHelpText(this.MIGRATION_ERRORS['invalid-format'].helpText!, context)
            };
        }

        if (errorMessage.includes('quota') || errorMessage.includes('capacity')) {
            return {
                ...this.MIGRATION_ERRORS['quota-exceeded'],
                helpText: this.enhanceHelpText(this.MIGRATION_ERRORS['quota-exceeded'].helpText!, context)
            };
        }

        return this.createDefaultError(error, context);
    }

    /**
     * Handle network errors
     */
    private static handleNetworkError(error: any, context?: ErrorContext): UserFriendlyError {
        return {
            ...this.MIGRATION_ERRORS['network-error'],
            helpText: this.enhanceHelpText(this.MIGRATION_ERRORS['network-error'].helpText!, context)
        };
    }

    /**
     * Handle validation errors
     */
    private static handleValidationError(error: any, context?: ErrorContext): UserFriendlyError {
        return {
            ...this.GENERAL_ERRORS['validation-failed'],
            helpText: this.enhanceHelpText(this.GENERAL_ERRORS['validation-failed'].helpText!, context)
        };
    }

    /**
     * Handle timeout errors
     */
    private static handleTimeoutError(error: any, context?: ErrorContext): UserFriendlyError {
        return {
            ...this.GENERAL_ERRORS['timeout'],
            helpText: this.enhanceHelpText(this.GENERAL_ERRORS['timeout'].helpText!, context)
        };
    }

    /**
     * Create a default error message
     */
    private static createDefaultError(error: any, context?: ErrorContext): UserFriendlyError {
        const operation = context?.operation || 'operation';
        const errorMessage = error && typeof error === 'object' && error.message ? error.message : 'Unknown error';
        
        return {
            title: 'Unexpected Error',
            message: `An error occurred while ${operation}. Please try again.`,
            severity: 'error',
            action: 'If the problem persists, please contact our support team.',
            helpText: `We've logged this error and our team will investigate. Error details: ${errorMessage}`,
            code: 'unknown'
        };
    }

    /**
     * Enhance help text with context-specific information
     */
    private static enhanceHelpText(baseHelpText: string, context?: ErrorContext): string {
        let enhancedText = baseHelpText;

        if (context?.dataSize && context.dataSize > 10000) {
            enhancedText += ` You're processing a large file (${context.dataSize.toLocaleString()} records). Consider breaking it into smaller parts for better reliability.`;
        }

        if (context?.retryCount && context.retryCount > 0) {
            enhancedText += ` This is attempt ${context.retryCount + 1}. Multiple retries suggest a persistent issue.`;
        }

        if (context?.operation) {
            enhancedText += ` Operation: ${context.operation}.`;
        }

        return enhancedText;
    }

    /**
     * Check if error is a Firebase error
     */
    private static isFirebaseError(error: any): boolean {
        return error && typeof error === 'object' && (
            error.code ||
            (error.message && typeof error.message === 'string' && (
                error.message.includes('Firebase') ||
                error.message.includes('Firestore') ||
                error.message.includes('quota') ||
                error.message.includes('resource-exhausted')
            ))
        );
    }

    /**
     * Check if error is a migration error
     */
    private static isMigrationError(error: any): boolean {
        return error && typeof error === 'object' && error.message && typeof error.message === 'string' && (
            error.message.includes('migration') ||
            error.message.includes('upload') ||
            error.message.includes('file') ||
            error.message.includes('parse')
        );
    }

    /**
     * Check if error is a network error
     */
    private static isNetworkError(error: any): boolean {
        return error && typeof error === 'object' && error.message && typeof error.message === 'string' && (
            error.message.includes('network') ||
            error.message.includes('connection') ||
            error.message.includes('fetch') ||
            error.message.includes('timeout')
        );
    }

    /**
     * Check if error is a validation error
     */
    private static isValidationError(error: any): boolean {
        return error && typeof error === 'object' && error.message && typeof error.message === 'string' && (
            error.message.includes('validation') ||
            error.message.includes('invalid') ||
            error.message.includes('required') ||
            error.message.includes('format')
        );
    }

    /**
     * Check if error is a timeout error
     */
    private static isTimeoutError(error: any): boolean {
        return error && typeof error === 'object' && error.message && typeof error.message === 'string' && (
            error.message.includes('timeout') ||
            error.message.includes('deadline') ||
            error.message.includes('too long')
        );
    }

    /**
     * Get retry recommendation based on error
     */
    static getRetryRecommendation(error: any): { shouldRetry: boolean; delayMs: number; maxRetries: number } {
        if (this.isFirebaseError(error)) {
            const code = error.code;
            
            if (code === 'resource-exhausted' || code === 'quota-exceeded') {
                return { shouldRetry: true, delayMs: 30000, maxRetries: 3 }; // 30 seconds, max 3 retries
            }
            
            if (code === 'unavailable' || code === 'deadline-exceeded') {
                return { shouldRetry: true, delayMs: 10000, maxRetries: 5 }; // 10 seconds, max 5 retries
            }
            
            if (code === 'permission-denied' || code === 'unauthenticated') {
                return { shouldRetry: false, delayMs: 0, maxRetries: 0 }; // Don't retry auth errors
            }
        }

        // Default retry strategy
        return { shouldRetry: true, delayMs: 5000, maxRetries: 3 };
    }

    /**
     * Format error for logging
     */
    static formatErrorForLogging(error: any, context?: ErrorContext): string {
        const timestamp = new Date().toISOString();
        const errorInfo = {
            timestamp,
            error: {
                message: error.message,
                code: error.code,
                stack: error.stack
            },
            context,
            userAgent: typeof window !== 'undefined' ? window.navigator.userAgent : 'server-side'
        };

        return JSON.stringify(errorInfo, null, 2);
    }
}

export default ErrorHandler;
