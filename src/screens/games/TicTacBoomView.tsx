import React, { useState, useEffect, useRef, useMemo } from 'react';
import { 
    View, 
    Text, 
    StyleSheet, 
    TextInput, 
    TouchableOpacity, 
    Vibration, 
    Animated, 
    Dimensions,
    StatusBar, 
    ActivityIndicator,
    ScrollView,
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

// COULEUR OFFICIELLE DU JEU TIC TAC BOOM
const GAME_COLOR = '#FF4500'; 

export default function TicTacBoomView({ room }: any) {
    const isDark = useThemeStore((state) => state.isDarkMode);
    const theme = Colors[isDark ? 'dark' : 'light'];
    const styles = useMemo(() => createStyles(theme), [theme]);

    const { tickTockState, roundResults, isLocal } = useGameStore();
    const { user } = useUserStore();
    
    const [word, setWord] = useState("");
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const pulseAnim = useRef(new Animated.Value(1)).current;
    const timerWidth = useRef(new Animated.Value(1)).current;

    useEffect(() => {
        Animated.timing(fadeAnim, { toValue: 1, duration: 600, useNativeDriver: true }).start();
        Animated.loop(
            Animated.sequence([
                Animated.timing(pulseAnim, { toValue: 1.05, duration: 800, useNativeDriver: true }),
                Animated.timing(pulseAnim, { toValue: 1, duration: 800, useNativeDriver: true }),
            ])
        ).start();
    }, [tickTockState?.activePlayerId, roundResults]);

    useEffect(() => {
        if (tickTockState && !tickTockState.isExploded && !roundResults) {
            timerWidth.setValue(1);
            Animated.timing(timerWidth, {
                toValue: 0,
                duration: 12000,
                useNativeDriver: false,
            }).start();
        }
    }, [tickTockState?.activePlayerId, tickTockState?.syllable]);

    if (!tickTockState && !roundResults) return null;

    const activePlayerId = tickTockState?.activePlayerId;
    const activePlayer = room.players.find((p: any) => p.id === activePlayerId);
    const isMyTurn = isLocal || (user?.uid === activePlayerId);

    const handleAction = () => {
        if (isLocal) {
            localGameHandler.handleTickTockInput("PASS");
            Vibration.vibrate(70);
        } else {
            if (!word.trim()) return;
            socketService.submitTickTockWord(room.id, word);
            setWord("");
        }
    };

    const handleBack = () => {
        if (isLocal) localGameHandler.backToLobby();
        else socketService.backToLobby(room.id);
    };

    // --- RÉSULTATS ---
    if (roundResults) {
        const winner = room.players.find((p: any) => p.id === roundResults.winnerId);
        return (
            <View style={styles.root}>
                <View style={StyleSheet.absoluteFill} pointerEvents="none">
                    <View style={styles.bgCircleTop} />
                    <View style={styles.bgCircleBottom} />
                </View>
                <SafeAreaView style={styles.safeArea}>
                    <View style={styles.centerContainer}>
                        <View style={styles.resultCardNatural}>
                            <View style={[styles.statusIconFloat, { borderColor: theme.success }]}>
                                <Ionicons name="trophy" size={32} color={theme.success} />
                            </View>
                            <Text style={[styles.resultBigTitleNatural, { color: theme.success }]}>VAINQUEUR</Text>
                            <Avatar avatarId={winner?.avatar} size={110} />
                            <Text style={styles.resultPseudo}>{winner?.pseudo}</Text>
                            <View style={styles.divider} />
                            <Text style={styles.recallText}>Dernier survivant de la bombe !</Text>
                        </View>

                        <View style={styles.actionRowLocal}>
                            <TouchableOpacity style={styles.btnPrimarySmall} onPress={() => isLocal ? localGameHandler.startTickTockRound() : socketService.nextQuestion(room.id)}>
                                <Text style={styles.btnPrimaryTextSmall}>REJOUER</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={styles.btnSecondarySmall} onPress={handleBack}>
                                <Text style={styles.btnSecondaryTextSmall}>SALON</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </SafeAreaView>
            </View>
        );
    }

    // --- PAGE BOOOOM ---
    if (tickTockState?.isExploded) {
        const lives = tickTockState.playerLives?.[activePlayerId] ?? 0;
        // Un joueur n'est éliminé que si ses vies tombent en dessous de 0
        const isEliminated = lives < 0; 

        return (
            <View style={[styles.root, { backgroundColor: GAME_COLOR }]}>
                <SafeAreaView style={styles.centerAll}>
                    <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
                        <Ionicons name="nuclear" size={100} color="#FFF" />
                    </Animated.View>
                    <Text style={styles.boomMainText}>BOOOOM !</Text>
                    <Avatar avatarId={activePlayer?.avatar} size={110} />
                    <Text style={styles.boomPseudo}>{activePlayer?.pseudo}</Text>
                    <View style={styles.lifeStatusBox}>
                        <Text style={styles.boomSub}>{isEliminated ? "ÉLIMINÉ !" : "A PERDU UNE VIE"}</Text>
                        <View style={styles.heartsRowLarge}>
                            {[...Array(2)].map((_, i) => (
                                <Ionicons key={i} name={i < lives ? "heart" : "heart-outline"} size={24} color="#FFF" />
                            ))}
                        </View>
                    </View>
                </SafeAreaView>
            </View>
        );
    }

    // --- PHASE DE JEU ---
    return (
        <View style={styles.root}>
            <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} translucent backgroundColor="transparent" />
            <View style={StyleSheet.absoluteFill} pointerEvents="none">
                <View style={styles.bgCircleTop} />
                <View style={styles.bgCircleBottom} />
            </View>

            <SafeAreaView style={styles.safeArea}>
                <View style={styles.centerContainer}>
                    <View style={styles.header}>
                        <View style={styles.badgeContainer}>
                            <Ionicons name="hourglass-outline" size={16} color={theme.background} />
                            <Text style={styles.badgeText}>TIC TAC BOOM</Text>
                        </View>
                    </View>

                    <View style={styles.playersGridCompact}>
                        {room.players.map((p: any) => {
                            const lives = tickTockState.playerLives?.[p.id] ?? 2;
                            const isActive = activePlayerId === p.id;
                            const isEliminated = lives < 0; // Seul < 0 est éliminé
                            return (
                                <View key={p.id} style={styles.playerItemMini}>
                                    <View style={[
                                        styles.avatarWrapper, 
                                        isActive && !isEliminated && styles.activeAvatarBorder,
                                        isEliminated && { opacity: 0.3 }
                                    ]}>
                                        <Avatar avatarId={p.avatar} size={45} />
                                        {isEliminated && (
                                            <View style={styles.crossOverlay}>
                                                <Ionicons name="close" size={30} color={theme.danger} />
                                            </View>
                                        )}
                                    </View>
                                    <Text style={styles.miniPseudo} numberOfLines={1}>{p.pseudo}</Text>
                                    <View style={styles.heartsRowSmall}>
                                        {[...Array(2)].map((_, i) => (
                                            <Ionicons key={i} name={i < lives ? "heart" : "heart-outline"} size={8} color={GAME_COLOR} />
                                        ))}
                                    </View>
                                </View>
                            );
                        })}
                    </View>

                    <View style={styles.centralCard}>
                        <Text style={styles.cardLabel}>TROUVE UN MOT AVEC :</Text>
                        <Text style={styles.syllableBig}>{tickTockState.syllable}</Text>
                        <View style={styles.timerTrack}>
                            <Animated.View style={[
                                styles.timerFill, 
                                { width: timerWidth.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }
                            ]} />
                        </View>
                    </View>

                    <View style={styles.footerAction}>
                        {isMyTurn ? (
                            <View style={styles.myTurnContainer}>
                                {isLocal ? (
                                    <TouchableOpacity style={styles.btnActionLarge} onPress={handleAction} activeOpacity={0.9}>
                                        <Text style={styles.btnActionText}>MOT TROUVÉ !</Text>
                                    </TouchableOpacity>
                                ) : (
                                    <View style={styles.inputBox}>
                                        <TextInput
                                            style={styles.input}
                                            value={word}
                                            onChangeText={setWord}
                                            placeholder="Tape ici..."
                                            placeholderTextColor={theme.textSecondary}
                                            autoCapitalize="characters"
                                            onSubmitEditing={handleAction}
                                        />
                                        <TouchableOpacity style={[styles.btnSubmit, {backgroundColor: GAME_COLOR}]} onPress={handleAction}>
                                            <Ionicons name="arrow-up" size={24} color={theme.background} />
                                        </TouchableOpacity>
                                    </View>
                                )}
                            </View>
                        ) : (
                            <View style={styles.waitingBox}>
                                <ActivityIndicator color={GAME_COLOR} />
                                <Text style={styles.waitingText}>La bombe est chez {activePlayer?.pseudo}...</Text>
                            </View>
                        )}
                    </View>
                </View>
            </SafeAreaView>
        </View>
    );
}

const createStyles = (theme: any) => StyleSheet.create({
    root: { flex: 1, backgroundColor: theme.background },
    safeArea: { flex: 1 },
    centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 25 },
    centerAll: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    bgCircleTop: { position: 'absolute', top: -100, left: -50, width: 350, height: 350, borderRadius: 175, backgroundColor: GAME_COLOR, opacity: 0.05 },
    bgCircleBottom: { position: 'absolute', bottom: -80, right: -50, width: 300, height: 300, borderRadius: 150, backgroundColor: theme.accent, opacity: 0.04 },
    header: { marginBottom: 20 },
    badgeContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: GAME_COLOR, paddingHorizontal: 15, paddingVertical: 6, borderRadius: 20 },
    badgeText: { color: theme.background, fontWeight: 'bold', fontSize: 11, letterSpacing: 1, marginLeft: 6 },
    
    playersGridCompact: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 15, marginBottom: 30 },
    playerItemMini: { alignItems: 'center', width: 60 },
    avatarWrapper: { padding: 3, borderRadius: 30, borderWidth: 2, borderColor: 'transparent', position: 'relative', alignItems: 'center', justifyContent: 'center' },
    activeAvatarBorder: { borderColor: GAME_COLOR },
    crossOverlay: { position: 'absolute', zIndex: 10, justifyContent: 'center', alignItems: 'center' },
    miniPseudo: { fontSize: 9, color: theme.textSecondary, fontWeight: '700', marginTop: 4, textAlign: 'center' },
    heartsRowSmall: { flexDirection: 'row', gap: 2, marginTop: 2 },

    centralCard: { 
        backgroundColor: theme.card, width: '100%', paddingVertical: 40, borderRadius: 35, 
        alignItems: 'center', marginBottom: 40, borderWidth: 1, borderColor: theme.border,
        shadowColor: "#000", shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.1, shadowRadius: 15, elevation: 8
    },
    cardLabel: { color: theme.textSecondary, fontSize: 12, fontWeight: '800', letterSpacing: 1.5, marginBottom: 10 },
    syllableBig: { color: theme.text, fontSize: 80, fontWeight: '900', textTransform: 'uppercase' },
    timerTrack: { width: '70%', height: 8, backgroundColor: theme.border, borderRadius: 4, marginTop: 30, overflow: 'hidden' },
    timerFill: { height: '100%', backgroundColor: GAME_COLOR },

    footerAction: { width: '100%', alignItems: 'center' },
    myTurnContainer: { width: '100%', alignItems: 'center' },
    btnActionLarge: { 
        backgroundColor: GAME_COLOR, width: '100%', paddingVertical: 22, borderRadius: 25, 
        justifyContent: 'center', alignItems: 'center', elevation: 6
    },
    btnActionText: { color: theme.background, fontSize: 20, fontWeight: '900', letterSpacing: 1 },
    inputBox: { flexDirection: 'row', width: '100%', gap: 10 },
    input: { flex: 1, backgroundColor: theme.card, borderRadius: 20, paddingHorizontal: 20, fontSize: 18, color: theme.text, fontWeight: '700', borderWidth: 1, borderColor: theme.border },
    btnSubmit: { width: 60, height: 60, borderRadius: 20, justifyContent: 'center', alignItems: 'center' },
    waitingBox: { alignItems: 'center' },
    waitingText: { color: theme.textSecondary, marginTop: 10, fontWeight: '700', fontSize: 13 },
    
    boomMainText: { color: '#FFF', fontSize: 50, fontWeight: '900', marginVertical: 25, letterSpacing: 2 },
    boomPseudo: { color: '#FFF', fontSize: 28, fontWeight: '800', marginTop: 15 },
    lifeStatusBox: { alignItems: 'center', marginTop: 20 },
    boomSub: { color: 'rgba(255,255,255,0.9)', fontSize: 14, fontWeight: '900', marginBottom: 15, letterSpacing: 1 },
    heartsRowLarge: { flexDirection: 'row', gap: 12 },

    resultCardNatural: { 
        width: '100%', backgroundColor: theme.card, borderRadius: 30, padding: 35, 
        alignItems: 'center', borderWidth: 1, borderColor: theme.border, marginBottom: 40, position: 'relative' 
    },
    statusIconFloat: { 
        position: 'absolute', top: -35, backgroundColor: theme.background, width: 70, height: 70, 
        borderRadius: 35, justifyContent: 'center', alignItems: 'center', borderWidth: 3 
    },
    resultBigTitleNatural: { fontSize: 24, fontWeight: '900', marginTop: 25, marginBottom: 25, letterSpacing: 1 },
    resultPseudo: { color: theme.text, fontSize: 28, fontWeight: '800', marginBottom: 10 },
    divider: { height: 1, width: '60%', backgroundColor: theme.border, marginVertical: 20 },
    recallText: { color: theme.textSecondary, fontStyle: 'italic', fontSize: 14 },
    actionRowLocal: { flexDirection: 'row', width: '100%', justifyContent: 'space-between', gap: 12 },
    btnPrimarySmall: { backgroundColor: GAME_COLOR, flex: 1.5, paddingVertical: 18, borderRadius: 25, alignItems: 'center', justifyContent: 'center', elevation: 4 },
    btnPrimaryTextSmall: { color: theme.background, fontWeight: '900', fontSize: 14 },
    btnSecondarySmall: { flex: 1, paddingVertical: 18, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: theme.border, borderRadius: 25 },
    btnSecondaryTextSmall: { color: theme.textSecondary, fontWeight: '800', fontSize: 14 }
});