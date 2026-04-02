import { useGameStore } from '../store/gameStore';

// Import des données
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

class LocalGameHandler {
    private timer: any = null;

    // --- UTILITAIRES DE SÉCURITÉ ---

    // Arrête tout timer en cours proprement
    private stopTimer() {
        if (this.timer) {
            clearTimeout(this.timer);
            this.timer = null;
        }
    }

    // Récupération robuste des listes de données
    private getSafeList(sourceData: any, category: string, fallbackKey: string = 'party'): any[] {
        if (sourceData && sourceData[category] && Array.isArray(sourceData[category]) && sourceData[category].length > 0) {
            return sourceData[category];
        }
        if (sourceData && sourceData[fallbackKey] && Array.isArray(sourceData[fallbackKey]) && sourceData[fallbackKey].length > 0) {
            return sourceData[fallbackKey];
        }
        return ["Données manquantes..."];
    }

    // Sélection aléatoire INTELLIGENTE (évite les répétitions)
    private getUniqueRandom(list: any[], usedList: string[] = []): any {
        if (!list || !Array.isArray(list) || list.length === 0) return "???";
        
        // Si la liste est petite ou qu'on a tout utilisé, on prend juste un random
        if (usedList.length >= list.length) {
             return list[Math.floor(Math.random() * list.length)];
        }

        let item;
        let attempts = 0;
        const maxAttempts = 10; 

        do {
            item = list[Math.floor(Math.random() * list.length)];
            attempts++;
        } while (this.isItemUsed(item, usedList) && attempts < maxAttempts);

        return item;
    }

    // Helper pour vérifier si un item a déjà été utilisé
    private isItemUsed(item: any, usedList: string[]): boolean {
        if (typeof item === 'string') return usedList.includes(item);
        if (item && item.text) return usedList.includes(item.text);
        if (item && item.question) return usedList.includes(item.question);
        return false;
    }

    // --- DÉMARRAGE DU JEU ---
    startGame(players: any[], gameType: string, config: any) {
        const store = useGameStore.getState();

        this.stopTimer();

        // 1. NETTOYAGE COMPLET
        store.resetGameForNewStart();

        // 2. Initialisation de la Room locale
        const localRoom: any = {
            id: 'LOCAL_ROOM',
            players: players.map((p) => ({
                ...p,
                score: 0,
                avatar: p.avatar || '1'
            })),
            status: 'playing',
            gameType: gameType,
            gameConfig: config || {},
            gameState: {
                currentRound: 0,
                maxRounds: config?.rounds || 10,
                votes: {},
                usedQuestions: [], 
                crypteState: null,
                tickTockState: null,
                closestState: null,
                pictionaryState: null,
                cite3State: null,
                phraseurPhase: null,
                memeImage: null,
                undercoverData: null,
                nextDrawerId: null
            }
        };

        // 3. Mise à jour du Store
        store.setRoom(localRoom, true);
        store.setLocalMode(true);

        // 4. Lancement sécurisé
        setTimeout(() => {
            const currentRoom = useGameStore.getState().room;
            if (currentRoom && currentRoom.gameType === gameType) {
                this.dispatchRound(gameType);
            }
        }, 100);
    }

    // --- AIGUILLAGE (ROUTER) ---
    dispatchRound(gameType: string) {
        const room = useGameStore.getState().room;
        if (!room || room.status !== 'playing') return;

        try {
            if (gameType === 'tick_tock') this.startTickTockRound();
            else if (gameType === 'crypte') this.startCrypteRound(room);
            else if (gameType === 'the_closest') this.startClosestRound(room);
            else if (gameType === 'pictionary') this.startPictionaryRound(room);
            else if (gameType === 'cite3') this.startCite3Round(room);
            else if (gameType === 'undercover') this.startUndercoverRound(room);
            else this.nextRound(); // Jeux de cartes classiques
        } catch (error) {
            console.error("Erreur dans dispatchRound, retour au safe mode:", error);
            this.nextRound();
        }
    }

    // ==========================================
    //           UNDERCOVER (LOCAL)
    // ==========================================
    startUndercoverRound(room: any) {
        const store = useGameStore.getState();
        const wordsList = Array.isArray(UNDERCOVER_WORDS) ? UNDERCOVER_WORDS : [];
        if (wordsList.length === 0) return;

        const wordPair = this.getUniqueRandom(wordsList, []);
        
        const players = room.players;
        if (!players || players.length < 2) return;

        const spyIndex = Math.floor(Math.random() * players.length);
        const spyId = players[spyIndex].id;

        const updatedRoom = {
            ...room,
            gameState: {
                ...room.gameState,
                undercoverData: {
                    spyId: spyId,
                    words: wordPair,
                    phase: 'distribution',
                    distributionIndex: 0,
                    alivePlayers: players.map((p: any) => p.id),
                    lastEliminatedId: null,
                    winnerRole: null
                }
            }
        };

        store.updateRoom(updatedRoom);
        store.setQuestion({
            id: Date.now(),
            type: 'undercover',
            text: "Passez le téléphone pour voir votre mot secret."
        }, 1, 1);
    }

    nextUndercoverDistribution() {
        const store = useGameStore.getState();
        const room = store.room;
        if (!room || !room.gameState.undercoverData) return;

        const oldData = room.gameState.undercoverData;
        const nextIndex = (oldData.distributionIndex || 0) + 1;
        let nextPhase = oldData.phase;

        if (nextIndex >= room.players.length) {
            nextPhase = 'playing';
        }

        store.updateRoom({
            ...room,
            gameState: {
                ...room.gameState,
                undercoverData: { ...oldData, distributionIndex: nextIndex, phase: nextPhase }
            }
        });
    }

    handleUndercoverElimination(targetId: string) {
        const store = useGameStore.getState();
        const room = store.room;
        if (!room || !room.gameState.undercoverData) return;

        const data = { ...room.gameState.undercoverData };

        data.alivePlayers = data.alivePlayers.filter((id: string) => id !== targetId);
        data.lastEliminatedId = targetId;
        data.phase = 'elimination_reveal';

        const isSpyEliminated = targetId === data.spyId;
        const remainingPlayers = data.alivePlayers.length;

        let updatedPlayers = [...room.players];

        if (isSpyEliminated) {
            data.winnerRole = 'civil';
            updatedPlayers = updatedPlayers.map(p => {
                if (p.id !== data.spyId) return { ...p, score: (p.score || 0) + 100 };
                return p;
            });
        } else if (remainingPlayers <= 2) {
            data.winnerRole = 'spy';
            updatedPlayers = updatedPlayers.map(p => {
                if (p.id === data.spyId) return { ...p, score: (p.score || 0) + 300 };
                return p;
            });
        }

        store.updateRoom({
            ...room,
            players: updatedPlayers,
            gameState: { ...room.gameState, undercoverData: data }
        });
    }

    continueUndercoverGame() {
        const store = useGameStore.getState();
        const room = store.room;
        if (!room || !room.gameState.undercoverData) return;

        const data = { ...room.gameState.undercoverData };

        if (data.winnerRole) {
            data.phase = 'finished';
        } else {
            data.phase = 'playing';
            data.lastEliminatedId = null;
        }

        store.updateRoom({
            ...room,
            gameState: { ...room.gameState, undercoverData: data }
        });
    }

    // ==========================================
    //           TIC TAC BOOM (BOMBE)
    // ==========================================
    startTickTockRound() {
        const store = useGameStore.getState();
        const room = store.room;
        if (!room) return;

        // 1. Initialisation des vies (2 vies par défaut)
        const alivePlayers = room.players.map((p: any) => p.id);
        const playerLives: Record<string, number> = {};
        alivePlayers.forEach((id: string) => playerLives[id] = 2);

        // 2. Choix de la syllabe
        const list = this.getSafeList(SYLLABLES_DATA, 'party', 'party');
        const syllable = list[Math.floor(Math.random() * list.length)];

        // 3. Création de l'état
        const state = {
            syllable: syllable,
            activePlayerId: alivePlayers[0],
            alivePlayers: alivePlayers,
            eliminatedPlayers: [],
            playerLives: playerLives,
            isExploded: false,
            usedWords: []
        };

        // 4. Mise à jour du Store
        store.setTickTockState(state);
        store.setQuestion({ 
            id: Date.now(), 
            type: 'tick_tock', 
            text: `Survivants : ${alivePlayers.length}` 
        }, 1, 1);

        // 5. Lancement du timer (10 à 15s pour le premier tour)
        this.startLocalBoomTimer(Math.random() * (15000 - 10000) + 10000);
    }

    handleTickTockInput(word: string) {
        const store = useGameStore.getState();
        const state = store.tickTockState;
        
        if (!state || state.isExploded) return;

        // En local, on passe la bombe sans vérifier le mot (confiance orale)
        this.stopTimer();

        // Joueur suivant
        const currentIdx = state.alivePlayers.indexOf(state.activePlayerId);
        const nextIdx = (currentIdx + 1) % state.alivePlayers.length;
        const nextPlayerId = state.alivePlayers[nextIdx];

        // Nouvelle syllabe (différente de l'actuelle)
        const list = this.getSafeList(SYLLABLES_DATA, 'party', 'party');
        let newSyllable = list[Math.floor(Math.random() * list.length)];
        while(newSyllable === state.syllable && list.length > 1) {
            newSyllable = list[Math.floor(Math.random() * list.length)];
        }

        // Mise à jour de l'état
        store.setTickTockState({
            ...state,
            activePlayerId: nextPlayerId,
            syllable: newSyllable
        });

        // Timer stressant (5 à 12s)
        this.startLocalBoomTimer(Math.random() * (12000 - 5000) + 5000);
    }

    startLocalBoomTimer(ms: number) {
        this.stopTimer();
        this.timer = setTimeout(() => {
            this.handleLocalBoom();
        }, ms);
    }

    handleLocalBoom() {
        const store = useGameStore.getState();
        const state = store.tickTockState;
        if (!state) return;

        const loserId = state.activePlayerId;
        const currentLives = state.playerLives[loserId] || 0;
        const newLives = currentLives - 1;
        const newLivesMap = { ...state.playerLives, [loserId]: newLives };

        // BOOM !
        store.setTickTockState({
            ...state,
            isExploded: true,
            playerLives: newLivesMap
        });

        // Animation d'explosion puis suite (3s)
        setTimeout(() => {
            const currentState = useGameStore.getState().tickTockState; // Re-fetch état frais
            if(!currentState) return;

            let newAlive = [...currentState.alivePlayers];
            let newEliminated = [...currentState.eliminatedPlayers];

            // Élimination ?
            if (newLives < 0) { // Si vies < 0, éliminé
                newAlive = newAlive.filter(id => id !== loserId);
                newEliminated.unshift(loserId);
            }

            // Victoire ?
            if (newAlive.length <= 1) {
                store.setResults({
                    type: 'tick_tock',
                    winnerId: newAlive[0],
                    eliminated: newEliminated
                });
                return;
            }

            // Au suivant
            // Si le perdant est éliminé, on prend le même index (la liste a réduit), sinon le suivant
            let nextIdx = currentState.alivePlayers.indexOf(loserId);
            if (newLives >= 0) {
                nextIdx = (nextIdx + 1) % newAlive.length;
            } else {
                if (nextIdx >= newAlive.length) nextIdx = 0;
            }
            
            const nextPlayerId = newAlive[nextIdx];
            const list = this.getSafeList(SYLLABLES_DATA, 'party', 'party');
            const newSyllable = list[Math.floor(Math.random() * list.length)];

            // Reset explosion et continue
            store.setTickTockState({
                ...currentState,
                isExploded: false,
                activePlayerId: nextPlayerId,
                alivePlayers: newAlive,
                eliminatedPlayers: newEliminated,
                playerLives: newLivesMap,
                syllable: newSyllable
            });

            this.startLocalBoomTimer(10000); // 10s calme pour redémarrer

        }, 3000);
    }

    // --- LOGIQUE GÉNÉRALE (Jeux de cartes) ---
    nextRound() {
        this.stopTimer();

        const store = useGameStore.getState();
        const room = store.room;
        if (!room) return;

        const updatedRoom = {
            ...room,
            gameState: { ...room.gameState }
        };

        updatedRoom.gameState.currentRound++;
        updatedRoom.gameState.votes = {};

        store.setCrypteState(null);
        store.setTickTockState(null);
        store.setCite3Status('preparing');
        store.setResults(null);
        store.setPhraseurState({ phase: 'writing', answers: [] });

        const category = room.gameConfig?.category || 'party';
        const usedQs = updatedRoom.gameState.usedQuestions || [];
        let question: any = null;
        let questionTextForHistory = "";

        if (room.gameType === 'most_likely') {
            const list = this.getSafeList(QUESTIONS_MOST_LIKELY, category, 'party');
            const txt = this.getUniqueRandom(list, usedQs);
            question = { id: Date.now(), type: 'most_likely', text: txt };
            questionTextForHistory = txt;
        }
        else if (room.gameType === 'never_have_i_ever') {
            const list = this.getSafeList(QUESTIONS_NEVER_HAVE_I_EVER, category, 'party');
            const txt = this.getUniqueRandom(list, usedQs);
            question = { id: Date.now(), type: 'never_have_i_ever', text: txt };
            questionTextForHistory = txt;
        }
        else if (room.gameType === 'would_rather') {
            const list = this.getSafeList(QUESTIONS_WOULD_RATHER, category, 'party');
            
            const previousQuestionsParsed = usedQs.map((u: string) => {
                try {
                    return JSON.parse(u).A;
                } catch (e) {
                    return "";
                }
            });

            const q = this.getUniqueRandom(list, previousQuestionsParsed);
            question = { id: Date.now(), type: 'would_rather', optionA: q.A || "A", optionB: q.B || "B" };
            questionTextForHistory = JSON.stringify(q);
        }
        else if (room.gameType === 'red_flags') {
            let pool = (RED_FLAGS_DATA as any)[category];
            if (!pool) pool = RED_FLAGS_DATA['party'];
            if (!pool) pool = { perks: ["Riche"], flags: ["Relou"] };

            const p = this.getUniqueRandom(pool.perks || [], []);
            const f = this.getUniqueRandom(pool.flags || [], []);

            question = {
                id: Date.now(), type: 'red_flags',
                perk: p,
                flag: f
            };
        }
        else if (room.gameType === 'phraseur') {
            const list = this.getSafeList(PHRASEUR_DATA, category, 'party');
            const txt = this.getUniqueRandom(list, usedQs);
            question = { id: Date.now(), type: 'phraseur', text: txt };
            questionTextForHistory = txt;
            store.setPhraseurState({ phase: 'writing', answers: [] });
        }
        else if (room.gameType === 'meme_master') {
            const list = Array.isArray(MEME_DATA) ? MEME_DATA : [];
            const image = this.getUniqueRandom(list, usedQs);
            
            const playerCount = updatedRoom.players.length || 1;
            const judgeIndex = (updatedRoom.gameState.currentRound - 1) % playerCount;
            const activePlayer = updatedRoom.players[judgeIndex];

            question = {
                id: Date.now(),
                type: 'meme_master',
                image: image,
                text: "Légende cette image !",
                activePlayerId: activePlayer ? activePlayer.id : 'unknown'
            };
            questionTextForHistory = image;
            store.setPhraseurState({ phase: 'writing', answers: [] });
        }
        else {
            if (room.gameType) {
                this.dispatchRound(room.gameType as string);
            }
            return;
        }

        if (questionTextForHistory) {
            updatedRoom.gameState.usedQuestions.push(questionTextForHistory);
        }

        store.updateRoom(updatedRoom);
        store.setQuestion(question, updatedRoom.gameState.currentRound, updatedRoom.gameState.maxRounds);
    }

    // --- GESTION DES VOTES ---
    handleVote(value: string) {
        const store = useGameStore.getState();
        const room = store.room;
        if (!room) return;

        if (room.gameType === 'most_likely') {
            const targetPlayerId = value;
            const updatedPlayers = room.players.map((p: any) => {
                if (p.id === targetPlayerId) return { ...p, score: (p.score || 0) + 1 };
                return p;
            });
            store.updateRoom({ ...room, players: updatedPlayers });
            store.setResults({ winnerId: targetPlayerId, scores: { [targetPlayerId]: 1 } });
        }
        else if (room.gameType === 'never_have_i_ever') {
            store.setResults({ votes: { revealed: true } });
        }
        else {
            store.setResults({ votes: {}, stats: { countA: 1, countB: 1, percentA: 50, percentB: 50 } });
        }
    }

    // ==========================================
    //           JEU : PICTIONARY
    // ==========================================
    startPictionaryRound(room: any) {
        const store = useGameStore.getState();

        let drawer;
        if (room.gameState.nextDrawerId) {
            drawer = room.players.find((p: any) => p.id === room.gameState.nextDrawerId);
            room.gameState.nextDrawerId = null;
        }

        if (!drawer && room.players.length > 0) {
            drawer = room.players[Math.floor(Math.random() * room.players.length)];
        }

        if (!drawer) return;

        const wordList = (PICTIONARY_WORDS && PICTIONARY_WORDS.easy) ? PICTIONARY_WORDS.easy : ["Maison", "Chat"];
        const word = this.getUniqueRandom(wordList, room.gameState.usedQuestions || []);
        
        const newUsed = [...(room.gameState.usedQuestions || []), word];

        store.setPictionaryRole(drawer.id, word, drawer.id);

        const updatedRoom = {
            ...room,
            gameState: { 
                ...room.gameState, 
                currentRound: room.gameState.currentRound + 1,
                usedQuestions: newUsed
            }
        };
        store.updateRoom(updatedRoom);
    }

    handlePictionaryWin(winnerId: string) {
        const store = useGameStore.getState();
        const room = store.room;
        if (!room) return;

        const drawerId = store.pictionaryState ? store.pictionaryState.drawerId : null;

        const updatedPlayers = room.players.map((p: any) => {
            if (p.id === winnerId) return { ...p, score: (p.score || 0) + 2 };
            if (p.id === drawerId) return { ...p, score: (p.score || 0) + 1 };
            return p;
        });

        const updatedRoom = {
            ...room,
            players: updatedPlayers,
            gameState: { ...room.gameState, nextDrawerId: winnerId }
        };

        store.updateRoom(updatedRoom);

        store.setResults({
            type: 'pictionary',
            winnerId: winnerId,
            word: store.pictionaryState ? store.pictionaryState.wordToGuess : '???',
            drawerId: drawerId
        });
    }

    // ==========================================
    //           MEME MASTER
    // ==========================================
    startMemeVoting() {
        useGameStore.getState().setPhraseurState({ phase: 'selecting', answers: [] });
    }

    handleMemeWinner(winnerId: string) {
        const store = useGameStore.getState();
        const room = store.room;
        if (!room) return;

        const updatedPlayers = room.players.map((p: any) => {
            if (p.id === winnerId) return { ...p, score: (p.score || 0) + 1 };
            return p;
        });

        store.updateRoom({ ...room, players: updatedPlayers });
        store.setResults({ type: 'meme_master', winnerId: winnerId, success: true });
    }

    // ==========================================
    //           CRYPTÉ
    // ==========================================
    startCrypteRound(room: any) {
        const store = useGameStore.getState();
        store.setResults(null);

        const category = room.gameConfig?.category || 'easy';
        const list = this.getSafeList(CRYPTE_DATA, category, 'easy');

        const q = this.getUniqueRandom(list, room.gameState.usedQuestions || []);
        if(!q || !q.phrase) return;

        const nextRoundIndex = room.gameState.currentRound;
        const activePlayer = room.players[nextRoundIndex % room.players.length];

        const crypteState = {
            encryptedPhrase: q.phrase,
            correctAnswer: q.answer,
            phase: 'thinking',
            activePlayerId: activePlayer.id
        };

        const question = { id: Date.now(), type: 'crypte', text: "Déchiffrez !", activePlayerId: activePlayer.id };

        const updatedRoom = {
            ...room,
            gameState: { 
                ...room.gameState, 
                currentRound: room.gameState.currentRound + 1,
                usedQuestions: [...(room.gameState.usedQuestions || []), q.phrase]
            }
        };

        store.updateRoom(updatedRoom);
        store.setCrypteState(crypteState);
        store.setQuestion(question, updatedRoom.gameState.currentRound, updatedRoom.gameState.maxRounds);
    }

    revealCrypteAnswer() {
        const store = useGameStore.getState();
        const { crypteState } = store;
        if (crypteState) {
            store.setCrypteState({ ...crypteState, phase: 'voting' });
        }
    }

    handleCrypteVote(success: boolean) {
        const store = useGameStore.getState();
        const { room, crypteState } = store;
        if (!room || !crypteState) return;

        const activePlayerId = crypteState.activePlayerId;

        if (success) {
            const updatedPlayers = room.players.map((p: any) => {
                if (p.id === activePlayerId) return { ...p, score: (p.score || 0) + 1 };
                return p;
            });
            store.updateRoom({ ...room, players: updatedPlayers });
        }

        store.setResults({
            type: 'crypte',
            success: success,
            correctAnswer: crypteState.correctAnswer,
            winnerId: success ? activePlayerId : null
        });
    }

    // ==========================================
    //           LE PLUS PROCHE
    // ==========================================
    startClosestRound(room: any) {
        const store = useGameStore.getState();
        const category = room.gameConfig?.category || 'general';
        const list = this.getSafeList(CLOSEST_DATA, category, 'general');
        
        const q = this.getUniqueRandom(list, room.gameState.usedQuestions || []);

        const updatedRoom = {
            ...room,
            gameState: { 
                ...room.gameState, 
                closestState: { correctAnswer: q.answer || 0, guesses: {} }, 
                currentRound: room.gameState.currentRound + 1,
                usedQuestions: [...(room.gameState.usedQuestions || []), q.question]
            }
        };

        const question = {
            id: Date.now(),
            type: 'the_closest',
            text: q.question || "Erreur de question",
            ...q
        };

        store.updateRoom(updatedRoom);
        store.setQuestion(question, updatedRoom.gameState.currentRound, updatedRoom.gameState.maxRounds);
        store.setResults(null);
    }

    handleClosestGuess(guess: number) {
        // Logique UI gérée par le composant
    }

    // ==========================================
    //           CITE 3 TRUCS
    // ==========================================
    startCite3Round(room: any) {
        const store = useGameStore.getState();

        const category = room.gameConfig?.category || 'party';
        const list = this.getSafeList(CITE3_DATA, category, 'party');
        
        const questionText = this.getUniqueRandom(list, room.gameState.usedQuestions || []);
        const activePlayer = room.players[room.gameState.currentRound % room.players.length];

        const updatedRoom = {
            ...room,
            gameState: { 
                ...room.gameState, 
                currentRound: room.gameState.currentRound + 1,
                usedQuestions: [...(room.gameState.usedQuestions || []), questionText]
            }
        };

        store.updateRoom(updatedRoom);
        store.setCite3Status('preparing');
        store.setQuestion({ id: Date.now(), type: 'cite3', text: questionText, activePlayerId: activePlayer.id }, updatedRoom.gameState.currentRound, updatedRoom.gameState.maxRounds);
    }

    // --- UTILS ---
    handleInput(text: string) {
        // Hook générique si besoin
    }

    getRandom(list: any[]) {
        if (!list || !Array.isArray(list) || list.length === 0) return "???";
        return list[Math.floor(Math.random() * list.length)];
    }

    // ==========================================
    //    RETOUR SALON (CORRIGÉ & SÉCURISÉ)
    // ==========================================
    backToLobby() {
        this.stopTimer();

        const store = useGameStore.getState();
        const room = store.room;

        if (room) {
            // On conserve les joueurs actuels
            const currentPlayers = room.players || [];

            const updatedRoom = {
                ...room,
                players: currentPlayers,
                status: 'lobby',       
                gameType: null,        
                gameConfig: {},        
                gameState: {           
                    currentRound: 0,
                    maxRounds: 10,
                    votes: {},
                    usedQuestions: [],
                    crypteState: null,
                    tickTockState: null,
                    closestState: null,
                    pictionaryState: null,
                    cite3State: null,
                    phraseurPhase: null,
                    memeImage: null,
                    undercoverData: null,
                    nextDrawerId: null
                }
            };
            
            store.updateRoom(updatedRoom);
        }
    }
}

export const localGameHandler = new LocalGameHandler();