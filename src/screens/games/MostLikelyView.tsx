import React, { useEffect, useRef, useMemo } from 'react';
import { 
    View, 
    Text, 
    StyleSheet, 
    TouchableOpacity, 
    Dimensions, 
    Animated,
    StatusBar,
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
import { useThemeStore } from '../../store/themeStore';

const { width } = Dimensions.get('window');

export default function MostLikelyView({ room, hasVoted, onVote }: any) {
    const isDark = useThemeStore((state) => state.isDarkMode);
    const theme = Colors[isDark ? 'dark' : 'light'];
    const styles = useMemo(() => createStyles(theme), [theme]);

    const { currentQuestion, roundResults, isLocal, isHost } = useGameStore();

    const fadeAnim = useRef(new Animated.Value(0)).current;
    const scaleAnim = useRef(new Animated.Value(0.95)).current;

    useEffect(() => {
        Animated.parallel([
            Animated.timing(fadeAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
            Animated.spring(scaleAnim, { toValue: 1, friction: 8, tension: 40, useNativeDriver: true }),
        ]).start();
    }, [currentQuestion, isLocal]);

    const handleNext = () => {
        if (isLocal) localGameHandler.nextRound();
        else socketService.nextQuestion(room.id);
    };

    const handleBackToLobby = () => {
        if (isLocal) localGameHandler.backToLobby();
        else socketService.backToLobby(room.id);
    };

    const renderVotingPhase = () => {
        if (!isLocal && hasVoted && !roundResults) {
            return (
                <View style={styles.waitingContainer}>
                    <View style={styles.checkCircle}>
                        <Ionicons name="checkmark" size={40} color={theme.background} />
                    </View>
                    <Text style={styles.waitingTitle}>Vote enregistré !</Text>
                    <Text style={styles.waitingSub}>En attente des autres joueurs...</Text>
                    <ActivityIndicator size="small" color={theme.most_likely} style={{marginTop: 20}}/>
                </View>
            );
        }

        return (
            <ScrollView contentContainerStyle={styles.scrollCenter} showsVerticalScrollIndicator={false}>
                <Animated.View style={[styles.mainContent, { opacity: fadeAnim, transform: [{ scale: scaleAnim }] }]}>
                    
                    <View style={styles.header}>
                        <View style={styles.badgeContainer}>
                            <Ionicons name="finger-print-outline" size={16} color={theme.background} />
                            <Text style={styles.badgeText}> BALANCE TON POTE</Text>
                        </View>
                    </View>

                    <View style={styles.questionCard}>
                        <Text style={styles.qMarkTopLeft}>“</Text>
                        <Text style={styles.qMarkBottomRight}>”</Text>
                        <Text style={styles.questionText}>
                            {currentQuestion?.text || "Chargement..."}
                        </Text>
                    </View>

                    {isLocal ? (
                        <View style={styles.localDebateSection}>
                            <Text style={styles.debateTitle}>C'EST L'HEURE DU JUGEMENT !</Text>
                            <Text style={styles.instructionLocal}>
                                Débattez ensemble et désignez celui qui correspond le mieux à cette description.
                            </Text>
                            
                            <View style={styles.actionButtonsContainer}>
                                <TouchableOpacity style={styles.btnPrimary} onPress={handleNext} activeOpacity={0.8}>
                                    <Text style={styles.btnPrimaryText}>SUIVANT</Text>
                                </TouchableOpacity>

                                <TouchableOpacity style={styles.btnSecondary} onPress={handleBackToLobby}>
                                    <Text style={styles.btnSecondaryText}>SALON</Text>
                                </TouchableOpacity>
                            </View>
                        </View>
                    ) : (
                        <>
                            <Text style={styles.instruction}>Tape sur le joueur qui correspond le mieux</Text>
                            <View style={styles.playersGrid}>
                                {room?.players.map((item: any) => (
                                    <TouchableOpacity key={item.id} style={styles.playerItem} onPress={() => onVote(item.id)} activeOpacity={0.7}>
                                        <View style={styles.avatarWrapper}>
                                            <Avatar avatarId={item.avatar} size={75} /> 
                                            <View style={[styles.actionBadge, hasVoted && styles.actionBadgeSelected]}>
                                                <Ionicons name={hasVoted ? "checkmark" : "finger-print"} size={14} color="#FFF" />
                                            </View>
                                        </View>
                                        <Text style={styles.pseudo} numberOfLines={1}>{item.pseudo}</Text>
                                    </TouchableOpacity>
                                ))}
                            </View>
                        </>
                    )}
                </Animated.View>
            </ScrollView>
        );
    };

    const renderResultPhase = () => {
        const scores = roundResults?.scores || {};
        const sortedPlayers = [...room.players].sort((a: any, b: any) => (scores[b.id] || 0) - (scores[a.id] || 0));
        const winner = sortedPlayers[0];
        const winnerVotes = scores[winner.id] || 0;
        const others = sortedPlayers.slice(1).filter((p: any) => (scores[p.id] || 0) > 0);

        return (
            <ScrollView contentContainerStyle={styles.scrollCenter} showsVerticalScrollIndicator={false}>
                <Animated.View style={[styles.mainContent, { opacity: fadeAnim, transform: [{ scale: scaleAnim }] }]}>
                    <View style={styles.resultCardNatural}>
                        <View style={[styles.statusIconFloat, { borderColor: theme.most_likely }]}>
                            <Ionicons name="trophy" size={32} color={theme.most_likely} />
                        </View>
                        <Text style={[styles.resultBigTitleNatural, { color: theme.most_likely }]}>VERDICT RENDU !</Text>
                        <View style={styles.resultAvatarWrapper}><Avatar avatarId={winner.avatar} size={110} /></View>
                        <Text style={styles.resultPseudo}>{winner.pseudo}</Text>
                        <View style={styles.scoreBadgeNatural}><Text style={styles.scoreBadgeText}>{winnerVotes} votes reçus</Text></View>
                        {others.length > 0 && (
                            <>
                                <View style={styles.divider} /><Text style={styles.othersLabel}>Complices du chaos :</Text>
                                <View style={styles.othersRow}>
                                    {others.map((p: any) => (
                                        <View key={p.id} style={styles.otherPlayerItem}>
                                            <Avatar avatarId={p.avatar} size={40} />
                                            <View style={styles.otherVoteBadge}><Text style={styles.otherVoteText}>{scores[p.id]}</Text></View>
                                        </View>
                                    ))}
                                </View>
                            </>
                        )}
                    </View>
                    {isHost && (
                        <View style={styles.actionButtonsContainer}>
                            <TouchableOpacity style={styles.btnPrimary} onPress={handleNext} activeOpacity={0.8}><Text style={styles.btnPrimaryText}>SUIVANT</Text></TouchableOpacity>
                            <TouchableOpacity style={styles.btnSecondary} onPress={handleBackToLobby}><Text style={styles.btnSecondaryText}>SALON</Text></TouchableOpacity>
                        </View>
                    )}
                </Animated.View>
            </ScrollView>
        );
    };

    return (
        <View style={styles.root}>
            <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor="transparent" translucent />
            <View style={StyleSheet.absoluteFill}>
                <View style={styles.bgCircleTop} /><View style={styles.bgCircleBottom} />
            </View>
            <SafeAreaView style={styles.safeArea}>
                {roundResults && !isLocal ? renderResultPhase() : renderVotingPhase()}
            </SafeAreaView>
        </View>
    );
}

const createStyles = (theme: any) => StyleSheet.create({
    root: { flex: 1, backgroundColor: theme.background },
    safeArea: { flex: 1, backgroundColor: 'transparent' },
    scrollCenter: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', paddingBottom: 40, paddingTop: 20 },
    mainContent: { width: '100%', alignItems: 'center', paddingHorizontal: 20 },
    bgCircleTop: { position: 'absolute', top: -100, left: -50, width: 350, height: 350, borderRadius: 175, backgroundColor: theme.most_likely, opacity: 0.06 },
    bgCircleBottom: { position: 'absolute', bottom: -80, right: -50, width: 300, height: 300, borderRadius: 150, backgroundColor: theme.success, opacity: 0.04 },
    header: { marginBottom: 25 },
    badgeContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: theme.most_likely, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
    badgeText: { color: theme.background, fontWeight: 'bold', fontSize: 12 },
    questionCard: {
        backgroundColor: theme.card, width: '100%', paddingVertical: 45, paddingHorizontal: 30,
        borderRadius: 24, alignItems: 'center', justifyContent: 'center', marginBottom: 25,
        borderWidth: 1, borderColor: theme.border, position: 'relative',
        shadowColor: "#000", shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.1, shadowRadius: 20, elevation: 8
    },
    qMarkTopLeft: { position: 'absolute', top: 10, left: 15, color: theme.most_likely, opacity: 0.1, fontSize: 60, fontWeight: '900' },
    qMarkBottomRight: { position: 'absolute', bottom: 10, right: 15, color: theme.most_likely, opacity: 0.1, fontSize: 60, fontWeight: '900' },
    questionText: { color: theme.text, fontSize: 26, fontWeight: '800', textAlign: 'center', lineHeight: 34 },
    localDebateSection: { width: '100%', alignItems: 'center' },
    debateTitle: { color: theme.most_likely, fontSize: 18, fontWeight: '900', letterSpacing: 1.5, marginBottom: 10 },
    instructionLocal: { color: theme.textSecondary, fontSize: 15, fontWeight: '600', lineHeight: 22, textAlign: 'center', marginBottom: 30, paddingHorizontal: 10 },
    instruction: { color: theme.textSecondary, fontSize: 13, fontWeight: '600', marginBottom: 20, textTransform: 'uppercase', letterSpacing: 1, textAlign: 'center' },
    playersGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 20, width: '100%' },
    playerItem: { alignItems: 'center', width: width / 3.8, marginBottom: 15 },
    avatarWrapper: { position: 'relative', marginBottom: 10, shadowColor: "#000", shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 5 },
    actionBadge: { position: 'absolute', bottom: 0, right: 0, backgroundColor: theme.most_likely, width: 24, height: 24, borderRadius: 12, justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: theme.background },
    actionBadgeSelected: { backgroundColor: theme.success },
    pseudo: { color: theme.text, fontWeight: '700', fontSize: 13, textAlign: 'center' },
    waitingContainer: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    checkCircle: { width: 80, height: 80, borderRadius: 40, backgroundColor: theme.success, justifyContent: 'center', alignItems: 'center', marginBottom: 20, shadowColor: theme.success, shadowOpacity: 0.4, shadowRadius: 15 },
    waitingTitle: { color: theme.text, fontSize: 24, fontWeight: '900', marginBottom: 10 },
    waitingSub: { color: theme.textSecondary, fontSize: 16 },
    resultCardNatural: { width: '100%', backgroundColor: theme.card, borderRadius: 30, padding: 30, alignItems: 'center', borderWidth: 1, borderColor: theme.border, marginBottom: 50, position: 'relative' },
    statusIconFloat: { position: 'absolute', top: -30, backgroundColor: theme.background, width: 60, height: 60, borderRadius: 30, justifyContent: 'center', alignItems: 'center', borderWidth: 3 },
    resultBigTitleNatural: { fontSize: 22, fontWeight: '900', letterSpacing: 2, marginTop: 25, marginBottom: 20 },
    resultAvatarWrapper: { marginBottom: 15 },
    resultPseudo: { color: theme.text, fontSize: 22, fontWeight: '700', marginBottom: 10 },
    scoreBadgeNatural: { backgroundColor: 'rgba(255, 0, 85, 0.1)', paddingHorizontal: 12, paddingVertical: 5, borderRadius: 12 },
    scoreBadgeText: { color: theme.most_likely, fontWeight: 'bold', fontSize: 13 },
    divider: { height: 1, width: '60%', backgroundColor: theme.border, marginVertical: 20 },
    othersLabel: { color: theme.textSecondary, fontSize: 12, marginBottom: 10 },
    othersRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 15 },
    otherPlayerItem: { alignItems: 'center' },
    otherVoteBadge: { backgroundColor: theme.card, borderRadius: 10, paddingHorizontal: 6, marginTop: -10, borderWidth: 1, borderColor: theme.border },
    otherVoteText: { color: theme.text, fontSize: 10, fontWeight: 'bold' },
    actionButtonsContainer: { width: '100%', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    btnPrimary: { backgroundColor: theme.most_likely, flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 16, borderRadius: 25, marginRight: 10, shadowColor: theme.most_likely, shadowOffset: {width:0, height:4}, shadowOpacity: 0.3, shadowRadius: 8, elevation: 6 },
    btnPrimaryText: { color: '#FFF', fontWeight: '900', fontSize: 14, letterSpacing: 0.5 },
    btnSecondary: { flex: 0.6, paddingVertical: 16, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: theme.border, borderRadius: 25 },
    btnSecondaryText: { color: theme.textSecondary, fontWeight: 'bold', fontSize: 14 },
    waitingNext: { flexDirection: 'row', alignItems: 'center', marginTop: 20, opacity: 0.6 },
    loadingText: { color: theme.textSecondary, marginLeft: 10, fontSize: 14 }
});