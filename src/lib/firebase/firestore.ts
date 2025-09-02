

'use client';
import { getDb } from './config';
import { collection, doc, getDocs, setDoc, deleteDoc, Timestamp, updateDoc, addDoc, query, orderBy, getDoc, where, writeBatch, limit } from 'firebase/firestore';
import { getStorage, ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { districtSortOrder } from '../constants';


export interface RecordData {
    id?: string;
    centre_code: string;
    centre_venue_location: string;
    district: string;
    tehsil: string;
    union_council: string;
    trade_name: string;
    gender?: 'Male' | 'Female';
    enrolled: number;
    ongoing: number;
    submitted: number;
    drop_out: number;
    absent: number; // New field for attendance
    on_leave: number; // New field for attendance
    start_date?: Date | null;
    end_date?: Date | null;
    status?: string;
    // Upcoming batch fields
    proposed_pax?: number | null;
    proposed_date?: Date | null;
    // Invoice fields
    invoice_no?: string | null;
    cheque_no?: string | null;
    cheque_received_date?: Date | null;
    invoice_status?: 'Paid' | 'Pending' | null;
    // Monitoring fields
    monitoring_comments?: string | null;
    monitoring_image_urls?: string[] | null;
    monitoring_location?: { lat: number; lng: number } | null;
    monitoring_visit_date?: Date | null;
    monitoring_rating?: number | null;
    monitoring_visitor_name?: string | null;
}

export interface UserPermissions {
    canEditRecords: boolean;
    canDeleteRecords: boolean;
    canApproveBatches: boolean;
    canManageInvoices: boolean;
    canViewLogs: boolean;
    canManageUsers: boolean;
}

export interface CredentialData {
    id: string;
    name: string;
    email: string;
    designation: string;
    password?: string;
    permissions: UserPermissions;
}


export interface LogData {
    id?: string;
    timestamp: number;
    user: string;
    action: string;
}

export interface DistrictTargets {
  [key: string]: { men: number; women: number };
}

export interface ConfigData {
    targetDate: string;
    districtTargets: DistrictTargets;
}

export interface PhaseSummary {
    phase: string;
    district: string;
    men: number;
    women: number;
}

export interface RevolvingFundData {
  id: string;
  district: string;
  target_no: number;
  target_amount: number;
  agri_no: number;
  agri_amount: number;
  livestock_no: number;
  livestock_amount: number;
  enterprise_no: number;
  enterprise_amount: number;
  passout_no: number;
  passout_amount: number;
  total_disbursement_no: number;
  total_disbursement_amount: number;
}

// --- ALL DETAILS ---
export interface AllDetailsRecord {
  id?: string;
  dbatch_number: string; // Renamed from batch_no to avoid conflicts
  unique_code: string;
  trade_name: string;
  start_date?: Date | null;
  end_date?: Date | null;
  trainee_name: string;
  dws_o?: string | null; // D/W/S/O
  cnic: string;
  psc?: string | null;
  age?: number | null;
  co_name?: string | null;
  uc?: string | null;
  village_name?: string | null;
  head_relation?: string | null;
  selfship_status?: string | null;
  gender?: string | null;
  tehsil?: string | null;
  district: string;
  invoice_no?: string | null;
  cheque_no?: string | null;
  cheque_date?: Date | null;
  fy_invoice?: string | null;
  phase?: string | number | null;
  participant_id?: string; // Unique ID within batch
  sequence_number?: number; // Sequence number within batch
}

// New interface for batch documents
export interface AllDetailsBatch {
  batch_number: string;
  total_participants: number;
  created_at: Date;
  participants: AllDetailsRecord[];
}



// --- In-Memory Cache for Records ---
interface CacheEntry {
  timestamp: number;
  data: any;
}
const dataCache = new Map<string, CacheEntry>();
const CACHE_TTL = 2 * 60 * 1000; // 2 minutes

/**
 * Clears the in-memory cache for all data.
 */
export const clearRecordsCache = () => {
    dataCache.clear();
};

const RECORDS_COLLECTION = 'records';
const LOGS_COLLECTION = 'logs';
const TARGETS_COLLECTION = 'targets';
const CONFIG_DOC_ID = 'current_config';
const CREDENTIALS_COLLECTION = 'credentials';
const PHASE_SUMMARIES_COLLECTION = 'phase_summaries';
const REVOLVING_FUND_COLLECTION = 'revolving_fund';
const ALL_DETAILS_COLLECTION = 'All_Details';


// Function to convert Firestore Timestamps to JS Dates
const convertTimestamps = (docData: any) => {
    const data = { ...docData };
    for (const key in data) {
        if (data[key] instanceof Timestamp) {
            data[key] = data[key].toDate();
        }
    }
    return data;
};

// --- LOGGING FUNCTIONS ---
export const addLog = async (user: string, action: string): Promise<void> => {
    try {
        const db = getDb();
        await addDoc(collection(db, LOGS_COLLECTION), {
            user: user,
            action: action,
            timestamp: Date.now()
        });
    } catch (error) {
        console.error("Error adding log:", error);
        // Don't re-throw, as logging failure shouldn't block the main action
    }
};

export const getLogs = async (): Promise<LogData[]> => {
    try {
        const db = getDb();
        const logsQuery = query(collection(db, LOGS_COLLECTION), orderBy('timestamp', 'desc'));
        const querySnapshot = await getDocs(logsQuery);
        return querySnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        } as LogData));
    } catch (error) {
        console.error("Error fetching logs: ", error);
        return [];
    }
};


// --- RECORD FUNCTIONS ---
/**
 * Fetches all records from Firestore, utilizing an in-memory cache.
 * @param useCache - Whether to use the cache. Defaults to true.
 * @returns A promise that resolves to an array of RecordData.
 */
export const getRecords = async (useCache: boolean = true): Promise<RecordData[]> => {
    const cacheKey = 'allRecords';
    const now = Date.now();

    if (useCache && dataCache.has(cacheKey)) {
        const entry = dataCache.get(cacheKey)!;
        if (now - entry.timestamp < CACHE_TTL) {
            return entry.data;
        }
    }

    try {
        const db = getDb();
        const q = query(collection(db, RECORDS_COLLECTION), where('centre_code', '!=', '__config__'));
        const querySnapshot = await getDocs(q);

        const records = querySnapshot.docs.map(doc => {
            const data = convertTimestamps(doc.data());
            if (!data.centre_code) {
                data.centre_code = doc.id;
            }
            return {
                id: doc.id,
                ...data,
                absent: data.absent || 0,
                on_leave: data.on_leave || 0,
            } as RecordData;
        });

        dataCache.set(cacheKey, { timestamp: now, data: records });
        return records;
    } catch (error) {
        console.error("Error fetching records: ", error);
        throw error;
    }
};


// Add or update a record in Firestore using a specific document ID
export const addOrUpdateRecord = async (docId: string, recordData: Partial<Omit<RecordData, 'id'>>): Promise<void> => {
    try {
        if (!docId) {
            throw new Error("A document ID (centre_code) is required to add or update a record.");
        }

        const dataToSave: { [key: string]: any } = { ...recordData };
        
        if (dataToSave.centre_code) {
            dataToSave.centre_code = docId;
        }

        for (const key in dataToSave) {
            if (dataToSave[key] === undefined) {
                dataToSave[key] = null;
            }
            if (key.endsWith('_date') && dataToSave[key] === null) {
                dataToSave[key] = null;
            }
        }
        
        const db = getDb();
        const recordRef = doc(db, RECORDS_COLLECTION, docId);
        await setDoc(recordRef, dataToSave, { merge: true });
        
        clearRecordsCache();

    } catch (error) {
        console.error("Error adding or updating record: ", error);
        throw error;
    }
};

// Delete a record from Firestore
export const deleteRecord = async (recordId: string): Promise<void> => {
    try {
        const db = getDb();
        const recordRef = doc(db, RECORDS_COLLECTION, recordId);
        await deleteDoc(recordRef);
        clearRecordsCache();
    } catch (error) {
        console.error("Error deleting record: ", error);
        throw error;
    }
};

// --- CONFIGURATION FUNCTIONS (TARGETS AND DEADLINE) ---
const getDefaultTargets = (): DistrictTargets => {
    const targets: DistrictTargets = {};
    const totalMenTarget = 3000;
    const totalWomenTarget = 3000;
    const menPerDistrict = totalMenTarget / districtSortOrder.length;
    const womenPerDistrict = totalWomenTarget / districtSortOrder.length;

    districtSortOrder.forEach(district => {
        targets[district] = { men: menPerDistrict, women: womenPerDistrict };
    });
    return targets;
};

/**
 * Fetches the global configuration (targets and deadline) from Firestore.
 * @returns A promise that resolves to the ConfigData object.
 */
export const getTargetsConfig = async (): Promise<ConfigData> => {
    try {
        const db = getDb();
        const configRef = doc(db, TARGETS_COLLECTION, CONFIG_DOC_ID);
        const docSnap = await getDoc(configRef);

        if (docSnap.exists()) {
            return docSnap.data() as ConfigData;
        } else {
            // If no config exists, create a default one
            const defaultConfig: ConfigData = {
                targetDate: "2026-03-15T00:00:00",
                districtTargets: getDefaultTargets(),
            };
            await setDoc(configRef, defaultConfig);
            return defaultConfig;
        }
    } catch (error) {
        console.error("Error fetching targets config:", error);
        // Return default values on error to prevent app crash
        return {
            targetDate: "2026-03-15T00:00:00",
            districtTargets: getDefaultTargets(),
        };
    }
};

/**
 * Updates the global configuration in Firestore.
 * @param configData A partial object of ConfigData to update.
 */
export const updateTargetsConfig = async (configData: Partial<ConfigData>): Promise<void> => {
    try {
        const db = getDb();
        const configRef = doc(db, TARGETS_COLLECTION, CONFIG_DOC_ID);
        await setDoc(configRef, configData, { merge: true });
    } catch (error) {
        console.error("Error updating targets config:", error);
        throw error;
    }
};

// --- PHASE SUMMARY FUNCTIONS ---

/**
 * Fetches all historical phase summaries from Firestore.
 * @returns A promise that resolves to an array of PhaseSummary objects.
 */
export const getPhaseSummaries = async (): Promise<PhaseSummary[]> => {
    try {
        const db = getDb();
        const querySnapshot = await getDocs(collection(db, PHASE_SUMMARIES_COLLECTION));
        return querySnapshot.docs.map(doc => doc.data() as PhaseSummary);
    } catch (error) {
        console.error("Error fetching phase summaries: ", error);
        throw error;
    }
};

/**
 * A reusable migration script to upload historical phase data to Firestore.
 * This function first deletes all existing documents in the collection,
 * then populates it with the new data provided.
 * @param historicalData An array of PhaseSummary objects to upload.
 */
export const seedPhaseSummaries = async (historicalData: Omit<PhaseSummary, 'id'>[]): Promise<void> => {
    const db = getDb();
    const summariesRef = collection(db, PHASE_SUMMARIES_COLLECTION);
    
    // 1. Delete all existing documents in the collection
    const existingDocsSnapshot = await getDocs(summariesRef);
    if (!existingDocsSnapshot.empty) {
        const deleteBatch = writeBatch(db);
        existingDocsSnapshot.docs.forEach(doc => {
            deleteBatch.delete(doc.ref);
        });
        await deleteBatch.commit();
        console.log("Successfully cleared existing historical data.");
    }

    // 2. Upload the new data
    const uploadBatch = writeBatch(db);
    historicalData.forEach(summary => {
        const docRef = doc(summariesRef); // Auto-generate ID
        uploadBatch.set(docRef, summary);
    });

    await uploadBatch.commit();
    console.log(`Successfully migrated ${historicalData.length} new historical phase summaries.`);
};


// --- REVOLVING FUND FUNCTIONS ---
/**
 * Fetches all revolving fund data from Firestore.
 * @returns A promise that resolves to an array of RevolvingFundData.
 */
export const getRevolvingFundData = async (): Promise<RevolvingFundData[]> => {
    try {
        console.log('getRevolvingFundData - Starting to fetch data...');
        const db = getDb();
        console.log('getRevolvingFundData - Database instance:', db.app.options.projectId);
        
        const collectionRef = collection(db, REVOLVING_FUND_COLLECTION);
        console.log('getRevolvingFundData - Collection reference:', REVOLVING_FUND_COLLECTION);
        
        const querySnapshot = await getDocs(collectionRef);
        console.log('getRevolvingFundData - Query snapshot size:', querySnapshot.size);
        console.log('getRevolvingFundData - Query snapshot empty:', querySnapshot.empty);
        
        if (querySnapshot.empty) {
            console.log('getRevolvingFundData - No documents found in collection');
            return [];
        }
        
        const data = querySnapshot.docs.map(doc => {
            const docData = doc.data();
            console.log('getRevolvingFundData - Document data:', doc.id, docData);
            return {
                id: doc.id,
                ...docData
            } as RevolvingFundData;
        });
        
        console.log('getRevolvingFundData - Final processed data:', data);
        return data;
    } catch (error) {
        console.error("Error fetching revolving fund data: ", error);
        throw error;
    }
};

/**
 * Seeds the revolving fund data into Firestore. Deletes all existing data first.
 * @param fundData An array of RevolvingFundData objects to upload.
 */
export const seedRevolvingFundData = async (fundData: Omit<RevolvingFundData, 'id'>[]): Promise<void> => {
    const db = getDb();
    const collectionRef = collection(db, REVOLVING_FUND_COLLECTION);
    
    const existingDocsSnapshot = await getDocs(collectionRef);
    if (!existingDocsSnapshot.empty) {
        const deleteBatch = writeBatch(db);
        existingDocsSnapshot.docs.forEach(doc => {
            deleteBatch.delete(doc.ref);
        });
        await deleteBatch.commit();
        console.log("Successfully cleared existing revolving fund data.");
    }

    const uploadBatch = writeBatch(db);
    fundData.forEach(data => {
        const docRef = doc(collectionRef, data.district); // Use district as ID
        uploadBatch.set(docRef, data);
    });

    await uploadBatch.commit();
    console.log(`Successfully migrated ${fundData.length} revolving fund summaries.`);
};

// --- ALL DETAILS FUNCTIONS ---
export const getAllDetails = async (): Promise<AllDetailsRecord[]> => {
    try {
        const db = getDb();
        const snapshot = await getDocs(collection(db, ALL_DETAILS_COLLECTION));
        
        const allParticipants: AllDetailsRecord[] = [];
        
        snapshot.docs.forEach(docSnap => {
            const data = convertTimestamps(docSnap.data());
            
            // Check if this is a batch document with participants array
            if (data.participants && Array.isArray(data.participants)) {
                // This is a batch document, extract all participants
                data.participants.forEach((participant: any) => {
                    allParticipants.push({
                        id: participant.participant_id || `${docSnap.id}_${participant.sequence_number}`,
                        ...participant
                    } as AllDetailsRecord);
                });
            } else {
                // This is a legacy single record document
                allParticipants.push({
                    id: docSnap.id,
                    ...data
                } as AllDetailsRecord);
            }
        });
        
        return allParticipants;
    } catch (error) {
        console.error('Error fetching All_Details: ', error);
        throw error;
    }
};

// Test database connection and collection access
export const testDatabaseConnection = async (): Promise<{ success: boolean; message: string; details?: any }> => {
    try {
        const db = getDb();
        console.log('Database connection test:', {
            projectId: db.app.options.projectId,
            databaseURL: db.app.options.databaseURL
        });
        
        // Test collection access
        const colRef = collection(db, ALL_DETAILS_COLLECTION);
        const testQuery = await getDocs(query(colRef, limit(1)));
        
        return {
            success: true,
            message: 'Database connection successful',
            details: {
                projectId: db.app.options.projectId,
                collection: ALL_DETAILS_COLLECTION,
                canAccess: true,
                existingDocs: testQuery.size
            }
        };
    } catch (error: any) {
        console.error('Database connection test failed:', error);
        return {
            success: false,
            message: `Database connection failed: ${error.message}`,
            details: error
        };
    }
};

// Get batch information with participant counts
export const getAllDetailsBatches = async (): Promise<AllDetailsBatch[]> => {
    try {
        const db = getDb();
        const snapshot = await getDocs(collection(db, ALL_DETAILS_COLLECTION));
        
        const batches: AllDetailsBatch[] = [];
        
        snapshot.docs.forEach(docSnap => {
            const data = convertTimestamps(docSnap.data());
            
            // Check if this is a batch document with participants array
            if (data.participants && Array.isArray(data.participants)) {
                batches.push({
                    batch_number: data.batch_number || docSnap.id,
                    total_participants: data.total_participants || data.participants.length,
                    created_at: data.created_at || new Date(),
                    participants: data.participants
                } as AllDetailsBatch);
            }
        });
        
        return batches;
    } catch (error) {
        console.error('Error fetching All_Details batches: ', error);
        throw error;
    }
};

export const seedAllDetails = async (
    rows: Omit<AllDetailsRecord, 'id'>[], 
    onProgress?: (current: number, total: number) => void
): Promise<void> => {
    const db = getDb();
    const colRef = collection(db, ALL_DETAILS_COLLECTION);
    
    console.log(`=== MIGRATION START ===`);
    console.log(`Starting migration of ${rows.length.toLocaleString()} records...`);
    console.log(`Database: ${db.app.options.projectId}`);
    console.log(`Collection: ${ALL_DETAILS_COLLECTION}`);
    
    if (!rows || rows.length === 0) {
        throw new Error('No data provided for migration');
    }
    
    // Validate first few rows
    console.log(`Sample data validation:`);
    console.log(`First row keys:`, Object.keys(rows[0] || {}));
    console.log(`First row dbatch_number:`, rows[0]?.dbatch_number);
    console.log(`First row trainee_name:`, rows[0]?.trainee_name);
    
    // Clear existing data in batches (Firestore batch limit is 500)
    const existing = await getDocs(colRef);
    if (!existing.empty) {
        console.log(`Clearing ${existing.docs.length} existing documents...`);
        const deleteBatches = [];
        const existingDocs = existing.docs;
        
        for (let i = 0; i < existingDocs.length; i += 500) {
            const batch = writeBatch(db);
            const chunk = existingDocs.slice(i, i + 500);
            chunk.forEach(doc => batch.delete(doc.ref));
            deleteBatches.push(batch.commit());
        }
        
        await Promise.all(deleteBatches);
        console.log('Existing documents cleared successfully.');
    }

    // Group rows by batch number to handle multiple participants per batch
    const batchGroups = new Map<string, Omit<AllDetailsRecord, 'id'>[]>();
    
    rows.forEach(row => {
        const batchNumber = row.dbatch_number?.toString() || 'unknown';
        if (!batchGroups.has(batchNumber)) {
            batchGroups.set(batchNumber, []);
        }
        batchGroups.get(batchNumber)!.push(row);
    });
    
    console.log(`Grouped ${rows.length} records into ${batchGroups.size} unique batches`);
    
    // Insert new data in batches
    const BATCH_SIZE = 500; // Firestore batch limit
    const batchEntries = Array.from(batchGroups.entries());
    const totalBatches = Math.ceil(batchEntries.length / BATCH_SIZE);
    
    console.log(`Processing ${batchEntries.length} batches in ${totalBatches} batch operations...`);
    
    for (let i = 0; i < batchEntries.length; i += BATCH_SIZE) {
        const batch = writeBatch(db);
        const chunk = batchEntries.slice(i, i + BATCH_SIZE);
        
        chunk.forEach(([batchNumber, participants]) => {
            // Create a document for each batch with all its participants
            const batchDocRef = doc(db, ALL_DETAILS_COLLECTION, batchNumber);
            
            // Store batch metadata and participants array
            const batchData = {
                batch_number: batchNumber,
                total_participants: participants.length,
                created_at: new Date(),
                participants: participants.map((participant, index) => ({
                    ...participant,
                    participant_id: `${batchNumber}_${index + 1}`, // Unique participant ID within batch
                    sequence_number: index + 1
                }))
            };
            
            batch.set(batchDocRef, batchData);
        });
        
        try {
            await batch.commit();
            console.log(`✓ Batch ${Math.floor(i / BATCH_SIZE) + 1} committed successfully`);
        } catch (error) {
            console.error(`✗ Failed to commit batch ${Math.floor(i / BATCH_SIZE) + 1}:`, error);
            throw new Error(`Failed to commit batch ${Math.floor(i / BATCH_SIZE) + 1}: ${error}`);
        }
        
        // Calculate total records processed so far
        let totalRecordsProcessed = 0;
        for (let j = 0; j <= i; j += BATCH_SIZE) {
            const chunk = batchEntries.slice(j, Math.min(j + BATCH_SIZE, batchEntries.length));
            chunk.forEach(([_, participants]) => {
                totalRecordsProcessed += participants.length;
            });
        }
        const progress = Math.round((totalRecordsProcessed / rows.length) * 100);
        
        console.log(`Batch operation ${Math.floor(i / BATCH_SIZE) + 1}/${totalBatches} completed. Progress: ${progress}% (${totalRecordsProcessed.toLocaleString()}/${rows.length.toLocaleString()} records processed)`);
        
        if (onProgress) {
            onProgress(totalRecordsProcessed, rows.length);
        }
        
        // Small delay to prevent overwhelming Firestore
        if (i + BATCH_SIZE < batchEntries.length) {
            await new Promise(resolve => setTimeout(resolve, 100));
        }
    }
    
    // Verify migration was successful
    console.log(`=== VERIFYING MIGRATION ===`);
    const verificationQuery = await getDocs(colRef);
    const actualDocs = verificationQuery.docs.length;
    const actualRecords = verificationQuery.docs.reduce((total, doc) => {
        const data = doc.data();
        return total + (data.participants?.length || 1);
    }, 0);
    
    console.log(`Expected: ${batchEntries.length} batch documents`);
    console.log(`Actual: ${actualDocs} documents in collection`);
    console.log(`Expected: ${rows.length} total records`);
    console.log(`Actual: ${actualRecords} total records`);
    
    if (actualDocs === 0) {
        throw new Error('Migration failed: No documents were created in the collection');
    }
    
    if (actualRecords < rows.length * 0.9) { // Allow 10% tolerance
        console.warn(`Warning: Expected ${rows.length} records but only ${actualRecords} were found`);
    }
    
    console.log(`=== MIGRATION COMPLETE ===`);
    console.log(`Migration completed successfully! ${batchEntries.length} batches with ${rows.length} total participants migrated.`);
    console.log(`Collection now contains ${actualDocs} documents with ${actualRecords} total records.`);
};


// --- STORAGE FUNCTIONS ---
/**
 * Uploads an image for monitoring, creating a unique path.
 * @param file The image file to upload.
 * @param recordId The ID of the record this image belongs to.
 * @returns A promise that resolves with the public download URL of the uploaded image.
 */
export const uploadMonitoringImage = async (file: File, recordId: string): Promise<string> => {
    try {
        const storage = getStorage();
        const storageRef = ref(storage, `monitoring_images/${recordId}/${Date.now()}_${file.name}`);
        const snapshot = await uploadBytes(storageRef, file);
        const downloadURL = await getDownloadURL(snapshot.ref);
        return downloadURL;
    } catch (error) {
        console.error("Error uploading image: ", error);
        throw error;
    }
};

/**
 * Uploads a file attachment for the chat, creating a unique path.
 * @param file The file to upload.
 * @param channelId The ID of the channel where the file is being sent.
 * @returns A promise that resolves with the public download URL of the uploaded file.
 */
export const uploadChatAttachment = async (file: File, channelId: string): Promise<string> => {
    try {
        const storage = getStorage();
        const storageRef = ref(storage, `chat_attachments/${channelId}/${Date.now()}_${file.name}`);
        const snapshot = await uploadBytes(storageRef, file);
        const downloadURL = await getDownloadURL(snapshot.ref);
        return downloadURL;
    } catch (error) {
        console.error("Error uploading chat attachment:", error);
        throw error;
    }
};

// --- CREDENTIALS FUNCTIONS ---

export const defaultPermissions: UserPermissions = {
    canEditRecords: true,
    canDeleteRecords: false,
    canApproveBatches: false,
    canManageInvoices: false,
    canViewLogs: false,
    canManageUsers: false,
};

export const adminPermissions: UserPermissions = {
    canEditRecords: true,
    canDeleteRecords: true,
    canApproveBatches: true,
    canManageInvoices: true,
    canViewLogs: true,
    canManageUsers: true,
};

/**
 * Adds or updates a user credential in the 'credentials' collection.
 * If an ID is provided, it updates the existing user. Otherwise, it creates a new one.
 * @param userData The user's data (name, email, designation, permissions, etc.).
 */
export const addOrUpdateCredential = async (userData: Omit<CredentialData, 'id'> & { id?: string }): Promise<void> => {
    const db = getDb();
    const credentialsRef = collection(db, CREDENTIALS_COLLECTION);
    
    try {
        if (userData.id) {
            // Update existing user
            const userRef = doc(db, CREDENTIALS_COLLECTION, userData.id);
            const dataToUpdate: Partial<CredentialData> = { ...userData };
            delete (dataToUpdate as any).id; // Don't save the id inside the document
            
            // Don't update password if it's not provided
            if (!dataToUpdate.password) {
                delete dataToUpdate.password;
            }

            await setDoc(userRef, dataToUpdate, { merge: true });
        } else {
            // Create new user
            const q = query(credentialsRef, where("email", "==", userData.email));
            const querySnapshot = await getDocs(q);
            if (!querySnapshot.empty) {
                throw new Error(`A user with the email ${userData.email} already exists.`);
            }
            if (!userData.password) {
                throw new Error("A password is required to create a new user.");
            }
            
            // Create a clean data object without the undefined id
            const { id, ...dataToSave } = userData;

            await addDoc(credentialsRef, dataToSave);
        }
    } catch (error) {
        console.error("Error adding or updating credential: ", error);
        throw error;
    }
};

/**
 * Fetches all user credentials from Firestore.
 * @returns A promise that resolves to an array of CredentialData.
 */
export const getCredentials = async (): Promise<CredentialData[]> => {
    const db = getDb();
    const querySnapshot = await getDocs(collection(db, CREDENTIALS_COLLECTION));
    return querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
    } as CredentialData));
};

/**
 * Deletes a user credential from Firestore.
 * @param userId The ID of the user to delete.
 */
export const deleteCredential = async (userId: string): Promise<void> => {
    const db = getDb();
    await deleteDoc(doc(db, CREDENTIALS_COLLECTION, userId));
};
