import ErrorHandler, { ErrorContext } from './error-handler';

export interface MigrationJob {
    id: string;
    type: 'all_details' | 'phase_summaries' | 'revolving_fund';
    status: 'pending' | 'running' | 'paused' | 'completed' | 'failed' | 'cancelled';
    progress: {
        current: number;
        total: number;
        percentage: number;
    };
    startTime: number;
    lastUpdateTime: number;
    estimatedTimeRemaining?: string;
    error?: string;
    data?: any;
    createdAt: number;
}

export interface MigrationProgress {
    current: number;
    total: number;
    percentage: number;
    status: string;
    estimatedTimeRemaining?: string;
}

class BackgroundMigrationService {
    private jobs: Map<string, MigrationJob> = new Map();
    private isRunning = false;
    private currentJobId: string | null = null;

    constructor() {
        this.loadJobsFromStorage();
        this.startBackgroundProcessor();
    }

    // Create a new migration job
    async createJob(type: MigrationJob['type'], data: any): Promise<string> {
        const jobId = `migration_${type}_${Date.now()}`;
        const job: MigrationJob = {
            id: jobId,
            type,
            status: 'pending',
            progress: { current: 0, total: data.length, percentage: 0 },
            startTime: Date.now(),
            lastUpdateTime: Date.now(),
            data,
            createdAt: Date.now()
        };

        this.jobs.set(jobId, job);
        this.saveJobsToStorage();
        
        // Start processing if no other job is running
        if (!this.isRunning) {
            this.processNextJob();
        }

        return jobId;
    }

    // Get all jobs
    getJobs(): MigrationJob[] {
        return Array.from(this.jobs.values()).sort((a, b) => b.createdAt - a.createdAt);
    }

    // Get a specific job
    getJob(jobId: string): MigrationJob | undefined {
        return this.jobs.get(jobId);
    }

    // Pause a job
    pauseJob(jobId: string): boolean {
        const job = this.jobs.get(jobId);
        if (job && job.status === 'running') {
            job.status = 'paused';
            job.lastUpdateTime = Date.now();
            this.saveJobsToStorage();
            return true;
        }
        return false;
    }

    // Resume a job
    resumeJob(jobId: string): boolean {
        const job = this.jobs.get(jobId);
        if (job && job.status === 'paused') {
            job.status = 'pending';
            job.lastUpdateTime = Date.now();
            this.saveJobsToStorage();
            
            if (!this.isRunning) {
                this.processNextJob();
            }
            return true;
        }
        return false;
    }

    // Cancel a job
    cancelJob(jobId: string): boolean {
        const job = this.jobs.get(jobId);
        if (job && (job.status === 'pending' || job.status === 'running' || job.status === 'paused')) {
            job.status = 'cancelled';
            job.lastUpdateTime = Date.now();
            this.saveJobsToStorage();
            return true;
        }
        return false;
    }

    // Delete a completed/failed/cancelled job
    deleteJob(jobId: string): boolean {
        const job = this.jobs.get(jobId);
        if (job && ['completed', 'failed', 'cancelled'].includes(job.status)) {
            this.jobs.delete(jobId);
            this.saveJobsToStorage();
            return true;
        }
        return false;
    }

    // Process jobs in the background
    private async processNextJob() {
        if (this.isRunning) return;

        const pendingJob = Array.from(this.jobs.values()).find(job => 
            job.status === 'pending' && !['completed', 'failed', 'cancelled'].includes(job.status)
        );

        if (!pendingJob) {
            this.isRunning = false;
            return;
        }

        this.isRunning = true;
        this.currentJobId = pendingJob.id;
        pendingJob.status = 'running';
        pendingJob.startTime = Date.now();
        this.saveJobsToStorage();

        try {
            await this.executeMigration(pendingJob);
            pendingJob.status = 'completed';
            pendingJob.progress.percentage = 100;
            pendingJob.progress.current = pendingJob.progress.total;
        } catch (error: any) {
            // Convert error to user-friendly format
            const errorContext: ErrorContext = {
                operation: `migrating ${pendingJob.type} data`,
                component: 'BackgroundMigrationService',
                dataSize: pendingJob.data?.length || 0
            };
            
            const userFriendlyError = ErrorHandler.handleError(error, errorContext);
            pendingJob.status = 'failed';
            pendingJob.error = userFriendlyError.message;
            
            // Handle quota errors specifically
            if (error.code === 'resource-exhausted' || error.message?.includes('quota')) {
                pendingJob.error = 'Firebase quota exceeded. Migration cannot complete. Please try again later when quota resets.';
                
                // Emit a special quota error event for UI handling
                const quotaEvent = new CustomEvent('migrationQuotaError', {
                    detail: { 
                        jobId: pendingJob.id, 
                        error: 'Firebase quota exceeded',
                        retryAfter: '15-30 minutes'
                    }
                });
                window.dispatchEvent(quotaEvent);
            }
            
            // Log detailed error for debugging
            console.error('Migration failed:', ErrorHandler.formatErrorForLogging(error, errorContext));
        } finally {
            pendingJob.lastUpdateTime = Date.now();
            this.isRunning = false;
            this.currentJobId = null;
            this.saveJobsToStorage();
            
            // Process next job if available
            setTimeout(() => this.processNextJob(), 1000);
        }
    }

    // Execute the actual migration
    private async executeMigration(job: MigrationJob) {
        const { seedAllDetails, seedPhaseSummaries, seedRevolvingFundData } = await import('./firebase/firestore');
        
        return new Promise<void>((resolve, reject) => {
            if (!job.data || !Array.isArray(job.data)) {
                reject(new Error('Invalid migration data'));
                return;
            }

            const totalRecords = job.data.length;
            let processedRecords = 0;

            // Create a progress updater that works in the background
            const updateProgress = (current: number, total: number) => {
                processedRecords = current;
                job.progress.current = current;
                job.progress.total = total;
                job.progress.percentage = Math.round((current / total) * 100);
                job.lastUpdateTime = Date.now();
                
                // Calculate estimated time remaining
                if (current > 0) {
                    const elapsed = Date.now() - job.startTime;
                    const rate = current / elapsed;
                    const remaining = (total - current) / rate;
                    const minutes = Math.floor(remaining / 60000);
                    const seconds = Math.floor((remaining % 60000) / 1000);
                    job.estimatedTimeRemaining = `${minutes}m ${seconds}s`;
                }

                this.saveJobsToStorage();
                
                // Emit progress event for UI updates
                this.emitProgressEvent(job.id, job.progress);
            };

            // Start the migration based on type
            let migrationPromise: Promise<void>;
            
            switch (job.type) {
                case 'all_details':
                    migrationPromise = seedAllDetails(job.data, updateProgress);
                    break;
                case 'phase_summaries':
                    migrationPromise = seedPhaseSummaries(job.data, updateProgress);
                    break;
                case 'revolving_fund':
                    migrationPromise = seedRevolvingFundData(job.data, updateProgress);
                    break;
                default:
                    reject(new Error(`Unknown migration type: ${job.type}`));
                    return;
            }

            migrationPromise
                .then(() => resolve())
                .catch(reject);
        });
    }

    // Emit progress events for UI updates
    private emitProgressEvent(jobId: string, progress: MigrationProgress) {
        const event = new CustomEvent('migrationProgress', {
            detail: { jobId, progress }
        });
        window.dispatchEvent(event);
    }

    // Save jobs to localStorage
    private saveJobsToStorage() {
        try {
            const jobsData = Array.from(this.jobs.values());
            localStorage.setItem('background_migration_jobs', JSON.stringify(jobsData));
        } catch (error) {
            console.error('Failed to save migration jobs to storage:', error);
        }
    }

    // Load jobs from localStorage
    private loadJobsFromStorage() {
        try {
            const jobsData = localStorage.getItem('background_migration_jobs');
            if (jobsData) {
                const jobs: MigrationJob[] = JSON.parse(jobsData);
                jobs.forEach(job => {
                    // Only restore non-completed jobs
                    if (!['completed', 'failed', 'cancelled'].includes(job.status)) {
                        job.status = 'pending'; // Reset to pending
                    }
                    this.jobs.set(job.id, job);
                });
            }
        } catch (error) {
            console.error('Failed to load migration jobs from storage:', error);
        }
    }

    // Start background processor
    private startBackgroundProcessor() {
        // Check for pending jobs every 30 seconds
        setInterval(() => {
            if (!this.isRunning) {
                this.processNextJob();
            }
        }, 30000);

        // Process immediately if there are pending jobs
        if (this.jobs.size > 0) {
            this.processNextJob();
        }
    }

    // Get current running job
    getCurrentJob(): MigrationJob | null {
        if (this.currentJobId) {
            return this.jobs.get(this.currentJobId) || null;
        }
        return null;
    }

    // Check if any job is running
    isAnyJobRunning(): boolean {
        return Array.from(this.jobs.values()).some(job => job.status === 'running');
    }

    // Get job statistics
    getJobStats() {
        const jobs = Array.from(this.jobs.values());
        return {
            total: jobs.length,
            pending: jobs.filter(j => j.status === 'pending').length,
            running: jobs.filter(j => j.status === 'running').length,
            paused: jobs.filter(j => j.status === 'paused').length,
            completed: jobs.filter(j => j.status === 'completed').length,
            failed: jobs.filter(j => j.status === 'failed').length,
            cancelled: jobs.filter(j => j.status === 'cancelled').length
        };
    }
}

// Create singleton instance
export const backgroundMigrationService = new BackgroundMigrationService();

// Export types and service
export default backgroundMigrationService;
