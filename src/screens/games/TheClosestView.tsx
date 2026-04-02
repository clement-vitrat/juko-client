import React, { useState, useEffect, useRef, useMemo } from 'react';
import { 
    View, 
    Text, 
    StyleSheet, 
    TextInput, 
    TouchableOpacity, 
    ScrollView, 
    Dimensions, 
    Animated, 
    StatusBar, 
    Platform, 
    ActivityIndicator, 
    Keyboard,
    KeyboardAvoidingView
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useGameStore } from '../../store/gameStore';
import { localGameHandler } from '../../managers/LocalGameHandler';
import { socketService } from '../../services/socketService';
import { Colors } from '../../constants/Colors';
import Avatar from '../../components/Avatar';
import { Ionicons } from '@expo/vector-icons';
import { useThemeStore } from '../../store/themeStore'; // <--- IMPORT DU STORE

const { width } = Dimensions.get('window');

// MODIFICATION : roundResults n'est plus attendu dans les props, on le récupère du store
export default function TheClosestView({ room, currentQuestion, onSendGuess, hasVoted }: any) {
    // 1. GESTION DU THÈME GLOBAL
    const isDark = useThemeStore((state) => state.isDarkMode);
    const theme = Colors[isDark ? 'dark' : 'light'];
    
    // Génération des styles avec le thème actuel
    const styles = useMemo(() => createStyles(theme), [theme]);

    // RÉCUPÉRATION DIRECTE DE ROUNDRESULTS DEPUIS LE STORE
    const { isLocal, isHost, roundResults } = useGameStore();
    
    const [guess, setGuess] = useState("");
    
    // État spécifique pour le mode local (révéler la réponse)
    const [isAnswerRevealed, setIsAnswerRevealed] = useState(false);

    // Animations
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const scaleAnim = useRef(new Animated.Value(0.95)).current;
    const slideAnim = useRef(new Animated.Value(20)).current;

    // --- SÉCURITÉ RETOUR SALON ---
    if (room.status === 'lobby') {
        return (
            <View style={[styles.root, { justifyContent: 'center', alignItems: 'center' }]}>
                <ActivityIndicator size="large" color={theme.the_closest} />
                <Text style={{ color: theme.textSecondary, marginTop: 20, fontWeight: 'bold' }}>
                    Retour au salon...
                </Text>
            </View>
        );
    }

    // Reset à chaque nouvelle question ou nouveau résultat
    useEffect(() => {
        // Si on passe à une nouvelle question (plus de résultats), on reset le champ
        if (!roundResults) {
            setGuess("");
            setIsAnswerRevealed(false); 
        }
        
        // Animation d'entrée
        Animated.parallel([
            Animated.timing(fadeAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
            Animated.spring(scaleAnim, { toValue: 1, friction: 8, tension: 40, useNativeDriver: true }),
            Animated.timing(slideAnim, { toValue: 0, duration: 600, useNativeDriver: true })
        ]).start();
    }, [currentQuestion?.id, roundResults]);

    // --- ACTIONS ---

    const handleValidate = () => {
        if (guess.trim().length > 0) {
            onSendGuess(parseInt(guess));
            Keyboard.dismiss();
        }
    };

    const handleNext = () => {
        if (isLocal) localGameHandler.nextRound();
        else socketService.nextQuestion(room.id);
    };

    const handleBackToLobby = () => {
        if (isLocal) localGameHandler.backToLobby();
        else socketService.backToLobby(room.id);
    };

    const toggleRevealLocal = () => {
        setIsAnswerRevealed(prev => !prev);
    };

    // ==========================================
    // 🟢 MODE LOCAL (Juste Animateur)
    // ==========================================
    const renderLocalMode = () => {
        const questionText = currentQuestion?.text || currentQuestion?.question || "Question introuvable...";
        
        const correctAnswer = 
            currentQuestion?.answer ?? 
            currentQuestion?.valeur ?? 
            currentQuestion?.response ?? 
            currentQuestion?.correctAnswer ?? 
            "?"; 

        return (
            <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                <Animated.View style={[styles.mainContent, { opacity: fadeAnim, transform: [{ scale: scaleAnim }] }]}>
                    
                    <View style={styles.header}>
                        <View style={styles.badgeContainer}>
                            <Ionicons name="stats-chart-outline" size={16} color={theme.background} />
                            <Text style={styles.badgeText}>LE JUSTE PIF</Text>
                        </View>
                    </View>

                    {/* Carte Question */}
                    <View style={styles.questionCard}>
                        <Text style={styles.questionText}>{questionText}</Text>
                    </View>

                    <Text style={styles.instruction}>Faites vos estimations à l'oral !</Text>

                    {/* Zone Réponse Cachée / Révélée */}
                    <TouchableOpacity 
                        style={[styles.answerRevealCard, isAnswerRevealed && styles.answerRevealCardOpen]}
                        onPress={toggleRevealLocal}
                        activeOpacity={0.9}
                    >
                        {isAnswerRevealed ? (
                            <>
                                <Text style={styles.revealLabel}>LA RÉPONSE EST :</Text>
                                <Text style={styles.revealValue}>{correctAnswer}</Text>
                                <Text style={styles.tapToHide}>(Touche pour masquer)</Text>
                            </>
                        ) : (
                            <View style={{alignItems:'center'}}>
                                <Ionicons name="eye-off" size={32} color={theme.textSecondary} />
                                <Text style={styles.tapToReveal}>Touche pour voir la réponse</Text>
                            </View>
                        )}
                    </TouchableOpacity>

                    {/* Navigation Local */}
                    <View style={styles.actionButtonsContainer}>
                        <TouchableOpacity style={styles.btnPrimary} onPress={handleNext} activeOpacity={0.8}>
                            <Text style={styles.btnPrimaryText}>REJOUER</Text>
                        </TouchableOpacity>

                        <TouchableOpacity style={styles.btnSecondary} onPress={handleBackToLobby}>
                            <Text style={styles.btnSecondaryText}>SALON</Text>
                        </TouchableOpacity>
                    </View>

                </Animated.View>
            </ScrollView>
        );
    };

    // ==========================================
    // 🟡 MODE ONLINE : VOTE
    // ==========================================
    const renderVotingPhase = () => {
        const questionText = currentQuestion?.text || currentQuestion?.question || "Chargement...";

        // ÉTAT D'ATTENTE (Si j'ai déjà répondu)
        if (hasVoted && !roundResults) {
            return (
                <View style={styles.waitingContainer}>
                    <View style={styles.checkCircle}>
                        <Ionicons name="lock-closed" size={40} color={theme.background} />
                    </View>
                    <Text style={styles.waitingTitle}>Réponse verrouillée</Text>
                    <Text style={styles.waitingSub}>Les autres calculent...</Text>
                    <ActivityIndicator size="small" color={theme.the_closest} style={{marginTop: 20}}/>
                </View>
            );
        }

        // ÉTAT DE SAISIE
        return (
            <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                <Animated.View style={[styles.mainContent, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
                    
                    <View style={styles.header}>
                        <View style={styles.badgeContainer}>
                            <Ionicons name="calculator" size={16} color={theme.background} />
                            <Text style={styles.badgeText}>LE JUSTE PIF</Text>
                        </View>
                    </View>

                    <View style={styles.questionCard}>
                        <Text style={styles.questionText}>{questionText}</Text>
                    </View>

                    <Text style={styles.instruction}>Entre ton estimation :</Text>

                    <View style={styles.inputWrapper}>
                        <TextInput
                            style={styles.input}
                            value={guess}
                            onChangeText={setGuess}
                            keyboardType="numeric"
                            placeholder="0"
                            placeholderTextColor={theme.textSecondary}
                            returnKeyType="done"
                            onSubmitEditing={handleValidate}
                        />
                        
                        <TouchableOpacity 
                            style={[styles.btnValidate, !guess && styles.btnDisabled]} 
                            onPress={handleValidate}
                            disabled={!guess}
                            activeOpacity={0.8}
                        >
                            <Text style={styles.btnValidateText}>VALIDER</Text>
                            <Ionicons name="checkmark-circle" size={24} color={theme.background} style={{ marginLeft: 8 }} />
                        </TouchableOpacity>
                    </View>

                </Animated.View>
            </ScrollView>
        );
    };

    // ==========================================
    // 🟣 MODE ONLINE : RÉSULTATS
    // ==========================================
    const renderResultPhase = () => {
        const sortedPlayers = [...room.players].sort((a: any, b: any) => {
            const diffA = Math.abs((roundResults.guesses[a.id] || 0) - roundResults.correctAnswer);
            const diffB = Math.abs((roundResults.guesses[b.id] || 0) - roundResults.correctAnswer);
            return diffA - diffB;
        });

        const showControls = isLocal || isHost;

        return (
            <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                <Animated.View style={[styles.mainContent, { opacity: fadeAnim, transform: [{ scale: scaleAnim }] }]}>
                    
                    <View style={styles.header}>
                        <View style={[styles.badgeContainer, { backgroundColor: theme.the_closest }]}>
                            <Ionicons name="analytics" size={16} color={theme.background} />
                            <Text style={styles.badgeText}>RÉSULTATS</Text>
                        </View>
                    </View>

                    {/* La Bonne Réponse */}
                    <View style={styles.correctBox}>
                        <Text style={styles.correctLabel}>LA RÉPONSE ÉTAIT :</Text>
                        <Text style={styles.correctValue}>{roundResults.correctAnswer}</Text>
                    </View>

                    {/* Liste des Joueurs */}
                    <View style={styles.rankingList}>
                        {sortedPlayers.map((p: any, index: number) => {
                            const playerVal = roundResults.guesses[p.id];
                            const isWinner = index === 0;
                            const diff = Math.abs((playerVal || 0) - roundResults.correctAnswer);

                            return (
                                <View key={p.id} style={[styles.playerRow, isWinner && styles.winnerRow]}>
                                    <View style={styles.playerLeft}>
                                        <Text style={[styles.rank, isWinner && { color: theme.background }]}>#{index + 1}</Text>
                                        <Avatar avatarId={p.avatar} size={40} />
                                        <View style={{marginLeft: 10}}>
                                            <Text style={[styles.pseudo, isWinner && { color: theme.background }]}>{p.pseudo}</Text>
                                            <Text style={[styles.diffText, isWinner && { color: 'rgba(255,255,255,0.7)' }]}>
                                                Écart: {diff}
                                            </Text>
                                        </View>
                                    </View>
                                    
                                    <View style={styles.playerRight}>
                                        <Text style={[styles.guessVal, isWinner && { color: theme.background }]}>{playerVal}</Text>
                                        {isWinner && <Ionicons name="trophy" size={20} color={theme.background} style={{marginLeft:5}} />}
                                    </View>
                                </View>
                            );
                        })}
                    </View>

                    {/* Navigation Résultats */}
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
            </ScrollView>
        );
    };

    // ==========================================
    // 🚀 RENDU PRINCIPAL
    // ==========================================
    return (
        <View style={styles.root}>
            <StatusBar 
                barStyle={isDark ? 'light-content' : 'dark-content'} 
                backgroundColor="transparent" 
                translucent 
            />
            
            <View style={StyleSheet.absoluteFill}>
                <View style={styles.bgCircleTop} />
                <View style={styles.bgCircleBottom} />
            </View>

            <SafeAreaView style={styles.safeArea}>
                <KeyboardAvoidingView 
                    behavior={Platform.OS === "ios" ? "padding" : "height"} 
                    style={{ flex: 1 }}
                >
                    {/* Suppression de RoundBadge */}
                    
                    {isLocal 
                        ? renderLocalMode() 
                        : (roundResults ? renderResultPhase() : renderVotingPhase())
                    }
                </KeyboardAvoidingView>
            </SafeAreaView>
        </View>
    );
}

// ------------------------------------------
// 🎨 STYLES
// ------------------------------------------
const createStyles = (theme: any) => StyleSheet.create({
    root: { flex: 1, backgroundColor: theme.background },
    safeArea: { flex: 1 },
    scrollContent: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20, paddingBottom: 40, paddingTop: 20 },
    mainContent: { width: '100%', alignItems: 'center' },

    bgCircleTop: { position: 'absolute', top: -100, left: -50, width: 350, height: 350, borderRadius: 175, backgroundColor: theme.the_closest, opacity: 0.06 },
    bgCircleBottom: { position: 'absolute', bottom: -80, right: -50, width: 300, height: 300, borderRadius: 150, backgroundColor: theme.primary, opacity: 0.04 },

    header: { marginBottom: 25 },
    badgeContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: theme.the_closest, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
    badgeText: { color: theme.background, fontWeight: 'bold', fontSize: 12, marginLeft: 6 },

    questionCard: {
        backgroundColor: theme.card, width: '100%', padding: 30, borderRadius: 24,
        alignItems: 'center', justifyContent: 'center', marginBottom: 30,
        borderWidth: 1, borderColor: theme.border,
        shadowColor: "#000", shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.2, shadowRadius: 15, elevation: 8
    },
    questionText: { color: theme.text, fontSize: 24, fontWeight: '800', textAlign: 'center', lineHeight: 32 },
    instruction: { color: theme.textSecondary, fontSize: 16, fontWeight: '600', marginBottom: 15, textTransform: 'uppercase', letterSpacing: 1 },

    answerRevealCard: {
        width: '100%', backgroundColor: theme.card, padding: 25, borderRadius: 20,
        alignItems: 'center', justifyContent: 'center', marginBottom: 30,
        borderWidth: 1, borderColor: theme.border, minHeight: 120
    },
    answerRevealCardOpen: { backgroundColor: 'rgba(50, 205, 50, 0.1)', borderColor: theme.the_closest },
    tapToReveal: { color: theme.textSecondary, marginTop: 10, fontSize: 12, fontWeight: '600' },
    tapToHide: { color: theme.textSecondary, marginTop: 10, fontSize: 10, fontWeight: '400', fontStyle: 'italic' },
    revealLabel: { color: theme.the_closest, fontSize: 12, fontWeight: '900', letterSpacing: 1, marginBottom: 5 },
    revealValue: { color: theme.text, fontSize: 32, fontWeight: '900' },

    inputWrapper: { width: '100%', alignItems: 'center' },
    input: {
        backgroundColor: theme.card, width: '100%', borderRadius: 20,
        fontSize: 40, fontWeight: '900', textAlign: 'center',
        paddingVertical: 25, color: theme.text, marginBottom: 20,
        borderWidth: 2, borderColor: theme.border
    },
    btnValidate: {
        backgroundColor: theme.the_closest, width: '100%', paddingVertical: 18, borderRadius: 20,
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
        shadowColor: theme.the_closest, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 10, elevation: 6
    },
    btnDisabled: { opacity: 0.5 },
    btnValidateText: { color: theme.background, fontWeight: '900', fontSize: 18, letterSpacing: 1 },

    waitingContainer: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    checkCircle: { width: 80, height: 80, borderRadius: 40, backgroundColor: theme.the_closest, justifyContent: 'center', alignItems: 'center', marginBottom: 20, shadowColor: theme.the_closest, shadowOpacity: 0.3, shadowRadius: 15 },
    waitingTitle: { color: theme.text, fontSize: 24, fontWeight: '900', marginBottom: 10 },
    waitingSub: { color: theme.textSecondary, fontSize: 16 },

    correctBox: {
        backgroundColor: theme.card, width: '100%', padding: 25, borderRadius: 20,
        alignItems: 'center', marginBottom: 30, borderWidth: 2, borderColor: theme.the_closest
    },
    correctLabel: { color: theme.textSecondary, fontWeight: '800', fontSize: 12, marginBottom: 5, letterSpacing: 1 },
    correctValue: { color: theme.the_closest, fontSize: 48, fontWeight: '900' },

    rankingList: { width: '100%', marginBottom: 30 },
    playerRow: {
        flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
        backgroundColor: theme.card, padding: 12, borderRadius: 16, marginBottom: 10,
        borderWidth: 1, borderColor: theme.border
    },
    winnerRow: { backgroundColor: theme.the_closest, borderColor: theme.the_closest, transform: [{ scale: 1.02 }] },
    
    playerLeft: { flexDirection: 'row', alignItems: 'center' },
    rank: { color: theme.textSecondary, fontWeight: '900', marginRight: 15, fontSize: 16, width: 25 },
    pseudo: { color: theme.text, fontWeight: '700', fontSize: 15 },
    diffText: { color: theme.textSecondary, fontSize: 11, fontStyle: 'italic' },
    playerRight: { alignItems: 'flex-end', flexDirection: 'row' },
    guessVal: { color: theme.text, fontSize: 20, fontWeight: '900' },

    // BOUTONS CÔTE À CÔTE
    actionButtonsContainer: { width: '100%', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 },
    btnPrimary: { 
        backgroundColor: theme.the_closest, flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
        paddingVertical: 16, borderRadius: 25, marginRight: 10,
        shadowColor: theme.the_closest, shadowOffset: {width:0, height:4}, shadowOpacity: 0.3, shadowRadius: 8, elevation: 6
    },
    btnPrimaryText: { color: theme.background, fontWeight: '900', fontSize: 13, letterSpacing: 0.5 },
    
    btnSecondary: { 
        flex: 0.6, paddingVertical: 16, alignItems: 'center', justifyContent: 'center',
        borderWidth: 1, borderColor: theme.border, borderRadius: 25 
    },
    btnSecondaryText: { color: theme.textSecondary, fontWeight: 'bold', fontSize: 13 },
    
    waitingNext: { flexDirection: 'row', alignItems: 'center', marginTop: 20, opacity: 0.6 },
    loadingText: { color: theme.textSecondary, marginLeft: 10, fontSize: 14 }
});