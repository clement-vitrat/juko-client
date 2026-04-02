/**
 * DataManager.ts
 * Gère le chargement, la distribution et le tirage aléatoire des données de jeu.
 * Centralise l'accès aux questions pour éviter d'alourdir le Handler de logique.
 */

// Import de toutes les données du jeu
import { QUESTIONS_MOST_LIKELY, QUESTIONS_NEVER_HAVE_I_EVER } from '../data/questions';
import { QUESTIONS_WOULD_RATHER } from '../data/would_rather';
import { RED_FLAGS_DATA } from '../data/red_flags';
import { PHRASEUR_DATA } from '../data/phraseur';
import { PICTIONARY_WORDS } from '../data/pictionary';
import { MEME_DATA } from '../data/memes';
import { CITE3_DATA } from '../data/cite3';
import { SYLLABLES_DATA } from '../data/syllables';
import { CLOSEST_DATA } from '../data/closest';
import { CRYPTE_DATA } from '../data/crypte';
import { UNDERCOVER_WORDS } from '../data/words';

class DataManager {
    /**
     * Récupère une liste de données de manière sécurisée avec un fallback par défaut.
     */
    getSafeList(sourceData: any, category: string, fallbackKey: string = 'party'): any[] {
        if (sourceData && sourceData[category] && Array.isArray(sourceData[category]) && sourceData[category].length > 0) {
            return sourceData[category];
        }
        if (sourceData && sourceData[fallbackKey] && Array.isArray(sourceData[fallbackKey]) && sourceData[fallbackKey].length > 0) {
            return sourceData[fallbackKey];
        }
        // Retourne une liste vide pour éviter les crashs si aucune donnée n'est trouvée
        return Array.isArray(sourceData) ? sourceData : [];
    }

    /**
     * Sélection aléatoire robuste qui évite les répétitions et les boucles infinies.
     * @param list La liste source des questions
     * @param usedList La liste des éléments déjà joués (IDs ou textes)
     */
    getUniqueRandom(list: any[], usedList: string[]): any {
        if (!list || list.length === 0) return "???";

        // On filtre la liste pour ne garder que ce qui n'a pas été utilisé
        const availableItems = list.filter(item => {
            const key = typeof item === 'string' ? item : JSON.stringify(item);
            return !usedList.includes(key);
        });

        // Si tout a été utilisé, on pioche dans la liste complète (reset automatique)
        if (availableItems.length === 0) {
            return list[Math.floor(Math.random() * list.length)];
        }

        // Sinon on pioche dans ce qui reste
        return availableItems[Math.floor(Math.random() * availableItems.length)];
    }

    // --- ACCESSEURS PAR TYPE DE JEU ---

    getMostLikely(category: string, used: string[]) {
        const list = this.getSafeList(QUESTIONS_MOST_LIKELY, category);
        return this.getUniqueRandom(list, used);
    }

    getNeverHaveIEver(category: string, used: string[]) {
        const list = this.getSafeList(QUESTIONS_NEVER_HAVE_I_EVER, category);
        return this.getUniqueRandom(list, used);
    }

    getWouldRather(category: string, used: string[]) {
        const list = this.getSafeList(QUESTIONS_WOULD_RATHER, category);
        return this.getUniqueRandom(list, used);
    }

    getSyllable(category: string) {
        const list = this.getSafeList(SYLLABLES_DATA, category);
        return list[Math.floor(Math.random() * list.length)];
    }

    getUndercoverWords() {
        return UNDERCOVER_WORDS[Math.floor(Math.random() * UNDERCOVER_WORDS.length)];
    }

    getCite3(category: string, used: string[]) {
        const list = this.getSafeList(CITE3_DATA, category);
        return this.getUniqueRandom(list, used);
    }

    getCrypte(category: string, used: string[]) {
        const list = this.getSafeList(CRYPTE_DATA, category);
        return this.getUniqueRandom(list, used);
    }

    getClosest(category: string, used: string[]) {
        const list = this.getSafeList(CLOSEST_DATA, category);
        return this.getUniqueRandom(list, used);
    }

    getPictionaryWord(difficulty: string = 'easy', used: string[]) {
        const list = (PICTIONARY_WORDS as any)[difficulty] || PICTIONARY_WORDS.easy;
        return this.getUniqueRandom(list, used);
    }

    getMeme(used: string[]) {
        return this.getUniqueRandom(MEME_DATA, used);
    }
}

export const dataManager = new DataManager();