import React, { useState, useRef, useEffect, useMemo } from 'react';
import { 
    View, 
    Text, 
    StyleSheet, 
    PanResponder, 
    Dimensions, 
    TouchableOpacity, 
    FlatList, 
    Modal, 
    TouchableWithoutFeedback,
    StatusBar,
    Animated,
    ActivityIndicator
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Polyline } from 'react-native-svg';
import { useGameStore } from '../../store/gameStore';
import { socketService } from '../../services/socketService';
import { localGameHandler } from '../../managers/LocalGameHandler';
import { Colors } from '../../constants/Colors';
import { Ionicons } from '@expo/vector-icons';
import Avatar from '../../components/Avatar';
import { useThemeStore } from '../../store/themeStore';

const { width } = Dimensions.get('window');

// DIMENSIONS DU CANVAS
const CANVAS_WIDTH = width - 20;
const CANVAS_HEIGHT = width * 1.2; 

export default function PictionaryView({ room }: any) {
    const isDark = useThemeStore((state) => state.isDarkMode);
    const theme = Colors[isDark ? 'dark' : 'light'];
    const styles = useMemo(() => createStyles(theme, isDark), [theme, isDark]);

    const { pictionaryState, isLocal, roundResults, isHost } = useGameStore();
    
    // Sécurités
    const isDrawer = pictionaryState?.isDrawer || false;
    const wordToGuess = pictionaryState?.wordToGuess || "";

    const [lines, setLines] = useState<any[]>([]); 
    const [currentPoints, setCurrentPoints] = useState<string>("");
    const [tool, setTool] = useState<'pen' | 'eraser'>('pen');
    const localColor = tool === 'eraser' ? '#FFFFFF' : '#000000';
    const localWidth = tool === 'eraser' ? 25 : 4;
    const [remotePen, setRemotePen] = useState({ color: '#000000', width: 4 });

    const currentPointsRef = useRef<string>(""); 
    const canvasRef = useRef<View>(null);
    const canvasOffset = useRef({ x: 0, y: 0 });

    const [showWordOverlay, setShowWordOverlay] = useState(false); 
    const [showWinnerModal, setShowWinnerModal] = useState(false); 

    const fadeAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        Animated.timing(fadeAnim, { toValue: 1, duration: 600, useNativeDriver: true }).start();
    }, [roundResults]);

    useEffect(() => {
        if (!roundResults) {
            setLines([]);
            setCurrentPoints("");
        }
    }, [roundResults]);

    useEffect(() => {
        if (isLocal || !socketService.socket) return; 

        const onDrawUpdate = (data: any) => {
            if (isDrawer) return;
            if (data.type === 'start') {
                setCurrentPoints(`${data.x},${data.y}`);
                setRemotePen({ color: data.color || '#000000', width: data.width || 4 });
            } else if (data.type === 'move') {
                setCurrentPoints(prev => prev + ` ${data.x},${data.y}`);
            } else if (data.type === 'end') {
                if (data.line) {
                    setLines(prev => [...prev, { points: data.line, color: data.color || '#000', width: data.width || 4 }]);
                }
                setCurrentPoints("");
            } else if (data.type === 'clear') {
                setLines([]);
                setCurrentPoints("");
            }
        };

        socketService.socket.on('draw_update', onDrawUpdate);
        return () => { socketService.socket?.off('draw_update', onDrawUpdate); };
    }, [isDrawer, isLocal]); 

    // CALCUL DES COORDONNÉES POUR ÉVITER LE DÉCALAGE ET LES TRAITS FOUS
    const measureCanvas = () => {
        canvasRef.current?.measure((x, y, w, h, px, py) => {
            canvasOffset.current = { x: px, y: py };
        });
    };

    const getSafeCoordinates = (evt: any) => {
        const { pageX, pageY } = evt.nativeEvent;
        const relativeX = pageX - canvasOffset.current.x;
        const relativeY = pageY - canvasOffset.current.y;
        
        // Bloquer strictement les coordonnées au cadre
        const x = Math.max(0, Math.min(relativeX, CANVAS_WIDTH));
        const y = Math.max(0, Math.min(relativeY, CANVAS_HEIGHT));
        return { x: x.toFixed(0), y: y.toFixed(0), isOut: (relativeX < 0 || relativeX > CANVAS_WIDTH || relativeY < 0 || relativeY > CANVAS_HEIGHT) };
    };

    const panResponder = useMemo(() => PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: (evt) => {
            if (!isDrawer) return;
            measureCanvas(); // On remesure au cas où le scroll a bougé
            const { x, y, isOut } = getSafeCoordinates(evt);
            if (isOut) return;

            const point = `${x},${y}`;
            currentPointsRef.current = point;
            setCurrentPoints(point);
            if (!isLocal) {
                socketService.sendDrawAction(room.id, { type: 'start', x, y, color: localColor, width: localWidth });
            }
        },
        onPanResponderMove: (evt) => {
            if (!isDrawer) return;
            const { x, y, isOut } = getSafeCoordinates(evt);
            
            // Si on sort du cadre pendant le mouvement, on coupe le trait pour éviter les lignes infinies
            if (isOut) {
                if (currentPointsRef.current !== "") {
                    const finalLine = currentPointsRef.current;
                    setLines(prev => [...prev, { points: finalLine, color: localColor, width: localWidth }]);
                    if (!isLocal) socketService.sendDrawAction(room.id, { type: 'end', line: finalLine, color: localColor, width: localWidth });
                    currentPointsRef.current = "";
                    setCurrentPoints("");
                }
                return;
            }

            const point = ` ${x},${y}`;
            // On ne dessine que si on a déjà commencé à l'intérieur
            if (currentPointsRef.current === "") {
                currentPointsRef.current = `${x},${y}`;
                if (!isLocal) socketService.sendDrawAction(room.id, { type: 'start', x, y, color: localColor, width: localWidth });
            } else {
                currentPointsRef.current += point;
                if (!isLocal) socketService.sendDrawAction(room.id, { type: 'move', x, y, color: localColor, width: localWidth });
            }
            setCurrentPoints(currentPointsRef.current);
        },
        onPanResponderRelease: () => {
            if (!isDrawer) return;
            const finalLine = currentPointsRef.current;
            if (finalLine.length > 2) { 
                setLines(prev => [...prev, { points: finalLine, color: localColor, width: localWidth }]);
                if (!isLocal) {
                    socketService.sendDrawAction(room.id, { type: 'end', line: finalLine, color: localColor, width: localWidth });
                }
            }
            currentPointsRef.current = "";
            setCurrentPoints("");
        }
    }), [isDrawer, localColor, localWidth, isLocal, room?.id]);

    const handleClearCanvas = () => {
        setLines([]);
        setCurrentPoints("");
        if (!isLocal) socketService.sendDrawAction(room.id, { type: 'clear' });
    };

    const handleNext = () => {
        handleClearCanvas();
        if (isLocal) localGameHandler.nextRound();
        else socketService.nextQuestion(room.id);
    };

    const handleBackToLobby = () => {
        if (isLocal) localGameHandler.backToLobby();
        else socketService.backToLobby(room.id);
    };

    const renderGamePhase = () => (
        <Animated.View style={[styles.mainContent, { opacity: fadeAnim }]}>
            <View style={styles.header}>
                <View style={styles.badgeContainer}>
                    <Ionicons name="color-palette-outline" size={16} color={theme.background} />
                    <Text style={styles.badgeText}>PICASSO DU DIMANCHE</Text>
                </View>
            </View>

            <View ref={canvasRef} style={styles.canvasContainer} onLayout={measureCanvas}>
                <View style={styles.canvasWrapper} {...(isDrawer ? panResponder.panHandlers : {})}>
                    <Svg height="100%" width="100%" style={{backgroundColor: '#FFFFFF'}}>
                        {lines.map((l, index) => (
                            <Polyline key={index} points={l.points} stroke={l.color} strokeWidth={l.width} fill="none" strokeLinecap="round" strokeLinejoin="round" />
                        ))}
                        {currentPoints ? (
                            <Polyline points={currentPoints} stroke={isDrawer ? localColor : remotePen.color} strokeWidth={isDrawer ? localWidth : remotePen.width} fill="none" strokeLinecap="round" strokeLinejoin="round" />
                        ) : null}
                    </Svg>
                </View>

                {isDrawer && (
                    <View style={styles.toolsBar}>
                        <TouchableOpacity onPress={() => setTool('pen')} style={[styles.toolBtn, tool === 'pen' && styles.toolBtnActive]}>
                            <Ionicons name="pencil" size={20} color={tool === 'pen' ? theme.pictionary : theme.text} />
                        </TouchableOpacity>
                        <TouchableOpacity onPress={() => setTool('eraser')} style={[styles.toolBtn, tool === 'eraser' && styles.toolBtnActive]}>
                            <Ionicons name="ellipse-outline" size={20} color={tool === 'eraser' ? theme.pictionary : theme.text} />
                        </TouchableOpacity>
                        <View style={styles.toolDivider} />
                        <TouchableOpacity onPress={handleClearCanvas} style={[styles.toolBtn, styles.deleteBtn]}>
                            <Ionicons name="trash-outline" size={20} color="#FF453A" />
                        </TouchableOpacity>
                    </View>
                )}
            </View>

            <View style={styles.footer}>
                {isLocal ? (
                    <View style={styles.localControls}>
                        <TouchableOpacity style={styles.wordBtnLocal} onPress={() => setShowWordOverlay(true)}>
                            <Ionicons name="eye" size={20} color={theme.text} />
                            <Text style={styles.wordBtnText}>VOIR LE MOT</Text>
                        </TouchableOpacity>
                        <View style={styles.localNavigationRow}>
                            <TouchableOpacity style={styles.btnPrimarySmall} onPress={handleNext}>
                                <Text style={styles.btnPrimaryText}>REJOUER</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={styles.btnSecondarySmall} onPress={handleBackToLobby}>
                                <Text style={styles.btnSecondaryText}>SALON</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                ) : isDrawer ? (
                    <View style={styles.drawerControls}>
                        <TouchableOpacity style={styles.wordBtn} onPress={() => setShowWordOverlay(true)}>
                            <Ionicons name="eye" size={20} color={theme.text} />
                            <Text style={styles.wordBtnText}>VOIR LE MOT</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.winBtn} onPress={() => setShowWinnerModal(true)}>
                            <Text style={styles.winBtnText}>DÉSIGNER LE GAGNANT</Text>
                        </TouchableOpacity>
                    </View>
                ) : (
                    <View style={styles.guesserView}>
                        <Text style={styles.guesserText}>Regarde le dessin et devine !</Text>
                    </View>
                )}
            </View>
        </Animated.View>
    );

    const renderResultPhase = () => {
        const winner = room.players.find((p: any) => p.id === roundResults?.winnerId);
        return (
            <Animated.View style={[styles.resultContainer, { opacity: fadeAnim }]}>
                <View style={styles.resultCardNatural}>
                    <View style={[styles.statusIconFloat, { borderColor: theme.success }]}>
                        <Ionicons name="brush" size={32} color={theme.success} />
                    </View>
                    <Text style={[styles.resultBigTitleNatural, { color: theme.success }]}>TROUVÉ !</Text>
                    <Avatar avatarId={winner?.avatar} size={100} />
                    <Text style={styles.resultPseudo}>{winner?.pseudo}</Text>
                    <View style={styles.resultDivider} /> 
                    <Text style={styles.recallText}>Le mot était :</Text>
                    <Text style={styles.wordReveal}>{roundResults?.word || "???"}</Text>
                </View>
                <View style={styles.localNavigationRow}>
                    <TouchableOpacity style={styles.btnPrimarySmall} onPress={handleNext}><Text style={styles.btnPrimaryText}>REJOUER</Text></TouchableOpacity>
                    <TouchableOpacity style={styles.btnSecondarySmall} onPress={handleBackToLobby}><Text style={styles.btnSecondaryText}>SALON</Text></TouchableOpacity>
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
                {(roundResults && !isLocal) ? renderResultPhase() : renderGamePhase()}
            </SafeAreaView>

            <Modal visible={showWordOverlay} transparent animationType="fade">
                <TouchableWithoutFeedback onPress={() => setShowWordOverlay(false)}>
                    <View style={styles.modalOverlay}>
                        <View style={styles.wordCard}>
                            <Text style={styles.wordLabel}>DESSINE CE MOT :</Text>
                            <Text style={styles.wordValue}>{wordToGuess}</Text>
                        </View>
                    </View>
                </TouchableWithoutFeedback>
            </Modal>

            <Modal visible={showWinnerModal} transparent animationType="slide">
                <TouchableOpacity style={styles.modalOverlayBottom} onPress={() => setShowWinnerModal(false)} activeOpacity={1}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalHandle} />
                        <Text style={styles.modalTitle}>Qui a trouvé ?</Text>
                        <FlatList 
                            data={room.players.filter((p: any) => p.id !== pictionaryState?.drawerId)}
                            keyExtractor={(item) => item.id}
                            numColumns={3}
                            renderItem={({ item }) => (
                                <TouchableOpacity style={styles.playerItem} onPress={() => localGameHandler.handlePictionaryWin(item.id)}>
                                    <Avatar avatarId={item.avatar} size={64} />
                                    <Text style={styles.playerName} numberOfLines={1}>{item.pseudo}</Text>
                                </TouchableOpacity>
                            )}
                        />
                    </View>
                </TouchableOpacity>
            </Modal>
        </View>
    );
}

const createStyles = (theme: any, isDark: boolean) => StyleSheet.create({
    root: { flex: 1, backgroundColor: theme.background },
    safeArea: { flex: 1 },
    mainContent: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 15, paddingBottom: 20, paddingTop: 60 },
    resultContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 20, paddingTop: 60 },
    bgCircleTop: { position: 'absolute', top: -100, left: -50, width: 350, height: 350, borderRadius: 175, backgroundColor: theme.pictionary, opacity: 0.05 },
    bgCircleBottom: { position: 'absolute', bottom: -80, right: -50, width: 300, height: 300, borderRadius: 150, backgroundColor: theme.success, opacity: 0.04 },
    header: { marginBottom: 20 },
    badgeContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: theme.pictionary, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
    badgeText: { color: theme.background, fontWeight: 'bold', fontSize: 11, letterSpacing: 1, marginLeft: 6 },
    canvasContainer: { width: CANVAS_WIDTH, height: CANVAS_HEIGHT, marginBottom: 25, borderRadius: 24, overflow: 'hidden', borderWidth: 1, borderColor: theme.border, backgroundColor: '#FFF', elevation: 5 },
    canvasWrapper: { flex: 1 },
    toolsBar: { position: 'absolute', bottom: 15, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: theme.card, padding: 8, borderRadius: 25, borderWidth: 1, borderColor: theme.border, elevation: 4 },
    toolBtn: { width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center', backgroundColor: theme.background, borderWidth: 1, borderColor: theme.border },
    toolBtnActive: { backgroundColor: theme.card, borderColor: theme.pictionary },
    deleteBtn: { backgroundColor: 'rgba(239, 71, 111, 0.15)', borderColor: theme.danger },
    toolDivider: { width: 1, height: 20, backgroundColor: theme.border, marginHorizontal: 5 },
    footer: { width: '100%', alignItems: 'center' },
    localControls: { width: '100%', alignItems: 'center', gap: 15 },
    drawerControls: { gap: 10, width: '100%', alignItems: 'center' },
    wordBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: theme.card, paddingVertical: 14, borderRadius: 16, borderWidth: 1, borderColor: theme.border, width: CANVAS_WIDTH },
    wordBtnLocal: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: theme.card, paddingVertical: 14, borderRadius: 16, borderWidth: 1, borderColor: theme.border, width: '100%' },
    wordBtnText: { color: theme.text, fontWeight: 'bold', marginLeft: 8 },
    winBtn: { backgroundColor: 'rgba(74, 222, 128, 0.15)', paddingVertical: 16, borderRadius: 20, borderWidth: 1, borderColor: theme.success, width: CANVAS_WIDTH, alignItems: 'center' },
    winBtnText: { color: theme.success, fontWeight: '900', fontSize: 14 },
    guesserView: { padding: 20 },
    guesserText: { color: theme.textSecondary, fontStyle: 'italic' },

    // Design du bouton de rejouer et salon
    localNavigationRow: { width: '100%', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    btnPrimarySmall: { 
        backgroundColor: theme.pictionary, flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
        paddingVertical: 16, borderRadius: 25, marginRight: 10,
        shadowColor: theme.pictionary, shadowOffset: {width:0, height:4}, shadowOpacity: 0.3, shadowRadius: 8, elevation: 6
    },
    btnPrimaryText: { color: theme.background, fontWeight: '900', fontSize: 14, letterSpacing: 0.5 },
    
    btnSecondarySmall: { 
        flex: 0.6, paddingVertical: 16, alignItems: 'center', justifyContent: 'center',
        borderWidth: 1, borderColor: theme.border, borderRadius: 25 
    },
    btnSecondaryText: { color: theme.textSecondary, fontWeight: 'bold', fontSize: 13 },

    resultCardNatural: { width: '100%', backgroundColor: theme.card, borderRadius: 30, padding: 30, alignItems: 'center', borderWidth: 1, borderColor: theme.border, marginBottom: 30, position: 'relative' },
    statusIconFloat: { position: 'absolute', top: -30, backgroundColor: theme.background, width: 60, height: 60, borderRadius: 30, justifyContent: 'center', alignItems: 'center', borderWidth: 3 },
    resultBigTitleNatural: { fontSize: 24, fontWeight: '900', marginTop: 25, marginBottom: 20 },
    resultPseudo: { color: theme.text, fontSize: 22, fontWeight: '700', marginBottom: 10 },
    resultDivider: { height: 1, width: '60%', backgroundColor: theme.border, marginVertical: 20 },
    recallText: { color: theme.textSecondary, fontStyle: 'italic', fontSize: 12, marginBottom: 5 },
    wordReveal: { color: theme.text, fontWeight: '900', fontSize: 24, textTransform: 'uppercase' },
    modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.8)', justifyContent: 'center', alignItems: 'center' },
    wordCard: { width: '80%', backgroundColor: theme.card, padding: 30, borderRadius: 24, alignItems: 'center', borderWidth: 1, borderColor: theme.border },
    wordLabel: { color: theme.textSecondary, fontSize: 12, fontWeight: 'bold', marginBottom: 15 },
    wordValue: { color: theme.pictionary, fontSize: 32, fontWeight: '900', textAlign: 'center', textTransform: 'uppercase' },
    modalOverlayBottom: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
    modalContent: { backgroundColor: theme.card, borderTopLeftRadius: 30, borderTopRightRadius: 30, padding: 20, paddingBottom: 40 },
    modalHandle: { width: 40, height: 4, backgroundColor: theme.border, borderRadius: 2, alignSelf: 'center', marginBottom: 20 },
    modalTitle: { color: theme.text, fontSize: 20, fontWeight: 'bold', textAlign: 'center', marginBottom: 20 },
    playerItem: { alignItems: 'center', margin: 10, width: width / 4 },
    playerName: { color: theme.textSecondary, fontSize: 12, marginTop: 8, textAlign: 'center' }
});