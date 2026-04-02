import React, { useEffect, useRef, useMemo } from 'react';
import { 
    View, 
    Text, 
    StyleSheet, 
    TouchableOpacity, 
    Dimensions, 
    Animated,
    StatusBar,
    Platform,
    ActivityIndicator,
    ScrollView
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Avatar from '../../components/Avatar';
import { Ionicons } from '@expo/vector-icons';
import { useGameStore } from '../../store/gameStore'; 
import { localGameHandler } from '../../managers/LocalGameHandler';
import { socketService } from '../../services/socketService';
import { Colors } from '../../constants/Colors';
import { useThemeStore } from '../../store/themeStore'; // <--- IMPORT DU STORE

const { width } = Dimensions.get('window');

export default function NeverHaveIEverView({ room, hasVoted, onVote, user }: any) {
    // 1. GESTION DU THÈME GLOBAL
    const isDark = useThemeStore((state) => state.isDarkMode);
    const theme = Colors[isDark ? 'dark' : 'light'];
    
    // Génération des styles avec le thème actuel
    const styles = useMemo(() => createStyles(theme), [theme]);

    const { currentQuestion, roundResults, isLocal, isHost } = useGameStore();

    // Animations
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const slideAnim = useRef(new Animated.Value(20)).current;
    const scaleAnim = useRef(new Animated.Value(0.95)).current;

    // --- CORRECTION PAGE NOIRE (RETOUR SALON) ---
    // Si le statut est 'lobby', on affiche un écran de chargement fixe (sans animation fade-in)
    // Cela évite l'écran noir le temps que la navigation se fasse.
    if (room.status === 'lobby') {
        return (
            <View style={[styles.root, { justifyContent: 'center', alignItems: 'center' }]}>
                <ActivityIndicator size="large" color={theme.never_have_i_ever} />
                <Text style={{ color: theme.textSecondary, marginTop: 20, fontWeight: 'bold' }}>
                    Retour au salon...
                </Text>
            </View>
        );
    }

    useEffect(() => {
        Animated.parallel([
            Animated.timing(fadeAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
            Animated.timing(slideAnim, { toValue: 0, duration: 600, useNativeDriver: true }),
            Animated.spring(scaleAnim, { toValue: 1, friction: 8, tension: 40, useNativeDriver: true })
        ]).start();
    }, [roundResults, hasVoted]);

    // --- ACTIONS ---

    const handleNext = () => {
        if (isLocal) localGameHandler.nextRound();
        else socketService.nextQuestion(room.id);
    };

    const handleBackToLobby = () => {
        if (isLocal) localGameHandler.backToLobby();
        else socketService.backToLobby(room.id);
    };

    // --- PHASE 1 : VOTE ---
    const renderVotingPhase = () => {
        // Mode Local : Affichage simple carte + bouton suivant
        if (isLocal) {
            return (
                <ScrollView contentContainerStyle={styles.scrollCenter} showsVerticalScrollIndicator={false}>
                    <Animated.View style={[styles.mainContent, { opacity: fadeAnim, transform: [{ scale: scaleAnim }] }]}>
                        
                        <View style={styles.header}>
                            <View style={styles.badgeContainer}>
                                <Ionicons name="beer-outline" size={16} color={theme.background} />
                                <Text style={styles.badgeText}>JAMAIS DE LA VIE</Text>
                            </View>
                        </View>

                        <View style={styles.questionCard}>
                            <Text style={styles.qMarkTopLeft}>“</Text>
                            <Text style={styles.qMarkBottomRight}>”</Text>
                            <Text style={styles.questionText}>{currentQuestion?.text}</Text>
                        </View>

                        <Text style={styles.instruction}>Ceux qui l'ont fait boivent !</Text>

                        {/* Navigation Local */}
                        <View style={styles.actionButtonsContainer}>
                            <TouchableOpacity 
                                style={styles.btnPrimary} 
                                onPress={handleNext} 
                                activeOpacity={0.8}
                            >
                                <Text style={styles.btnPrimaryText}>SUIVANT</Text>
                            </TouchableOpacity>

                            <TouchableOpacity 
                                style={styles.btnSecondary} 
                                onPress={handleBackToLobby}
                            >
                                <Text style={styles.btnSecondaryText}>SALON</Text>
                            </TouchableOpacity>
                        </View>

                    </Animated.View>
                </ScrollView>
            );
        }

        // Mode Online : Vote + Attente
        if (hasVoted && !roundResults) {
            return (
                <View style={styles.waitingContainer}>
                    <View style={styles.checkCircle}>
                        <Ionicons name="lock-closed" size={40} color={theme.background} />
                    </View>
                    <Text style={styles.waitingTitle}>Secret enregistré</Text>
                    <Text style={styles.waitingSub}>On attend les aveux des autres...</Text>
                    <ActivityIndicator size="small" color={theme.never_have_i_ever} style={{marginTop: 20}}/>
                </View>
            );
        }

        return (
            <ScrollView contentContainerStyle={styles.scrollCenter} showsVerticalScrollIndicator={false}>
                <Animated.View style={[styles.mainContent, { opacity: fadeAnim, transform: [{ translateY: slideAnim }, { scale: scaleAnim }] }]}>
                    
                    <View style={styles.header}>
                        <View style={styles.badgeContainer}>
                            <Ionicons name="beer-outline" size={16} color={theme.background} />
                            <Text style={styles.badgeText}>JAMAIS DE LA VIE</Text>
                        </View>
                    </View>

                    <View style={styles.questionCard}>
                        <Text style={styles.qMarkTopLeft}>“</Text>
                        <Text style={styles.qMarkBottomRight}>”</Text>
                        <Text style={styles.questionText}>
                            {currentQuestion?.text || "Chargement..."}
                        </Text>
                    </View>

                    <View style={styles.actionsRow}>
                        <TouchableOpacity 
                            style={[styles.actionBtn, styles.btnInnocent]} 
                            onPress={() => onVote("INNOCENT")}
                            activeOpacity={0.8}
                        >
                            <Text style={styles.emoji}>😇</Text>
                            <Text style={[styles.btnLabel, { color: theme.success }]}>JAMAIS</Text>
                        </TouchableOpacity>

                        <TouchableOpacity 
                            style={[styles.actionBtn, styles.btnGuilty]} 
                            onPress={() => onVote(user?.uid)} // Envoi de son ID = Coupable
                            activeOpacity={0.8}
                        >
                            <Text style={styles.emoji}>😈</Text>
                            <Text style={[styles.btnLabel, { color: theme.danger }]}>DÉJÀ FAIT</Text>
                        </TouchableOpacity>
                    </View>

                </Animated.View>
            </ScrollView>
        );
    };

    // --- PHASE 2 : RÉSULTATS (2 COLONNES) ---
    const renderResultPhase = () => {
        const votes = roundResults?.votes || {};
        
        const guiltyPlayers: any[] = [];
        const innocentPlayers: any[] = [];

        room.players.forEach((p: any) => {
            if (votes[p.id] === p.id) { // Si le vote == ID du joueur => Coupable
                guiltyPlayers.push(p);
            } else {
                innocentPlayers.push(p);
            }
        });

        const showControls = isHost || isLocal;

        return (
            <ScrollView contentContainerStyle={styles.scrollCenter} showsVerticalScrollIndicator={false}>
                <Animated.View style={[styles.mainContent, { opacity: fadeAnim, transform: [{ scale: scaleAnim }] }]}>
                    
                    <View style={styles.header}>
                        <View style={[styles.badgeContainer, { backgroundColor: theme.never_have_i_ever }]}>
                            <Ionicons name="beer-outline" size={16} color={theme.background} />
                            <Text style={styles.badgeText}>BILAN DU TOUR</Text>
                        </View>
                    </View>

                    <Text style={styles.resultTitle}>VERDICT</Text>
                    
                    {/* Rappel de la question en petit */}
                    <Text style={styles.resultSubtitle}>{currentQuestion?.text}</Text>

                    <View style={styles.columnsContainer}>
                        {/* COLONNE INNOCENTS */}
                        <View style={[styles.column, { borderColor: theme.success }]}>
                            <View style={[styles.columnHeader, { backgroundColor: 'rgba(74, 222, 128, 0.1)' }]}>
                                <Text style={{fontSize:20}}>😇</Text>
                                <Text style={[styles.columnTitle, { color: theme.success }]}>JAMAIS</Text>
                            </View>
                            {innocentPlayers.map(p => (
                                <View key={p.id} style={styles.playerRow}>
                                    <Avatar avatarId={p.avatar} size={30} />
                                    <Text style={styles.playerRowName} numberOfLines={1}>{p.pseudo}</Text>
                                </View>
                            ))}
                            {innocentPlayers.length === 0 && <Text style={styles.emptyText}>Personne...</Text>}
                        </View>

                        {/* COLONNE COUPABLES */}
                        <View style={[styles.column, { borderColor: theme.danger }]}>
                            <View style={[styles.columnHeader, { backgroundColor: 'rgba(239, 71, 111, 0.1)' }]}>
                                <Text style={{fontSize:20}}>😈</Text>
                                <Text style={[styles.columnTitle, { color: theme.danger }]}>DÉJÀ FAIT</Text>
                            </View>
                            {guiltyPlayers.map(p => (
                                <View key={p.id} style={styles.playerRow}>
                                    <Avatar avatarId={p.avatar} size={30} />
                                    <Text style={styles.playerRowName} numberOfLines={1}>{p.pseudo}</Text>
                                </View>
                            ))}
                            {guiltyPlayers.length === 0 && <Text style={styles.emptyText}>Personne...</Text>}
                        </View>
                    </View>

                    {showControls ? (
                        <View style={styles.actionButtonsContainer}>
                            <TouchableOpacity 
                                style={styles.btnPrimary} 
                                onPress={handleNext} 
                                activeOpacity={0.8}
                            >
                                <Text style={styles.btnPrimaryText}>SUIVANT</Text>
                            </TouchableOpacity>

                            <TouchableOpacity 
                                style={styles.btnSecondary} 
                                onPress={handleBackToLobby}
                            >
                                <Text style={styles.btnSecondaryText}>SALON</Text>
                            </TouchableOpacity>
                        </View>
                    ) : (
                        <View style={styles.waitingNext}>
                            <ActivityIndicator size="small" color={theme.textSecondary} />
                            <Text style={styles.loadingText}>L'hôte va lancer la suite...</Text>
                        </View>
                    )}

                </Animated.View>
            </ScrollView>
        );
    };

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
                {roundResults ? renderResultPhase() : renderVotingPhase()}
            </SafeAreaView>
        </View>
    );
}

// ------------------------------------------
// STYLES DYNAMIQUES
// ------------------------------------------
const createStyles = (theme: any) => StyleSheet.create({
    root: { flex: 1, backgroundColor: theme.background },
    safeArea: { flex: 1 },
    scrollCenter: { flexGrow: 1, justifyContent: 'center', paddingBottom: 40, paddingTop: 20 },
    mainContent: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20, width: '100%' },

    // DÉCORATION
    bgCircleTop: { position: 'absolute', top: -100, left: -50, width: 350, height: 350, borderRadius: 175, backgroundColor: theme.never_have_i_ever, opacity: 0.05 },
    bgCircleBottom: { position: 'absolute', bottom: -80, right: -50, width: 300, height: 300, borderRadius: 150, backgroundColor: theme.danger, opacity: 0.04 },

    // HEADER
    header: { marginBottom: 25 },
    badgeContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: theme.never_have_i_ever, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
    badgeText: { color: theme.background, fontWeight: 'bold', fontSize: 12, marginLeft: 6 },

    // QUESTION CARD
    questionCard: {
        backgroundColor: theme.card, width: '100%', paddingVertical: 40, paddingHorizontal: 30,
        borderRadius: 24, alignItems: 'center', justifyContent: 'center', marginBottom: 40,
        borderWidth: 1, borderColor: theme.border, position: 'relative',
        shadowColor: "#000", shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.1, shadowRadius: 20, elevation: 8
    },
    qMarkTopLeft: { position: 'absolute', top: 10, left: 20, color: theme.never_have_i_ever, opacity: 0.1, fontSize: 60, fontWeight: '900' },
    qMarkBottomRight: { position: 'absolute', bottom: 10, right: 20, color: theme.never_have_i_ever, opacity: 0.1, fontSize: 60, fontWeight: '900', transform: [{rotate: '180deg'}] },
    questionText: { color: theme.text, fontSize: 26, fontWeight: '800', textAlign: 'center', lineHeight: 34 },

    instruction: { color: theme.textSecondary, fontSize: 16, fontStyle: 'italic', marginBottom: 30, textAlign: 'center' },

    // VOTING BUTTONS
    actionsRow: { flexDirection: 'row', gap: 15, width: '100%' },
    actionBtn: { 
        flex: 1, height: 160, borderRadius: 24, justifyContent: 'center', alignItems: 'center',
        borderWidth: 1, borderColor: theme.border, backgroundColor: theme.card
    },
    btnInnocent: { borderBottomWidth: 4, borderBottomColor: theme.success },
    btnGuilty: { borderBottomWidth: 4, borderBottomColor: theme.danger },
    
    emoji: { fontSize: 50, marginBottom: 15 },
    btnLabel: { fontSize: 16, fontWeight: '900', letterSpacing: 1 },

    // WAITING
    waitingContainer: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    checkCircle: { width: 80, height: 80, borderRadius: 40, backgroundColor: theme.never_have_i_ever, justifyContent: 'center', alignItems: 'center', marginBottom: 20, shadowColor: theme.never_have_i_ever, shadowOpacity: 0.3, shadowRadius: 15 },
    waitingTitle: { color: theme.text, fontSize: 24, fontWeight: '900', marginBottom: 10 },
    waitingSub: { color: theme.textSecondary, fontSize: 16 },

    // RESULTS
    resultTitle: { fontSize: 28, fontWeight: '900', color: theme.text, marginBottom: 5, letterSpacing: 1 },
    resultSubtitle: { fontSize: 14, color: theme.textSecondary, marginBottom: 25, fontStyle: 'italic', textAlign: 'center', paddingHorizontal: 20 },

    columnsContainer: { flexDirection: 'row', width: '100%', gap: 15, marginBottom: 30 },
    
    column: { flex: 1, backgroundColor: theme.card, borderRadius: 20, borderWidth: 1, paddingBottom: 15, overflow: 'hidden' },
    columnHeader: { padding: 15, alignItems: 'center', marginBottom: 10 },
    columnTitle: { fontWeight: '900', fontSize: 12, marginTop: 5, letterSpacing: 1 },
    playerRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 15, marginBottom: 10 },
    playerRowName: { color: theme.text, marginLeft: 10, fontSize: 13, fontWeight: '600', flex: 1 },
    emptyText: { color: theme.textSecondary, textAlign: 'center', fontStyle: 'italic', fontSize: 12, marginTop: 10 },

    // BOUTONS CÔTE À CÔTE (ACTION)
    actionButtonsContainer: { width: '100%', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 },
    btnPrimary: { 
        backgroundColor: theme.never_have_i_ever, flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
        paddingVertical: 16, borderRadius: 25, marginRight: 10,
        shadowColor: theme.never_have_i_ever, shadowOffset: {width:0, height:4}, shadowOpacity: 0.3, shadowRadius: 8, elevation: 6
    },
    btnPrimaryText: { color: '#FFF', fontWeight: '900', fontSize: 13, letterSpacing: 0.5 },
    
    btnSecondary: { 
        flex: 0.6, paddingVertical: 16, alignItems: 'center', justifyContent: 'center',
        borderWidth: 1, borderColor: theme.border, borderRadius: 25 
    },
    btnSecondaryText: { color: theme.textSecondary, fontWeight: 'bold', fontSize: 13 },
    
    waitingNext: { flexDirection: 'row', alignItems: 'center', marginTop: 20, opacity: 0.6 },
    loadingText: { color: theme.textSecondary, marginLeft: 10, fontSize: 14 }
});