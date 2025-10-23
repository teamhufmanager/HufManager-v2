// ===================================================
// HufManager-v2 – Firebase Konfiguration (final & geprüft)
// ===================================================

// Firebase SDKs importieren
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

// Deine Projektkonfiguration aus Firebase
const firebaseConfig = {
  apiKey: "AIzaSyD2ip_RLe9khbJh1ibzTzmW63SPfqwmpJE",
  authDomain: "hufmanager-v2.firebaseapp.com",
  projectId: "hufmanager-v2",
  storageBucket: "hufmanager-v2.appspot.com", // ✅ Wichtig: .appspot.com statt .firebasestorage.app
  messagingSenderId: "225215867653",
  appId: "1:225215867653:web:47f78f0d83ee48795de56c"
};

// Firebase initialisieren
const app = initializeApp(firebaseConfig);

// Dienste exportieren
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);

export default app;
