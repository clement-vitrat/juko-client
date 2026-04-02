import React, { useState, useEffect, useRef, useMemo } from 'react';
import { 
    View, 
    Text, 
    TextInput, 
    TouchableOpacity, 
    StyleSheet, 
    ActivityIndicator, 
    Modal, 
    StatusBar, 
    Dimensions, 
    KeyboardAvoidingView, 
    Platform, 
    TouchableWithoutFeedback, 
    Keyboard, 
    Animated, 
    Easing
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CameraView, Camera } from 'expo-camera';
import { socketService } from '../services/socketService';
import { useUserStore } from '../store/userStore';
import { useGameStore } from '../store/gameStore';
import { useThemeStore } from '../store/themeStore'; // <--- IMPORT DU STORE
import { Ionicons } from '@expo/vector-icons';
import { AVATARS_LIST } from '../constants/AvatarAssets';
import { Colors, GAME_COLORS } from '../constants/Colors';

const { width } = Dimensions.get('window');
const SCAN_FRAME_SIZE = 280;

export default function JoinRoomScreen({ navigation }: any) {
    // 1. GESTION DU THÈME GLOBAL
    const isDark = useThemeStore((state) => state.isDarkMode);
    const theme = Colors[isDark ? 'dark' : 'light'];
    
    const styles = useMemo(() => createStyles(theme), [theme]);

    const [code, setCode] = useState('');
    const [loading, setLoading] = useState(false);
    const [showScanner, setShowScanner] = useState(false);
    const [hasPermission, setHasPermission] = useState<boolean | null>(null);
    const [scanned, setScanned] = useState(false);
    
    // Animation Scan
    const scanAnim = useRef(new Animated.Value(0)).current;

    const { userProfile, user } = useUserStore();
    const { setRoom } = useGameStore();

    // --- POPUP SYSTEM ---
    const [alertConfig, setAlertConfig] = useState({
        visible: false,
        title: '',
        message: ''
    });

    const showAlert = (title: string, message: string) => {
        setAlertConfig({ visible: true, title, message });
    };

    const closeAlert = () => {
        setAlertConfig({ ...alertConfig, visible: false });
    };

    // Permission Caméra
    useEffect(() => {
        (async () => {
            const { status } = await Camera.requestCameraPermissionsAsync();
            setHasPermission(status === 'granted');
        })();
    }, []);

    // Animation Scan
    useEffect(() => {
        if (showScanner) {
            setScanned(false);
            startScanAnimation();
        } else {
            scanAnim.setValue(0);
        }
    }, [showScanner]);

    const startScanAnimation = () => {
        Animated.loop(
            Animated.sequence([
                Animated.timing(scanAnim, { toValue: 1, duration: 1500, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
                Animated.timing(scanAnim, { toValue: 0, duration: 1500, easing: Easing.inOut(Easing.quad), useNativeDriver: true })
            ])
        ).start();
    };

    // @ts-ignore
    const currentAvatarId = userProfile?.avatarId || AVATARS_LIST[0].id;

    const handleJoin = async (roomCode: string) => {
        if (roomCode.length < 4) {
            showAlert("Code incomplet", "Le code doit contenir 4 caractères.");
            return;
        }

        setLoading(true);
        setShowScanner(false);

        try {
            const myData = {
                id: user.uid,
                pseudo: userProfile?.pseudo || 'Joueur',
                avatar: currentAvatarId
            };

            const response = await socketService.joinRoom(roomCode, myData);

            if (!response || !response.room || response.error) {
                throw new Error("Salle introuvable");
            }

            setRoom(response.room, false);
            navigation.replace('Lobby');

        } catch (error: any) {
            console.log(error);
            showAlert("Introuvable", "Cette salle n'existe pas ou le code est incorrect.");
            setScanned(false);
        } finally {
            setLoading(false);
        }
    };

    const handleBarCodeScanned = ({ data }: any) => {
        if (!scanned && showScanner) {
            setScanned(true);
            setCode(data);
            handleJoin(data);
        }
    };

    const translateY = scanAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [0, SCAN_FRAME_SIZE - 4]
    });

    // --- COMPOSANT POPUP STYLISÉ ---
    const CustomAlert = () => (
        <Modal transparent visible={alertConfig.visible} animationType="fade" statusBarTranslucent>
            <View style={styles.modalOverlay}>
                <View style={styles.modalContainer}>
                    <View style={styles.alertIcon}>
                        <Ionicons name="alert-circle" size={32} color={theme.danger} />
                    </View>
                    <Text style={styles.modalTitle}>{alertConfig.title}</Text>
                    <Text style={styles.modalMessage}>{alertConfig.message}</Text>

                    <TouchableOpacity style={styles.modalBtnPrimary} onPress={closeAlert} activeOpacity={0.9}>
                        <Text style={styles.modalBtnTextPrimary}>D'ACCORD</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </Modal>
    );

    const isCodeValid = code.length >= 4;

    return (
        <View style={styles.container}>
            <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor={theme.background} />
            <CustomAlert />

            {/* --- DÉCORATION ARRIÈRE-PLAN --- */}
            <View style={[styles.bgCircle, styles.bgPink]} />
            <View style={[styles.bgCircle, styles.bgGreen]} />
            <View style={[styles.bgCircle, styles.bgBlue]} />
            <View style={[styles.bgCircle, styles.bgYellow]} />

            <SafeAreaView style={styles.safeArea}>
                <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
                    <View style={{ flex: 1 }}>
                        
                        {/* --- BLOC HAUT (Input + Entrer) --- */}
                        <KeyboardAvoidingView
                            behavior={Platform.OS === "ios" ? "padding" : "height"}
                            style={styles.topContainer}
                        >
                            <View style={styles.centerContent}>
                                
                                {/* HEADER SANS FLÈCHE */}
                                <View style={styles.header}>
                                    <Text style={styles.headerTitle}>REJOINDRE</Text>
                                </View>

                                <Text style={styles.instructionText}>Entre le code de la salle</Text>

                                {/* CHAMP DE CODE */}
                                <View style={styles.inputWrapper}>
                                    <TextInput
                                        style={styles.input}
                                        placeholder="ADYM"
                                        placeholderTextColor={theme.textSecondary + '80'}
                                        autoCapitalize="characters"
                                        maxLength={4}
                                        value={code}
                                        onChangeText={text => setCode(text.toUpperCase())}
                                        selectionColor={theme.primary}
                                        autoCorrect={false}
                                        spellCheck={false}
                                        autoComplete="off"
                                        textContentType="none"
                                        underlineColorAndroid="transparent"
                                    />
                                </View>

                                {/* BOUTON ENTRER */}
                                <TouchableOpacity
                                    style={[
                                        styles.btnBase, 
                                        isCodeValid ? styles.btnEntrerActive : styles.btnEntrerDisabled
                                    ]}
                                    onPress={() => handleJoin(code)}
                                    disabled={loading || !isCodeValid}
                                    activeOpacity={0.8}
                                >
                                    {loading ? (
                                        <ActivityIndicator color="#FFF" />
                                    ) : (
                                        <Text style={[
                                            styles.btnTextBase, 
                                            isCodeValid ? styles.textActive : styles.textDisabled
                                        ]}>
                                            ENTRER
                                        </Text>
                                    )}
                                </TouchableOpacity>

                            </View>
                        </KeyboardAvoidingView>

                        {/* --- BLOC BAS (Ou + Scanner + Annuler) --- */}
                        <View style={styles.bottomContainer}>
                            
                            <View style={styles.divider}>
                                <View style={styles.dividerLine} />
                                <Text style={styles.dividerText}>OU</Text>
                                <View style={styles.dividerLine} />
                            </View>

                            {/* BOUTON SCANNER (Design restauré "Comme Avant") */}
                            <TouchableOpacity
                                style={styles.btnSecondary}
                                onPress={() => setShowScanner(true)}
                                activeOpacity={0.8}
                            >
                                <Ionicons name="qr-code-outline" size={20} color={theme.text} style={{ marginRight: 10 }} />
                                <Text style={styles.btnTextSecondary}>SCANNER UN QR CODE</Text>
                            </TouchableOpacity>

                            {/* BOUTON ANNULER EN BAS */}
                            <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButtonBottom}>
                                <Text style={styles.backButtonText}>Annuler / Retour</Text>
                            </TouchableOpacity>

                        </View>

                    </View>
                </TouchableWithoutFeedback>
            </SafeAreaView>

            {/* --- MODAL CAMÉRA --- */}
            <Modal visible={showScanner} animationType="slide" statusBarTranslucent onRequestClose={() => setShowScanner(false)}>
                <View style={styles.cameraContainer}>
                    {hasPermission === null ? (
                        <View style={styles.loadingCamera}><ActivityIndicator color={theme.primary} size="large" /></View>
                    ) : hasPermission === false ? (
                        <View style={styles.loadingCamera}>
                            <Text style={{ color: '#FFF', marginBottom: 20 }}>Pas d'accès caméra</Text>
                            <TouchableOpacity onPress={() => setShowScanner(false)} style={styles.closeBtnSimple}>
                                <Text style={{ color: theme.primary }}>Fermer</Text>
                            </TouchableOpacity>
                        </View>
                    ) : (
                        <CameraView
                            style={StyleSheet.absoluteFillObject}
                            onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
                            barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
                        />
                    )}

                    {/* --- INTERFACE DE SCAN WOUAH --- */}
                    <SafeAreaView style={styles.scanOverlay}>

                        <View style={styles.scanHeader}>
                            <Text style={styles.scanTitle}>SCANNER</Text>
                            <Text style={styles.scanSubtitle}>Vise le code de la salle</Text>
                        </View>

                        <View style={styles.scanCenter}>
                            <View style={styles.scanRow}>
                                <View style={styles.scanFrame}>
                                    {/* Coins Modernes & Colorés */}
                                    <View style={[styles.corner, styles.cornerTL, { borderColor: GAME_COLORS.meme_master }]} />
                                    <View style={[styles.corner, styles.cornerTR, { borderColor: GAME_COLORS.most_likely }]} />
                                    <View style={[styles.corner, styles.cornerBL, { borderColor: GAME_COLORS.phraseur }]} />
                                    <View style={[styles.corner, styles.cornerBR, { borderColor: GAME_COLORS.undercover }]} />

                                    {/* Laser fluide */}
                                    <Animated.View style={[styles.laserLine, { transform: [{ translateY }] }]} />
                                </View>
                            </View>
                        </View>

                        <View style={styles.scanFooter}>
                            <TouchableOpacity
                                style={styles.closeScanBtn}
                                onPress={() => setShowScanner(false)}
                                activeOpacity={0.8}
                            >
                                <Ionicons name="close-circle" size={50} color="#FFF" />
                            </TouchableOpacity>
                            <Text style={styles.closeScanText}>Fermer</Text>
                        </View>
                    </SafeAreaView>
                </View>
            </Modal>
        </View>
    );
}

// ------------------------------------------
// 🎨 STYLES DYNAMIQUES
// ------------------------------------------
const createStyles = (theme: any) => StyleSheet.create({
    container: { flex: 1, backgroundColor: theme.background },
    safeArea: { flex: 1 },

    // --- BACKGROUND FESTIF ---
    bgCircle: { position: 'absolute', width: 300, height: 300, borderRadius: 150, opacity: 0.08 },
    bgPink: { backgroundColor: GAME_COLORS.most_likely, top: -100, right: -50 },
    bgGreen: { backgroundColor: GAME_COLORS.phraseur, bottom: -50, left: -50 },
    bgBlue: { backgroundColor: GAME_COLORS.meme_master, top: 200, left: -150 },
    bgYellow: { backgroundColor: GAME_COLORS.undercover, bottom: 200, right: -150 },

    // --- LAYOUT ---
    topContainer: { flex: 1, justifyContent: 'center' },
    bottomContainer: { paddingHorizontal: 30, paddingBottom: 30 },

    centerContent: { paddingHorizontal: 30, width: '100%', alignItems: 'center' },
    
    // --- HEADER ---
    header: {
        width: '100%', alignItems: 'center', justifyContent: 'center',
        marginBottom: 30, paddingTop: Platform.OS === 'android' ? 40 : 20
    },
    headerTitle: { color: theme.text, fontSize: 22, fontWeight: '900', letterSpacing: 2 },

    instructionText: { color: theme.textSecondary, fontSize: 16, textAlign: 'center', marginBottom: 20, fontWeight: '600' },

    // --- INPUT ---
    inputWrapper: {
        backgroundColor: theme.card, borderRadius: 20, paddingVertical: 25, marginBottom: 20, // Espacement réduit avec le bouton
        borderWidth: 1, borderColor: theme.border, alignItems: 'center', width: '100%',
        shadowColor: "#000", shadowOffset: { width: 0, height: 5 }, shadowOpacity: 0.1, shadowRadius: 15, elevation: 5,
    },
    input: {
        fontSize: 48, fontWeight: '900', color: theme.text, letterSpacing: 12,
        textAlign: 'center', width: '100%', textTransform: 'uppercase',
    },

    // --- BOUTONS ---
    btnBase: {
        height: 64, borderRadius: 20, width: '100%',
        justifyContent: 'center', alignItems: 'center', flexDirection: 'row',
        borderWidth: 1,
    },
    
    // Style Bouton SCANNER (Restauré "Comme Avant")
    btnSecondary: {
        backgroundColor: theme.background, height: 56, borderRadius: 18, width: '100%',
        justifyContent: 'center', alignItems: 'center', flexDirection: 'row',
        borderWidth: 1, borderColor: theme.border
    },
    btnTextSecondary: { color: theme.text, fontSize: 14, fontWeight: 'bold', letterSpacing: 0.5 },

    // Style Bouton ENTRER (Désactivé = Similaire à Scanner)
    btnEntrerDisabled: {
        backgroundColor: theme.card,
        borderColor: theme.border,
        opacity: 0.6
    },

    // Style Bouton ENTRER (Actif = VIBRANT MULTICOLORE)
    btnEntrerActive: {
        backgroundColor: GAME_COLORS.most_likely, // Couleur de base
        borderColor: GAME_COLORS.undercover, // Bordure contrastée
        shadowColor: GAME_COLORS.most_likely,
        shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.5, shadowRadius: 16, elevation: 10,
        borderWidth: 0 // Pas de bordure standard
    },

    btnTextBase: { fontSize: 16, fontWeight: '900', letterSpacing: 1 },
    textDisabled: { color: theme.textSecondary },
    textActive: { color: '#FFF', fontSize: 18 },

    // --- BAS DE PAGE ---
    divider: { flexDirection: 'row', alignItems: 'center', marginBottom: 20, marginTop: 10 },
    dividerLine: { flex: 1, height: 1, backgroundColor: theme.border },
    dividerText: { color: theme.textSecondary, marginHorizontal: 15, fontSize: 12, fontWeight: 'bold' },

    // Bouton Retour Texte
    backButtonBottom: { marginTop: 20, padding: 10, alignSelf: 'center' },
    backButtonText: { color: theme.textSecondary, fontSize: 14, fontWeight: '700', letterSpacing: 1 },

    // --- CAMERA STYLES ---
    cameraContainer: { flex: 1, backgroundColor: '#000' },
    loadingCamera: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    closeBtnSimple: { marginTop: 20, padding: 10 },

    scanOverlay: { flex: 1, justifyContent: 'space-between', backgroundColor: 'rgba(0,0,0,0.6)' },
    
    scanHeader: { alignItems: 'center', paddingTop: 60 },
    scanTitle: { color: '#FFF', fontSize: 28, fontWeight: '900', letterSpacing: 1 },
    scanSubtitle: { color: '#CCC', fontSize: 14, marginTop: 5 },

    scanCenter: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    scanRow: { flexDirection: 'row', width: SCAN_FRAME_SIZE, height: SCAN_FRAME_SIZE },
    
    scanFrame: { width: '100%', height: '100%', position: 'relative' },

    // Coins Colorés
    corner: { position: 'absolute', width: 40, height: 40, borderWidth: 6, borderRadius: 10 },
    cornerTL: { top: 0, left: 0, borderRightWidth: 0, borderBottomWidth: 0 },
    cornerTR: { top: 0, right: 0, borderLeftWidth: 0, borderBottomWidth: 0 },
    cornerBL: { bottom: 0, left: 0, borderRightWidth: 0, borderTopWidth: 0 },
    cornerBR: { bottom: 0, right: 0, borderLeftWidth: 0, borderTopWidth: 0 },

    // Laser
    laserLine: {
        width: '100%', height: 4, backgroundColor: '#FFF',
        shadowColor: "#FFF", shadowOpacity: 1, shadowRadius: 20, elevation: 10,
        borderRadius: 2
    },

    scanFooter: { alignItems: 'center', paddingBottom: 50 },
    closeScanBtn: { marginBottom: 10 },
    closeScanText: { color: '#FFF', fontSize: 14, fontWeight: '600' },

    // --- POPUP STYLES ---
    modalOverlay: {
        flex: 1,
        backgroundColor: theme.overlay, 
        justifyContent: 'center',
        alignItems: 'center',
        padding: 24
    },
    modalContainer: {
        width: '100%',
        backgroundColor: theme.card, 
        borderRadius: 24,
        padding: 30,
        alignItems: 'center',
        borderWidth: 1, borderColor: theme.border,
        shadowColor: "#000", shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.2, shadowRadius: 20, elevation: 20
    },
    alertIcon: {
        width: 60, height: 60, borderRadius: 30, backgroundColor: 'rgba(255, 69, 58, 0.1)',
        justifyContent: 'center', alignItems: 'center', marginBottom: 20
    },
    modalTitle: { fontSize: 20, fontWeight: 'bold', color: theme.text, marginBottom: 10, textAlign: 'center' },
    modalMessage: { fontSize: 15, color: theme.textSecondary, marginBottom: 25, lineHeight: 22, textAlign: 'center' },
    modalBtnPrimary: {
        backgroundColor: theme.primary,
        height: 50,
        borderRadius: 14,
        justifyContent: 'center',
        alignItems: 'center',
        width: '100%',
        shadowColor: theme.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 4
    },
    modalBtnTextPrimary: { color: '#FFF', fontWeight: 'bold', fontSize: 14, letterSpacing: 1 },
});