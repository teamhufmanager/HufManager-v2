// FINALE, KORREKTE firebase-config.js

import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// Dein ECHTER Konfigurations-Code von Firebase
const firebaseConfig = {
  apiKey: "AIzaSyD2ip_RLe9khbJh1ibzTzmW63SPfqwmpJE",
  authDomain: "hufmanager-v2.firebaseapp.com",
  projectId: "hufmanager-v2",
  storageBucket: "hufmanager-v2.firebasestorage.app",
  messagingSenderId: "225215867653",
  appId: "1:225215867653:web:47f78f0d83ee48795de56c"
};

// Initialisiere die Firebase-App mit deiner Konfiguration
const app = initializeApp(firebaseConfig);

// Exportiere den Authentifizierungs-Dienst UND die Datenbank-Verbindung
export const auth = getAuth(app);
export const db = getFirestore(app);