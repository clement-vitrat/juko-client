import React, { useEffect, useState, useRef, useMemo } from 'react';
import { 
    View, 
    Text, 
    StyleSheet, 
    TouchableOpacity, 
    Animated, 
    Vibration, 
    Dimensions, 
    ActivityIndicator,
    StatusBar,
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

const { width, height } = Dimensions.get('window');

export default function Cite3View({ room, currentQuestion }: any) {
    const isDark = useThemeStore((state) => state.isDarkMode);
    const theme = Colors[isDark ? 'dark' : 'light'];
    const styles = useMemo(() => createStyles(theme), [theme]);

    const { user } = useUserStore();
    const { cite3Status, isLocal, isHost, setCite3Status } = useGameStore();
    
    const activePlayerId = currentQuestion?.activePlayerId;
    const activePlayer = room.players.find((p: any) => p.id === activePlayerId);

    const progress = useRef(new Animated.Value(0)).current;
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const scaleAnim = useRef(new Animated.Value(0.95)).current;
    const pulseAnim = useRef(new Animated.Value(1)).current;

    const [timeLeft, setTimeLeft] = useState(5);

    useEffect(() => {
        Animated.parallel([
            Animated.timing(fadeAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
            Animated.spring(scaleAnim, { toValue: 1, friction: 8, tension: 40, useNativeDriver: true })
        ]).start();
    }, [currentQuestion]);

    useEffect(() => {
        let timer: NodeJS.Timeout;
        if (cite3Status === 'running') {
            Vibration.vibrate(100); 
            setTimeLeft(5);
            progress.setValue(0);
            
            Animated.timing(progress, {
                toValue: 1,
                duration: 5000,
                useNativeDriver: false 
            }).start();

            timer = setInterval(() => {
                setTimeLeft((prev) => {
                    if (prev <= 1) {
                        clearInterval(timer);
                        return 0;
                    }
                    return prev - 1;
                });
            }, 1000);

            Animated.loop(
                Animated.sequence([
                    Animated.timing(pulseAnim, { toValue: 1.08, duration: 600, useNativeDriver: true }),
                    Animated.timing(pulseAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
                ])
            ).start();
        }
        return () => { if (timer) clearInterval(timer); };
    }, [cite3Status]);

    useEffect(() => {
        if (cite3Status === 'running' && timeLeft === 0) {
            Vibration.vibrate([0, 400]);
            if (isLocal) setCite3Status('finished'); 
            else if (isHost) socketService.cite3TimeUp(room.id);
        }
    }, [timeLeft, cite3Status]);

    const handleBuzz = () => {
        Vibration.vibrate(50);
        if (isLocal) setCite3Status('finished');
        else socketService.stopCite3Timer(room.id); 
    };

    const handleStart = () => {
        if (isLocal) setCite3Status('running');
        else socketService.startCite3Timer(room.id);
    };

    const handleNext = () => {
        if (isLocal) {
            setCite3Status('preparing');
            localGameHandler.nextRound();
        } else {
            socketService.nextQuestion(room.id);
        }
    };

    const handleBackToLobby = () => {
        if (isLocal) localGameHandler.backToLobby();
        else socketService.backToLobby(room.id);
    };

    // --- PHASE 1 : PRÉPARATION ---
    const renderPreparing = () => (
        <Animated.View style={[styles.mainContent, { opacity: fadeAnim, transform: [{ scale: scaleAnim }] }]}>
            <View style={styles.header}>
                <View style={styles.badgeContainer}>
                    <Ionicons name="alarm-outline" size={16} color={theme.background} />
                    <Text style={styles.badgeText}>CITE 3 TRUCS</Text>
                </View>
            </View>

            <View style={styles.questionCard}>
                <Text style={styles.quoteMarkLeft}>“</Text>
                <Text style={styles.questionText}>{currentQuestion?.text}</Text>
                <Text style={styles.quoteMarkRight}>”</Text>
            </View>

            <View style={styles.playerZone}>
                <Avatar avatarId={activePlayer?.avatar} size={100} />
                <Text style={styles.playerName}>{activePlayer?.pseudo}</Text>
                <View style={styles.actionArea}>
                    <Text style={styles.instruction}>Tiens-toi prêt à citer 3 trucs rapidement !</Text>
                    <TouchableOpacity style={styles.btnStartLarge} onPress={handleStart} activeOpacity={0.85}>
                        <Text style={styles.btnStartText}>LANCER LE CHRONO</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </Animated.View>
    );

    // --- PHASE 2 : RUNNING (MAJUSCULES ACTIVÉES) ---
    const renderRunning = () => {
        const widthInterp = progress.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] });
        return (
            <View style={styles.mainContent}>
                <View style={styles.timerContainer}>
                    <Text style={[styles.timerValue, { color: timeLeft <= 2 ? '#FF6347' : theme.text }]}>
                        {timeLeft}
                    </Text>
                </View>
                <View style={styles.progressTrack}>
                    <Animated.View style={[styles.progressBar, { width: widthInterp, backgroundColor: '#FF6347' }]} />
                </View>

                <Animated.View style={{ transform: [{ scale: pulseAnim }], marginVertical: 30 }}>
                    <TouchableOpacity style={styles.buzzButtonPremium} onPress={handleBuzz} activeOpacity={0.7}>
                        <View style={styles.buzzInnerPremium}>
                            <Ionicons name="notifications" size={45} color="#FFF" />
                            <Text style={styles.buzzTextPremium}>TERMINE !</Text>
                        </View>
                    </TouchableOpacity>
                </Animated.View>

                <View style={styles.runningPrompt}>
                    <Text style={styles.runningInstructionLabel}>TU DOIS CITER :</Text>
                    {/* TEXTE EN MAJUSCULES ICI */}
                    <Text style={styles.runningQuestionTextUppercase}>
                        {currentQuestion?.text?.toUpperCase()}
                    </Text>
                </View>
            </View>
        );
    };

    // --- PHASE 3 : DÉBAT (LOCAL - RAPPEL PLUS PETIT) ---
    const renderFinishedLocal = () => (
        <Animated.View style={[styles.mainContent, { opacity: fadeAnim, transform: [{ scale: scaleAnim }] }]}>
            <View style={styles.header}>
                <View style={[styles.badgeContainer, { backgroundColor: '#FF6347' }]}>
                    <Ionicons name="create-outline" size={16} color={theme.background} />
                    <Text style={styles.badgeText}>DÉBAT & VERDICT</Text>
                </View>
            </View>
            
            {/* RAPPEL PLUS PETIT ET DISCRET ICI */}
            <View style={styles.miniQuestionCard}>
                <Text style={styles.miniQuestionLabel}>RAPPEL DU THÈME :</Text>
                <Text style={styles.miniQuestionText}>"{currentQuestion?.text}"</Text>
            </View>
            
            <View style={styles.debateNaturalContainer}>
                <Text style={styles.debateTitleNatural}>ALORS, DÉFI RELEVÉ ?</Text>
                <Text style={styles.debateInstructionText}>
                    Les autres joueurs, validez-vous{"\n"}les réponses de <Text style={{fontWeight: '900', color: theme.text}}>{activePlayer?.pseudo}</Text> ?
                </Text>
            </View>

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

    return (
        <View style={styles.root}>
            <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor="transparent" translucent />
            <View style={StyleSheet.absoluteFill}>
                <View style={styles.bgCircleTop} /><View style={styles.bgCircleBottom} />
            </View>
            <SafeAreaView style={styles.safeArea}>
                <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                    {isLocal && cite3Status === 'finished' ? renderFinishedLocal() : (
                        <>
                            {cite3Status === 'preparing' && renderPreparing()}
                            {cite3Status === 'running' && renderRunning()}
                            {cite3Status === 'voting' && !isLocal && <ActivityIndicator size="large" color="#FF6347" />}
                        </>
                    )}
                </ScrollView>
            </SafeAreaView>
        </View>
    );
}

const createStyles = (theme: any) => StyleSheet.create({
    root: { flex: 1, backgroundColor: theme.background },
    safeArea: { flex: 1 },
    scrollContent: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20, paddingBottom: 40 },
    mainContent: { width: '100%', alignItems: 'center' },
    bgCircleTop: { position: 'absolute', top: -100, left: -50, width: 350, height: 350, borderRadius: 175, backgroundColor: '#FF6347', opacity: 0.05 },
    bgCircleBottom: { position: 'absolute', bottom: -80, right: -50, width: 300, height: 300, borderRadius: 150, backgroundColor: theme.success, opacity: 0.04 },
    
    header: { flexDirection: 'row', alignItems: 'center', marginBottom: 25 },
    badgeContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: theme.cite3, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
    badgeText: { color: theme.background, fontWeight: 'bold', fontSize: 12, marginLeft: 6 },

    questionCard: {
        backgroundColor: theme.card, width: '100%', paddingVertical: 50, paddingHorizontal: 30,
        borderRadius: 24, alignItems: 'center', justifyContent: 'center', marginBottom: 30,
        borderWidth: 1, borderColor: theme.border, position: 'relative',
        shadowColor: "#000", shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.1, shadowRadius: 20, elevation: 8
    },
    quoteMarkLeft: { position: 'absolute', top: 10, left: 15, color: '#FF6347', opacity: 0.2, fontSize: 60, fontWeight: '900' },
    quoteMarkRight: { position: 'absolute', bottom: 10, right: 15, color: '#FF6347', opacity: 0.2, fontSize: 60, fontWeight: '900', lineHeight: 60 },
    questionText: { color: theme.text, fontSize: 28, fontWeight: '800', textAlign: 'center', lineHeight: 36 },
    
    // NOUVELLE MINI CARTE POUR LE VERDICT
    miniQuestionCard: {
        backgroundColor: 'rgba(0,0,0,0.03)', width: '100%', paddingVertical: 20, paddingHorizontal: 20,
        borderRadius: 15, alignItems: 'center', marginBottom: 30, borderStyle: 'dashed', borderWidth: 1, borderColor: theme.border
    },
    miniQuestionLabel: { fontSize: 10, fontWeight: '900', color: theme.textSecondary, marginBottom: 5, letterSpacing: 1 },
    miniQuestionText: { color: theme.text, fontSize: 18, fontWeight: '700', textAlign: 'center', opacity: 0.8 },

    instruction: { color: theme.textSecondary, fontSize: 16, fontStyle: 'italic', marginBottom: 30, textAlign: 'center' },

    playerZone: { alignItems: 'center', width: '100%' },
    playerName: { color: theme.text, fontSize: 22, fontWeight: '800', marginVertical: 15 },
    actionArea: { width: '100%', alignItems: 'center' },
    btnStartLarge: {
        backgroundColor: '#FF6347', height: 60, borderRadius: 20, width: '100%',
        justifyContent: 'center', alignItems: 'center', shadowColor: '#FF6347',
        shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 12, elevation: 6
    },
    btnStartText: { color: theme.background, fontSize: 18, fontWeight: '900' },

    timerContainer: { marginBottom: 5 },
    timerValue: { fontSize: 110, fontWeight: '900' },
    progressTrack: { width: '85%', height: 14, backgroundColor: theme.card, borderRadius: 7, overflow: 'hidden' },
    progressBar: { height: '100%' },
    runningPrompt: { marginTop: 40, alignItems: 'center' },
    runningInstructionLabel: { color: '#FF6347', fontWeight: '900', fontSize: 14, letterSpacing: 2, marginBottom: 10 },
    
    // STYLE MAJUSCULES PREMIUM
    runningQuestionTextUppercase: { 
        color: theme.text, 
        fontSize: 28, 
        textAlign: 'center', 
        fontWeight: '900', 
        lineHeight: 36,
        paddingHorizontal: 10
    },

    buzzButtonPremium: {
        width: 170, height: 170, borderRadius: 85, backgroundColor: theme.danger,
        justifyContent: 'center', alignItems: 'center', borderWidth: 12, borderColor: 'rgba(255,255,255,0.1)',
        shadowColor: theme.danger, shadowOffset: { width: 0, height: 12 }, shadowOpacity: 0.6, shadowRadius: 25, elevation: 20
    },
    buzzInnerPremium: { alignItems: 'center' },
    buzzTextPremium: { color: '#FFF', fontWeight: '900', fontSize: 20, marginTop: 5 },

    debateNaturalContainer: { width: '100%', alignItems: 'center', marginBottom: 40 },
    debateTitleNatural: { fontSize: 24, fontWeight: '900', color: '#FF6347', letterSpacing: 1.5, marginBottom: 15 },
    debateInstructionText: { color: theme.textSecondary, fontSize: 16, fontWeight: '600', lineHeight: 24, textAlign: 'center' },

    actionButtonsContainer: { width: '100%', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    btnPrimary: { 
        backgroundColor: '#FF6347', flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
        paddingVertical: 16, borderRadius: 25, marginRight: 10,
        shadowColor: '#FF6347', shadowOffset: {width:0, height:4}, shadowOpacity: 0.3, shadowRadius: 8, elevation: 6
    },
    btnPrimaryText: { color: theme.background, fontWeight: '900', fontSize: 14, letterSpacing: 0.5 },
    btnSecondary: { 
        flex: 0.6, paddingVertical: 16, alignItems: 'center', justifyContent: 'center',
        borderWidth: 1, borderColor: theme.border, borderRadius: 25 
    },
    btnSecondaryText: { color: theme.textSecondary, fontWeight: 'bold', fontSize: 13 }
});