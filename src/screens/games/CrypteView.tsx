import React, { useState, useEffect, useRef, useMemo } from 'react';
import { 
    View, 
    Text, 
    StyleSheet, 
    TouchableOpacity, 
    Animated, 
    Dimensions, 
    Platform,
    StatusBar, 
    ActivityIndicator,
    useColorScheme,
    ScrollView
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useGameStore } from '../../store/gameStore';
import { useUserStore } from '../../store/userStore';
import { socketService } from '../../services/socketService';
import { localGameHandler } from '../../managers/LocalGameHandler';
import { Ionicons } from '@expo/vector-icons';
import Avatar from '../../components/Avatar';
import { Colors } from '../../constants/Colors';
import { useThemeStore } from '../../store/themeStore';

const { width } = Dimensions.get('window');

const GAME_COLOR = '#00CED1'; 

export default function CrypteView({ room }: any) {
    // 1. THÈME
    const isDark = useThemeStore((state) => state.isDarkMode);
    const theme = Colors[isDark ? 'dark' : 'light'];
    const styles = useMemo(() => createStyles(theme), [theme]);

    // 2. STORE
    const { crypteState, isLocal, roundResults, isHost } = useGameStore();
    const { user } = useUserStore();
    
    // États locaux
    const [isAnswerRevealed, setIsAnswerRevealed] = useState(false);
    const [isSpoilerRevealed, setIsSpoilerRevealed] = useState(false);

    // Animations
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const scaleAnim = useRef(new Animated.Value(0.95)).current;

    useEffect(() => {
        setIsAnswerRevealed(false);
        setIsSpoilerRevealed(false);
        Animated.parallel([
            Animated.timing(fadeAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
            Animated.spring(scaleAnim, { toValue: 1, friction: 8, useNativeDriver: true })
        ]).start();
    }, [crypteState?.encryptedPhrase, roundResults]);

    if (!crypteState) return null;

    const activePlayerId = crypteState.activePlayerId;
    const activePlayer = room.players.find((p: any) => p.id === activePlayerId);
    const isActivePlayer = isLocal ? false : (user?.uid === activePlayerId);

    // --- ACTIONS ---
    const handleGoToVerdict = () => socketService.revealCrypteAnswer(room.id);
    const handleVote = (success: boolean) => socketService.voteCrypte(room.id, success);
    const handleNextOnline = () => socketService.nextQuestion(room.id);
    const handleBackToLobby = () => isLocal ? localGameHandler.backToLobby() : socketService.backToLobby(room.id);

    // ==========================================
    // 🟢 RENDU MODE LOCAL (Format Juste Pif)
    // ==========================================
    const renderLocalMode = () => (
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
            <Animated.View style={[styles.mainContent, { opacity: fadeAnim, transform: [{ scale: scaleAnim }] }]}>
                
                {/* HEADER BADGE */}
                <View style={styles.headerBadge}>
                    <View style={styles.badgeContainer}>
                        <Ionicons name="mic" size={16} color={theme.background} />
                        <Text style={styles.badgeText}>CHARABIA</Text>
                    </View>
                </View>

                {/* CARTE QUESTION */}
                <View style={styles.questionCard}>
                    <Text style={styles.instruction}>
                        {activePlayer?.pseudo?.toUpperCase() || "JOUEUR"} DOIT LIRE :
                    </Text>
                    <Text style={styles.encryptedText}>{crypteState.encryptedPhrase}</Text>
                </View>

                {/* AVATAR DU JOUEUR */}
                <View style={styles.playerZoneLocal}>
                    <Avatar avatarId={activePlayer?.avatar} size={80} />
                    <Text style={styles.playerNameLocal}>{activePlayer?.pseudo}</Text>
                </View>

                {/* RÉPONSE MASQUÉE */}
                <TouchableOpacity 
                    style={[styles.answerRevealCard, isAnswerRevealed && styles.answerRevealCardOpen]}
                    onPress={() => setIsAnswerRevealed(!isAnswerRevealed)}
                    activeOpacity={0.9}
                >
                    {isAnswerRevealed ? (
                        <View style={{alignItems: 'center'}}>
                            <Text style={styles.revealLabel}>LA RÉPONSE ÉTAIT :</Text>
                            <Text style={styles.revealValue}>{crypteState.correctAnswer}</Text>
                            <Text style={styles.tapToHide}>(Touche pour masquer)</Text>
                        </View>
                    ) : (
                        <View style={{alignItems: 'center'}}>
                            <Ionicons name="eye-off" size={32} color={theme.textSecondary} />
                            <Text style={styles.tapToReveal}>Touche pour voir la réponse</Text>
                        </View>
                    )}
                </TouchableOpacity>

                {/* ACTIONS */}
                <View style={styles.actionButtonsContainer}>
                    <TouchableOpacity style={styles.btnPrimary} onPress={() => localGameHandler.dispatchRound('crypte')}>
                        <Text style={styles.btnPrimaryText}>MOT SUIVANT</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.btnSecondary} onPress={handleBackToLobby}>
                        <Text style={styles.btnSecondaryText}>SALON</Text>
                    </TouchableOpacity>
                </View>
            </Animated.View>
        </ScrollView>
    );

    // ==========================================
    // 🔵 RENDU MODE SALLE (Inchangé)
    // ==========================================
    const renderThinkingPhase = () => (
        <View style={styles.mainContent}>
            <View style={styles.cardOnline}>
                <Text style={styles.cardLabel}>{isActivePlayer ? "LIS ÇA :" : `${activePlayer?.pseudo} LIT :`}</Text>
                <Text style={styles.encryptedPhrase}>{crypteState.encryptedPhrase}</Text>
            </View>
            {!isActivePlayer && (
                <TouchableOpacity 
                    style={[styles.spoilerCard, isSpoilerRevealed && styles.spoilerCardRevealed]} 
                    onPress={() => setIsSpoilerRevealed(!isSpoilerRevealed)}
                >
                    <Text style={styles.tapToReveal}>{isSpoilerRevealed ? crypteState.correctAnswer : "Voir la réponse"}</Text>
                </TouchableOpacity>
            )}
            {isHost && <TouchableOpacity style={styles.btnPrimary} onPress={handleGoToVerdict}><Text style={styles.btnPrimaryText}>VERDICT</Text></TouchableOpacity>}
        </View>
    );

    return (
        <View style={styles.root}>
            <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} translucent backgroundColor="transparent" />
            
            {/* ARRIÈRE-PLAN DÉCORATIF (PRÉSENT DANS TOUS LES MODES) */}
            <View style={StyleSheet.absoluteFill} pointerEvents="none">
                <View style={styles.bgCircleTop} />
                <View style={styles.bgCircleBottom} />
            </View>

            <SafeAreaView style={styles.safeArea}>
                {isLocal ? renderLocalMode() : (
                    roundResults ? (
                        <View style={styles.mainContent}>
                            <Text style={styles.playerNameLocal}>{roundResults.success ? "GAGNÉ !" : "PERDU !"}</Text>
                            {isHost && <TouchableOpacity style={styles.btnPrimary} onPress={handleNextOnline}><Text style={styles.btnPrimaryText}>CONTINUER</Text></TouchableOpacity>}
                        </View>
                    ) : (
                        crypteState.phase === 'thinking' ? renderThinkingPhase() : <View><Text>Verdict en cours...</Text></View>
                    )
                )}
            </SafeAreaView>
        </View>
    );
}

const createStyles = (theme: any) => StyleSheet.create({
    root: { flex: 1, backgroundColor: theme.background },
    safeArea: { flex: 1 },
    scrollContent: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20, paddingBottom: 40 },
    mainContent: { width: '100%', alignItems: 'center' },

    // DÉCORATION ARRIÈRE-PLAN
    bgCircleTop: { position: 'absolute', top: -100, left: -50, width: 350, height: 350, borderRadius: 175, backgroundColor: GAME_COLOR, opacity: 0.07 },
    bgCircleBottom: { position: 'absolute', bottom: -80, right: -50, width: 300, height: 300, borderRadius: 150, backgroundColor: theme.primary, opacity: 0.05 },

    headerBadge: { marginBottom: 25, marginTop: 20 },
    badgeContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: GAME_COLOR, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
    badgeText: { color: theme.background, fontWeight: 'bold', fontSize: 12, marginLeft: 6, letterSpacing: 1 },

    questionCard: { backgroundColor: theme.card, width: '100%', padding: 35, borderRadius: 24, alignItems: 'center', marginBottom: 25, borderWidth: 1, borderColor: theme.border, elevation: 8, shadowColor: "#000", shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.2, shadowRadius: 15 },
    instruction: { color: theme.textSecondary, fontSize: 12, fontWeight: '700', marginBottom: 15, letterSpacing: 1 },
    encryptedText: { color: theme.text, fontSize: 30, fontWeight: '900', textAlign: 'center', lineHeight: 38 },

    playerZoneLocal: { alignItems: 'center', marginBottom: 25 },
    playerNameLocal: { color: theme.text, fontSize: 18, fontWeight: '800', marginTop: 10 },

    answerRevealCard: { width: '100%', backgroundColor: theme.card, padding: 25, borderRadius: 20, alignItems: 'center', justifyContent: 'center', marginBottom: 30, borderWidth: 1, borderColor: theme.border, minHeight: 110 },
    answerRevealCardOpen: { backgroundColor: 'rgba(0, 206, 209, 0.05)', borderColor: GAME_COLOR },
    tapToReveal: { color: theme.textSecondary, marginTop: 10, fontSize: 12, fontWeight: '600' },
    tapToHide: { color: theme.textSecondary, marginTop: 10, fontSize: 10, fontStyle: 'italic' },
    revealLabel: { color: GAME_COLOR, fontSize: 11, fontWeight: '900', letterSpacing: 1, marginBottom: 5 },
    revealValue: { color: theme.text, fontSize: 26, fontWeight: '900', textAlign: 'center' },

    actionButtonsContainer: { width: '100%', flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
    btnPrimary: { backgroundColor: GAME_COLOR, flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 18, borderRadius: 25, shadowColor: GAME_COLOR, shadowOffset: {width:0, height:4}, shadowOpacity: 0.3, shadowRadius: 8, elevation: 6 },
    btnPrimaryText: { color: theme.background, fontWeight: '900', fontSize: 14 },
    btnSecondary: { flex: 0.5, paddingVertical: 18, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: theme.border, borderRadius: 25 },
    btnSecondaryText: { color: theme.textSecondary, fontWeight: 'bold', fontSize: 14 },

    // ONLINE
    cardOnline: { backgroundColor: theme.card, padding: 20, borderRadius: 15, width: '100%', marginBottom: 20 },
    cardLabel: { color: theme.textSecondary, fontSize: 12, marginBottom: 10 },
    encryptedPhrase: { color: theme.text, fontSize: 22, fontWeight: 'bold', textAlign: 'center' },
    spoilerCard: { padding: 15, backgroundColor: theme.card, borderRadius: 10, width: '100%', alignItems: 'center', borderStyle: 'dashed', borderWidth: 1, borderColor: theme.border },
    spoilerCardRevealed: { borderStyle: 'solid', borderColor: GAME_COLOR }
});