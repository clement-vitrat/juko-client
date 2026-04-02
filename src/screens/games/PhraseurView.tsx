import React, { useState, useEffect, useRef, useMemo } from 'react';
import { 
    View, 
    Text, 
    StyleSheet, 
    TextInput, 
    TouchableOpacity, 
    ScrollView, 
    KeyboardAvoidingView, 
    Platform, 
    Dimensions, 
    Animated,
    StatusBar,
    ActivityIndicator,
    Keyboard
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useGameStore } from '../../store/gameStore';
import { useUserStore } from '../../store/userStore'; 
import { socketService } from '../../services/socketService';
import { localGameHandler } from '../../managers/LocalGameHandler';
import { Ionicons } from '@expo/vector-icons';
import Avatar from '../../components/Avatar';
import { Colors } from '../../constants/Colors';
import { useThemeStore } from '../../store/themeStore'; // <--- IMPORT DU STORE

const { width, height } = Dimensions.get('window');

export default function PhraseurView({ room, currentQuestion, hasVoted, onVote }: any) {
    // 1. GESTION DU THÈME GLOBAL
    const isDark = useThemeStore((state) => state.isDarkMode);
    const theme = Colors[isDark ? 'dark' : 'light'];
    
    // Génération des styles avec le thème actuel
    const styles = useMemo(() => createStyles(theme), [theme]);

    const { phraseurState, isLocal, roundResults, isHost } = useGameStore(); 
    const { user } = useUserStore();
    
    const [myAnswer, setMyAnswer] = useState('');
    const [submitted, setSubmitted] = useState(false);
    const [keyboardVisible, setKeyboardVisible] = useState(false);

    // Animations
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const scaleAnim = useRef(new Animated.Value(0.95)).current;
    const slideAnim = useRef(new Animated.Value(20)).current;

    // Sécurité affichage
    const questionText = currentQuestion?.text || "En attente de la phrase...";

    // --- RESET À CHAQUE NOUVELLE QUESTION ---
    useEffect(() => {
        setSubmitted(false);
        setMyAnswer("");
        
        // Relance l'animation d'entrée
        Animated.parallel([
            Animated.timing(fadeAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
            Animated.spring(scaleAnim, { toValue: 1, friction: 8, tension: 40, useNativeDriver: true }),
            Animated.timing(slideAnim, { toValue: 0, duration: 600, useNativeDriver: true })
        ]).start();
    }, [currentQuestion?.id]);

    // Gestion Clavier
    useEffect(() => {
        const showSub = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow', () => setKeyboardVisible(true));
        const hideSub = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide', () => setKeyboardVisible(false));
        return () => { showSub.remove(); hideSub.remove(); };
    }, []);

    // Animation de transition de phases
    useEffect(() => {
        Animated.parallel([
            Animated.timing(fadeAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
            Animated.spring(scaleAnim, { toValue: 1, friction: 8, tension: 40, useNativeDriver: true }),
            Animated.timing(slideAnim, { toValue: 0, duration: 600, useNativeDriver: true })
        ]).start();
    }, [phraseurState.phase, roundResults]);

    // --- ACTIONS ---

    const handleSubmit = () => {
        if (!myAnswer.trim()) return;
        
        if (isLocal) {
            localGameHandler.handleInput(myAnswer);
            setMyAnswer(""); // Reset pour le prochain joueur local
        } else {
            socketService.submitAnswer(room.id, myAnswer);
        }
        
        setSubmitted(true);
        Keyboard.dismiss();
    };

    const handleNext = () => {
        if (isLocal) localGameHandler.nextRound();
        else socketService.nextQuestion(room.id);
    };

    const handleBackToLobby = () => {
        if (isLocal) localGameHandler.backToLobby();
        else socketService.backToLobby(room.id);
    };

    // --- MODE LOCAL : SIMPLE LECTEUR ---
    const renderLocalMode = () => (
        <Animated.View style={[styles.mainContent, { opacity: fadeAnim, transform: [{ scale: scaleAnim }] }]}>
            
            <View style={styles.header}>
                <View style={styles.badgeContainer}>
                    <Ionicons name="create-outline" size={16} color={theme.background} />
                    <Text style={styles.badgeText}>LE POÈTE RATÉ</Text>
                </View>
            </View>

            {/* Carte Question */}
            <View style={styles.questionCard}>
                <Text style={styles.quoteMarkLeft}>“</Text>
                <Text style={styles.questionTextLocal}>{questionText}</Text>
                <Text style={styles.quoteMarkRight}>”</Text>
            </View>

            <Text style={styles.instruction}>Complétez la phrase à tour de rôle !</Text>

            {/* Navigation Local */}
            <View style={styles.actionButtonsContainer}>
                <TouchableOpacity style={styles.btnPrimary} onPress={handleNext} activeOpacity={0.8}>
                    <Text style={styles.btnPrimaryText}>SUIVANT</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.btnSecondary} onPress={handleBackToLobby}>
                    <Text style={styles.btnSecondaryText}>SALON</Text>
                </TouchableOpacity>
            </View>
        </Animated.View>
    );

    // --- ONLINE : PHASE 1 (ÉCRITURE) ---
    const renderWritingPhase = () => (
        <Animated.View style={[styles.mainContent, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
            
            <View style={styles.header}>
                <View style={styles.badgeContainer}>
                    <Ionicons name="pencil" size={16} color={theme.background} />
                    <Text style={styles.badgeText}>COMPLÈTE LA PHRASE</Text>
                </View>
            </View>

            {/* Phrase à trous */}
            <View style={styles.promptCard}>
                <Text style={styles.promptText}>{questionText}</Text>
            </View>

            {submitted ? (
                <View style={styles.waitingContainer}>
                    <View style={styles.checkCircle}>
                        <Ionicons name="checkmark" size={36} color={theme.background} />
                    </View>
                    <Text style={styles.waitingTitle}>Réponse envoyée !</Text>
                    <Text style={styles.waitingSub}>Les autres écrivent des dingueries...</Text>
                </View>
            ) : (
                <View style={styles.inputWrapper}>
                    <View style={styles.inputCard}>
                        <TextInput
                            style={styles.inputArea}
                            placeholder="Écris ta fin de phrase ici..."
                            placeholderTextColor={theme.textSecondary}
                            value={myAnswer}
                            onChangeText={setMyAnswer}
                            multiline
                            maxLength={140}
                            textAlignVertical="top"
                            keyboardAppearance={isDark ? "dark" : "light"}
                        />
                        <Text style={styles.charCount}>{myAnswer.length}/140</Text>
                    </View>

                    <TouchableOpacity 
                        style={[styles.submitBtnLarge, !myAnswer.trim() && { opacity: 0.5 }]} 
                        onPress={handleSubmit} 
                        activeOpacity={0.85}
                        disabled={!myAnswer.trim()}
                    >
                        <Text style={styles.submitBtnText}>VALIDER</Text>
                        <Ionicons name="send" size={18} color={theme.background} style={{ marginLeft: 10 }} />
                    </TouchableOpacity>
                </View>
            )}
        </Animated.View>
    );

    // --- ONLINE : PHASE 2 (VOTE) ---
    const renderVotingPhase = () => (
        <Animated.View style={[styles.mainContent, { opacity: fadeAnim, transform: [{ scale: scaleAnim }] }]}>
            
            <View style={styles.header}>
                <View style={[styles.badgeContainer, { backgroundColor: theme.phraseur }]}>
                    <Ionicons name="heart" size={16} color={theme.background} />
                    <Text style={styles.badgeText}>VOTEZ</Text>
                </View>
            </View>

            {/* Rappel Question (plus petit) */}
            <View style={styles.miniPromptCard}>
                <Text style={styles.miniPromptText} numberOfLines={2}>{questionText}</Text>
            </View>

            <Text style={styles.voteInstruction}>
                {hasVoted ? "Vote enregistré !" : "Quelle est la meilleure réponse ?"}
            </Text>

            <View style={styles.answersList}>
                {phraseurState.answers.map((item: any, index: number) => {
                    const isMyAnswer = item.playerId === user?.uid;
                    const isDisabled = hasVoted || isMyAnswer;

                    return (
                        <TouchableOpacity
                            key={index}
                            style={[
                                styles.voteCard,
                                isDisabled && styles.cardDisabled,
                                isMyAnswer && styles.myAnswerCard,
                                hasVoted && !isMyAnswer && { opacity: 0.5 }
                            ]}
                            disabled={isDisabled}
                            onPress={() => onVote(item.playerId)}
                            activeOpacity={0.9}
                        >
                            <Text style={[styles.voteText, isMyAnswer && { color: theme.textSecondary }]}>
                                {item.text}
                            </Text>
                            
                            {!hasVoted && !isMyAnswer && (
                                <View style={styles.voteSelectBtn}>
                                    <Text style={styles.voteBtnLabel}>VOTER</Text>
                                </View>
                            )}
                            
                            {isMyAnswer && <Text style={styles.myAnswerTag}>(C'est toi)</Text>}
                        </TouchableOpacity>
                    );
                })}
            </View>
        </Animated.View>
    );

    // --- ONLINE : PHASE 3 (RÉSULTATS) ---
    const renderResultPhase = () => {
        const winnerId = roundResults?.winnerId;
        const winner = room.players.find((p: any) => p.id === winnerId);
        const winningText = roundResults?.winningText || "???";
        const showControls = isLocal || isHost;

        return (
            <Animated.View style={[styles.mainContent, { opacity: fadeAnim, transform: [{ scale: scaleAnim }] }]}>
                
                {/* Carte Résultat */}
                <View style={styles.resultCardNatural}>
                    
                    <View style={[styles.statusIconFloat, { borderColor: theme.phraseur }]}>
                        <Ionicons name="trophy" size={32} color={theme.phraseur} />
                    </View>

                    <Text style={[styles.resultBigTitleNatural, { color: theme.phraseur }]}>
                        VAINQUEUR
                    </Text>

                    <View style={styles.resultAvatarWrapper}>
                        <Avatar avatarId={winner?.avatar} size={100} />
                    </View>
                    
                    <Text style={styles.resultPseudo}>{winner?.pseudo}</Text>

                    <View style={styles.scoreBadgeNatural}>
                        <Text style={styles.scoreBadgeText}>+1 Point</Text>
                    </View>

                    <View style={styles.divider} />

                    <View style={styles.winningQuoteBox}>
                        <Text style={styles.winningQuote}>
                            <Text style={{opacity: 0.6}}>{questionText}</Text>
                            {"\n\n"}
                            <Text style={{color: theme.phraseur, fontWeight: '900'}}>"{winningText}"</Text>
                        </Text>
                    </View>
                </View>

                {showControls ? (
                    <View style={styles.actionButtonsContainer}>
                        <TouchableOpacity style={styles.btnPrimary} onPress={handleNext} activeOpacity={0.8}>
                            <Text style={styles.btnPrimaryText}>REJOUER</Text>
                        </TouchableOpacity>

                        <TouchableOpacity style={styles.btnSecondary} onPress={handleBackToLobby}>
                            <Text style={styles.btnSecondaryText}>SALON</Text>
                        </TouchableOpacity>
                    </View>
                ) : (
                    <View style={styles.waitingNext}>
                        <ActivityIndicator size="small" color={theme.textSecondary} />
                        <Text style={styles.loadingText}>En attente de l'hôte...</Text>
                    </View>
                )}

            </Animated.View>
        );
    };

    return (
        <View style={styles.root}>
            <StatusBar 
                barStyle={isDark ? 'light-content' : 'dark-content'} 
                backgroundColor="transparent" 
                translucent 
            />
            
            {/* BACKGROUND DECORATION */}
            <View style={StyleSheet.absoluteFill}>
                <View style={styles.bgCircleTop} />
                <View style={styles.bgCircleBottom} />
                <View style={styles.bgCircleMid} />
            </View>

            <SafeAreaView style={styles.safeArea}>
                <KeyboardAvoidingView 
                    behavior={Platform.OS === "ios" ? "padding" : "height"} 
                    style={{ flex: 1 }}
                >
                    {/* Suppression du RoundBadge */}
                    
                    <ScrollView 
                        contentContainerStyle={[
                            styles.scrollContent, 
                            // AJUSTEMENT : On aligne en bas UNIQUEMENT si on est en phase de résultat
                            roundResults && { justifyContent: 'flex-end', paddingBottom: 60 }
                        ]} 
                        showsVerticalScrollIndicator={false}
                    >
                        {/* AIGUILLAGE PRINCIPAL */}
                        {isLocal 
                            ? renderLocalMode() 
                            : (roundResults 
                                ? renderResultPhase() 
                                // LOGIQUE D'AFFICHAGE CORRIGÉE : Si "envoyé" mais toujours en écriture -> Attente
                                : (phraseurState.phase === 'writing' 
                                    ? (submitted ? <View style={styles.waitingContainer}><View style={styles.checkCircle}><Ionicons name="checkmark" size={36} color={theme.background} /></View><Text style={styles.waitingTitle}>Réponse envoyée !</Text><Text style={styles.waitingSub}>Les autres écrivent...</Text></View> : renderWritingPhase()) 
                                    : renderVotingPhase())
                              )
                        }
                    </ScrollView>
                </KeyboardAvoidingView>
            </SafeAreaView>
        </View>
    );
}

// ------------------------------------------
// GÉNÉRATEUR DE STYLES DYNAMIQUES
// ------------------------------------------
const createStyles = (theme: any) => StyleSheet.create({
    // --- GLOBAL ---
    root: { flex: 1, backgroundColor: theme.background }, 
    safeArea: { flex: 1 },
    
    // Par défaut, centré verticalement (pour écriture/vote)
    // Le paddingBottom assure que le contenu ne soit pas coupé sur petits écrans
    scrollContent: { 
        flexGrow: 1, alignItems: 'center', justifyContent: 'center', 
        paddingHorizontal: 20, paddingBottom: 40
    },
    mainContent: { width: '100%', alignItems: 'center' },

    // --- DECORATION ---
    bgCircleTop: { position: 'absolute', top: -100, left: -50, width: 350, height: 350, borderRadius: 175, backgroundColor: theme.phraseur, opacity: 0.05 },
    bgCircleBottom: { position: 'absolute', bottom: -80, right: -50, width: 300, height: 300, borderRadius: 150, backgroundColor: theme.accent, opacity: 0.04 },
    bgCircleMid: { position: 'absolute', top: height * 0.4, left: width * 0.2, width: 150, height: 150, borderRadius: 75, backgroundColor: theme.phraseur, opacity: 0.03 },

    // --- HEADER ---
    header: { flexDirection: 'row', alignItems: 'center', marginBottom: 25 },
    badgeContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: theme.phraseur, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
    badgeText: { color: theme.background, fontWeight: 'bold', fontSize: 12, marginLeft: 6 },

    // --- LOCAL MODE STYLES ---
    questionCard: {
        backgroundColor: theme.card, width: '100%', paddingVertical: 50, paddingHorizontal: 30,
        borderRadius: 24, alignItems: 'center', justifyContent: 'center', marginBottom: 30,
        borderWidth: 1, borderColor: theme.border, position: 'relative',
        shadowColor: "#000", shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.1, shadowRadius: 20, elevation: 8
    },
    quoteMarkLeft: { 
        position: 'absolute', top: 10, left: 15, 
        color: theme.phraseur, opacity: 0.2, fontSize: 60, fontWeight: '900' 
    },
    quoteMarkRight: { 
        position: 'absolute', bottom: 10, right: 15, 
        color: theme.phraseur, opacity: 0.2, fontSize: 60, fontWeight: '900', lineHeight: 60 
    },
    questionTextLocal: { color: theme.text, fontSize: 28, fontWeight: '800', textAlign: 'center', lineHeight: 36 },
    instruction: { color: theme.textSecondary, fontSize: 16, fontStyle: 'italic', marginBottom: 30, textAlign: 'center' },

    // --- ONLINE : WRITING ---
    promptCard: {
        backgroundColor: theme.card, width: '100%', padding: 20, borderRadius: 16,
        marginBottom: 25, borderLeftWidth: 4, borderLeftColor: theme.phraseur,
        borderWidth: 1, borderColor: theme.border
    },
    promptText: { color: theme.text, fontSize: 18, fontWeight: '600', fontStyle: 'italic', lineHeight: 26 },
    
    inputWrapper: { width: '100%' },
    inputCard: {
        backgroundColor: theme.card, borderRadius: 24, padding: 20, marginBottom: 20,
        borderWidth: 1, borderColor: theme.border
    },
    inputArea: { color: theme.text, fontSize: 18, minHeight: 100, fontWeight: '500', lineHeight: 26, textAlignVertical: 'top' },
    charCount: { color: theme.textSecondary, fontSize: 11, textAlign: 'right', marginTop: 5, fontWeight: 'bold' },
    
    submitBtnLarge: {
        backgroundColor: theme.phraseur, height: 60, borderRadius: 20,
        justifyContent: 'center', alignItems: 'center', flexDirection: 'row',
        shadowColor: theme.phraseur, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 12, elevation: 6
    },
    submitBtnText: { color: theme.background, fontSize: 18, fontWeight: '900', letterSpacing: 1.5 },

    waitingContainer: { alignItems: 'center', padding: 30, width: '100%', backgroundColor: theme.card, borderRadius: 24, borderWidth: 1, borderColor: theme.border },
    checkCircle: { width: 70, height: 70, borderRadius: 35, backgroundColor: theme.success, justifyContent: 'center', alignItems: 'center', marginBottom: 20 },
    waitingTitle: { color: theme.text, fontSize: 24, fontWeight: '900', marginBottom: 5 },
    waitingSub: { color: theme.textSecondary, fontSize: 15 },

    // --- ONLINE : VOTING ---
    miniPromptCard: { marginBottom: 20, padding: 10, borderBottomWidth: 1, borderBottomColor: theme.border, width: '100%' },
    miniPromptText: { color: theme.textSecondary, fontSize: 14, fontStyle: 'italic', textAlign: 'center' },
    voteInstruction: { color: theme.text, fontSize: 18, fontWeight: '700', marginBottom: 20, textAlign: 'center' },
    answersList: { width: '100%', gap: 12 },
    voteCard: {
        backgroundColor: theme.card, padding: 20, borderRadius: 18,
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        borderWidth: 1, borderColor: theme.border,
        shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 5
    },
    cardDisabled: { opacity: 0.6 },
    myAnswerCard: { backgroundColor: theme.card, borderColor: theme.textSecondary, borderStyle: 'dashed' },
    voteText: { color: theme.text, fontSize: 16, fontWeight: '600', flex: 1, marginRight: 15, lineHeight: 22 },
    voteSelectBtn: { backgroundColor: theme.phraseur, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 },
    voteBtnLabel: { color: theme.background, fontWeight: 'bold', fontSize: 10 },
    myAnswerTag: { color: theme.textSecondary, fontSize: 12, fontStyle: 'italic', opacity: 0.7 },

    // --- RESULTS ---
    resultCardNatural: {
        width: '100%', backgroundColor: theme.card, borderRadius: 30, padding: 30, alignItems: 'center',
        borderWidth: 1, borderColor: theme.border, marginBottom: 50, position: 'relative'
    },
    statusIconFloat: {
        position: 'absolute', top: -30, backgroundColor: theme.background, width: 60, height: 60, borderRadius: 30,
        justifyContent: 'center', alignItems: 'center', borderWidth: 3
    },
    resultBigTitleNatural: { fontSize: 24, fontWeight: '900', letterSpacing: 2, marginTop: 25, marginBottom: 20 },
    resultAvatarWrapper: { marginBottom: 15 },
    resultPseudo: { color: theme.text, fontSize: 22, fontWeight: '700', marginBottom: 10 },
    scoreBadgeNatural: { backgroundColor: 'rgba(50, 205, 50, 0.15)', paddingHorizontal: 12, paddingVertical: 5, borderRadius: 12 },
    scoreBadgeText: { color: theme.phraseur, fontWeight: 'bold', fontSize: 13 },
    
    divider: { height: 1, width: '60%', backgroundColor: theme.border, marginVertical: 20 },
    winningQuoteBox: { backgroundColor: theme.card, padding: 15, borderRadius: 15, width: '100%', borderWidth: 1, borderColor: theme.border },
    winningQuote: { color: theme.text, fontSize: 16, textAlign: 'center', fontStyle: 'italic', lineHeight: 24 },

    // ACTIONS FOOTER (Cote à cote)
    actionButtonsContainer: { width: '100%', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 },
    btnPrimary: { 
        backgroundColor: theme.phraseur, flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
        paddingVertical: 16, borderRadius: 25, marginRight: 10,
        shadowColor: theme.phraseur, shadowOffset: {width:0, height:4}, shadowOpacity: 0.3, shadowRadius: 8, elevation: 6
    },
    btnPrimaryText: { color: theme.background, fontWeight: '900', fontSize: 14, letterSpacing: 0.5 },
    
    btnSecondary: { 
        flex: 0.6, paddingVertical: 16, alignItems: 'center', justifyContent: 'center',
        borderWidth: 1, borderColor: theme.border, borderRadius: 25 
    },
    btnSecondaryText: { color: theme.textSecondary, fontWeight: 'bold', fontSize: 13 },
    
    // CORRECTION MARGE ATTENTE (Réduite)
    waitingNext: { flexDirection: 'row', alignItems: 'center', marginTop: 10, opacity: 0.6 },
    loadingText: { color: theme.textSecondary, marginLeft: 10, fontSize: 14 }
});