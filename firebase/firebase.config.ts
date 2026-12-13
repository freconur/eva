
import { getApp, getApps, initializeApp } from "firebase/app";
import { getAuth, setPersistence, browserLocalPersistence } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getFunctions, connectFunctionsEmulator } from 'firebase/functions';
import { getStorage } from 'firebase/storage';
import { Analytics, getAnalytics, isSupported } from 'firebase/analytics';

const firebaseConfig = {
  apiKey: "AIzaSyDli98HId_qZcJq0yez2nr4ueS12aeFQw0",
  authDomain: "evaluaciones-ugel.firebaseapp.com",
  projectId: "evaluaciones-ugel",
  storageBucket: "evaluaciones-ugel.firebasestorage.app",
  messagingSenderId: "694050305562",
  appId: "1:694050305562:web:d5b98183620099729103a3",
  measurementId: "G-Y3MVL3NVRC"
};

// Initialize Firebase (seguro ante Fast Refresh / HMR)
export const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

const db = getFirestore(app);
const functions = getFunctions(app);
const auth = getAuth(app);
export const authPersistenceReady: Promise<void> =
  typeof window !== 'undefined'
    ? setPersistence(auth, browserLocalPersistence).catch((err) => {
        console.error(err);
      })
    : Promise.resolve();
const storage = getStorage(app);

let analytics: Analytics | null = null;

export const initAnalytics = async (): Promise<Analytics | null> => {
  if (typeof window !== 'undefined') {
    if (analytics) return analytics;
    try {
      const supported = await isSupported();
      if (supported) {
        analytics = getAnalytics(app);
        return analytics;
      }
    } catch (error) {
      console.warn('Firebase Analytics no pudo inicializarse:', error);
    }
  }
  return null;
};

// Auto-inicializar en el navegador
if (typeof window !== 'undefined') {
  initAnalytics().catch(console.error);
}

const isPrivateNetworkHost = (hostname: string): boolean => {
  if (hostname === 'localhost' || hostname === '127.0.0.1' || hostname.endsWith('.local')) {
    return true;
  }
  return /^(10\.\d{1,3}\.\d{1,3}\.\d{1,3}|192\.168\.\d{1,3}\.\d{1,3}|172\.(1[6-9]|2\d|3[0-1])\.\d{1,3}\.\d{1,3})$/.test(hostname);
};

const isClient = typeof window !== 'undefined';
const isLocalNetwork = isClient && isPrivateNetworkHost(window.location.hostname);
const useFunctionsEmulator = process.env.NEXT_PUBLIC_USE_FUNCTIONS_EMULATOR === 'true';

if (isLocalNetwork && useFunctionsEmulator) {
  const emulatorHost = window.location.hostname;
  connectFunctionsEmulator(functions, emulatorHost, 5001);
  console.log(`🔌 Conectado al emulador local de Cloud Functions en ${emulatorHost}:5001`);
}

// Timeout personalizado para Cloud Functions largas (ej. consolidación masiva)
// 570s = 9.5 min — margen sobre el máximo de 540s de GCP
const FUNCTIONS_TIMEOUT = 570000;

export { db, functions, auth, storage, analytics, FUNCTIONS_TIMEOUT };