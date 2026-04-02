import React, { useState, useEffect, useRef, useMemo } from 'react';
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
    ScrollView,
    useColorScheme
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Avatar from '../../components/Avatar';
import { Ionicons } from '@expo/vector-icons';
import { useGameStore } from '../../store/gameStore'; 
import { localGameHandler } from '../../managers/LocalGameHandler';
import { socketService } from '../../services/socketService';
import { Colors } from '../../constants/Colors';
import { useThemeStore } from '../../store/themeStore';

const { width } = Dimensions.get('window');

// COULEURS DU JEU
const GAME_COLOR = '#9D00FF'; // Violet Principal
const OPTION_A_COLOR = '#FF0055'; // Rose
const OPTION_B_COLOR = '#00F0FF'; // Cyan

export default function WouldRatherView({ room, currentQuestion, hasVoted, onVote }: any) {
    // 1. GESTION DU THÈME GLOBAL
    const isDark = useThemeStore((state) => state.isDarkMode);
    const theme = Colors[isDark ? 'dark' : 'light'];
    
    // Génération des styles avec le thème actuel
    const styles = useMemo(() => createStyles(theme, isDark), [theme, isDark]);

    // 2. STORE
    const { roundResults, isLocal, isHost } = useGameStore();

    // 3. ANIMATIONS
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const scaleAnim = useRef(new Animated.Value(0.95)).current;

    useEffect(() => {
        Animated.parallel([
            Animated.timing(fadeAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
            Animated.spring(scaleAnim, { toValue: 1, friction: 8, tension: 40, useNativeDriver: true })
        ]).start();
    }, [roundResults, hasVoted, currentQuestion]);

    // --- ACTIONS ---
    const handleNext = () => {
        if (isLocal) localGameHandler.nextRound();
        else socketService.nextQuestion(room.id);
    };

    const handleBackToLobby = () => {
        if (isLocal) localGameHandler.backToLobby();
        else socketService.backToLobby(room.id);
    };

    // ==========================================
    // 🟢 MODE LOCAL (Discussion uniquement)
    // ==========================================
    const renderLocalMode = () => {
        return (
            <ScrollView contentContainerStyle={styles.scrollCenter} showsVerticalScrollIndicator={false}>
                <Animated.View style={[styles.mainContent, { opacity: fadeAnim, transform: [{ scale: scaleAnim }] }]}>
                    
                    {/* HEADER */}
                    <View style={styles.header}>
                        <View style={styles.badgeContainer}>
                            <Ionicons name="git-compare-outline" size={16} color="#FFF" />
                            <Text style={styles.badgeText}>TU PRÉFÈRES...</Text>
                        </View>
                    </View>

                    {/* OPTION A (Lecture seule) */}
                    <View style={[styles.optionCardLocal, { borderColor: OPTION_A_COLOR }]}>
                        <Text style={[styles.optionLabel, { color: OPTION_A_COLOR }]}>OPTION A</Text>
                        <Text style={styles.optionText}>{currentQuestion?.optionA}</Text>
                    </View>

                    {/* SÉPARATEUR */}
                    <View style={styles.vsContainer}>
                        <View style={styles.vsCircle}>
                            <Text style={styles.vsText}>OU</Text>
                        </View>
                    </View>

                    {/* OPTION B (Lecture seule) */}
                    <View style={[styles.optionCardLocal, { borderColor: OPTION_B_COLOR }]}>
                        <Text style={[styles.optionLabel, { color: OPTION_B_COLOR }]}>OPTION B</Text>
                        <Text style={styles.optionText}>{currentQuestion?.optionB}</Text>
                    </View>

                    <Text style={styles.instructionLocal}>Débattez et faites votre choix à l'oral !</Text>

                    {/* ACTIONS (Next + Retour) */}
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
    };

    // ==========================================
    // 🟡 MODE ONLINE : VOTE
    // ==========================================
    const renderVotingPhase = () => {
        // En attente après vote
        if (hasVoted && !roundResults) {
            return (
                <View style={styles.waitingContainer}>
                    <View style={styles.checkCircle}>
                        <Ionicons name="lock-closed" size={40} color={theme.background} />
                    </View>
                    <Text style={styles.waitingTitle}>Choix enregistré !</Text>
                    <Text style={styles.waitingSub}>En attente des autres...</Text>
                    <ActivityIndicator size="small" color={GAME_COLOR} style={{marginTop: 20}}/>
                </View>
            );
        }

        return (
            <ScrollView contentContainerStyle={styles.scrollCenter} showsVerticalScrollIndicator={false}>
                <Animated.View style={[styles.mainContent, { opacity: fadeAnim, transform: [{ scale: scaleAnim }] }]}>
                    
                    <View style={styles.header}>
                        <View style={styles.badgeContainer}>
                            <Ionicons name="git-compare" size={16} color="#FFF" />
                            <Text style={styles.badgeText}>FAIS TON CHOIX</Text>
                        </View>
                    </View>

                    {/* OPTION A - INTERACTIVE */}
                    <TouchableOpacity 
                        style={[styles.optionCard, { borderColor: OPTION_A_COLOR, backgroundColor: isDark ? 'rgba(255, 0, 85, 0.05)' : theme.card }]}
                        onPress={() => onVote('A')}
                        activeOpacity={0.9}
                    >
                        <Text style={[styles.optionLabel, { color: OPTION_A_COLOR }]}>OPTION A</Text>
                        <Text style={styles.optionText}>{currentQuestion?.optionA}</Text>
                    </TouchableOpacity>

                    {/* VS */}
                    <View style={styles.vsContainer}>
                        <View style={styles.vsCircle}>
                            <Text style={styles.vsText}>OU</Text>
                        </View>
                    </View>

                    {/* OPTION B - INTERACTIVE */}
                    <TouchableOpacity 
                        style={[styles.optionCard, { borderColor: OPTION_B_COLOR, backgroundColor: isDark ? 'rgba(0, 240, 255, 0.05)' : theme.card }]}
                        onPress={() => onVote('B')}
                        activeOpacity={0.9}
                    >
                        <Text style={[styles.optionLabel, { color: OPTION_B_COLOR }]}>OPTION B</Text>
                        <Text style={styles.optionText}>{currentQuestion?.optionB}</Text>
                    </TouchableOpacity>

                </Animated.View>
            </ScrollView>
        );
    };

    // ==========================================
    // 🟣 MODE ONLINE : RÉSULTATS (2 COLONNES)
    // ==========================================
    const renderResultPhase = () => {
        const votes = roundResults?.votes || {};
        const stats = roundResults?.stats || { percentA: 0, percentB: 0 };
        
        const playersA = room.players.filter((p: any) => votes[p.id] === 'A');
        const playersB = room.players.filter((p: any) => votes[p.id] === 'B');

        const showControls = isHost;

        return (
            <ScrollView contentContainerStyle={styles.scrollCenter} showsVerticalScrollIndicator={false}>
                <Animated.View style={[styles.mainContent, { opacity: fadeAnim, transform: [{ scale: scaleAnim }] }]}>
                    
                    <View style={styles.header}>
                        <View style={[styles.badgeContainer, { backgroundColor: theme.text }]}>
                            <Ionicons name="stats-chart" size={16} color={theme.background} />
                            <Text style={styles.badgeText}>RÉSULTATS</Text>
                        </View>
                    </View>

                    {/* CONTENEUR COLONNES */}
                    <View style={styles.columnsContainer}>
                        
                        {/* COLONNE A */}
                        <View style={[styles.column, { borderColor: OPTION_A_COLOR }]}>
                            <View style={[styles.columnHeader, { backgroundColor: 'rgba(255, 0, 85, 0.1)' }]}>
                                <Text style={[styles.percentBig, { color: OPTION_A_COLOR }]}>{Math.round(stats.percentA)}%</Text>
                                <Text style={styles.columnOptionText} numberOfLines={4}>{currentQuestion?.optionA}</Text>
                            </View>
                            
                            {/* Liste Joueurs A */}
                            <View style={styles.columnList}>
                                {playersA.map((p: any) => (
                                    <View key={p.id} style={styles.playerRow}>
                                        <Avatar avatarId={p.avatar} size={30} />
                                        <Text style={styles.playerRowName} numberOfLines={1}>{p.pseudo}</Text>
                                    </View>
                                ))}
                                {playersA.length === 0 && <Text style={styles.emptyText}>Personne</Text>}
                            </View>
                        </View>

                        {/* COLONNE B */}
                        <View style={[styles.column, { borderColor: OPTION_B_COLOR }]}>
                            <View style={[styles.columnHeader, { backgroundColor: 'rgba(0, 240, 255, 0.1)' }]}>
                                <Text style={[styles.percentBig, { color: OPTION_B_COLOR }]}>{Math.round(stats.percentB)}%</Text>
                                <Text style={styles.columnOptionText} numberOfLines={4}>{currentQuestion?.optionB}</Text>
                            </View>

                            {/* Liste Joueurs B */}
                            <View style={styles.columnList}>
                                {playersB.map((p: any) => (
                                    <View key={p.id} style={styles.playerRow}>
                                        <Avatar avatarId={p.avatar} size={30} />
                                        <Text style={styles.playerRowName} numberOfLines={1}>{p.pseudo}</Text>
                                    </View>
                                ))}
                                {playersB.length === 0 && <Text style={styles.emptyText}>Personne</Text>}
                            </View>
                        </View>

                    </View>

                    {/* CONTROLES HOTE */}
                    {showControls ? (
                        <View style={styles.actionButtonsContainer}>
                            <TouchableOpacity 
                                style={styles.btnPrimary} 
                                onPress={handleNext} 
                                activeOpacity={0.8}
                            >
                                <Text style={styles.btnPrimaryText}>SUIVANT</Text>
                                <Ionicons name="arrow-forward" size={18} color="#FFF" style={{ marginLeft: 8 }} />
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
                {/* Suppression du RoundBadge ici */}
                
                {isLocal 
                    ? renderLocalMode()
                    : (roundResults ? renderResultPhase() : renderVotingPhase())
                }
            </SafeAreaView>
        </View>
    );
}

// ------------------------------------------
// 🎨 STYLES
// ------------------------------------------
const createStyles = (theme: any, isDark: boolean) => StyleSheet.create({
    root: { flex: 1, backgroundColor: theme.background },
    safeArea: { flex: 1 },
    
    // Layout Centré
    scrollCenter: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', paddingVertical: 20, paddingHorizontal: 20 },
    mainContent: { width: '100%', alignItems: 'center' },

    // Décoration
    bgCircleTop: { position: 'absolute', top: -100, left: -50, width: 350, height: 350, borderRadius: 175, backgroundColor: GAME_COLOR, opacity: 0.05 },
    bgCircleBottom: { position: 'absolute', bottom: -80, right: -50, width: 300, height: 300, borderRadius: 150, backgroundColor: OPTION_B_COLOR, opacity: 0.05 },

    // Header Jeu
    header: { marginBottom: 25 },
    badgeContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: GAME_COLOR, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
    badgeText: { color: '#FFF', fontWeight: 'bold', fontSize: 12, marginLeft: 6, letterSpacing: 1 },

    // CARTES VOTE / LOCAL
    optionCard: {
        width: '100%', padding: 25, borderRadius: 24,
        minHeight: 140, justifyContent: 'center', alignItems: 'center',
        borderWidth: 2, marginBottom: 0,
        shadowColor: "#000", shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 8, elevation: 4
    },
    optionCardLocal: {
        width: '100%', padding: 30, borderRadius: 24,
        backgroundColor: theme.card, minHeight: 140, justifyContent: 'center', alignItems: 'center',
        borderWidth: 2, marginBottom: 0,
        shadowColor: "#000", shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 8, elevation: 4
    },
    
    optionLabel: { fontWeight: '900', fontSize: 12, letterSpacing: 1.5, marginBottom: 10, textAlign: 'center' },
    optionText: { color: theme.text, fontSize: 22, fontWeight: '800', textAlign: 'center', lineHeight: 28 },

    // Séparateur VS
    vsContainer: { alignItems: 'center', marginVertical: -20, zIndex: 10 },
    vsCircle: { 
        width: 50, height: 50, borderRadius: 25, backgroundColor: theme.background, 
        justifyContent: 'center', alignItems: 'center', borderWidth: 4, borderColor: theme.card,
        shadowColor: "#000", shadowOpacity: 0.2, shadowRadius: 5, elevation: 5
    },
    vsText: { fontWeight: '900', fontSize: 14, color: theme.textSecondary },

    instructionLocal: { color: theme.textSecondary, fontSize: 14, fontWeight: '600', marginTop: 40, marginBottom: 20, textAlign: 'center', fontStyle: 'italic' },

    // WAITING
    waitingContainer: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    checkCircle: { width: 80, height: 80, borderRadius: 40, backgroundColor: GAME_COLOR, justifyContent: 'center', alignItems: 'center', marginBottom: 20, shadowColor: GAME_COLOR, shadowOpacity: 0.3, shadowRadius: 15 },
    waitingTitle: { color: theme.text, fontSize: 24, fontWeight: '900', marginBottom: 10 },
    waitingSub: { color: theme.textSecondary, fontSize: 16 },

    // RÉSULTATS (COLONNES)
    columnsContainer: { flexDirection: 'row', width: '100%', gap: 15, marginBottom: 30 },
    column: { flex: 1, backgroundColor: theme.card, borderRadius: 20, borderWidth: 1, paddingBottom: 15, overflow: 'hidden' },
    
    columnHeader: { padding: 15, alignItems: 'center', marginBottom: 10, borderBottomWidth: 1, borderBottomColor: 'rgba(0,0,0,0.05)', minHeight: 120, justifyContent: 'center' },
    percentBig: { fontSize: 28, fontWeight: '900', marginBottom: 5 },
    columnOptionText: { color: theme.text, fontSize: 11, fontWeight: '700', textAlign: 'center', opacity: 0.8 },
    
    columnList: { paddingHorizontal: 10 },
    playerRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6, paddingHorizontal: 5, borderRadius: 10, marginBottom: 4 },
    playerRowName: { color: theme.text, marginLeft: 8, fontSize: 12, fontWeight: '600', flex: 1 },
    emptyText: { color: theme.textSecondary, textAlign: 'center', fontStyle: 'italic', fontSize: 12, marginTop: 10 },

    // BOUTONS CÔTE À CÔTE (ACTION)
    actionButtonsContainer: { width: '100%', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 },
    btnPrimary: { 
        backgroundColor: GAME_COLOR, flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
        paddingVertical: 16, borderRadius: 25, marginRight: 10,
        shadowColor: GAME_COLOR, shadowOffset: {width:0, height:4}, shadowOpacity: 0.3, shadowRadius: 8, elevation: 6
    },
    btnPrimaryText: { color: '#FFF', fontWeight: '900', fontSize: 13, letterSpacing: 0.5 },
    
    btnSecondary: { 
        flex: 0.6, paddingVertical: 16, alignItems: 'center', justifyContent: 'center',
        borderWidth: 1, borderColor: theme.border, borderRadius: 25 
    },
    btnSecondaryText: { color: theme.textSecondary, fontWeight: 'bold', fontSize: 13 },

    // BOUTON LOCAL NEXT
    btnNext: {
        backgroundColor: GAME_COLOR, width: '100%', paddingVertical: 18, borderRadius: 20,
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
        shadowColor: GAME_COLOR, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 10, elevation: 6
    },
    btnNextText: { color: '#FFF', fontWeight: '900', fontSize: 16, letterSpacing: 1 },
    
    waitingNext: { flexDirection: 'row', alignItems: 'center', marginTop: 20, opacity: 0.6 },
    loadingText: { color: theme.textSecondary, marginLeft: 10, fontSize: 14 }
});