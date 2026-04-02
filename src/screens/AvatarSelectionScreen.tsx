import React, { useState, useMemo } from 'react';
import { 
    View, 
    Text, 
    TouchableOpacity, 
    StyleSheet, 
    FlatList, 
    ActivityIndicator, 
    StatusBar, 
    Dimensions, 
    Platform, 
    Modal 
} from 'react-native';
import { doc, updateDoc } from 'firebase/firestore'; 
import { SafeAreaView } from 'react-native-safe-area-context';
import { db } from '../services/firebaseConfig';
import { useUserStore } from '../store/userStore';
import Avatar from '../components/Avatar';
import { AVATARS_LIST } from '../constants/AvatarAssets';
import { Ionicons } from '@expo/vector-icons'; 
import { Colors, GAME_COLORS } from '../constants/Colors';
import { useThemeStore } from '../store/themeStore';

const { width } = Dimensions.get('window');

export default function AvatarSelectionScreen({ navigation }: any) {
    // 1. GESTION DU THÈME GLOBAL
    const { isDarkMode, toggleTheme } = useThemeStore();
    const theme = Colors[isDarkMode ? 'dark' : 'light'];
    const styles = useMemo(() => createStyles(theme), [theme]);

    const { user, userProfile, setUserProfile } = useUserStore();
    
    // @ts-ignore
    const initialAvatar = userProfile?.avatarId || AVATARS_LIST[0].id;
    const [selectedId, setSelectedId] = useState(initialAvatar);
    const [loading, setLoading] = useState(false);

    // --- POPUP SYSTEM ---
    const [alertConfig, setAlertConfig] = useState({ visible: false, title: '', message: '' });
    const showAlert = (title: string, message: string) => setAlertConfig({ visible: true, title, message });
    const closeAlert = () => setAlertConfig({ ...alertConfig, visible: false });

    // --- SAUVEGARDE ---
    const handleSave = async () => {
        if (!user) return;
        setLoading(true);
        try {
            const userRef = doc(db, "users", user.uid);
            await updateDoc(userRef, { avatarId: selectedId });
            
            if (userProfile) {
                // @ts-ignore
                setUserProfile({ ...userProfile, avatarId: selectedId });
            }
            navigation.goBack();
        } catch (error) {
            console.error(error);
            showAlert("Erreur", "Impossible de mettre à jour l'avatar.");
        } finally {
            setLoading(false);
        }
    };

    const renderItem = ({ item }: { item: any }) => {
        const isSelected = selectedId === item.id;
        return (
            <TouchableOpacity 
                style={[styles.avatarWrapper, isSelected && styles.avatarSelected]} 
                onPress={() => setSelectedId(item.id)}
                activeOpacity={0.8}
            >
                <Avatar avatarId={item.id} size={isSelected ? 90 : 80} />
                {isSelected && (
                    <View style={styles.checkBadge}>
                        <Ionicons name="checkmark" size={16} color="#FFF" />
                    </View>
                )}
            </TouchableOpacity>
        );
    };

    return (
        <View style={styles.container}>
            <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} backgroundColor={theme.background} />
            
            {/* POPUP ERREUR */}
            <Modal transparent visible={alertConfig.visible} animationType="fade" statusBarTranslucent>
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContainer}>
                        <Ionicons name="alert-circle" size={32} color={theme.danger} />
                        <Text style={styles.modalTitle}>{alertConfig.title}</Text>
                        <Text style={styles.modalMessage}>{alertConfig.message}</Text>
                        <TouchableOpacity style={styles.modalBtnPrimary} onPress={closeAlert}>
                            <Text style={styles.modalBtnTextPrimary}>D'ACCORD</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>

            {/* ARRIÈRE-PLAN DÉCORATIF */}
            <View style={styles.bgCircle1} />
            <View style={styles.bgCircle2} />

            <SafeAreaView style={styles.safeArea}>
                
                {/* TOP BAR AJUSTÉE */}
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                        <Ionicons name="close" size={24} color={theme.text} />
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.themeBtn} onPress={toggleTheme}>
                        <Ionicons name={isDarkMode ? "sunny" : "moon"} size={22} color={theme.text} />
                    </TouchableOpacity>
                </View>

                {/* TITRE */}
                <View style={styles.titleContainer}>
                    <Text style={styles.screenTitle}>TON STYLE</Text>
                    <Text style={styles.screenSubtitle}>Choisis ton visage pour la soirée</Text>
                </View>

                {/* GRILLE AVATARS ÉPURÉE */}
                <FlatList
                    data={AVATARS_LIST}
                    renderItem={renderItem}
                    keyExtractor={item => item.id}
                    numColumns={3}
                    contentContainerStyle={styles.listContent}
                    columnWrapperStyle={styles.columnWrapper}
                    showsVerticalScrollIndicator={false}
                />

                {/* FOOTER BOUTON */}
                <View style={styles.footer}>
                    <TouchableOpacity 
                        style={[styles.buttonSave, loading && styles.buttonDisabled]} 
                        onPress={handleSave}
                        disabled={loading}
                        activeOpacity={0.9}
                    >
                        {loading ? (
                            <ActivityIndicator color="#FFF" />
                        ) : (
                            <Text style={styles.buttonText}>VALIDER LE CHOIX</Text>
                        )}
                    </TouchableOpacity>
                </View>

            </SafeAreaView>
        </View>
    );
}

const createStyles = (theme: any) => StyleSheet.create({
    container: { flex: 1, backgroundColor: theme.background, overflow: 'hidden' },
    safeArea: { flex: 1 },

    // DÉCO
    bgCircle1: { position: 'absolute', top: -100, right: -50, width: 300, height: 300, borderRadius: 150, backgroundColor: theme.primary, opacity: 0.05 },
    bgCircle2: { position: 'absolute', bottom: -50, left: -80, width: 250, height: 250, borderRadius: 125, backgroundColor: GAME_COLORS.meme_master, opacity: 0.04 },

    // HEADER AVEC MARGE SUPÉRIEURE POUR ÉVITER DE TOUCHER LE HAUT
    header: { 
        flexDirection: 'row', 
        alignItems: 'center', 
        justifyContent: 'space-between', 
        paddingHorizontal: 24, 
        paddingTop: Platform.OS === 'ios' ? 10 : 35, 
        paddingBottom: 15 
    },
    backBtn: { width: 44, height: 44, borderRadius: 14, backgroundColor: theme.card, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: theme.border, shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4, elevation: 2 },
    themeBtn: { width: 44, height: 44, borderRadius: 14, backgroundColor: theme.card, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: theme.border, shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4, elevation: 2 },

    titleContainer: { alignItems: 'center', marginBottom: 25 },
    screenTitle: { fontSize: 26, fontWeight: '900', color: theme.text, letterSpacing: 1.5, fontStyle: 'italic' },
    screenSubtitle: { fontSize: 14, color: theme.textSecondary, marginTop: 5, fontWeight: '600' },

    // LISTE ÉPURÉE
    listContent: { paddingBottom: 120, paddingHorizontal: 15 },
    columnWrapper: { justifyContent: 'space-around', marginBottom: 30 },
    
    avatarWrapper: {
        width: width / 3.5,
        height: width / 3.5,
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: 50,
        borderWidth: 3,
        borderColor: 'transparent',
    },
    avatarSelected: {
        borderColor: theme.primary,
        shadowColor: theme.primary,
        shadowOpacity: 0.3,
        shadowRadius: 15,
        elevation: 10,
        transform: [{ scale: 1.1 }]
    },
    checkBadge: {
        position: 'absolute',
        bottom: 0,
        right: 0,
        backgroundColor: theme.primary,
        width: 28,
        height: 28,
        borderRadius: 14,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 3,
        borderColor: theme.background
    },

    // FOOTER
    footer: {
        position: 'absolute',
        bottom: 40,
        left: 0,
        right: 0,
        paddingHorizontal: 24,
    },
    buttonSave: { 
        height: 60,
        borderRadius: 20, 
        backgroundColor: theme.primary, 
        justifyContent: 'center', 
        alignItems: 'center',
        shadowColor: theme.primary,
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.4,
        shadowRadius: 12,
        elevation: 8 
    },
    buttonText: { color: '#FFF', fontSize: 16, fontWeight: '900', letterSpacing: 1.5 },
    buttonDisabled: { opacity: 0.7 },

    // POPUP
    modalOverlay: { flex: 1, backgroundColor: theme.overlay, justifyContent: 'center', alignItems: 'center', padding: 24 },
    modalContainer: { width: '100%', backgroundColor: theme.card, borderRadius: 24, padding: 30, alignItems: 'center', borderWidth: 1, borderColor: theme.border, shadowColor: "#000", shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.3, shadowRadius: 20, elevation: 20 },
    modalTitle: { fontSize: 20, fontWeight: '900', color: theme.text, marginVertical: 10 },
    modalMessage: { fontSize: 16, color: theme.textSecondary, marginBottom: 25, textAlign: 'center', lineHeight: 22 },
    modalBtnPrimary: { backgroundColor: theme.primary, height: 52, borderRadius: 16, width: '100%', justifyContent: 'center', alignItems: 'center' },
    modalBtnTextPrimary: { color: '#FFF', fontWeight: '900', letterSpacing: 1 }
});