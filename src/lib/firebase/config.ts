
// Import the functions you need from the SDKs you need
import { initializeApp, getApps, getApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getDatabase } from "firebase/database";

// Your web app's Firebase configuration
// Using direct configuration to prevent .env loading issues.
const firebaseConfig = {
  apiKey: "AIzaSyC07D3KPK6URArs675yjgAs93gCWcx9L3s",
  authDomain: "vto-sppap-info-hub-ryv6b.firebaseapp.com",
  projectId: "vto-sppap-info-hub-ryv6b",
  storageBucket: "vto-sppap-info-hub-ryv6b.appspot.com",
  messagingSenderId: "391415513876",
  appId: "1:391415513876:web:1b83b237393e226603f801",
  databaseURL: "https://vto-sppap-info-hub-ryv6b-default-rtdb.firebaseio.com"
};

// Initialize Firebase
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();

// Initialize services
let db: any;
try {
    db = getFirestore(app);
} catch (e) {
    console.error("Firestore initialization error", e);
}

const database = getDatabase(app);

// Function to get the Firestore instance, initializing it only once
export const getDb = () => {
    return db;
};

export { app, db, database };
