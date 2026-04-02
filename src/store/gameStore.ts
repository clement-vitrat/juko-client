import { create } from 'zustand';

// Définition des types pour plus de clarté
interface Player {
    id: string;
    pseudo: string;
    avatar: string;
    isHost: boolean;
    score: number;
}

interface Room {
    id: string;
    players: Player[];
    status: 'lobby' | 'playing' | 'finished';
    gameType: 'most_likely' | 'would_rather' | 'never_have_i_ever' | 'undercover' | 'red_flags' | 'phraseur' | 'pictionary' | 'meme_master' | 'cite3' | 'tick_tock' | 'the_closest' | 'crypte' | null;
    gameConfig: any;
    gameState?: any;
}

interface GameState {
    // --- ÉTATS GLOBAUX ---
    room: Room | null;
    isHost: boolean;
    isLocal: boolean;
    isConnected: boolean; // Ajouté pour la robustesse réseau
    
    currentQuestion: any | null;
    roundResults: any | null;
    roundInfo: { current: number, total: number };
    lobbyMessages: any[];

    // --- ÉTATS JEUX SPÉCIFIQUES ---
    tickTockState: any | null;
    crypteState: any | null;
    closestState: any | null;
    pictionaryState: any | null;
    phraseurState: { phase: 'writing' | 'selecting', answers: any[] };
    cite3Status: 'preparing' | 'running' | 'voting' | 'finished' | null;
    mySecret: any | null;           // Pour Undercover

    // --- ACTIONS GLOBALES ---
    setRoom: (room: any, isHost?: boolean) => void;
    updateRoom: (room: any) => void;
    setLocalMode: (isLocal: boolean) => void;
    setConnected: (status: boolean) => void; // Nouvelle action
    
    setQuestion: (question: any, current: number, total: number) => void;
    setResults: (results: any) => void;
    
    // --- ACTIONS DE NAVIGATION & GESTION SALLE (CORRECTIONS) ---
    leaveRoom: () => void;       // Quitter complètement
    returnToLobby: () => void;   // Revenir au salon (fin de partie)
    
    // --- ACTIONS SPÉCIFIQUES ---
    setTickTockState: (state: any) => void;
    setCrypteState: (state: any) => void;
    setClosestState: (state: any) => void;
    
    setPictionaryRole: (drawerId: string, word: string, myId: string) => void;
    
    setPhraseurState: (state: any) => void;
    setCite3Status: (status: any) => void;
    setSecret: (secret: any) => void;

    // --- MESSAGERIE ---
    addLobbyMessage: (msg: any) => void;
    addPictionaryMessage: (msg: any) => void; // Nouvelle action pour Pictionary

    // --- RESET ---
    resetGame: () => void;
    resetGameForNewStart: () => void;
}

export const useGameStore = create<GameState>((set) => ({
    // Initialisation des états
    room: null,
    isHost: false,
    isLocal: false,
    isConnected: true, // Par défaut on est connecté
    currentQuestion: null,
    roundResults: null,
    roundInfo: { current: 0, total: 0 },
    lobbyMessages: [],

    tickTockState: null,
    crypteState: null,
    closestState: null,
    pictionaryState: null,
    phraseurState: { phase: 'writing', answers: [] },
    cite3Status: 'preparing',
    mySecret: null,

    // --- IMPLÉMENTATION DES ACTIONS ---

    setRoom: (room, isHost = false) => set({ room, isHost }),
    
    updateRoom: (roomData) => set((state) => ({
        room: state.room ? { ...state.room, ...roomData } : roomData
    })),
    
    setLocalMode: (isLocal) => set({ isLocal }),

    setConnected: (status) => set({ isConnected: status }),

    setQuestion: (question, current, total) => set((state) => ({
        currentQuestion: question,
        roundResults: null, // On efface les résultats précédents
        roundInfo: { current, total },
        room: state.room ? {
            ...state.room,
            gameState: {
                ...state.room.gameState,
                currentRound: current,
                maxRounds: total
            }
        } : null
    })),

    setResults: (results) => set({ roundResults: results }),

    // --- NAVIGATION & GESTION (CORRECTIONS) ---

    // Quitter la salle complètement (déconnexion ou retour accueil)
    leaveRoom: () => set({
        room: null,
        isHost: false,
        isLocal: false,
        currentQuestion: null,
        roundResults: null,
        lobbyMessages: [],
        // Reset des états spécifiques
        tickTockState: null,
        crypteState: null,
        closestState: null,
        pictionaryState: null,
        phraseurState: { phase: 'writing', answers: [] },
        cite3Status: null,
        mySecret: null
    }),

    // Revenir au salon (fin de partie, on garde les joueurs)
    returnToLobby: () => set((state) => ({
        room: state.room ? { ...state.room, status: 'lobby', gameType: null } : null,
        currentQuestion: null,
        roundResults: null,
        roundInfo: { current: 0, total: 0 },
        // On nettoie les états de jeu mais on garde la room
        tickTockState: null,
        crypteState: null,
        closestState: null,
        pictionaryState: null,
        phraseurState: { phase: 'writing', answers: [] },
        cite3Status: 'preparing',
        mySecret: null
    })),

    // --- JEUX SPÉCIFIQUES ---

    setTickTockState: (state) => set({ tickTockState: state }),

    setCrypteState: (state) => set({ crypteState: state }),

    setClosestState: (state) => set({ closestState: state }),

    setPictionaryRole: (drawerId, word, myId) => set({
        pictionaryState: {
            drawerId,
            wordToGuess: word,
            isDrawer: drawerId === myId,
            lines: []
        }
    }),

    setPhraseurState: (newState) => set((prev) => ({
        phraseurState: { ...prev.phraseurState, ...newState }
    })),

    setCite3Status: (status) => set({ cite3Status: status }),

    setSecret: (secret) => set({ mySecret: secret }),

    // --- MESSAGERIE ---

    addLobbyMessage: (msg) => set((state) => ({ 
        lobbyMessages: [...state.lobbyMessages, msg] 
    })),

    // Messages système spécifiques (Pictionary, etc.)
    addPictionaryMessage: (msg) => set((state) => ({
        lobbyMessages: [...state.lobbyMessages, { ...msg, type: 'system', timestamp: Date.now() }]
    })),

    // --- RESET ---

    resetGame: () => set({
        room: null,
        isHost: false,
        isLocal: false,
        currentQuestion: null,
        roundResults: null,
        tickTockState: null,
        crypteState: null,
        closestState: null,
        pictionaryState: null,
        phraseurState: { phase: 'writing', answers: [] },
        cite3Status: 'preparing',
        mySecret: null,
        lobbyMessages: []
    }),

    // Reset spécifique pour relancer une partie sans perdre la connexion socket/room
    resetGameForNewStart: () => set({
        currentQuestion: null,
        roundResults: null,
        roundInfo: { current: 0, total: 0 },
        tickTockState: null,
        crypteState: null,
        closestState: null,
        pictionaryState: null,
        phraseurState: { phase: 'writing', answers: [] },
        cite3Status: 'preparing',
        mySecret: null
    })
}));