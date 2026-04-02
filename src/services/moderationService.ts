import { db } from './firebaseConfig';
import { collection, addDoc, updateDoc, arrayUnion, doc, getDoc } from 'firebase/firestore';

export const moderationService = {

    /**
     * Signaler un contenu ou un utilisateur
     */
    reportUser: async (reporterId: string, reportedUserId: string, content: string, reason: string) => {
        try {
            // 1. Enregistrer le signalement dans une collection "reports" pour l'admin (toi)
            await addDoc(collection(db, "reports"), {
                reporterId,
                reportedUserId,
                content, // Le texte offensant ou l'ID de l'image
                reason,
                timestamp: new Date(),
                status: 'pending' // En attente de revue
            });

            console.log("Signalement envoyé");
            return true;
        } catch (error) {
            console.error("Erreur signalement:", error);
            return false;
        }
    },

    /**
     * Bloquer un utilisateur (L'ajoute à la liste noire locale de l'utilisateur)
     */
    blockUser: async (currentUserId: string, blockedUserId: string) => {
        try {
            const userRef = doc(db, "users", currentUserId);
            
            // Ajoute l'ID à la liste 'blockedUsers' dans le profil Firebase
            await updateDoc(userRef, {
                blockedUsers: arrayUnion(blockedUserId)
            });
            
            return true;
        } catch (error) {
            console.error("Erreur blocage:", error);
            return false;
        }
    }
};