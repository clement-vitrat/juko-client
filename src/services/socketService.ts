import { io, Socket } from "socket.io-client";
import { useGameStore } from '../store/gameStore';
import { useUserStore } from "../store/userStore";
import { Alert } from 'react-native';

/** * WebSocket server connection URL.
 * Render peut mettre du temps à répondre au démarrage (Cold Start).
*/
const SOCKET_URL = 'https://juko-server.onrender.com'; 

class SocketService {
    public socket: Socket | null = null;

    connect() {
        if (this.socket?.connected) return;

        console.log("Attempting to connect to socket...", SOCKET_URL);

        // CONFIGURATION OPTIMISÉE POUR ÉVITER LE TIMEOUT
        this.socket = io(SOCKET_URL, {
            transports: ['websocket'], // Force le WebSocket immédiatement
            upgrade: false,            // Désactive le passage polling -> websocket (source de bugs)
            reconnection: true,
            reconnectionAttempts: 10,
            reconnectionDelay: 2000,
            reconnectionDelayMax: 5000,
            timeout: 60000,            // Augmente le timeout à 60s (crucial pour Render.com)
            autoConnect: true,
        });

        // ==========================================
        //          CONNEXION & ROBUSTESSE
        // ==========================================

        this.socket.on('connect', () => {
            console.log("Connected to Socket server! ID:", this.socket?.id);
            useGameStore.getState().setConnected(true);
        });

        this.socket.on('disconnect', (reason) => {
            console.log("Déconnecté :", reason);
            useGameStore.getState().setConnected(false);
            
            if (reason === "io server disconnect") {
                this.socket?.connect();
            }
        });

        this.socket.on('connect_error', (err) => {
            console.error("Socket connection error:", err.message);
            useGameStore.getState().setConnected(false);
        });

        this.socket.on('room_closed', () => {
            const store = useGameStore.getState();
            store.resetGame(); 
            Alert.alert(
                "Partie terminée",
                "L'hôte a quitté la partie ou a perdu sa connexion.",
                [{ text: "Retour Accueil" }]
            );
        });

        // ==========================================
        //          ROOM MANAGEMENT
        // ==========================================

        this.socket.on('room_updated', (roomData: any) => {
            const currentStore = useGameStore.getState();
            if (currentStore.room?.status === 'finished' && roomData.status === 'lobby') {
                currentStore.returnToLobby();
            }
            currentStore.updateRoom(roomData);
        });

        this.socket.on('chat_message', (data: any) => {
            useGameStore.getState().addLobbyMessage(data);
        });

        this.socket.on('player_kicked', () => {
            useGameStore.getState().resetGame();
            Alert.alert("Oups", "Vous avez été exclu de la partie.");
        });

        // ==========================================
        //          GAMEPLAY MANAGEMENT
        // ==========================================

        this.socket.on('your_secret', (data: any) => {
            useGameStore.getState().setSecret(data);
        });

        this.socket.on('pictionary_round_start', (data: any) => {
            const { user } = useUserStore.getState();
            useGameStore.getState().setPictionaryRole(data.drawerId, data.word, user?.uid || "");
        });

        this.socket.on('phraseur_phase_selecting', (data: any) => {
            useGameStore.getState().setPhraseurState({
                phase: 'selecting',
                answers: data.answers
            });
        });

        this.socket.on('cite3_status_update', (data: any) => {
            useGameStore.getState().setCite3Status(data.status);
        });

        this.socket.on('tick_tock_update', (data: any) => {
            useGameStore.getState().setTickTockState(data);
        });

        this.socket.on('crypte_update', (data: any) => {
            useGameStore.getState().setCrypteState(data);
        });

        this.socket.on('pictionary_wrong_guess', (data: any) => {
            useGameStore.getState().addPictionaryMessage(data);
        });

        this.socket.on('new_round', (data: any) => {
            useGameStore.getState().setQuestion(data.question, data.round, data.total);
        });

        this.socket.on('round_results', (data: any) => {
            useGameStore.getState().setResults(data);
        });

        this.socket.on('game_over', (data: any) => {
            const currentRoom = useGameStore.getState().room;
            if (currentRoom) {
                useGameStore.getState().updateRoom({ ...currentRoom, status: 'finished' });
            }
        });
    }

    // ==========================================
    //          EMISSIONS (CLIENT -> SERVER)
    // ==========================================

    createRoom(userData: any): Promise<any> {
        return new Promise((resolve, reject) => {
            // 1. Si le socket n'existe même pas ou est déconnecté, on tente une reconnexion flash
            if (!this.socket || !this.socket.connected) {
                this.socket?.connect();
                
                // On attend un tout petit peu que la connexion s'établisse (max 3s)
                let attempts = 0;
                const checkInterval = setInterval(() => {
                    attempts++;
                    if (this.socket?.connected) {
                        clearInterval(checkInterval);
                        this.sendCreateRoom(userData, resolve);
                    }
                    if (attempts > 30) { // Après 3 secondes (30 * 100ms)
                        clearInterval(checkInterval);
                        reject("Le serveur met trop de temps à répondre. Vérifie ta connexion.");
                    }
                }, 100);
                return;
            }

            // 2. Si on est déjà connecté, on envoie normalement
            this.sendCreateRoom(userData, resolve);
        });
    }

    // Petite fonction helper pour éviter de répéter le code
    private sendCreateRoom(userData: any, resolve: Function) {
        this.socket?.emit('create_room', userData, (response: any) => {
            resolve(response);
        });
    }

    joinRoom(roomId: string, userData: any): Promise<any> {
        return new Promise((resolve, reject) => {
            if (!this.socket?.connected) return reject("Connexion perdue...");
            this.socket.emit('join_room', { roomId, userData }, (response: any) => resolve(response));
        });
    }

    leaveRoom(roomId: string) {
        if (!this.socket) return;
        this.socket.emit('leave_room', { roomId });
        useGameStore.getState().leaveRoom();
    }

    kickPlayer(roomId: string, targetId: string) {
        this.socket?.emit('kick_player', { roomId, targetId });
    }

    sendChatMessage(roomId: string, message: string) {
        this.socket?.emit('send_chat_message', { roomId, message });
    }

    startGame(data: any) {
        this.socket?.emit('start_game', data);
    }

    forceEndGame(roomId: string) {
        this.socket?.emit('force_end_game', { roomId });
    }

    backToLobby(roomId: string) {
        this.socket?.emit('back_to_lobby', { roomId });
    }

    nextQuestion(roomId: string) {
        this.socket?.emit('next_question', { roomId });
    }

    vote(roomId: string, value: string) {
        this.socket?.emit('vote', { roomId, value });
    }

    submitAnswer(roomId: string, text: string) {
        this.socket?.emit('submit_answer', { roomId, text });
    }

    sendDrawAction(roomId: string, action: any) {
        this.socket?.emit('draw_action', { roomId, ...action });
    }

    sendManualClear(roomId: string) {
        this.socket?.emit('manual_clear_canvas', { roomId });
    }

    sendManualWin(roomId: string, winnerId: string) {
        this.socket?.emit('pictionary_manual_win', { roomId, winnerId });
    }

    sendGuess(roomId: string, text: string) {
        this.socket?.emit('guess_word', { roomId, text });
    }

    // --- CITE 3 ---
    startCite3Timer(roomId: string) {
        this.socket?.emit('cite3_start_timer', { roomId });
    }

    /**
     * Notifie le serveur que le temps est écoulé pour le joueur actif.
     */
    cite3TimeUp(roomId: string) {
        this.socket?.emit('cite3_time_up', { roomId });
    }

    /**
     * Stoppe prématurément le chrono (via le bouton "Buzz" par exemple).
     */
    stopCite3Timer(roomId: string) {
        this.socket?.emit('cite3_stop_timer', { roomId });
    }

    voteCite3(roomId: string, vote: 'VALID' | 'FAIL') {
        this.socket?.emit('cite3_vote', { roomId, vote });
    }

    // --- AUTRES JEUX ---
    submitTickTockWord(roomId: string, word: string) {
        this.socket?.emit('tick_tock_word', { roomId, word });
    }

    sendClosestGuess(roomId: string, guess: number) {
        this.socket?.emit('closest_guess', { roomId, guess });
    }

    revealCrypteAnswer(roomId: string) {
        this.socket?.emit('crypte_reveal', { roomId });
    }

    voteCrypte(roomId: string, success: boolean) {
        this.socket?.emit('crypte_vote', { roomId, success });
    }
}

export const socketService = new SocketService();