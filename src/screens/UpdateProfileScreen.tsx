import React, { useState, useEffect, useMemo } from 'react';
import { 
    View, 
    Text, 
    StyleSheet, 
    TouchableOpacity, 
    TextInput, 
    ScrollView, 
    Platform,
    ActivityIndicator,
    KeyboardAvoidingView,
    Dimensions,
    StatusBar,
    Modal,
    LayoutAnimation
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { auth, db, updateProfile, updatePassword, reauthenticateWithCredential, EmailAuthProvider } from '../services/firebaseConfig';
import { deleteUser } from 'firebase/auth';
import { doc, updateDoc, deleteDoc } from 'firebase/firestore'; 

import { useUserStore } from '../store/userStore';
import { useThemeStore } from '../store/themeStore'; // <--- IMPORT DU STORE GLOBAL
import Avatar from '../components/Avatar';
import { Ionicons } from '@expo/vector-icons';
import { Colors, GAME_COLORS } from '../constants/Colors';
import { AVATARS_LIST } from '../constants/AvatarAssets';

const { width } = Dimensions.get('window');

export default function UpdateProfileScreen({ navigation }: any) {
    // 1. GESTION DU THÈME GLOBAL
    const isDark = useThemeStore((state) => state.isDarkMode);
    const theme = Colors[isDark ? 'dark' : 'light'];
    
    const styles = useMemo(() => createStyles(theme), [theme]);

    const { user, userProfile, setUserProfile, logout } = useUserStore();
    
    // --- ÉTATS ---
    const [pseudo, setPseudo] = useState(userProfile?.pseudo || '');
    
    // Mots de passe
    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');

    const [showCurrent, setShowCurrent] = useState(false);
    const [showNew, setShowNew] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);
    
    const [loading, setLoading] = useState(false);

    // --- ÉTATS SUPPRESSION ---
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [deletePassword, setDeletePassword] = useState('');
    const [showDeletePassword, setShowDeletePassword] = useState(false);
    const [deleteLoading, setDeleteLoading] = useState(false);

    // --- POPUP SYSTEM ---
    const [alertConfig, setAlertConfig] = useState({
        visible: false,
        title: '',
        message: '',
        type: 'error'
    });

    const showAlert = (title: string, message: string, type: 'error' | 'success' = 'error') => {
        setAlertConfig({ visible: true, title, message, type });
    };

    const closeAlert = () => {
        setAlertConfig({ ...alertConfig, visible: false });
        if (alertConfig.type === 'success') {
            navigation.goBack();
        }
    };

    // --- CRITÈRES LIVE ---
    const [pwdCriteria, setPwdCriteria] = useState({
        length: false,
        number: false,
        upper: false,
        lower: false,
        special: false
    });

    useEffect(() => {
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        setPwdCriteria({
            length: newPassword.length >= 8,
            number: /[0-9]/.test(newPassword),
            upper: /[A-Z]/.test(newPassword),
            lower: /[a-z]/.test(newPassword),
            special: /[!@#$%^&*(),.?":{}|<>]/.test(newPassword)
        });
    }, [newPassword]);

    const isPasswordValid = Object.values(pwdCriteria).every(Boolean);

    // @ts-ignore
    const currentAvatarId = userProfile?.avatarId || AVATARS_LIST[0].id;

    // --- SUPPRESSION COMPTE ---
    const handleDeleteAccount = async () => {
        if (!user || !user.email) return;
        if (deletePassword.length === 0) return;

        setDeleteLoading(true);
        try {
            const credential = EmailAuthProvider.credential(user.email, deletePassword);
            await reauthenticateWithCredential(user, credential);
            
            // Suppression Firestore puis Auth
            await deleteDoc(doc(db, "users", user.uid));
            await deleteUser(user);
            
            logout();
            setShowDeleteModal(false);
        } catch (error: any) {
            console.error("Erreur Suppression:", error);
            setDeleteLoading(false);
            if (error.code === 'auth/wrong-password' || error.code === 'auth/invalid-credential') {
                showAlert("Mot de passe incorrect", "Le mot de passe pour la suppression est faux.");
            } else {
                showAlert("Erreur", "Impossible de supprimer le compte.");
            }
        }
    };

    // --- SAUVEGARDE ---
    const handleSave = async () => {
        if (!user || !user.email) return;

        if (pseudo.trim().length < 3) {
            showAlert("Oups", "Le pseudo est trop court.");
            return;
        }

        const isPasswordChange = newPassword.length > 0;
        
        if (isPasswordChange) {
            if (currentPassword.length === 0) {
                showAlert("Sécurité", "Entre ton mot de passe actuel.");
                return;
            }
            if (!isPasswordValid) {
                showAlert("Mot de passe faible", "Respecte les critères de sécurité.");
                return;
            }
            if (newPassword !== confirmPassword) {
                showAlert("Erreur", "La confirmation ne correspond pas.");
                return;
            }
        }

        setLoading(true);
        try {
            if (isPasswordChange) {
                const credential = EmailAuthProvider.credential(user.email, currentPassword);
                await reauthenticateWithCredential(user, credential);
            }

            const promises = [];

            if (pseudo !== userProfile?.pseudo) {
                promises.push(updateProfile(user, { displayName: pseudo }));
                const userRef = doc(db, "users", user.uid);
                promises.push(updateDoc(userRef, { pseudo: pseudo }));
                if (userProfile) setUserProfile({ ...userProfile, pseudo: pseudo });
            }

            if (isPasswordChange) {
                promises.push(updatePassword(user, newPassword));
            }

            await Promise.all(promises);
            showAlert("Parfait !", "Profil mis à jour.", 'success');
            
            setCurrentPassword('');
            setNewPassword('');
            setConfirmPassword('');

        } catch (error: any) {
            console.error("Erreur Update:", error);
            if (error.code === 'auth/wrong-password' || error.code === 'auth/invalid-credential') {
                showAlert("Erreur", "Mot de passe actuel incorrect.");
            } else if (error.code === 'auth/requires-recent-login') {
                showAlert("Sécurité", "Reconnecte-toi pour changer le mot de passe.");
            } else {
                showAlert("Oups", "Une erreur est survenue.");
            }
        } finally {
            setLoading(false);
        }
    };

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

    // --- MODALES (Définies ici pour éviter le problème de focus) ---
    const CustomAlert = () => (
        <Modal transparent visible={alertConfig.visible} animationType="fade" statusBarTranslucent>
            <View style={styles.modalOverlay}>
                <View style={styles.modalContainer}>
                    <View style={[styles.alertIcon, { backgroundColor: alertConfig.type === 'error' ? 'rgba(255, 69, 58, 0.1)' : 'rgba(50, 205, 50, 0.1)' }]}>
                        <Ionicons 
                            name={alertConfig.type === 'error' ? "alert-circle" : "checkmark-circle"} 
                            size={32} 
                            color={alertConfig.type === 'error' ? theme.danger : theme.success} 
                        />
                    </View>
                    <Text style={styles.modalTitle}>{alertConfig.title}</Text>
                    <Text style={styles.modalMessage}>{alertConfig.message}</Text>

                    <TouchableOpacity 
                        style={[styles.modalBtnPrimary, { backgroundColor: alertConfig.type === 'error' ? theme.danger : theme.success }]} 
                        onPress={closeAlert} 
                        activeOpacity={0.9}
                    >
                        <Text style={styles.modalBtnTextPrimary}>OK</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </Modal>
    );

    return (
        <View style={styles.container}>
            <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor={theme.background} />
            <CustomAlert />
            
            {/* --- MODAL SUPPRESSION (DIRECTEMENT DANS LE RETURN) --- */}
            <Modal transparent visible={showDeleteModal} animationType="fade" statusBarTranslucent onRequestClose={() => setShowDeleteModal(false)}>
                <KeyboardAvoidingView 
                    behavior={Platform.OS === "ios" ? "padding" : "height"} 
                    style={styles.modalOverlay}
                >
                    <View style={[styles.modalContainer, { borderColor: theme.danger }]}>
                        
                        <View style={[styles.alertIcon, { backgroundColor: 'rgba(255, 69, 58, 0.15)' }]}>
                            <Ionicons name="trash-bin" size={32} color={theme.danger} />
                        </View>
                        
                        <Text style={[styles.modalTitle, { color: theme.danger }]}>SUPPRIMER LE COMPTE</Text>
                        <Text style={styles.modalMessage}>
                            Attention, cette action est <Text style={{fontWeight:'bold', color: theme.text}}>irréversible</Text>. 
                            Saisis ton mot de passe pour confirmer.
                        </Text>

                        {/* Champ Mot de Passe */}
                        <View style={[styles.inputWrapper, { marginBottom: 20, borderColor: theme.danger, borderWidth: 1 }]}>
                            <Ionicons name="key" size={18} color={theme.danger} style={styles.inputIcon} />
                            <TextInput
                                style={styles.input}
                                value={deletePassword}
                                onChangeText={setDeletePassword} // Plus de perte de focus !
                                placeholder="Ton mot de passe"
                                placeholderTextColor={theme.textSecondary}
                                secureTextEntry={!showDeletePassword}
                                autoCapitalize="none"
                            />
                            <TouchableOpacity onPress={() => setShowDeletePassword(!showDeletePassword)} style={styles.eyeBtn}>
                                <Ionicons name={showDeletePassword ? "eye-off" : "eye"} size={20} color={theme.textSecondary} />
                            </TouchableOpacity>
                        </View>

                        <View style={{flexDirection: 'row', gap: 10}}>
                            <TouchableOpacity 
                                style={[styles.modalBtnPrimary, { backgroundColor: theme.card, flex: 1, borderWidth: 1, borderColor: theme.border }]} 
                                onPress={() => {
                                    setShowDeleteModal(false);
                                    setDeletePassword('');
                                }} 
                                activeOpacity={0.8}
                            >
                                <Text style={[styles.modalBtnTextPrimary, { color: theme.text }]}>ANNULER</Text>
                            </TouchableOpacity>

                            <TouchableOpacity 
                                style={[styles.modalBtnPrimary, { backgroundColor: theme.danger, flex: 1, opacity: deletePassword ? 1 : 0.5 }]} 
                                onPress={handleDeleteAccount} 
                                disabled={!deletePassword || deleteLoading}
                                activeOpacity={0.8}
                            >
                                {deleteLoading ? (
                                    <ActivityIndicator color="#FFF" />
                                ) : (
                                    <Text style={styles.modalBtnTextPrimary}>SUPPRIMER</Text>
                                )}
                            </TouchableOpacity>
                        </View>
                    </View>
                </KeyboardAvoidingView>
            </Modal>
            
            <View style={[styles.bgCircle, styles.bgPink]} />
            <View style={[styles.bgCircle, styles.bgBlue]} />
            
            <SafeAreaView style={styles.safeArea}>
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                        <Ionicons name="arrow-back" size={24} color={theme.text} />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>PROFIL</Text>
                    
                    {/* BOUTON SUPPRIMER CORRIGÉ (Fond Rouge Clair propre sans ombre) */}
                    <TouchableOpacity 
                        onPress={() => setShowDeleteModal(true)} 
                        style={[styles.backBtn, { 
                            backgroundColor: 'rgba(255, 69, 58, 0.1)', 
                            borderWidth: 0, 
                            shadowOpacity: 0, 
                            elevation: 0
                        }]}
                    >
                        <Ionicons name="trash-outline" size={22} color={theme.danger} />
                    </TouchableOpacity>
                </View>

                <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{flex:1}}>
                    <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                        
                        <TouchableOpacity 
                            style={styles.avatarSection} 
                            activeOpacity={0.9}
                            onPress={() => navigation.navigate('AvatarSelection')}
                        >
                            <View style={styles.avatarWrapper}>
                                <Avatar avatarId={currentAvatarId} size={110} />
                                <View style={styles.editAvatarBadge}>
                                    <Ionicons name="camera" size={20} color="#FFF" />
                                </View>
                            </View>
                            <Text style={styles.changeAvatarText}>Modifier l'avatar</Text>
                        </TouchableOpacity>

                        <View style={styles.cardSection}>
                            <Text style={styles.sectionLabel}>IDENTITÉ</Text>
                            
                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>PSEUDO</Text>
                                <View style={styles.inputWrapper}>
                                    <Ionicons name="person" size={18} color={theme.primary} style={styles.inputIcon} />
                                    <TextInput
                                        style={styles.input}
                                        value={pseudo}
                                        onChangeText={setPseudo}
                                        placeholder="Ton pseudo"
                                        placeholderTextColor={theme.textSecondary}
                                    />
                                </View>
                            </View>

                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>EMAIL</Text>
                                <View style={[styles.inputWrapper, styles.disabledInput]}>
                                    <Ionicons name="mail" size={18} color={theme.textSecondary} style={styles.inputIcon} />
                                    <View style={{flex: 1, justifyContent: 'center'}}>
                                        <Text style={{color: theme.text, fontSize: 15, fontWeight: '600', opacity: 0.8}} numberOfLines={1}>
                                            {user?.email}
                                        </Text>
                                    </View>
                                    <Ionicons name="lock-closed" size={16} color={theme.textSecondary} />
                                </View>
                            </View>
                        </View>

                        <View style={styles.cardSection}>
                            <Text style={styles.sectionLabel}>MOT DE PASSE</Text>

                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>ACTUEL <Text style={styles.labelSub}>(Pour changer)</Text></Text>
                                <View style={styles.inputWrapper}>
                                    <Ionicons name="key" size={18} color={theme.primary} style={styles.inputIcon} />
                                    <TextInput
                                        style={styles.input}
                                        value={currentPassword}
                                        onChangeText={setCurrentPassword}
                                        placeholder="Mot de passe actuel"
                                        placeholderTextColor={theme.textSecondary}
                                        secureTextEntry={!showCurrent}
                                    />
                                    <TouchableOpacity onPress={() => setShowCurrent(!showCurrent)} style={styles.eyeBtn}>
                                        <Ionicons name={showCurrent ? "eye-off" : "eye"} size={20} color={theme.textSecondary} />
                                    </TouchableOpacity>
                                </View>
                            </View>

                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>NOUVEAU</Text>
                                <View style={styles.inputWrapper}>
                                    <Ionicons name="lock-open" size={18} color={theme.primary} style={styles.inputIcon} />
                                    <TextInput
                                        style={styles.input}
                                        value={newPassword}
                                        onChangeText={setNewPassword}
                                        placeholder="Nouveau mot de passe"
                                        placeholderTextColor={theme.textSecondary}
                                        secureTextEntry={!showNew}
                                    />
                                    <TouchableOpacity onPress={() => setShowNew(!showNew)} style={styles.eyeBtn}>
                                        <Ionicons name={showNew ? "eye-off" : "eye"} size={20} color={theme.textSecondary} />
                                    </TouchableOpacity>
                                </View>
                            </View>

                            {newPassword.length > 0 && (
                                <View style={styles.badgesWrapper}>
                                    <PasswordBadge met={pwdCriteria.length} label="8+ Caractères" />
                                    <PasswordBadge met={pwdCriteria.upper} label="1 Majuscule" />
                                    <PasswordBadge met={pwdCriteria.lower} label="1 Minuscule" />
                                    <PasswordBadge met={pwdCriteria.number} label="1 Chiffre" />
                                    <PasswordBadge met={pwdCriteria.special} label="1 Symbole" />
                                </View>
                            )}

                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>CONFIRMER NOUVEAU</Text>
                                <View style={styles.inputWrapper}>
                                    <Ionicons name="checkmark-circle" size={18} color={theme.primary} style={styles.inputIcon} />
                                    <TextInput
                                        style={styles.input}
                                        value={confirmPassword}
                                        onChangeText={setConfirmPassword}
                                        placeholder="Répéter le mot de passe"
                                        placeholderTextColor={theme.textSecondary}
                                        secureTextEntry={!showConfirm}
                                    />
                                    <TouchableOpacity onPress={() => setShowConfirm(!showConfirm)} style={styles.eyeBtn}>
                                        <Ionicons name={showConfirm ? "eye-off" : "eye"} size={20} color={theme.textSecondary} />
                                    </TouchableOpacity>
                                </View>
                            </View>
                        </View>

                        <View style={styles.actionFooter}>
                            <TouchableOpacity 
                                style={[styles.saveBtn, loading && { opacity: 0.7 }]} 
                                onPress={handleSave} 
                                disabled={loading}
                                activeOpacity={0.8}
                            >
                                {loading ? <ActivityIndicator color="#FFF" /> : <Text style={styles.saveText}>ENREGISTRER</Text>}
                            </TouchableOpacity>

                            <TouchableOpacity style={styles.cancelLink} onPress={() => navigation.goBack()}>
                                <Text style={styles.cancelText}>Annuler</Text>
                            </TouchableOpacity>
                        </View>

                    </ScrollView>
                </KeyboardAvoidingView>
            </SafeAreaView>
        </View>
    );
}

const createStyles = (theme: any) => StyleSheet.create({
    container: { flex: 1, backgroundColor: theme.background },
    safeArea: { flex: 1 },
    
    bgCircle: { position: 'absolute', width: 300, height: 300, borderRadius: 150, opacity: 0.05 },
    bgPink: { backgroundColor: GAME_COLORS.most_likely, top: -100, right: -80 },
    bgBlue: { backgroundColor: GAME_COLORS.meme_master, bottom: 50, left: -100 },

    header: { 
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', 
        paddingHorizontal: 24, paddingTop: Platform.OS === 'android' ? 50 : 20, paddingBottom: 20 
    },
    backBtn: { 
        width: 44, height: 44, borderRadius: 14, 
        backgroundColor: theme.card, borderWidth: 1, borderColor: theme.border,
        justifyContent: 'center', alignItems: 'center',
        shadowColor: "#000", shadowOffset: {width:0, height:2}, shadowOpacity: 0.1, shadowRadius: 4, elevation: 2
    },
    headerTitle: { fontSize: 16, fontWeight: '900', color: theme.text, letterSpacing: 1.5 },

    scrollContent: { paddingHorizontal: 24, paddingBottom: 20 },

    avatarSection: { alignItems: 'center', marginBottom: 30 },
    avatarWrapper: { 
        position: 'relative', 
        shadowColor: theme.primary, shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.3, shadowRadius: 20, elevation: 10 
    },
    editAvatarBadge: {
        position: 'absolute', bottom: 0, right: 0, backgroundColor: theme.primary,
        width: 36, height: 36, borderRadius: 18, justifyContent: 'center', alignItems: 'center',
        borderWidth: 4, borderColor: theme.background
    },
    changeAvatarText: { color: theme.primary, marginTop: 15, fontWeight: '700', fontSize: 14, letterSpacing: 0.5 },

    cardSection: { marginBottom: 30 },
    sectionLabel: { color: theme.textSecondary, fontSize: 12, fontWeight: '900', marginBottom: 15, letterSpacing: 1.5, marginLeft: 4 },
    
    inputGroup: { marginBottom: 16 },
    label: { color: theme.text, fontSize: 12, fontWeight: '700', marginBottom: 8, marginLeft: 4 },
    labelSub: { fontSize: 10, fontWeight: '400', color: theme.textSecondary },
    
    inputWrapper: {
        flexDirection: 'row', alignItems: 'center', backgroundColor: theme.card,
        borderRadius: 16, height: 56, paddingHorizontal: 16,
        borderWidth: 1, borderColor: theme.border,
        shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 5, elevation: 2
    },
    inputIcon: { marginRight: 12, opacity: 0.8 },
    input: { flex: 1, color: theme.text, fontSize: 15, fontWeight: '600', height: '100%', textAlignVertical: 'center' },
    eyeBtn: { padding: 8 },
    
    disabledInput: { 
        backgroundColor: theme.card, 
        opacity: 0.8, 
        borderColor: theme.border
    },

    badgesWrapper: { 
        flexDirection: 'row', flexWrap: 'wrap', gap: 8, 
        marginBottom: 20, paddingLeft: 4 
    },
    badgeItem: {
        flexDirection: 'row', alignItems: 'center',
        paddingHorizontal: 10, paddingVertical: 6, borderRadius: 20,
        borderWidth: 1,
    },
    badgeText: { fontSize: 11, fontWeight: '700' },

    actionFooter: { marginTop: 10, marginBottom: 10 },
    saveBtn: {
        backgroundColor: theme.primary, height: 58, borderRadius: 18,
        justifyContent: 'center', alignItems: 'center', marginBottom: 10,
        shadowColor: theme.primary, shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.4, shadowRadius: 16, elevation: 8
    },
    saveText: { color: '#FFF', fontSize: 16, fontWeight: '900', letterSpacing: 1 },

    cancelLink: { alignItems: 'center', padding: 10 },
    cancelText: { color: theme.textSecondary, fontWeight: '700', fontSize: 15 },

    modalOverlay: { flex: 1, backgroundColor: theme.overlay, justifyContent: 'center', alignItems: 'center', padding: 30 },
    modalContainer: {
        width: '100%', backgroundColor: theme.card, borderRadius: 24, padding: 30, alignItems: 'center',
        borderWidth: 1, borderColor: theme.border,
        shadowColor: "#000", shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.5, shadowRadius: 30, elevation: 20
    },
    alertIcon: { width: 64, height: 64, borderRadius: 32, justifyContent: 'center', alignItems: 'center', marginBottom: 20 },
    modalTitle: { fontSize: 20, fontWeight: '900', color: theme.text, marginBottom: 10, textAlign: 'center', letterSpacing: 0.5 },
    modalMessage: { fontSize: 15, color: theme.textSecondary, marginBottom: 30, lineHeight: 22, textAlign: 'center', fontWeight: '500' },
    modalBtnPrimary: {
        height: 52, borderRadius: 16, justifyContent: 'center', alignItems: 'center',
        width: '100%', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 4
    },
    modalBtnTextPrimary: { color: '#FFF', fontWeight: '900', fontSize: 14, letterSpacing: 1 },
});