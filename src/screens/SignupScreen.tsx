import React, { useState, useMemo, useEffect } from 'react';
import { 
    View, 
    Text, 
    TextInput, 
    TouchableOpacity, 
    StyleSheet, 
    ActivityIndicator, 
    FlatList, 
    KeyboardAvoidingView, 
    Platform, 
    TouchableWithoutFeedback, 
    Keyboard,
    StatusBar,
    Dimensions,
    LayoutAnimation,
    UIManager,
    Modal,
    Linking
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { auth, db } from '../services/firebaseConfig';
import Avatar from '../components/Avatar';
import { AVATARS_LIST } from '../constants/AvatarAssets';
import { Ionicons } from '@expo/vector-icons'; 
import { Colors, GAME_COLORS } from '../constants/Colors';
import { useThemeStore } from '../store/themeStore';

const { width } = Dimensions.get('window');

// Activation de l'animation Layout pour Android
if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
    UIManager.setLayoutAnimationEnabledExperimental(true);
}

export default function SignupScreen({ navigation }: any) {
    // 1. GESTION DU THÈME GLOBAL
    const { isDarkMode, toggleTheme } = useThemeStore();
    const theme = Colors[isDarkMode ? 'dark' : 'light'];
    const styles = useMemo(() => createStyles(theme), [theme]);

    const [step, setStep] = useState(1);
    const [loading, setLoading] = useState(false);

    // Form Data
    const [pseudo, setPseudo] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [isPasswordVisible, setIsPasswordVisible] = useState(false);
    
    // Avatar Data
    const [selectedAvatarId, setSelectedAvatarId] = useState(AVATARS_LIST[0].id);

    // Conformité Stores
    const [acceptedTerms, setAcceptedTerms] = useState(false);

    // --- CRITÈRES MOT DE PASSE (Comme UpdateProfile) ---
    const [pwdCriteria, setPwdCriteria] = useState({
        length: false,
        number: false,
        upper: false,
        lower: false,
        special: false
    });

    // Vérification en temps réel
    useEffect(() => {
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        setPwdCriteria({
            length: password.length >= 8,
            number: /[0-9]/.test(password),
            upper: /[A-Z]/.test(password),
            lower: /[a-z]/.test(password),
            special: /[!@#$%^&*(),.?":{}|<>]/.test(password)
        });
    }, [password]);

    const isPasswordValid = Object.values(pwdCriteria).every(Boolean);

    // --- COMPOSANT BADGE PASSWORD ---
    const PasswordBadge = ({ met, label }: { met: boolean, label: string }) => (
        <View style={[styles.badgeItem, { 
            backgroundColor: met ? 'rgba(50, 205, 50, 0.15)' : theme.card,
            borderColor: met ? theme.success : theme.border
        }]}>
            <Ionicons 
                name={met ? "checkmark" : "ellipse-outline"} 
                size={10} 
                color={met ? theme.success : theme.textSecondary} 
                style={{marginRight: 4}}
            />
            <Text style={[styles.badgeText, { color: met ? theme.success : theme.textSecondary }]}>
                {label}
            </Text>
        </View>
    );

    // --- POPUP SYSTEM ---
    const [alertConfig, setAlertConfig] = useState({
        visible: false,
        title: '',
        message: '',
        buttons: [] as any[]
    });

    const showAlert = (title: string, message: string, buttons: any[] = []) => {
        setAlertConfig({ visible: true, title, message, buttons });
    };

    const closeAlert = () => {
        setAlertConfig({ ...alertConfig, visible: false });
    };

    // --- NAVIGATION ÉTAPES ---
    const handleNextStep = () => {
        if (!pseudo.trim() || !email.trim()) {
            showAlert("Oups", "Merci de remplir ton pseudo et ton email.");
            return;
        }
        
        // Vérification stricte du mot de passe
        if (!isPasswordValid) {
            showAlert("Sécurité", "Ton mot de passe est trop faible. Respecte tous les critères affichés.");
            return;
        }

        if (!acceptedTerms) {
            showAlert("CGU", "Tu dois accepter les conditions d'utilisation pour jouer.");
            return;
        }
        LayoutAnimation.configureNext(LayoutAnimation.Presets.spring);
        setStep(2);
    };

    const handlePrevStep = () => {
        LayoutAnimation.configureNext(LayoutAnimation.Presets.spring);
        setStep(1);
    };

    // --- INSCRIPTION ---
    const handleSignup = async () => {
        setLoading(true);
        const cleanEmail = email.trim().toLowerCase();

        try {
            // 1. Création Auth
            const userCredential = await createUserWithEmailAndPassword(auth, cleanEmail, password);
            
            // 2. Création Firestore
            await setDoc(doc(db, "users", userCredential.user.uid), {
                id: userCredential.user.uid,
                pseudo: pseudo.trim(),
                email: cleanEmail,
                avatarId: selectedAvatarId, 
                createdAt: new Date().toISOString(),
                isOnline: true,
                blockedUsers: [] 
            });

        } catch (error: any) {
            if (error.code === 'auth/email-already-in-use') {
                showAlert(
                    "Compte existant", 
                    "Cet email est déjà utilisé.", 
                    [{ text: "OK", onPress: closeAlert }]
                );
            } else if (error.code === 'auth/invalid-email') {
                showAlert("Email", "Le format de l'email n'est pas bon.");
            } else {
                showAlert("Erreur", "Impossible de créer le compte. Vérifie ta connexion.");
            }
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
                    
                    <View style={styles.modalButtonsContainer}>
                        {alertConfig.buttons.length > 0 ? (
                            alertConfig.buttons.map((btn, index) => (
                                <TouchableOpacity 
                                    key={index} 
                                    style={[
                                        btn.primary ? styles.modalBtnPrimary : styles.modalBtnSecondary,
                                        index > 0 && { marginTop: 12 }
                                    ]} 
                                    onPress={btn.onPress}
                                    activeOpacity={0.9}
                                >
                                    <Text style={btn.primary ? styles.modalBtnTextPrimary : styles.modalBtnTextSecondary}>
                                        {btn.text || "OK"}
                                    </Text>
                                </TouchableOpacity>
                            ))
                        ) : (
                            <TouchableOpacity style={styles.modalBtnPrimary} onPress={closeAlert} activeOpacity={0.9}>
                                <Text style={styles.modalBtnTextPrimary}>C'EST NOTÉ</Text>
                            </TouchableOpacity>
                        )}
                    </View>
                </View>
            </View>
        </Modal>
    );

    return (
        <View style={styles.outerContainer}>
            <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} backgroundColor={theme.background} />
            <CustomAlert />
            
            {/* --- ARRIÈRE-PLAN --- */}
            <View style={styles.bgCircle1} />
            <View style={styles.bgCircle2} />
            <View style={styles.bgCircle3} />

            <SafeAreaView style={styles.safeArea}>
                
                {/* --- TOP BAR (ESPACEMENT CORRIGÉ) --- */}
                <View style={styles.topBar}>
                    <TouchableOpacity onPress={() => navigation.goBack()} style={styles.iconBtn}>
                        <Ionicons name="arrow-back" size={22} color={theme.text} />
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.iconBtn} onPress={toggleTheme}>
                        <Ionicons name={isDarkMode ? "sunny" : "moon"} size={22} color={theme.text} />
                    </TouchableOpacity>
                </View>

                <View style={{flex: 1}}> 
                    
                    {step === 1 ? (
                        // --- ETAPE 1 : INFOS ---
                        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
                            <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={styles.container}>
                                
                                <View style={styles.header}>
                                    <View style={styles.logoContainer}>
                                        <View style={styles.logoAccentShape} />
                                        <Text style={styles.logoText}>JUKO</Text>
                                    </View>
                                    <Text style={styles.subtitle}>Nouveau ici ? Crée ton profil.</Text>
                                </View>

                                <View style={styles.form}>
                                    <View style={styles.inputContainer}>
                                        <Ionicons name="person-outline" size={20} color={theme.textSecondary} style={styles.inputIcon} />
                                        <TextInput 
                                            style={styles.input} placeholder="Ton Pseudo" placeholderTextColor={theme.textSecondary}
                                            value={pseudo} onChangeText={setPseudo} selectionColor={theme.primary}
                                        />
                                    </View>
                                    <View style={styles.inputContainer}>
                                        <Ionicons name="at" size={20} color={theme.textSecondary} style={styles.inputIcon} />
                                        <TextInput 
                                            style={styles.input} placeholder="Ton Email" placeholderTextColor={theme.textSecondary}
                                            value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" selectionColor={theme.primary}
                                        />
                                    </View>
                                    
                                    {/* CHAMP MOT DE PASSE + BADGES */}
                                    <View style={[styles.inputContainer, { marginBottom: 10 }]}>
                                        <Ionicons name="lock-closed-outline" size={20} color={theme.textSecondary} style={styles.inputIcon} />
                                        <TextInput 
                                            style={styles.input} placeholder="Mot de passe" placeholderTextColor={theme.textSecondary}
                                            value={password} onChangeText={setPassword} secureTextEntry={!isPasswordVisible} selectionColor={theme.primary}
                                        />
                                        <TouchableOpacity onPress={() => setIsPasswordVisible(!isPasswordVisible)} style={styles.eyeBtn}>
                                            <Ionicons name={isPasswordVisible ? "eye-off" : "eye"} size={20} color={theme.textSecondary} />
                                        </TouchableOpacity>
                                    </View>

                                    {/* BADGES DE VALIDATION */}
                                    {password.length > 0 && (
                                        <View style={styles.badgesWrapper}>
                                            <PasswordBadge met={pwdCriteria.length} label="8+ Caractères" />
                                            <PasswordBadge met={pwdCriteria.upper} label="1 Maj." />
                                            <PasswordBadge met={pwdCriteria.lower} label="1 Min." />
                                            <PasswordBadge met={pwdCriteria.number} label="1 Chiffre" />
                                            <PasswordBadge met={pwdCriteria.special} label="1 Symbole" />
                                        </View>
                                    )}

                                    {/* --- CGU / EULA CHECKBOX --- */}
                                    <View style={styles.cguContainer}>
                                        <TouchableOpacity 
                                            onPress={() => setAcceptedTerms(!acceptedTerms)}
                                            style={[styles.checkbox, acceptedTerms && styles.checkboxChecked]}
                                        >
                                            {acceptedTerms && <Ionicons name="checkmark" size={14} color="#FFF" />}
                                        </TouchableOpacity>
                                        
                                        <View style={{ flex: 1 }}>
                                            <Text style={styles.cguText}>
                                                J'accepte les <Text style={styles.linkText} onPress={() => Linking.openURL('https://clement-vitrat.github.io/CGU-JUKO/')}>CGU</Text> et certifie avoir plus de 17 ans. 
                                                Aucun contenu haineux ou offensant ne sera toléré.
                                            </Text>
                                        </View>
                                    </View>

                                    <TouchableOpacity style={styles.button} onPress={handleNextStep} activeOpacity={0.9}>
                                        <Text style={styles.buttonText}>SUIVANT</Text>
                                    </TouchableOpacity>
                                    
                                    <View style={styles.footerLink}>
                                        <Text style={styles.footerText}>Déjà un compte ?</Text>
                                        <TouchableOpacity onPress={() => navigation.navigate('Login')}>
                                            <Text style={styles.linkTextHighlight}>Se connecter</Text>
                                        </TouchableOpacity>
                                    </View>
                                </View>
                            </KeyboardAvoidingView>
                        </TouchableWithoutFeedback>
                    ) : (
                        // --- ETAPE 2 : AVATAR ---
                        <View style={styles.containerFull}>
                            
                            <View style={styles.headerAvatar}>
                                <Text style={styles.screenTitle}>CHOISIS TON STYLE</Text>
                                <Text style={styles.screenSubtitle}>C'est ton visage pour la soirée.</Text>
                            </View>

                            <FlatList
                                data={AVATARS_LIST}
                                keyExtractor={(item) => item.id}
                                numColumns={3}
                                showsVerticalScrollIndicator={false}
                                contentContainerStyle={styles.gridContainer}
                                columnWrapperStyle={styles.rowWrapper}
                                renderItem={({item}) => (
                                    <TouchableOpacity 
                                        onPress={() => setSelectedAvatarId(item.id)}
                                        activeOpacity={0.8}
                                        style={[
                                            styles.avatarWrapper, 
                                            selectedAvatarId === item.id && styles.avatarSelected 
                                        ]}
                                    >
                                        <Avatar avatarId={item.id} size={90} />
                                        
                                        {selectedAvatarId === item.id && (
                                            <View style={styles.checkBadge}>
                                                <Ionicons name="checkmark" size={14} color="#FFF" />
                                            </View>
                                        )}
                                    </TouchableOpacity>
                                )}
                            />

                            {/* FOOTER ACTIONS */}
                            <View style={styles.footerActions}>
                                <TouchableOpacity style={styles.buttonBack} onPress={handlePrevStep}>
                                    <Ionicons name="arrow-back" size={24} color={theme.textSecondary} />
                                </TouchableOpacity>
                                
                                <TouchableOpacity 
                                    style={[styles.buttonSuccess, loading && styles.buttonDisabled]} 
                                    onPress={handleSignup} 
                                    disabled={loading}
                                    activeOpacity={0.9}
                                >
                                    {loading ? (
                                        <ActivityIndicator color="#FFF" />
                                    ) : (
                                        <Text style={styles.buttonText}>C'EST PARTI !</Text>
                                    )}
                                </TouchableOpacity>
                            </View>
                        </View>
                    )}
                </View>
            </SafeAreaView>
        </View>
    );
}

const createStyles = (theme: any) => StyleSheet.create({
    outerContainer: { flex: 1, backgroundColor: theme.background, overflow: 'hidden' },
    safeArea: { flex: 1 },
    
    // --- BACKGROUND ---
    bgCircle1: { position: 'absolute', top: -50, right: -50, width: 200, height: 200, borderRadius: 100, backgroundColor: theme.primary, opacity: 0.06 },
    bgCircle2: { position: 'absolute', top: 150, left: -80, width: 250, height: 250, borderRadius: 125, backgroundColor: GAME_COLORS.meme_master, opacity: 0.04 },
    bgCircle3: { position: 'absolute', bottom: -50, right: 0, width: 180, height: 180, borderRadius: 90, backgroundColor: GAME_COLORS.most_likely, opacity: 0.05 },

    // --- TOP BAR (MODIFIÉ POUR PLUS D'ESPACE) ---
    topBar: {
        flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 20,
        paddingTop: Platform.OS === 'android' ? 50 : 20, // Plus d'espace pour Android
        marginBottom: 10
    },
    iconBtn: {
        width: 44, height: 44, borderRadius: 14,
        backgroundColor: theme.card, justifyContent: 'center', alignItems: 'center',
        borderWidth: 1, borderColor: theme.border,
        shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4
    },

    // --- LAYOUT ---
    container: { flex: 1, justifyContent: 'center', paddingHorizontal: 28 },
    containerFull: { flex: 1, paddingHorizontal: 0 }, 

    // --- HEADER STEP 1 ---
    header: { alignItems: 'center', marginBottom: 30 },
    logoContainer: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
    logoText: { fontSize: 48, fontWeight: '900', color: theme.text, fontStyle: 'italic', letterSpacing: -2, textShadowColor: theme.primary, textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 10 },
    logoAccentShape: { width: 14, height: 14, backgroundColor: theme.accent, transform: [{ rotate: '45deg' }], marginRight: 10, marginTop: 10 },
    subtitle: { fontSize: 16, color: theme.textSecondary, fontWeight: '500', letterSpacing: 0.3, textAlign: 'center' },

    // --- FORM ---
    form: { width: '100%' },
    inputContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: theme.card, borderRadius: 20, marginBottom: 16, height: 64, paddingHorizontal: 20, borderWidth: 1, borderColor: theme.border, shadowColor: "#000", shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2 },
    inputIcon: { marginRight: 14, opacity: 0.8 },
    input: { flex: 1, color: theme.text, fontSize: 16, fontWeight: '600', height: '100%' },
    eyeBtn: { padding: 10 },

    // --- BADGES MOT DE PASSE (NOUVEAU) ---
    badgesWrapper: { 
        flexDirection: 'row', flexWrap: 'wrap', gap: 6, 
        marginBottom: 20, marginTop: -5
    },
    badgeItem: {
        flexDirection: 'row', alignItems: 'center',
        paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12,
        borderWidth: 1,
    },
    badgeText: { fontSize: 10, fontWeight: '700' },

    // --- CGU CHECKBOX ---
    cguContainer: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 20, marginTop: 5, paddingHorizontal: 5 },
    checkbox: {
        width: 22, height: 22, borderRadius: 6, borderWidth: 2,
        borderColor: theme.primary, alignItems: 'center', justifyContent: 'center',
        backgroundColor: 'transparent', marginRight: 12, marginTop: 2
    },
    checkboxChecked: { backgroundColor: theme.primary },
    cguText: { color: theme.textSecondary, fontSize: 12, lineHeight: 18 },
    linkText: { color: theme.primary, fontWeight: 'bold', textDecorationLine: 'underline' },

    // --- BUTTONS ---
    button: { backgroundColor: theme.primary, height: 64, borderRadius: 20, justifyContent: 'center', alignItems: 'center', marginTop: 10, shadowColor: theme.primary, shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.4, shadowRadius: 16, elevation: 8 },
    buttonText: { color: '#FFF', fontSize: 18, fontWeight: '900', letterSpacing: 1 },
    buttonDisabled: { opacity: 0.6 },

    // --- LINKS ---
    footerLink: { flexDirection: 'row', justifyContent: 'center', marginTop: 30, alignItems: 'center' },
    footerText: { color: theme.textSecondary, marginRight: 6, fontSize: 15, fontWeight: '500' },
    linkTextHighlight: { color: theme.accent, fontWeight: '800', fontSize: 15 },

    // --- HEADER STEP 2 ---
    headerAvatar: { alignItems: 'center', marginBottom: 20, marginTop: 10 },
    screenTitle: { fontSize: 24, fontWeight: '900', color: theme.text, letterSpacing: 1, fontStyle: 'italic' },
    screenSubtitle: { fontSize: 14, color: theme.textSecondary, marginTop: 5, fontWeight: '500' },

    // --- AVATAR GRID ---
    gridContainer: { paddingHorizontal: 20, paddingBottom: 120, paddingTop: 10 },
    rowWrapper: { justifyContent: 'space-evenly', marginBottom: 25 },
    avatarWrapper: { borderRadius: 50, borderWidth: 4, borderColor: 'transparent', padding: 0 },
    avatarSelected: { borderColor: theme.primary, transform: [{ scale: 1.05 }] },
    checkBadge: { position: 'absolute', bottom: 0, right: 0, backgroundColor: theme.primary, width: 26, height: 26, borderRadius: 13, justifyContent: 'center', alignItems: 'center', borderWidth: 3, borderColor: theme.background },

    // --- FOOTER STEP 2 ---
    footerActions: { 
        flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20,
        paddingTop: 20, paddingBottom: Platform.OS === 'ios' ? 20 : 30, 
        backgroundColor: theme.background, position: 'absolute', bottom: 0, left: 0, right: 0, zIndex: 10
    },
    buttonBack: { width: 56, height: 56, borderRadius: 18, backgroundColor: theme.card, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: theme.border },
    buttonSuccess: { flex: 1, backgroundColor: theme.primary, height: 56, borderRadius: 18, justifyContent: 'center', alignItems: 'center', marginLeft: 15, shadowColor: theme.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 4 },

    // --- POPUP ---
    modalOverlay: { flex: 1, backgroundColor: theme.overlay, justifyContent: 'center', alignItems: 'center', padding: 24 },
    modalContainer: { width: '100%', backgroundColor: theme.card, borderRadius: 24, padding: 30, alignItems: 'center', borderWidth: 1, borderColor: theme.border, shadowColor: "#000", shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.3, shadowRadius: 20, elevation: 20 },
    alertIcon: { width: 60, height: 60, borderRadius: 30, backgroundColor: 'rgba(255, 69, 58, 0.1)', justifyContent: 'center', alignItems: 'center', marginBottom: 20 },
    modalTitle: { fontSize: 20, fontWeight: '900', color: theme.text, marginBottom: 8, textAlign: 'center' },
    modalMessage: { fontSize: 16, color: theme.textSecondary, marginBottom: 24, lineHeight: 24, textAlign: 'center' },
    modalButtonsContainer: { width: '100%' },
    modalBtnPrimary: { backgroundColor: theme.primary, height: 54, borderRadius: 16, justifyContent: 'center', alignItems: 'center', width: '100%', shadowColor: theme.primary, shadowOffset: {width:0, height:4}, shadowOpacity: 0.3, shadowRadius: 8, elevation: 4 },
    modalBtnSecondary: { backgroundColor: 'transparent', height: 54, borderRadius: 16, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: theme.border, width: '100%' },
    modalBtnTextPrimary: { color: '#FFF', fontWeight: 'bold', fontSize: 15, letterSpacing: 1 },
    modalBtnTextSecondary: { color: theme.textSecondary, fontWeight: '600', fontSize: 15 }
});