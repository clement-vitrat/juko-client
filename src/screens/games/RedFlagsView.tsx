import React, { useEffect, useRef, useMemo } from 'react';
import { 
    View, 
    Text, 
    StyleSheet, 
    TouchableOpacity, 
    ScrollView, 
    Dimensions, 
    Animated,
    StatusBar,
    ActivityIndicator
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useGameStore } from '../../store/gameStore';
import { localGameHandler } from '../../managers/LocalGameHandler';
import { socketService } from '../../services/socketService';
import { Colors } from '../../constants/Colors';
import { useThemeStore } from '../../store/themeStore';
import Avatar from '../../components/Avatar';

const { width } = Dimensions.get('window');

export default function RedFlagsView({ room, currentQuestion, hasVoted, onVote }: any) {
    const isDark = useThemeStore((state) => state.isDarkMode);
    const theme = Colors[isDark ? 'dark' : 'light'];
    const styles = useMemo(() => createStyles(theme, isDark), [theme, isDark]);
    
    const { roundResults, isLocal, isHost } = useGameStore();

    const fadeAnim = useRef(new Animated.Value(0)).current;
    const slideAnim = useRef(new Animated.Value(20)).current;
    const scaleAnim = useRef(new Animated.Value(0.95)).current;

    useEffect(() => {
        Animated.parallel([
            Animated.timing(fadeAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
            Animated.timing(slideAnim, { toValue: 0, duration: 600, useNativeDriver: true }),
            Animated.spring(scaleAnim, { toValue: 1, friction: 8, tension: 40, useNativeDriver: true })
        ]).start();
    }, [roundResults, currentQuestion?.id]);

    const handleNext = () => {
        if (isLocal) localGameHandler.nextRound();
        else socketService.nextQuestion(room.id);
    };

    const handleBackToLobby = () => {
        if (isLocal) localGameHandler.backToLobby();
        else socketService.backToLobby(room.id);
    };

    // --- PHASE : JEU LOCAL (Fusionnée avec boutons de navigation côte à côte) ---
    const renderLocalPlay = () => {
        return (
            <ScrollView contentContainerStyle={styles.scrollCenter} showsVerticalScrollIndicator={false}>
                <Animated.View style={[styles.mainContent, { opacity: fadeAnim, transform: [{ translateY: slideAnim }, { scale: scaleAnim }] }]}>
                    
                    <View style={styles.header}>
                        <View style={styles.badgeContainer}>
                            <Ionicons name="heart-dislike-outline" size={16} color={theme.background} />
                            <Text style={styles.badgeText}>L'AMOUR À RISQUE</Text>
                        </View>
                    </View>

                    <Text style={styles.titleIntro}>Débattez de ce Date !</Text>

                    <View style={styles.cardsWrapper}>
                        <View style={[styles.card, styles.perkCard]}>
                            <Text style={[styles.cardLabel, { color: theme.success }]}>LE POINT FORT</Text>
                            <Text style={styles.perkText}>{currentQuestion?.perk || "Chargement..."}</Text>
                        </View>

                        <View style={styles.connectorContainer}>
                            <Text style={styles.connectorText}>MAIS</Text>
                        </View>

                        <View style={[styles.card, styles.flagCard]}>
                            <Text style={[styles.cardLabel, { color: theme.danger }]}>LE RED FLAG</Text>
                            <Text style={styles.flagText}>{currentQuestion?.flag || "Chargement..."}</Text>
                        </View>
                    </View>

                    <View style={styles.localOptionsRow}>
                        <View style={styles.miniOption}>
                            <Text style={styles.miniEmoji}>😍</Text>
                            <Text style={[styles.miniText, { color: theme.success }]}>JE DATE</Text>
                        </View>
                        <View style={styles.miniOption}>
                            <Text style={styles.miniEmoji}>🤮</Text>
                            <Text style={[styles.miniText, { color: theme.danger }]}>JE FUIS</Text>
                        </View>
                    </View>

                    <View style={styles.actionRowLocal}>
                        <TouchableOpacity style={styles.btnPrimarySmall} onPress={handleNext}>
                            <Text style={styles.btnPrimaryText}>SUIVANT</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.btnSecondarySmall} onPress={handleBackToLobby}>
                            <Text style={styles.btnSecondaryText}>SALON</Text>
                        </TouchableOpacity>
                    </View>

                </Animated.View>
            </ScrollView>
        );
    };

    // --- PHASE 1 : VOTE EN LIGNE ---
    const renderVotingPhase = () => {
        if (hasVoted && !roundResults) {
            return (
                <View style={styles.waitingContainer}>
                    <View style={styles.checkCircle}>
                        <Ionicons name="lock-closed" size={40} color={theme.background} />
                    </View>
                    <Text style={styles.waitingTitle}>Choix enregistré</Text>
                    <ActivityIndicator size="small" color={theme.red_flags} style={{marginTop: 20}}/>
                </View>
            );
        }

        return (
            <ScrollView contentContainerStyle={styles.scrollCenter} showsVerticalScrollIndicator={false}>
                <Animated.View style={[styles.mainContent, { opacity: fadeAnim, transform: [{ translateY: slideAnim }, { scale: scaleAnim }] }]}>
                    <View style={styles.header}>
                        <View style={styles.badgeContainer}>
                            <Ionicons name="heart-dislike-outline" size={16} color={theme.background} />
                            <Text style={styles.badgeText}>L'AMOUR À RISQUE</Text>
                        </View>
                    </View>

                    <View style={styles.cardsWrapper}>
                        <View style={[styles.card, styles.perkCard]}>
                            <Text style={[styles.cardLabel, { color: theme.success }]}>LE POINT FORT</Text>
                            <Text style={styles.perkText}>{currentQuestion?.perk}</Text>
                        </View>
                        <View style={styles.connectorContainer}><Text style={styles.connectorText}>MAIS</Text></View>
                        <View style={[styles.card, styles.flagCard]}>
                            <Text style={[styles.cardLabel, { color: theme.danger }]}>LE RED FLAG</Text>
                            <Text style={styles.flagText}>{currentQuestion?.flag}</Text>
                        </View>
                    </View>

                    <View style={styles.actionsRow}>
                        <TouchableOpacity style={[styles.actionBtn, styles.btnDate]} onPress={() => onVote('DATE')}>
                            <Text style={styles.emoji}>😍</Text>
                            <Text style={[styles.btnLabel, { color: theme.success }]}>JE DATE</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={[styles.actionBtn, styles.btnRun]} onPress={() => onVote('RUN')}>
                            <Text style={styles.emoji}>🤮</Text>
                            <Text style={[styles.btnLabel, { color: theme.danger }]}>JE FUIS</Text>
                        </TouchableOpacity>
                    </View>
                </Animated.View>
            </ScrollView>
        );
    };

    // --- PHASE 2 : RÉSULTATS EN LIGNE ---
    const renderResultPhase = () => {
        const votes = roundResults?.votes || {};
        const daters: any[] = [];
        const runners: any[] = [];
        room.players.forEach((p: any) => {
            if (votes[p.id] === 'DATE') daters.push(p);
            else if (votes[p.id] === 'RUN') runners.push(p);
        });

        return (
            <ScrollView contentContainerStyle={styles.scrollCenter} showsVerticalScrollIndicator={false}>
                <Animated.View style={[styles.mainContent, { opacity: fadeAnim, transform: [{ scale: scaleAnim }] }]}>
                    <View style={styles.header}>
                        <View style={[styles.badgeContainer, { backgroundColor: theme.red_flags }]}>
                            <Text style={styles.badgeText}>BILAN DU DATE</Text>
                        </View>
                    </View>

                    <View style={styles.columnsContainer}>
                        <View style={[styles.column, { borderColor: theme.success }]}>
                            <Text style={styles.columnTitleSmall}>JE DATE</Text>
                            {daters.map(p => (
                                <View key={p.id} style={styles.playerRow}>
                                    <Avatar avatarId={p.avatar} size={25} />
                                    <Text style={styles.playerRowName} numberOfLines={1}>{p.pseudo}</Text>
                                </View>
                            ))}
                        </View>
                        <View style={[styles.column, { borderColor: theme.danger }]}>
                            <Text style={styles.columnTitleSmall}>JE FUIS</Text>
                            {runners.map(p => (
                                <View key={p.id} style={styles.playerRow}>
                                    <Avatar avatarId={p.avatar} size={25} />
                                    <Text style={styles.playerRowName} numberOfLines={1}>{p.pseudo}</Text>
                                </View>
                            ))}
                        </View>
                    </View>

                    <View style={styles.actionRowLocal}>
                        <TouchableOpacity style={styles.btnPrimarySmall} onPress={handleNext}><Text style={styles.btnPrimaryText}>REJOUER</Text></TouchableOpacity>
                        <TouchableOpacity style={styles.btnSecondarySmall} onPress={handleBackToLobby}><Text style={styles.btnSecondaryText}>SALON</Text></TouchableOpacity>
                    </View>
                </Animated.View>
            </ScrollView>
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
                {isLocal ? renderLocalPlay() : (roundResults ? renderResultPhase() : renderVotingPhase())}
            </SafeAreaView>
        </View>
    );
}

const createStyles = (theme: any, isDark: boolean) => StyleSheet.create({
    root: { flex: 1, backgroundColor: theme.background },
    safeArea: { flex: 1 },
    scrollCenter: { flexGrow: 1, justifyContent: 'center', paddingBottom: 40, paddingTop: 20 },
    mainContent: { width: '100%', alignItems: 'center', paddingHorizontal: 25 },
    bgCircleTop: { position: 'absolute', top: -100, left: -50, width: 350, height: 350, borderRadius: 175, backgroundColor: theme.red_flags, opacity: 0.05 },
    bgCircleBottom: { position: 'absolute', bottom: -80, right: -50, width: 300, height: 300, borderRadius: 150, backgroundColor: theme.success, opacity: 0.04 },
    header: { marginBottom: 15 },
    badgeContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: theme.red_flags, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
    badgeText: { color: theme.background, fontWeight: 'bold', fontSize: 11, letterSpacing: 1, marginLeft: 6 },
    titleIntro: { color: theme.textSecondary, fontSize: 14, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 25 },
    cardsWrapper: { width: '100%', marginBottom: 30 },
    card: { width: '100%', paddingVertical: 18, paddingHorizontal: 20, borderRadius: 24, alignItems: 'center', justifyContent: 'center', minHeight: 110, borderWidth: 1, backgroundColor: theme.card, elevation: 4 },
    cardLabel: { fontSize: 10, fontWeight: '900', letterSpacing: 1, marginBottom: 8 },
    perkCard: { borderColor: 'rgba(74, 222, 128, 0.3)' },
    perkText: { color: theme.text, fontSize: 19, fontWeight: '700', textAlign: 'center' },
    flagCard: { borderColor: 'rgba(255, 69, 58, 0.3)' },
    flagText: { color: theme.text, fontSize: 19, fontWeight: '700', textAlign: 'center' },
    connectorContainer: { alignItems: 'center', justifyContent: 'center', marginVertical: 12 },
    connectorText: { color: theme.textSecondary, fontSize: 13, fontWeight: '900' },
    localOptionsRow: { flexDirection: 'row', gap: 40, marginBottom: 35, marginTop: 10 },
    miniOption: { alignItems: 'center' },
    miniEmoji: { fontSize: 24, marginBottom: 5 },
    miniText: { fontWeight: '900', fontSize: 12 },
    actionRowLocal: { flexDirection: 'row', width: '100%', justifyContent: 'space-between', gap: 12 },
    btnPrimarySmall: { backgroundColor: theme.red_flags, flex: 1.5, paddingVertical: 18, borderRadius: 25, alignItems: 'center', justifyContent: 'center', elevation: 3 },
    btnPrimaryText: { color: theme.background, fontWeight: '900', fontSize: 14 },
    btnSecondarySmall: { flex: 1, paddingVertical: 18, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: theme.border, borderRadius: 25 },
    btnSecondaryText: { color: theme.textSecondary, fontWeight: '800', fontSize: 13 },
    actionsRow: { flexDirection: 'row', gap: 15, width: '100%' },
    actionBtn: { flex: 1, height: 160, borderRadius: 24, justifyContent: 'center', alignItems: 'center', borderWidth: 1, backgroundColor: theme.card },
    btnDate: { borderBottomWidth: 4, borderBottomColor: theme.success },
    btnRun: { borderBottomWidth: 4, borderBottomColor: theme.danger },
    emoji: { fontSize: 50, marginBottom: 15 },
    btnLabel: { fontSize: 16, fontWeight: '900' },
    waitingContainer: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    checkCircle: { width: 80, height: 80, borderRadius: 40, backgroundColor: theme.red_flags, justifyContent: 'center', alignItems: 'center', marginBottom: 20 },
    waitingTitle: { color: theme.text, fontSize: 24, fontWeight: '900' },
    columnsContainer: { flexDirection: 'row', width: '100%', gap: 15, marginBottom: 30 },
    column: { flex: 1, backgroundColor: theme.card, borderRadius: 20, borderWidth: 1, padding: 15 },
    columnTitleSmall: { fontWeight: '900', fontSize: 12, marginBottom: 15, textAlign: 'center' },
    playerRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
    playerRowName: { color: theme.text, marginLeft: 10, fontSize: 13, flex: 1 },
});