import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

// TODO: Reemplaza con tus credenciales de Firebase de la consola del proyecto
const firebaseConfig = {
  apiKey: "AIzaSyDqzvIpeq8YD2BKyO5Vyp_aRbjEDh0GB-0",
  authDomain: "price-gmt.firebaseapp.com",
  projectId: "price-gmt",
  storageBucket: "price-gmt.firebasestorage.app",
  messagingSenderId: "944809589307",
  appId: "1:944809589307:web:8198a1d042a3ecc3e7fa1e",
  measurementId: "G-0LDRH492R4"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
