import React, { useState, useEffect, useRef, useMemo } from 'react';
import { 
    View, 
    Text, 
    StyleSheet, 
    TextInput, 
    TouchableOpacity, 
    ScrollView, 
    Image, 
    Dimensions, 
    KeyboardAvoidingView, 
    Platform, 
    Animated, 
    Keyboard,
    StatusBar,
    ActivityIndicator,
    Modal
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

export default function MemeMasterView({ room, currentQuestion, hasVoted, onVote }: any) {
    const isDark = useThemeStore((state) => state.isDarkMode);
    const theme = Colors[isDark ? 'dark' : 'light'];
    const styles = useMemo(() => createStyles(theme, isDark), [theme, isDark]);

    const { phraseurState, isLocal, roundResults, isHost } = useGameStore(); 
    const { user } = useUserStore();
    
    const [myAnswer, setMyAnswer] = useState('');
    const [submitted, setSubmitted] = useState(false);
    const [isImageModalVisible, setImageModalVisible] = useState(false);

    const fadeAnim = useRef(new Animated.Value(0)).current;
    const slideAnim = useRef(new Animated.Value(20)).current;
    const scaleAnim = useRef(new Animated.Value(0.95)).current;

    const imageUrl = currentQuestion?.image;

    useEffect(() => {
        setSubmitted(false);
        setMyAnswer("");
        
        Animated.parallel([
            Animated.timing(fadeAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
            Animated.spring(scaleAnim, { toValue: 1, friction: 8, useNativeDriver: true }),
            Animated.timing(slideAnim, { toValue: 0, duration: 600, useNativeDriver: true })
        ]).start();
    }, [currentQuestion?.id]);

    const handleSubmit = () => {
        if (!myAnswer.trim()) return;
        socketService.submitAnswer(room.id, myAnswer);
        setSubmitted(true);
        Keyboard.dismiss();
    };

    const handleNextQuestion = () => {
        if (isLocal) localGameHandler.nextRound();
        else socketService.nextQuestion(room.id);
    };

    const handleBackToLobby = () => {
        if (isLocal) localGameHandler.backToLobby();
        else socketService.backToLobby(room.id);
    };

    const MemeImageDisplay = () => (
        <TouchableOpacity 
            style={styles.cardImageWrapper} 
            activeOpacity={0.9} 
            onPress={() => setImageModalVisible(true)}
        >
            <View style={styles.memeImageContainer}>
                {imageUrl ? (
                    <Image source={{ uri: imageUrl }} style={styles.memeImage} resizeMode="contain" />
                ) : (
                    <View style={styles.loadingBox}>
                        <ActivityIndicator size="small" color={theme.meme_master} />
                    </View>
                )}
            </View>
            <View style={styles.zoomIcon}>
                <Ionicons name="expand" size={20} color="#FFF" />
            </View>
        </TouchableOpacity>
    );

    const renderLocalPlay = () => (
        <Animated.View style={[styles.contentContainer, { opacity: fadeAnim, transform: [{ translateY: slideAnim }, { scale: scaleAnim }] }]}>
            <View style={styles.header}>
                <View style={styles.badgeContainer}>
                    <Ionicons name="images-outline" size={16} color={theme.background} />
                    <Text style={styles.badgeText}>GÉNIE DU MEME</Text>
                </View>
            </View>

            <MemeImageDisplay />

            <View style={styles.localControls}>
                <Text style={styles.localInstruction}>Faites vos meilleures légendes à l'oral !</Text>
                
                <View style={styles.actionButtonsContainer}>
                    <TouchableOpacity style={styles.btnPrimary} onPress={handleNextQuestion}>
                        <Text style={styles.btnPrimaryText}>SUIVANT</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.btnSecondary} onPress={handleBackToLobby}>
                        <Text style={styles.btnSecondaryText}>SALON</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </Animated.View>
    );

    const renderWritingPhase = () => (
        <Animated.View style={[styles.contentContainer, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
            <View style={styles.header}>
                <View style={styles.badgeContainer}>
                    <Ionicons name="pencil" size={16} color={theme.background} />
                    <Text style={styles.badgeText}>INVENTE UNE LÉGENDE</Text>
                </View>
            </View>

            <MemeImageDisplay />

            <View style={styles.inputWrapper}>
                <View style={styles.inputCard}>
                    <TextInput
                        style={styles.inputArea}
                        placeholder="Ta légende..."
                        placeholderTextColor={theme.textSecondary}
                        value={myAnswer}
                        onChangeText={setMyAnswer}
                        multiline
                        maxLength={150}
                        keyboardAppearance={isDark ? "dark" : "light"}
                    />
                </View>
                <TouchableOpacity style={styles.btnFullWidth} onPress={handleSubmit}>
                    <Text style={styles.btnPrimaryTextFull}>VALIDER</Text>
                </TouchableOpacity>
            </View>
        </Animated.View>
    );

    const renderWaitingPhase = () => (
        <View style={styles.fullScreenCenter}>
            <View style={styles.checkCircleLarge}><Ionicons name="checkmark" size={60} color={theme.background} /></View>
            <Text style={styles.waitingTitleLarge}>Envoyé !</Text>
            <ActivityIndicator size="small" color={theme.meme_master} style={{ marginTop: 20 }} />
        </View>
    );

    const renderVotingPhase = () => (
        <Animated.View style={[styles.contentContainer, { opacity: fadeAnim }]}>
            <View style={styles.header}>
                <View style={styles.badgeContainer}><Text style={styles.badgeText}>VOTEZ</Text></View>
            </View>
            <MemeImageDisplay />
            <Text style={styles.voteInstruction}>Quelle est la meilleure ?</Text>
            <View style={styles.answersList}>
                {phraseurState.answers.map((item: any, index: number) => (
                    <TouchableOpacity
                        key={index}
                        style={[styles.voteCard, (hasVoted || item.playerId === user?.uid) && styles.cardDisabled]}
                        disabled={hasVoted || item.playerId === user?.uid}
                        onPress={() => onVote(item.playerId)}
                    >
                        <Text style={styles.voteText}>{item.text}</Text>
                    </TouchableOpacity>
                ))}
            </View>
        </Animated.View>
    );

    const renderResultPhase = () => {
        const winner = room.players.find((p: any) => p.id === roundResults?.winnerId);
        return (
            <Animated.View style={[styles.contentContainer, { opacity: fadeAnim }]}>
                <View style={styles.resultCardNatural}>
                    <View style={[styles.statusIconFloat, { borderColor: theme.success }]}><Ionicons name="trophy" size={32} color={theme.success} /></View>
                    <Text style={[styles.resultBigTitleNatural, { color: theme.success }]}>VAINQUEUR</Text>
                    <Avatar avatarId={winner?.avatar} size={90} />
                    <Text style={styles.resultPseudo}>{winner?.pseudo}</Text>
                    <View style={styles.divider} />
                    <MemeImageDisplay />
                </View>
                <View style={styles.actionButtonsContainer}>
                    <TouchableOpacity style={styles.btnPrimary} onPress={handleNextQuestion}>
                        <Text style={styles.btnPrimaryText}>REJOUER</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.btnSecondary} onPress={handleBackToLobby}>
                        <Text style={styles.btnSecondaryText}>SALON</Text>
                    </TouchableOpacity>
                </View>
            </Animated.View>
        );
    };

    return (
        <View style={styles.root}>
            <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor="transparent" translucent />
            
            <Modal visible={isImageModalVisible} transparent={true} onRequestClose={() => setImageModalVisible(false)}>
                <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setImageModalVisible(false)}>
                    <Image source={{ uri: imageUrl }} style={styles.modalImage} resizeMode="contain" />
                </TouchableOpacity>
            </Modal>

            <View style={StyleSheet.absoluteFill} pointerEvents="none">
                <View style={styles.bgCircleTop} />
                <View style={styles.bgCircleBottom} />
            </View>

            <SafeAreaView style={styles.safeArea}>
                <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
                    <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                        {isLocal ? renderLocalPlay() : (
                            roundResults ? renderResultPhase() : (
                                phraseurState.phase === 'writing' ? (
                                    submitted ? renderWaitingPhase() : renderWritingPhase()
                                ) : renderVotingPhase()
                            )
                        )}
                    </ScrollView>
                </KeyboardAvoidingView>
            </SafeAreaView>
        </View>
    );
}

const createStyles = (theme: any, isDark: boolean) => StyleSheet.create({
    root: { flex: 1, backgroundColor: theme.background }, 
    safeArea: { flex: 1 },
    scrollContent: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20, paddingBottom: 40, paddingTop: 40 },
    contentContainer: { width: '100%', alignItems: 'center' },
    fullScreenCenter: { flex: 1, justifyContent: 'center', alignItems: 'center' },

    bgCircleTop: { position: 'absolute', top: -100, left: -50, width: 350, height: 350, borderRadius: 175, backgroundColor: theme.meme_master, opacity: 0.05 },
    bgCircleBottom: { position: 'absolute', bottom: -80, right: -50, width: 300, height: 300, borderRadius: 150, backgroundColor: theme.accent, opacity: 0.04 },

    header: { flexDirection: 'row', alignItems: 'center', marginBottom: 25 },
    badgeContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: theme.meme_master, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
    badgeText: { color: theme.background, fontWeight: 'bold', fontSize: 11, letterSpacing: 1, marginLeft: 6 },

    cardImageWrapper: { width: '100%', aspectRatio: 1, marginBottom: 25, borderRadius: 24, backgroundColor: '#000', elevation: 8, borderWidth: 1, borderColor: theme.border, position: 'relative' },
    memeImageContainer: { width: '100%', height: '100%', borderRadius: 24, overflow: 'hidden' },
    memeImage: { width: '100%', height: '100%' },
    zoomIcon: { position: 'absolute', bottom: 15, right: 15, backgroundColor: 'rgba(0,0,0,0.5)', padding: 8, borderRadius: 12 },
    loadingBox: { flex: 1, justifyContent: 'center', alignItems: 'center' },

    localControls: { width: '100%', alignItems: 'center' },
    localInstruction: { color: theme.textSecondary, fontSize: 16, marginBottom: 30, textAlign: 'center', fontWeight: '600' },
    
    inputWrapper: { width: '100%' },
    inputCard: { backgroundColor: theme.card, borderRadius: 20, padding: 15, marginBottom: 20, borderWidth: 1, borderColor: theme.border },
    inputArea: { color: theme.text, fontSize: 18, minHeight: 80, textAlignVertical: 'top' },
    
    btnFullWidth: { backgroundColor: theme.meme_master, height: 55, borderRadius: 15, justifyContent: 'center', alignItems: 'center', width: '100%' },
    btnPrimaryTextFull: { color: theme.background, fontSize: 16, fontWeight: '900' },

    checkCircleLarge: { width: 80, height: 80, borderRadius: 40, backgroundColor: theme.success, justifyContent: 'center', alignItems: 'center', marginBottom: 20 },
    waitingTitleLarge: { color: theme.text, fontSize: 24, fontWeight: '900' },

    voteInstruction: { color: theme.text, fontSize: 18, fontWeight: '700', marginBottom: 20 },
    answersList: { width: '100%', gap: 10 },
    voteCard: { backgroundColor: theme.card, padding: 20, borderRadius: 15, borderWidth: 1, borderColor: theme.border },
    cardDisabled: { opacity: 0.5 },
    voteText: { color: theme.text, fontSize: 16, fontWeight: '600' },

    modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.9)', justifyContent: 'center', alignItems: 'center' },
    modalImage: { width: '95%', height: '85%' },

    resultCardNatural: { width: '100%', backgroundColor: theme.card, borderRadius: 30, padding: 25, alignItems: 'center', borderWidth: 1, borderColor: theme.border, marginBottom: 30, position: 'relative' },
    statusIconFloat: { position: 'absolute', top: -25, backgroundColor: theme.background, width: 50, height: 50, borderRadius: 25, justifyContent: 'center', alignItems: 'center', borderWidth: 3 },
    resultBigTitleNatural: { fontSize: 20, fontWeight: '900', marginTop: 20, marginBottom: 15 },
    resultPseudo: { color: theme.text, fontSize: 22, fontWeight: '700', marginTop: 10 },
    divider: { height: 1, width: '80%', backgroundColor: theme.border, marginVertical: 20 },

    // Mise en page des boutons suivant et salon
    actionButtonsContainer: { width: '100%', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 },
    btnPrimary: { 
        backgroundColor: theme.meme_master, flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
        paddingVertical: 16, borderRadius: 25, marginRight: 10,
        shadowColor: theme.meme_master, shadowOffset: {width:0, height:4}, shadowOpacity: 0.3, shadowRadius: 8, elevation: 6
    },
    btnPrimaryText: { color: theme.background, fontWeight: '900', fontSize: 14, letterSpacing: 0.5 },
    
    btnSecondary: { 
        flex: 0.6, paddingVertical: 16, alignItems: 'center', justifyContent: 'center',
        borderWidth: 1, borderColor: theme.border, borderRadius: 25 
    },
    btnSecondaryText: { color: theme.textSecondary, fontWeight: 'bold', fontSize: 13 },
    
});