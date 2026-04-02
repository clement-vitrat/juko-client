import React, { useState, useEffect, useRef, useMemo } from 'react';
import { 
    View, 
    Text, 
    StyleSheet, 
    TouchableOpacity, 
    Vibration, 
    Dimensions, 
    StatusBar, 
    ScrollView,
    Animated,
    Modal
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Avatar from '../../components/Avatar';
import { Colors } from '../../constants/Colors';
import { Ionicons } from '@expo/vector-icons';
import { useGameStore } from '../../store/gameStore';
import { localGameHandler } from '../../managers/LocalGameHandler';
import { socketService } from '../../services/socketService';
import { useThemeStore } from '../../store/themeStore';

const { width } = Dimensions.get('window');
const GAME_COLOR = '#FFD700'; 

export default function UndercoverView({ room, hasVoted, onVote }: any) {
    const isDark = useThemeStore((state) => state.isDarkMode);
    const theme = Colors[isDark ? 'dark' : 'light'];
    const styles = useMemo(() => createStyles(theme), [theme]);

    const isLocal = useGameStore(state => state.isLocal);
    const isHost = useGameStore(state => state.isHost);
    const mySecret = useGameStore(state => state.mySecret);
    const roundResults = useGameStore(state => state.roundResults);
    
    const [localShowSecret, setLocalShowSecret] = useState(false);
    const [recallSecret, setRecallSecret] = useState(false);
    const [modalVisible, setModalVisible] = useState(false);
    const [modalContent, setModalContent] = useState({ pseudo: '', word: '' });
    
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const scaleAnim = useRef(new Animated.Value(0.95)).current;

    const undercoverData = room?.gameState?.undercoverData;
    const phase = undercoverData?.phase || 'playing';

    useEffect(() => {
        Animated.parallel([
            Animated.timing(fadeAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
            Animated.spring(scaleAnim, { toValue: 1, friction: 8, tension: 40, useNativeDriver: true })
        ]).start();
    }, [roundResults, phase]);

    const handleLocalElimination = (playerId: string) => {
        Vibration.vibrate(70);
        localGameHandler.handleUndercoverElimination(playerId);
    };

    const showSecretPopup = (pseudo: string, word: string) => {
        setModalContent({ pseudo, word });
        setModalVisible(true);
        Vibration.vibrate(10);
    };

    const handleRelaunch = () => {
        Vibration.vibrate(50);
        if (isLocal) {
            localGameHandler.startUndercoverRound(room);
        } else {
            socketService.nextQuestion(room.id);
        }
    };

    // --- RENDU 1 : DISTRIBUTION ---
    const renderLocalDistribution = () => {
        const currentIndex = undercoverData?.distributionIndex || 0;
        const currentPlayer = room.players[currentIndex];
        const isSpy = currentPlayer?.id === undercoverData?.spyId;
        const word = isSpy ? undercoverData?.words?.undercover : undercoverData?.words?.civil;

        return (
            <Animated.View style={[styles.mainContent, { opacity: fadeAnim, transform: [{ scale: scaleAnim }] }]}>
                <View style={styles.header}>
                    <View style={styles.badgeContainer}>
                        <Ionicons name="glasses-outline" size={16} color={theme.background} />
                        <Text style={styles.badgeText}>L'INTRUS</Text>
                    </View>
                    {(isHost || isLocal) && (
                        <TouchableOpacity style={styles.relaunchSmall} onPress={handleRelaunch}>
                            <Ionicons name="refresh" size={14} color={theme.textSecondary} />
                            <Text style={styles.relaunchSmallText}>Changer de mot</Text>
                        </TouchableOpacity>
                    )}
                </View>

                <View style={styles.distribHeader}>
                    <Avatar avatarId={currentPlayer?.avatar} size={90} />
                    <Text style={styles.instruction}>
                        {localShowSecret ? "Mémorise bien ton mot !" : `Passe le téléphone à ${currentPlayer?.pseudo}`}
                    </Text>
                </View>

                <TouchableOpacity 
                    style={[styles.secretCard, localShowSecret && styles.secretCardRevealed]} 
                    activeOpacity={0.9}
                    onPress={() => setLocalShowSecret(!localShowSecret)}
                >
                    {localShowSecret ? (
                        <View style={styles.secretContent}>
                            <Text style={styles.secretLabel}>{currentPlayer?.pseudo}, ton mot :</Text>
                            <Text style={styles.secretWord}>{word}</Text>
                        </View>
                    ) : (
                        <View style={styles.secretHidden}>
                            <Ionicons name="finger-print" size={60} color={GAME_COLOR} style={{opacity: 0.5}} />
                            <Text style={styles.tapReveal}>TOUCHE POUR RÉVÉLER</Text>
                        </View>
                    )}
                </TouchableOpacity>

                {localShowSecret && (
                    <TouchableOpacity 
                        style={styles.btnFullWidth} 
                        onPress={() => {
                            setLocalShowSecret(false);
                            localGameHandler.nextUndercoverDistribution();
                        }}
                    >
                        <Text style={styles.btnPrimaryText}>C'EST FAIT, AU SUIVANT !</Text>
                    </TouchableOpacity>
                )}
            </Animated.View>
        );
    };

    // --- RENDU 2 : DÉBAT & VOTE ---
    const renderMainPhase = () => {
        return (
            <Animated.View style={[styles.mainContent, { opacity: fadeAnim, transform: [{ scale: scaleAnim }] }]}>
                <View style={styles.header}>
                    <View style={styles.badgeContainer}>
                        <Ionicons name="glasses-outline" size={16} color={theme.background} />
                        <Text style={styles.badgeText}> L'INTRUS</Text>
                    </View>
                </View>

                {isLocal && (
                    <View style={styles.recallContainer}>
                        <TouchableOpacity 
                            style={[styles.recallHeader, recallSecret && {backgroundColor: theme.card}]} 
                            onPress={() => setRecallSecret(!recallSecret)}
                        >
                            <View style={styles.row}>
                                <Ionicons name="help-circle-outline" size={20} color={GAME_COLOR} style={{marginRight: 8}} />
                                <Text style={styles.recallText}>Un doute sur ton mot ?</Text>
                            </View>
                            <Ionicons name={recallSecret ? "chevron-up" : "chevron-down"} size={18} color={theme.textSecondary} />
                        </TouchableOpacity>
                        
                        {recallSecret && (
                            <View style={styles.recallGrid}>
                                <Text style={styles.recallHint}>Appuie sur ton nom pour vérifier discrètement</Text>
                                <View style={styles.miniPlayersRow}>
                                    {room.players.map((p: any) => (
                                        <TouchableOpacity 
                                            key={p.id} 
                                            style={styles.miniPlayerBtn}
                                            onPress={() => {
                                                const word = p.id === undercoverData?.spyId ? undercoverData?.words?.undercover : undercoverData?.words?.civil;
                                                showSecretPopup(p.pseudo, word);
                                            }}
                                        >
                                            <Text style={styles.miniPlayerText}>{p.pseudo}</Text>
                                        </TouchableOpacity>
                                    ))}
                                </View>
                            </View>
                        )}
                    </View>
                )}

                <View style={styles.voteSection}>
                    <Text style={styles.voteTitle}>DÉBATTEZ ET ÉLIMINEZ</Text>
                    <View style={styles.playersGrid}>
                        {room.players.map((p: any) => {
                            const isEliminated = isLocal && !undercoverData?.alivePlayers?.includes(p.id);
                            return (
                                <TouchableOpacity 
                                    key={p.id} 
                                    style={[styles.playerVoteItem, isEliminated && { opacity: 0.3 }]}
                                    onPress={() => isLocal ? handleLocalElimination(p.id) : onVote(p.id)}
                                    disabled={isEliminated}
                                >
                                    <Avatar avatarId={p.avatar} size={65} />
                                    <Text style={styles.playerPseudo} numberOfLines={1}>{p.pseudo}</Text>
                                    {isEliminated && (
                                        <View style={styles.eliminatedBadge}>
                                            <Ionicons name="close" size={14} color="#FFF" />
                                        </View>
                                    )}
                                </TouchableOpacity>
                            );
                        })}
                    </View>
                </View>
            </Animated.View>
        );
    };

    // --- RENDU 3 : RÉSULTATS ---
    const renderResultPhase = () => {
        const data = isLocal ? undercoverData : roundResults?.undercoverInfo;
        const eliminatedId = isLocal ? undercoverData?.lastEliminatedId : roundResults?.winnerId;
        const eliminatedPlayer = room.players.find((p: any) => p.id === eliminatedId);
        const isSpy = eliminatedId === (isLocal ? undercoverData?.spyId : data?.spyId);
        const isGameOver = isLocal ? !!undercoverData?.winnerRole : !!roundResults;
        
        // Détermine si le bouton "CONTINUER" est affiché (Mode local et jeu non terminé)
        const isContinueAction = isLocal && !undercoverData?.winnerRole;

        return (
            <Animated.View style={[styles.mainContent, { opacity: fadeAnim, transform: [{ scale: scaleAnim }] }]}>
                <View style={styles.resultCardNatural}>
                    <View style={[styles.statusIconFloat, { borderColor: isSpy ? theme.success : theme.danger }]}>
                        <Ionicons name={isSpy ? "checkmark" : "close"} size={32} color={isSpy ? theme.success : theme.danger} />
                    </View>

                    <Text style={[styles.resultBigTitleNatural, { color: isSpy ? theme.success : theme.danger }]}>
                        {isSpy ? "CIVILS GAGNÉS !" : "C'ÉTAIT UN CIVIL..."}
                    </Text>

                    {eliminatedPlayer && (
                        <View style={styles.eliminatedBox}>
                            <Avatar avatarId={eliminatedPlayer.avatar} size={90} />
                            <Text style={styles.eliminatedName}>{eliminatedPlayer.pseudo}</Text>
                            <View style={[styles.roleLabel, { backgroundColor: isSpy ? theme.success + '20' : theme.danger + '20' }]}>
                                <Text style={[styles.roleLabelText, { color: isSpy ? theme.success : theme.danger }]}>
                                    {isSpy ? "C'ÉTAIT L'INTRUS" : "ÉTAIT UN CIVIL"}
                                </Text>
                            </View>
                        </View>
                    )}

                    {isGameOver && (
                        <View style={styles.revealSection}>
                            <View style={styles.divider} />
                            <Text style={styles.revealTitle}>RÉVÉLATION DES MOTS</Text>
                            <View style={styles.wordsRow}>
                                <View style={styles.wordItem}>
                                    <Text style={styles.wordLabel}>CIVILS</Text>
                                    <Text style={styles.wordValue}>{isLocal ? data?.words?.civil : data?.civilWord}</Text>
                                </View>
                                <View style={styles.wordItem}>
                                    <Text style={styles.wordLabel}>INTRUS</Text>
                                    <Text style={styles.wordValue}>{isLocal ? data?.words?.undercover : data?.spyWord}</Text>
                                </View>
                            </View>
                        </View>
                    )}
                </View>

                <View style={styles.actionButtonsContainer}>
                    <TouchableOpacity 
                        style={[styles.btnPrimary, isContinueAction && { flex: 1 }]} 
                        onPress={() => isLocal ? (undercoverData?.winnerRole ? localGameHandler.nextRound() : localGameHandler.continueUndercoverGame()) : socketService.nextQuestion(room.id)}
                    >
                        <Text style={styles.btnPrimaryText}>
                            { isContinueAction ? "CONTINUER" : "REJOUER" }
                        </Text>
                    </TouchableOpacity>

                    {/* Le bouton SALON ne s'affiche que si ce n'est pas une action "CONTINUER" */}
                    {!isContinueAction && (
                        <TouchableOpacity 
                            style={styles.btnSecondary} 
                            onPress={() => isLocal ? localGameHandler.backToLobby() : socketService.backToLobby(room.id)}
                        >
                            <Text style={styles.btnSecondaryText}>SALON</Text>
                        </TouchableOpacity>
                    )}
                </View>
            </Animated.View>
        );
    };

    return (
        <View style={styles.root}>
            <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor="transparent" translucent />
            <View style={StyleSheet.absoluteFill} pointerEvents="none">
                <View style={styles.bgCircleTop} />
                <View style={styles.bgCircleBottom} />
            </View>

            <SafeAreaView style={styles.safeArea}>
                <ScrollView contentContainerStyle={styles.scrollCenter} showsVerticalScrollIndicator={false}>
                    {phase === 'distribution' ? renderLocalDistribution() :
                     (phase === 'elimination_reveal' || phase === 'finished') ? renderResultPhase() : 
                     renderMainPhase()}
                </ScrollView>
            </SafeAreaView>

            <Modal transparent visible={modalVisible} animationType="fade">
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <Text style={styles.modalPseudo}>{modalContent.pseudo}, ton mot est :</Text>
                        <Text style={styles.modalWord}>{modalContent.word}</Text>
                        <TouchableOpacity style={styles.modalBtn} onPress={() => setModalVisible(false)}>
                            <Text style={styles.modalBtnText}>J'AI COMPRIS</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>
        </View>
    );
}

const createStyles = (theme: any) => StyleSheet.create({
    root: { flex: 1, backgroundColor: theme.background },
    safeArea: { flex: 1 },
    scrollCenter: { flexGrow: 1, justifyContent: 'center', paddingVertical: 40 },
    mainContent: { alignItems: 'center', width: '100%', paddingHorizontal: 25 },
    bgCircleTop: { position: 'absolute', top: -100, left: -50, width: 350, height: 350, borderRadius: 175, backgroundColor: GAME_COLOR, opacity: 0.05 },
    bgCircleBottom: { position: 'absolute', bottom: -80, right: -50, width: 300, height: 300, borderRadius: 150, backgroundColor: theme.accent, opacity: 0.04 },
    header: { 
        alignItems: 'center', 
        width: '100%', 
        marginBottom: 20,
    },
    relaunchSmall: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 8,
        paddingHorizontal: 12,
        paddingVertical: 4,
        opacity: 0.7
    },
    relaunchSmallText: {
        fontSize: 11,
        color: theme.textSecondary,
        marginLeft: 5,
        fontWeight: '600'
    },
    badgeContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: theme.undercover, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
    badgeText: { color: theme.background, fontWeight: 'bold', fontSize: 12, marginLeft: 6 },

    distribHeader: { alignItems: 'center', marginBottom: 20 },
    instruction: { color: theme.textSecondary, fontSize: 17, textAlign: 'center', marginTop: 15, fontWeight: '600' },
    
    secretCard: {
        width: '100%', minHeight: 220, backgroundColor: theme.card, borderRadius: 30,
        justifyContent: 'center', alignItems: 'center', marginBottom: 25,
        borderWidth: 2, borderColor: theme.border, elevation: 8, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 10
    },
    secretCardRevealed: { borderColor: GAME_COLOR },
    secretHidden: { alignItems: 'center' },
    tapReveal: { marginTop: 15, color: theme.textSecondary, fontWeight: '900', fontSize: 13, letterSpacing: 1 },
    secretContent: { alignItems: 'center', padding: 20 },
    secretLabel: { color: theme.textSecondary, fontSize: 15, fontWeight: '700', marginBottom: 15 },
    secretWord: { color: theme.text, fontSize: 40, fontWeight: '900', textTransform: 'uppercase', textAlign: 'center' },
    tapHint: { color: theme.textSecondary, marginTop: 20, fontSize: 12, fontStyle: 'italic' },

    btnFullWidth: { backgroundColor: GAME_COLOR, width: '100%', paddingVertical: 18, borderRadius: 20, alignItems: 'center', elevation: 4 },
    actionButtonsContainer: { width: '100%', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 },
    btnPrimary: { backgroundColor: theme.undercover, flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 16, borderRadius: 25, marginRight: 10, shadowColor: theme.undercover, shadowOffset: {width:0, height:4}, shadowOpacity: 0.3, shadowRadius: 8, elevation: 6 },
    btnPrimaryText: { color: theme.background, fontWeight: '900', fontSize: 14, letterSpacing: 0.5 },
    btnSecondary: { flex: 0.6, paddingVertical: 16, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: theme.border, borderRadius: 25 },
    btnSecondaryText: { color: theme.textSecondary, fontWeight: 'bold', fontSize: 13 },
    
    recallContainer: { width: '100%', backgroundColor: theme.card, borderRadius: 20, marginBottom: 30, borderWidth: 1, borderColor: theme.border, overflow: 'hidden' },
    recallHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 15 },
    row: { flexDirection: 'row', alignItems: 'center' },
    recallText: { color: theme.text, fontSize: 14, fontWeight: '700' },
    recallGrid: { padding: 18, borderTopWidth: 1, borderTopColor: theme.border, backgroundColor: theme.background + '40' },
    recallHint: { fontSize: 11, color: theme.textSecondary, textAlign: 'center', marginBottom: 15, fontStyle: 'italic' },
    miniPlayersRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'center' },
    miniPlayerBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 12, backgroundColor: theme.card, borderWidth: 1, borderColor: theme.border, elevation: 2 },
    miniPlayerText: { fontSize: 13, color: theme.text, fontWeight: '800' },

    voteSection: { width: '100%', alignItems: 'center' },
    voteTitle: { color: theme.text, fontSize: 18, fontWeight: '900', marginBottom: 25 },
    playersGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 20 },
    playerVoteItem: { alignItems: 'center', width: (width - 100) / 3 },
    playerPseudo: { marginTop: 10, color: theme.text, fontWeight: '600', fontSize: 13 },
    eliminatedBadge: { position: 'absolute', top: -5, right: 5, backgroundColor: theme.danger, width: 22, height: 22, borderRadius: 11, justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: theme.background },

    resultCardNatural: { width: '100%', backgroundColor: theme.card, borderRadius: 30, padding: 30, alignItems: 'center', borderWidth: 1, borderColor: theme.border, marginBottom: 30 },
    statusIconFloat: { position: 'absolute', top: -30, backgroundColor: theme.background, width: 60, height: 60, borderRadius: 30, justifyContent: 'center', alignItems: 'center', borderWidth: 3 },
    resultBigTitleNatural: { fontSize: 22, fontWeight: '900', marginTop: 20, marginBottom: 25 },
    eliminatedBox: { alignItems: 'center', marginBottom: 10 },
    eliminatedName: { fontSize: 24, fontWeight: 'bold', color: theme.text },
    roleLabel: { marginTop: 8, paddingHorizontal: 12, paddingVertical: 4, borderRadius: 10 },
    roleLabelText: { fontSize: 12, fontWeight: '800', letterSpacing: 1 },
    revealSection: { width: '100%', alignItems: 'center' },
    revealTitle: { fontSize: 11, fontWeight: '800', color: theme.textSecondary, marginBottom: 15, letterSpacing: 1 },
    divider: { height: 1, width: '100%', backgroundColor: theme.border, marginVertical: 20 },
    wordsRow: { flexDirection: 'row', justifyContent: 'space-around', width: '100%' },
    wordItem: { alignItems: 'center' },
    wordLabel: { fontSize: 9, fontWeight: 'bold', color: theme.textSecondary, marginBottom: 6 },
    wordValue: { fontSize: 16, fontWeight: '900', color: theme.text, textAlign: 'center' },

    modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.8)', justifyContent: 'center', alignItems: 'center' },
    modalContent: { width: '80%', backgroundColor: theme.card, borderRadius: 25, padding: 30, alignItems: 'center', borderWidth: 2, borderColor: GAME_COLOR },
    modalPseudo: { color: theme.textSecondary, fontSize: 14, marginBottom: 10 },
    modalWord: { color: theme.text, fontSize: 32, fontWeight: '900', textTransform: 'uppercase', marginBottom: 25 },
    modalBtn: { backgroundColor: GAME_COLOR, paddingHorizontal: 30, paddingVertical: 12, borderRadius: 15 },
    modalBtnText: { color: '#000', fontWeight: '900' }
});