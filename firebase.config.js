import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getFirestore } from "firebase/firestore"; // Import Firestore

// Your Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyBKrstLySM4xUtfYJ0xCOYjmdKadEqDzQs",
  authDomain: "astro-d96c1.firebaseapp.com",
  databaseURL: "https://astro-d96c1-default-rtdb.firebaseio.com",
  projectId: "astro-d96c1",
  storageBucket: "astro-d96c1.appspot.com",
  messagingSenderId: "324286603183",
  appId: "1:324286603183:web:781d509e160127dc9e195a",
  measurementId: "G-LBZXK73MF6"
};

// Initialize Firebase
export const app = initializeApp(firebaseConfig);
export const db = getFirestore(app); // Export Firestore instance
const analytics = getAnalytics(app);
