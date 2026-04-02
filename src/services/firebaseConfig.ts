import { initializeApp } from "firebase/app";
import { 
  initializeAuth, 
  // @ts-ignore
  getReactNativePersistence,
  updateProfile,
  updatePassword,
  reauthenticateWithCredential,
  EmailAuthProvider
} from 'firebase/auth';

// 1. MODIFICATION : On change "getFirestore" par "initializeFirestore"
import { initializeFirestore } from "firebase/firestore"; 
import ReactNativeAsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Configuration Firebase
 */
const firebaseConfig = {
  apiKey: "AIzaSyBxW66tLyfc7_LxuMS8C9bL0Cx9S-0hKGg",
  authDomain: "essai-2a754.firebaseapp.com",
  projectId: "essai-2a754",
  storageBucket: "essai-2a754.firebasestorage.app",
  messagingSenderId: "95424949626",
  appId: "1:95424949626:web:714a44142945c3c371bac3",
  measurementId: "G-2KZXVM2YLZ"
};

/** Initialisation de l'application Firebase */
const app = initializeApp(firebaseConfig);

/** Initialisation de l'Authentification */
const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(ReactNativeAsyncStorage)
});

/** * 2. MODIFICATION : Initialisation robuste de Firestore 
 * On force l'utilisation du Long Polling pour éviter les problèmes de connexion réseau.
 */
const db = initializeFirestore(app, {
  experimentalForceLongPolling: true,
});

// Export des services et fonctions
export { 
  auth, 
  db,
  updateProfile,
  updatePassword,
  reauthenticateWithCredential,
  EmailAuthProvider
};