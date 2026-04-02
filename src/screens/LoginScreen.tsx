import React, { useState, useMemo } from 'react';
import { 
    View, 
    Text, 
    TextInput, 
    TouchableOpacity, 
    StyleSheet, 
    ActivityIndicator, 
    KeyboardAvoidingView, 
    Platform, 
    TouchableWithoutFeedback, 
    Keyboard,
    StatusBar,
    Modal
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '../services/firebaseConfig';
import { Ionicons } from '@expo/vector-icons'; 
import { Colors, GAME_COLORS } from '../constants/Colors';
import { useThemeStore } from '../store/themeStore';

export default function LoginScreen({ navigation }: any) {
    // 1. GESTION DU THÈME
    const { isDarkMode, toggleTheme } = useThemeStore();
    const theme = Colors[isDarkMode ? 'dark' : 'light'];
    const styles = useMemo(() => createStyles(theme), [theme]);

    // 2. ÉTATS
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [isPasswordVisible, setIsPasswordVisible] = useState(false);
    const [loading, setLoading] = useState(false);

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

    // --- CONNEXION ---
    const handleLogin = async () => {
        if (!email || !password) {
            showAlert("Oups", "Merci de remplir ton email et ton mot de passe.");
            return;
        }

        setLoading(true);
        try {
            await signInWithEmailAndPassword(auth, email.trim(), password);
            // La navigation est gérée par le listener dans App.tsx
        } catch (error: any) {
            console.error(error);
            if (error.code === 'auth/invalid-credential' || error.code === 'auth/user-not-found' || error.code === 'auth/wrong-password') {
                showAlert("Erreur", "Email ou mot de passe incorrect.");
            } else if (error.code === 'auth/invalid-email') {
                showAlert("Erreur", "Le format de l'email est invalide.");
            } else if (error.code === 'auth/too-many-requests') {
                showAlert("Sécurité", "Trop de tentatives. Réessaie plus tard.");
            } else {
                showAlert("Erreur", "Impossible de se connecter. Vérifie ta connexion.");
            }
        } finally {
            setLoading(false);
        }
    };

    // --- COMPOSANT POPUP ---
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
                        <Text style={styles.modalBtnTextPrimary}>OK, COMPRIS</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </Modal>
    );

    return (
        <View style={styles.outerContainer}>
            <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} backgroundColor={theme.background} />
            <CustomAlert />

            {/* --- DÉCORATION D'ARRIÈRE-PLAN --- */}
            <View style={styles.bgCircleTop} />
            <View style={styles.bgCircleBottom} />
            
            <SafeAreaView style={styles.safeArea}>
                
                {/* --- BARRE DU HAUT --- */}
                <View style={styles.topBar}>
                    <TouchableOpacity onPress={() => navigation.goBack()} style={styles.iconBtn}>
                        <Ionicons name="arrow-back" size={22} color={theme.text} />
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.iconBtn} onPress={toggleTheme}>
                        <Ionicons name={isDarkMode ? "sunny" : "moon"} size={22} color={theme.text} />
                    </TouchableOpacity>
                </View>

                <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
                    <KeyboardAvoidingView 
                        behavior={Platform.OS === "ios" ? "padding" : "height"}
                        style={styles.container}
                    >
                        {/* --- TITRE (LOGO JUKO) --- */}
                        <View style={styles.headerContainer}>
                            <View style={styles.logoContainer}>
                                <View style={styles.logoAccentShape} />
                                <Text style={styles.logoText}>JUKO</Text>
                            </View>
                            
                            <Text style={styles.headerTitle}>SE CONNECTER</Text>
                            <Text style={styles.headerSubtitle}>Bon retour parmi nous !</Text>
                        </View>

                        {/* --- FORMULAIRE --- */}
                        <View style={styles.form}>
                            
                            <View style={styles.inputContainer}>
                                <Ionicons name="at" size={20} color={theme.textSecondary} style={styles.inputIcon} />
                                <TextInput 
                                    placeholder="Email" 
                                    placeholderTextColor={theme.textSecondary}
                                    style={styles.input} 
                                    value={email} 
                                    onChangeText={setEmail} 
                                    autoCapitalize="none" 
                                    keyboardType="email-address"
                                    selectionColor={theme.primary}
                                />
                            </View>

                            <View style={styles.inputContainer}>
                                <Ionicons name="lock-closed-outline" size={20} color={theme.textSecondary} style={styles.inputIcon} />
                                <TextInput 
                                    placeholder="Mot de passe" 
                                    placeholderTextColor={theme.textSecondary}
                                    style={styles.input} 
                                    value={password} 
                                    onChangeText={setPassword} 
                                    secureTextEntry={!isPasswordVisible}
                                    selectionColor={theme.primary}
                                />
                                <TouchableOpacity onPress={() => setIsPasswordVisible(!isPasswordVisible)} style={styles.eyeBtn}>
                                    <Ionicons 
                                        name={isPasswordVisible ? "eye-off" : "eye"} 
                                        size={20} 
                                        color={theme.textSecondary} 
                                    />
                                </TouchableOpacity>
                            </View>

                            <TouchableOpacity 
                                style={[styles.button, loading && styles.buttonDisabled]} 
                                onPress={handleLogin}
                                disabled={loading}
                                activeOpacity={0.85}
                            >
                                {loading ? (
                                    <ActivityIndicator color="#FFF" />
                                ) : (
                                    <Text style={styles.buttonText}>C'EST PARTI</Text>
                                )}
                            </TouchableOpacity>

                            {/* --- LIEN VERS SIGNUP --- */}
                            <View style={styles.footerLink}>
                                <Text style={styles.footerText}>Pas encore de compte ?</Text>
                                <TouchableOpacity onPress={() => navigation.navigate('Signup')}>
                                    <Text style={styles.linkTextHighlight}>Créer un compte</Text>
                                </TouchableOpacity>
                            </View>

                        </View>
                    </KeyboardAvoidingView>
                </TouchableWithoutFeedback>
            </SafeAreaView>
        </View>
    );
}

const createStyles = (theme: any) => StyleSheet.create({
    outerContainer: {
        flex: 1,
        backgroundColor: theme.background,
        overflow: 'hidden'
    },
    safeArea: { flex: 1 },

    // DÉCORATION
    bgCircleTop: {
        position: 'absolute', top: -100, left: -50, width: 300, height: 300,
        borderRadius: 150, backgroundColor: theme.primary, opacity: 0.08,
    },
    bgCircleBottom: {
        position: 'absolute', bottom: -50, right: -50, width: 250, height: 250,
        borderRadius: 125, backgroundColor: GAME_COLORS.meme_master, opacity: 0.05,
    },

    // TOP BAR
    topBar: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingTop: Platform.OS === 'android' ? 50 : 20, 
        marginBottom: 10
    },
    iconBtn: {
        width: 44, height: 44, borderRadius: 14,
        backgroundColor: theme.card,
        justifyContent: 'center', alignItems: 'center',
        borderWidth: 1, borderColor: theme.border,
        shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4,
    },

    container: {
        flex: 1,
        justifyContent: 'center',
        paddingHorizontal: 28,
        paddingBottom: 80 
    },

    // HEADER
    headerContainer: { alignItems: 'center', marginBottom: 40 },
    
    // --- NOUVEAU LOGO JUKO (STYLE SIGNUP) ---
    logoContainer: { flexDirection: 'row', alignItems: 'center', marginBottom: 15 },
    logoText: { 
        fontSize: 48, fontWeight: '900', color: theme.text, 
        fontStyle: 'italic', letterSpacing: -2, 
        textShadowColor: theme.primary, textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 10 
    },
    logoAccentShape: { 
        width: 14, height: 14, backgroundColor: theme.accent, 
        transform: [{ rotate: '45deg' }], marginRight: 10, marginTop: 10 
    },

    headerTitle: { fontSize: 20, fontWeight: '700', color: theme.text, letterSpacing: 0.5, marginBottom: 5 },
    headerSubtitle: { fontSize: 16, color: theme.textSecondary, fontWeight: '500' },

    // FORMULAIRE
    form: { width: '100%' },
    inputContainer: {
        flexDirection: 'row', alignItems: 'center',
        backgroundColor: theme.card, borderRadius: 20, marginBottom: 16, height: 64, paddingHorizontal: 20,
        borderWidth: 1, borderColor: theme.border,
        shadowColor: "#000", shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2
    },
    inputIcon: { marginRight: 14, opacity: 0.8 },
    input: { flex: 1, color: theme.text, fontSize: 16, fontWeight: '600', height: '100%' },
    eyeBtn: { padding: 10 },

    // BOUTON PRINCIPAL
    button: {
        backgroundColor: theme.primary, height: 64, borderRadius: 20,
        justifyContent: 'center', alignItems: 'center', marginTop: 20,
        shadowColor: theme.primary, shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.4, shadowRadius: 16, elevation: 8,
    },
    buttonDisabled: { opacity: 0.7 },
    buttonText: { color: '#FFF', fontSize: 18, fontWeight: '900', letterSpacing: 1 },

    // FOOTER LINK
    footerLink: { flexDirection: 'row', justifyContent: 'center', marginTop: 30, alignItems: 'center' },
    footerText: { color: theme.textSecondary, marginRight: 6, fontSize: 15, fontWeight: '500' },
    linkTextHighlight: { color: theme.accent, fontWeight: '800', fontSize: 15 },

    // POPUP STYLES
    modalOverlay: { flex: 1, backgroundColor: theme.overlay, justifyContent: 'center', alignItems: 'center', padding: 24 },
    modalContainer: {
        width: '100%', backgroundColor: theme.card, borderRadius: 24, padding: 30, alignItems: 'center',
        borderWidth: 1, borderColor: theme.border,
        shadowColor: "#000", shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.3, shadowRadius: 20, elevation: 20,
    },
    alertIcon: {
        width: 60, height: 60, borderRadius: 30, backgroundColor: 'rgba(255, 69, 58, 0.1)',
        justifyContent: 'center', alignItems: 'center', marginBottom: 20
    },
    modalTitle: { fontSize: 20, fontWeight: '900', color: theme.text, marginBottom: 8, textAlign: 'center' },
    modalMessage: { fontSize: 16, color: theme.textSecondary, marginBottom: 24, lineHeight: 24, textAlign: 'center' },
    modalBtnPrimary: {
        backgroundColor: theme.primary, height: 54, borderRadius: 16, width: '100%',
        justifyContent: 'center', alignItems: 'center',
        shadowColor: theme.primary, shadowOffset: {width:0, height:4}, shadowOpacity: 0.3, shadowRadius: 8, elevation: 4
    },
    modalBtnTextPrimary: { color: '#FFF', fontWeight: 'bold', fontSize: 15, letterSpacing: 1 }
});