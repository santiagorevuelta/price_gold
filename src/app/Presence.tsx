'use client'
import { useEffect } from 'react';
import { db, auth } from '@/app/firebase';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';

export default function Presence() {
    useEffect(() => {
        let interval: NodeJS.Timeout;

        const updatePresence = async (uid: string) => {
            try {
                const docRef = doc(db, 'presence', uid);
                await setDoc(docRef, {
                    lastSeen: serverTimestamp(),
                    userAgent: navigator.userAgent,
                }, { merge: true });
            } catch (error) {
                console.error("Error updating presence:", error);
            }
        };

        const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
            if (user) {
                // Initial update
                updatePresence(user.uid);

                // Set up interval for heartbeats
                interval = setInterval(() => {
                    updatePresence(user.uid);
                }, 30000); // Every 30 seconds
            }
        });

        return () => {
            if (interval) clearInterval(interval);
            unsubscribeAuth();
        };
    }, []);

    return null;
}
