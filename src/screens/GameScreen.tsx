import React, { useState, useEffect, useRef, useMemo } from 'react';
import { 
    View, 
    Text, 
    StyleSheet, 
    TouchableOpacity, 
    Modal, 
    ActivityIndicator, 
    Alert, 
    StatusBar, 
    Platform,
    TextInput,
    FlatList,
    KeyboardAvoidingView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useGameStore } from '../store/gameStore';
import { useUserStore } from '../store/userStore';
import { socketService } from '../services/socketService';
import { localGameHandler } from '../managers/LocalGameHandler'; 
import { Colors } from '../constants/Colors'; 
import Avatar from '../components/Avatar';
import { Ionicons } from '@expo/vector-icons';
import { useThemeStore } from '../store/themeStore';

// Import du service de modération
import { moderationService } from '../services/moderationService';

// Import des vues de jeu
import MostLikelyView from './games/MostLikelyView';
import NeverHaveIEverView from './games/NeverHaveIEverView';
import UndercoverView from './games/UndercoverView';
import WouldRatherView from './games/WouldRatherView';
import RedFlagsView from './games/RedFlagsView';
import PhraseurView from './games/PhraseurView';
import PictionaryView from './games/PictionaryView';
import MemeMasterView from './games/MemeMasterView';
import Cite3View from './games/Cite3View';
import TicTacBoomView from './games/TicTacBoomView';
import TheClosestView from './games/TheClosestView';
import CrypteView from './games/CrypteView';

// Couleurs spécifiques (Néons)
const CHAT_COLOR = '#00F0FF'; 
const STOP_COLOR = '#FF453A'; 

// --- COMPOSANT MODAL MODÉRATION (CORRIGÉ : reçoit styles en prop) ---
const PlayerActionModal = ({ visible, targetPlayer, onClose, onReport, onBlock, theme, styles }: any) => {
    if (!visible || !targetPlayer) return null;
    
    return (
        <Modal transparent visible={visible} animationType="fade" onRequestClose={onClose}>
            <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={onClose}>
                <View style={[styles.modalContent, { backgroundColor: theme.card, borderColor: theme.border }]}>
                    <Text style={[styles.modalTitle, { color: theme.text }]}>Actions sur {targetPlayer.pseudo}</Text>
                    
                    <TouchableOpacity style={styles.modalOption} onPress={onReport}>
                        <Ionicons name="flag" size={20} color={theme.danger} />
                        <Text style={[styles.modalOptionText, { color: theme.danger }]}>Signaler ce joueur</Text>
                    </TouchableOpacity>

                    <TouchableOpacity style={styles.modalOption} onPress={onBlock}>
                        <Ionicons name="ban" size={20} color={theme.textSecondary} />
                        <Text style={[styles.modalOptionText, { color: theme.text }]}>Bloquer (Masquer)</Text>
                    </TouchableOpacity>

                    <TouchableOpacity style={[styles.modalOption, { borderBottomWidth: 0 }]} onPress={onClose}>
                        <Text style={[styles.modalOptionText, { color: theme.textSecondary }]}>Annuler</Text>
                    </TouchableOpacity>
                </View>
            </TouchableOpacity>
        </Modal>
    );
};

export default function GameScreen({ navigation }: any) {
    // 1. GESTION DU THÈME GLOBAL
    const isDark = useThemeStore((state) => state.isDarkMode);
    const theme = Colors[isDark ? 'dark' : 'light'];
    const styles = useMemo(() => createStyles(theme), [theme]);

    // 2. STORES (Avec isConnected pour la robustesse)
    // @ts-ignore : Assure-toi que isConnected est bien dans gameStore
    const { room, currentQuestion, isLocal, lobbyMessages, isConnected } = useGameStore();
    const { user } = useUserStore();
    
    const [hasVoted, setHasVoted] = useState(false);
    
    // États Chat & Modération
    const [chatVisible, setChatVisible] = useState(false);
    const [messageText, setMessageText] = useState("");
    const [targetPlayer, setTargetPlayer] = useState<any>(null); // Joueur ciblé pour signalement

    const safeUserId = user ? user.uid : ""; 
    const flatListRef = useRef<FlatList>(null);

    // --- NAVIGATION & ÉTATS ---
    useEffect(() => {
        // Si la room est null (ex: l'hôte a quitté), on rentre
        if (!room) {
            navigation.reset({
                index: 0,
                routes: [{ name: 'Home' }],
            });
            return;
        } 
        // Si on est renvoyé au lobby
        if (room.status === 'lobby') {
            navigation.navigate(isLocal ? 'LocalSetup' : 'Lobby');
        }
    }, [room?.status, room, isLocal, navigation]);

    useEffect(() => {
        setHasVoted(false);
    }, [currentQuestion]);

    useEffect(() => {
        if (chatVisible && flatListRef.current && lobbyMessages.length > 0) {
            setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 200);
        }
    }, [lobbyMessages, chatVisible]);

    // --- ACTIONS JEU ---
    const handleVote = (value: string) => {
        if (hasVoted || !room) return;
        if (isLocal) localGameHandler.handleVote(value);
        else socketService.vote(room.id, value);
        setHasVoted(true);
    };

    const handleClosestVote = (val: number) => {
        if (hasVoted || !room) return;
        if (isLocal) localGameHandler.handleClosestGuess(val);
        else socketService.sendClosestGuess(room.id, val);
        setHasVoted(true);
    };

    // --- ACTIONS MODÉRATION ---
    const handlePlayerPress = (pseudo: string) => {
        const player = room?.players.find((p: any) => p.pseudo === pseudo);
        // On ne peut pas se signaler soi-même
        if (player && player.id !== user?.uid) {
            setTargetPlayer(player);
        }
    };

    const handleReport = async () => {
        if (!targetPlayer || !user) return;
        
        const reportedName = targetPlayer.pseudo;
        const reportedId = targetPlayer.id;
        setTargetPlayer(null); // Ferme la modale immédiatement

        // Appel réel au service
        const success = await moderationService.reportUser(
            user.uid, 
            reportedId, 
            "Signalement en jeu/chat", 
            "Comportement offensant"
        );
        
        if (success) {
            Alert.alert("Signalement envoyé", `Nous allons examiner le cas de ${reportedName}. Merci de garder JUKO sûr !`);
        } else {
            Alert.alert("Erreur", "Impossible d'envoyer le signalement. Vérifiez votre connexion.");
        }
    };

    const handleBlock = async () => {
        if (!targetPlayer || !user) return;
        
        const blockedName = targetPlayer.pseudo;
        const blockedId = targetPlayer.id;
        setTargetPlayer(null);

        // Appel réel au service
        const success = await moderationService.blockUser(user.uid, blockedId);
        
        if (success) {
            Alert.alert("Joueur bloqué", `Vous ne verrez plus les messages de ${blockedName}.`);
        } else {
            Alert.alert("Erreur", "Impossible de bloquer cet utilisateur.");
        }
    };

    // --- ACTIONS SYSTÈME ---
    const handleStopPress = () => {
        if (isLocal) {
            localGameHandler.backToLobby();
            return;
        }
        Alert.alert(
            "Retourner au salon ?",
            "Cela arrêtera la partie pour tout le monde.",
            [
                { text: "Annuler", style: "cancel" },
                { 
                    text: "Confirmer", 
                    style: "destructive", 
                    onPress: () => {
                        if (room) socketService.backToLobby(room.id);
                    }
                }
            ]
        );
    };

    const handleSendChat = () => {
        if (!messageText.trim()) return;
        if (!room) return;
        socketService.sendChatMessage(room.id, messageText);
        setMessageText("");
    };

    // --- ROUTEUR VUES DE JEU ---
    const renderGameContent = () => {
        if (!room || room.status === 'lobby') return null;

        switch (room.gameType) {
            case 'most_likely': return <MostLikelyView room={room} hasVoted={hasVoted} onVote={handleVote} />;
            case 'never_have_i_ever': return <NeverHaveIEverView room={room} hasVoted={hasVoted} onVote={handleVote} user={{ uid: safeUserId }} />;
            case 'would_rather': return <WouldRatherView room={room} currentQuestion={currentQuestion} hasVoted={hasVoted} onVote={handleVote} />;
            case 'red_flags': return <RedFlagsView room={room} currentQuestion={currentQuestion} hasVoted={hasVoted} onVote={handleVote} />;
            case 'phraseur': return <PhraseurView room={room} currentQuestion={currentQuestion} hasVoted={hasVoted} onVote={handleVote} />;
            case 'meme_master': return <MemeMasterView room={room} currentQuestion={currentQuestion} hasVoted={hasVoted} onVote={handleVote} />;
            case 'pictionary': return <PictionaryView room={room} />;
            case 'cite3': return <Cite3View room={room} currentQuestion={currentQuestion} />;
            case 'tick_tock': return <TicTacBoomView room={room} />; 
            case 'the_closest': return <TheClosestView room={room} currentQuestion={currentQuestion} onSendGuess={handleClosestVote} hasVoted={hasVoted} />;
            case 'crypte': return <CrypteView room={room} />;
            case 'undercover': return <UndercoverView room={room} hasVoted={hasVoted} onVote={handleVote} />;
            default:
                return (
                    <View style={styles.center}>
                        <ActivityIndicator size="large" color={theme.text} />
                        <Text style={{color: theme.textSecondary, marginTop: 20}}>Chargement du jeu...</Text>
                    </View>
                );
        }
    };

    // --- MODALE CHAT ---
    const renderChatModal = () => (
        <Modal visible={chatVisible} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setChatVisible(false)}>
            <SafeAreaView style={styles.chatModalContainer}>
                <View style={styles.chatHeader}>
                    <Text style={styles.chatTitle}>SALON DE DISCUSSION</Text>
                    <TouchableOpacity onPress={() => setChatVisible(false)} style={styles.closeChatBtn}>
                        <Ionicons name="close" size={24} color="#FFF" />
                    </TouchableOpacity>
                </View>

                <FlatList
                    ref={flatListRef}
                    data={lobbyMessages}
                    keyExtractor={(_, i) => i.toString()}
                    style={styles.chatList}
                    contentContainerStyle={{ paddingBottom: 20, paddingTop: 10 }}
                    renderItem={({ item }) => {
                        const isMe = item.sender === user?.pseudo;
                        return (
                            <View style={[styles.messageRow, isMe ? styles.messageRowMe : styles.messageRowOther]}>
                                {/* Avatar cliquable pour signalement */}
                                {!isMe && (
                                    <TouchableOpacity onPress={() => handlePlayerPress(item.sender)}>
                                        <Avatar avatarId={item.avatar} size={36} />
                                    </TouchableOpacity>
                                )}
                                <View style={[styles.messageBubble, isMe ? styles.bubbleMe : styles.bubbleOther]}>
                                    {!isMe && (
                                        <TouchableOpacity onPress={() => handlePlayerPress(item.sender)}>
                                            <Text style={styles.senderName}>{item.sender}</Text>
                                        </TouchableOpacity>
                                    )}
                                    <Text style={[styles.messageText, isMe ? { color: '#000' } : { color: '#FFF' }]}>{item.text}</Text>
                                </View>
                            </View>
                        );
                    }}
                />

                <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} keyboardVerticalOffset={Platform.OS === 'ios' ? 60 : 0}>
                    <View style={styles.inputContainer}>
                        <TextInput
                            style={styles.inputField}
                            value={messageText}
                            onChangeText={setMessageText}
                            placeholder="Écris un message..."
                            placeholderTextColor="#666"
                            onSubmitEditing={handleSendChat}
                            returnKeyType="send"
                        />
                        <TouchableOpacity style={styles.sendButton} onPress={handleSendChat}>
                            <Ionicons name="arrow-up" size={20} color="#000" />
                        </TouchableOpacity>
                    </View>
                </KeyboardAvoidingView>
            </SafeAreaView>
        </Modal>
    );

    // Initialisation
    const isRealTimeGame = ['pictionary', 'tick_tock', 'crypte', 'cite3'].includes(room?.gameType || '');
    if (!currentQuestion && !isRealTimeGame && room?.gameType) {
        return <View style={styles.center}><ActivityIndicator size="large" color={theme.text} /></View>;
    }

    // @ts-ignore
    const canControl = isLocal || room?.players?.find(p => p.id === user?.uid)?.isHost;

    return (
        <View style={styles.container}>
            <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor={theme.background} />

            {/* --- BANDEAU CONNEXION PERDUE (Robustesse) --- */}
            {isConnected === false && !isLocal && (
                <View style={styles.offlineBanner}>
                    <ActivityIndicator size="small" color="#FFF" style={{ marginRight: 10 }} />
                    <Text style={styles.offlineText}>Connexion perdue... Reconnexion en cours</Text>
                </View>
            )}

            {/* --- HEADER BOUTONS --- */}
            {!isLocal && (
                <TouchableOpacity style={styles.chatBtnOutline} onPress={() => setChatVisible(true)} activeOpacity={0.7}>
                    <Ionicons name="chatbubble-ellipses-outline" size={16} color={CHAT_COLOR} />
                    <Text style={[styles.outlineBtnText, { color: CHAT_COLOR }]}>CHAT</Text>
                    {lobbyMessages.length > 0 && <View style={styles.notifDot} />}
                </TouchableOpacity>
            )}

            {canControl && (
                <TouchableOpacity style={styles.stopBtnOutline} onPress={handleStopPress} activeOpacity={0.7}>
                    <Ionicons name="stop-circle-outline" size={16} color={STOP_COLOR} />
                    <Text style={[styles.outlineBtnText, { color: STOP_COLOR }]}>ARRÊTER</Text>
                </TouchableOpacity>
            )}

            {/* --- CONTENU DU JEU --- */}
            <View style={styles.gameContent}>
                {renderGameContent()}
            </View>

            {/* --- MODALES --- */}
            {renderChatModal()}
            
            <PlayerActionModal 
                visible={!!targetPlayer}
                targetPlayer={targetPlayer}
                onClose={() => setTargetPlayer(null)}
                onReport={handleReport}
                onBlock={handleBlock}
                theme={theme}
                styles={styles} // <-- CORRECTION : ON PASSE BIEN LES STYLES ICI
            />
        </View>
    );
}

// ------------------------------------------
// STYLES
// ------------------------------------------
const createStyles = (theme: any) => StyleSheet.create({
    container: { flex: 1, backgroundColor: theme.background },
    gameContent: { flex: 1 },
    center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    
    // --- BANDEAU HORS LIGNE ---
    offlineBanner: {
        position: 'absolute',
        top: Platform.OS === 'ios' ? 50 : 30, // Sous la status bar
        left: 0, right: 0,
        backgroundColor: '#FF453A', // Rouge Apple
        paddingVertical: 8,
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 999, // Très haut
    },
    offlineText: { color: '#FFF', fontWeight: 'bold', fontSize: 13 },

    // --- BOUTONS FLOTTANTS ---
    chatBtnOutline: {
        position: 'absolute', top: Platform.OS === 'ios' ? 60 : 45, left: 20, zIndex: 200,
        flexDirection: 'row', alignItems: 'center', paddingVertical: 6, paddingHorizontal: 12, 
        borderRadius: 20, borderWidth: 1.5, borderColor: CHAT_COLOR, backgroundColor: 'transparent'
    },
    stopBtnOutline: { 
        position: 'absolute', top: Platform.OS === 'ios' ? 60 : 45, right: 20, zIndex: 200,
        flexDirection: 'row', alignItems: 'center', paddingVertical: 6, paddingHorizontal: 12, 
        borderRadius: 20, borderWidth: 1.5, borderColor: STOP_COLOR, backgroundColor: 'transparent'
    },
    outlineBtnText: { fontSize: 11, fontWeight: '900', marginLeft: 6, letterSpacing: 0.5 },
    notifDot: { position: 'absolute', top: -2, right: -2, width: 10, height: 10, borderRadius: 5, backgroundColor: STOP_COLOR, borderWidth: 1, borderColor: '#000' },

    // --- CHAT STYLES ---
    chatModalContainer: { flex: 1, backgroundColor: '#101014' },
    chatHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 15, borderBottomWidth: 1, borderBottomColor: '#222', backgroundColor: '#15151A' },
    chatTitle: { color: '#FFF', fontWeight: '900', fontSize: 16, letterSpacing: 1 },
    closeChatBtn: { padding: 5, backgroundColor: '#25252A', borderRadius: 20 },
    chatList: { flex: 1, paddingHorizontal: 15 },
    messageRow: { flexDirection: 'row', marginBottom: 15, alignItems: 'flex-end' },
    messageRowMe: { justifyContent: 'flex-end' },
    messageRowOther: { justifyContent: 'flex-start' },
    messageBubble: { maxWidth: '80%', padding: 12, borderRadius: 18, shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4 },
    bubbleMe: { backgroundColor: CHAT_COLOR, borderBottomRightRadius: 2 },
    bubbleOther: { backgroundColor: '#25252A', borderBottomLeftRadius: 2, marginLeft: 8 },
    senderName: { color: '#AAA', fontSize: 10, fontWeight: 'bold', marginBottom: 4 },
    messageText: { fontSize: 15, lineHeight: 20 },
    inputContainer: { flexDirection: 'row', alignItems: 'center', padding: 15, paddingBottom: Platform.OS === 'ios' ? 10 : 15, borderTopWidth: 1, borderTopColor: '#222', backgroundColor: '#15151A' },
    inputField: { flex: 1, backgroundColor: '#25252A', color: '#FFF', borderRadius: 25, paddingHorizontal: 20, height: 50, fontSize: 15, marginRight: 10 },
    sendButton: { width: 50, height: 50, borderRadius: 25, backgroundColor: CHAT_COLOR, justifyContent: 'center', alignItems: 'center', shadowColor: CHAT_COLOR, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8 },

    // --- MODAL ACTION JOUEUR (STYLES) ---
    modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', alignItems: 'center', padding: 20 },
    modalContent: { width: '80%', borderRadius: 20, padding: 20, borderWidth: 1 },
    modalTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 20, textAlign: 'center' },
    modalOption: { flexDirection: 'row', alignItems: 'center', paddingVertical: 15, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.1)', gap: 15 },
    modalOptionText: { fontSize: 16, fontWeight: '600' }
});