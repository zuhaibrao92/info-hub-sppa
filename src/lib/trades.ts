
'use client';
import { getDb } from './firebase/config';
import { collection, addDoc, getDocs, query, where } from 'firebase/firestore';

export interface Trade {
    id: string;
    name: string;
    acronym: string;
}

const TRADES_COLLECTION = 'trades';

// Function to perform a case-insensitive query
const getTradesByName = async (name: string): Promise<Trade[]> => {
    const db = getDb();
    const tradesRef = collection(db, TRADES_COLLECTION);
    const q = query(tradesRef, where('name_lowercase', '==', name.toLowerCase()));
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Trade));
};


/**
 * Fetches all trades from the Firestore 'trades' collection.
 * Sorts them alphabetically by name.
 * @returns A promise that resolves to an array of Trade objects.
 */
export const getTrades = async (): Promise<Trade[]> => {
    try {
        const db = getDb();
        const tradesCollection = collection(db, TRADES_COLLECTION);
        const querySnapshot = await getDocs(tradesCollection);
        const trades = querySnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        } as Trade));

        // Sort alphabetically by name
        trades.sort((a, b) => a.name.localeCompare(b.name));
        return trades;
    } catch (error) {
        console.error("Error fetching trades:", error);
        return []; // Return empty array on error to prevent UI crash
    }
};

/**
 * Adds a new trade to the Firestore 'trades' collection.
 * Performs a case-insensitive check to prevent duplicate trade names.
 * @param name The name of the trade.
 * @param acronym The acronym for the trade.
 * @returns A promise that resolves when the trade is added.
 */
export const addTradeFS = async (name: string, acronym: string): Promise<void> => {
    const db = getDb();
    
    // Check for duplicates (case-insensitive)
    const existingTrades = await getTradesByName(name);
    if (existingTrades.length > 0) {
        throw new Error(`A trade with the name "${name}" already exists.`);
    }

    await addDoc(collection(db, TRADES_COLLECTION), {
        name: name.trim(),
        name_lowercase: name.trim().toLowerCase(), // For case-insensitive search
        acronym: acronym.trim().toUpperCase(),
    });
};

/**
 * A one-time function to seed the database with initial trades.
 * This should be called carefully, e.g., from an admin page or a setup script.
 */
export const seedTrades = async () => {
    const initialTrades = [
        { name: "Adda Work", acronym: "AW" },
        { name: "Adda Work & Hand Embroidery", acronym: "AW&HE" },
        { name: "Beautician", acronym: "BT" },
        { name: "Building Electrician", acronym: "BE" },
        { name: "Building Electrician & Solar Installation", acronym: "BE&SI" },
        { name: "Dress Designing", acronym: "DD" },
        { name: "Dress Designing & Applique Work", acronym: "DD&APW" },
        { name: "Driving", acronym: "DR" },
        { name: "E-Commerce (Amazon)", acronym: "E-Com" },
        { name: "Graphic Designing & FL", acronym: "GD&FL" },
        { name: "Heavy Machinery", acronym: "HM" },
        { name: "Male Tailoring", acronym: "MT" },
        { name: "Mobile Phone Repairing", acronym: "MPR" },
        { name: "Motorcycle Repairing", acronym: "MCR" },
        { name: "Refrigiration & AC", acronym: "RA&C" },
        { name: "Solar Installation & Repairing", acronym: "SI&R" },
    ];
    console.log("Seeding trades...");
    for (const trade of initialTrades) {
        try {
            await addTradeFS(trade.name, trade.acronym);
            console.log(`Added: ${trade.name}`);
        } catch (error: any) {
            if (error.message.includes("already exists")) {
                 console.warn(`Skipped: ${trade.name} (already exists)`);
            } else {
                 console.error(`Failed to add ${trade.name}:`, error);
            }
        }
    }
    console.log("Trade seeding complete.");
};
