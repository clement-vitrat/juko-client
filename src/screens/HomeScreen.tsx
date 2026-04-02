import React, { useEffect, useRef, useState, useMemo } from 'react';
import {
    View,
    Text,
    TouchableOpacity,
    StyleSheet,
    StatusBar,
    Animated,
    Dimensions,
    ScrollView,
    Platform,
    Modal,
    ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { auth } from '../services/firebaseConfig';
import { useUserStore } from '../store/userStore';
import { useGameStore } from '../store/gameStore';
import Avatar from '../components/Avatar';
import { AVATARS_LIST } from '../constants/AvatarAssets';
import { socketService } from '../services/socketService';
import { Ionicons } from '@expo/vector-icons';
import { Colors, GAME_COLORS } from '../constants/Colors';
import { useThemeStore } from '../store/themeStore';

// --- PUB SUPPRIMÉE POUR TEST ---
import { useIsFocused } from '@react-navigation/native';

const { width } = Dimensions.get('window');

// On a supprimé la création de l'interstitiel ici

export default function HomeScreen({ navigation }: any) {
    const isFocused = useIsFocused();
    const { isDarkMode, toggleTheme } = useThemeStore();
    const isDark = isDarkMode;
    const theme = Colors[isDark ? 'dark' : 'light'];
    const styles = useMemo(() => createStyles(theme), [theme]);

    const { user, userProfile, logout } = useUserStore();
    const { setRoom, setLocalMode } = useGameStore();

    const [logoutModalVisible, setLogoutModalVisible] = useState(false);
    // const [adLoaded, setAdLoaded] = useState(false); // SUPPRIMÉ

    const fadeAnim = useRef(new Animated.Value(0)).current;
    const slideAnim = useRef(new Animated.Value(30)).current;

    // --- TOUTE LA LOGIQUE useEffect DE LA PUB A ÉTÉ SUPPRIMÉE ---

    useEffect(() => {
        socketService.connect();
        Animated.parallel([
            Animated.timing(fadeAnim, { toValue: 1, duration: 800, useNativeDriver: true }),
            Animated.timing(slideAnim, { toValue: 0, duration: 800, useNativeDriver: true })
        ]).start();
    }, []);

    // @ts-ignore
    const currentAvatarId = userProfile?.avatarId || AVATARS_LIST[0].id;

    // 1. Ajoute un état de chargement en haut de ton composant
    const [isCreating, setIsCreating] = useState(false);

    const handleCreateRoom = async () => {
        if (isCreating || !user) return;

        setIsCreating(true);

        try {
            const myData = {
                id: user.uid,
                pseudo: userProfile?.pseudo || 'Joueur',
                avatar: currentAvatarId
            };

            // On tente de créer la salle. Le socketService gère déjà l'attente de connexion.
            const response = await socketService.createRoom(myData);
            
            if (response && response.success) {
                setLocalMode(false); 
                setRoom(response.room, true);
                navigation.navigate('Lobby');
            }
        } catch (error) {
            console.log("Tentative de reconnexion en cours...");
        } finally {
            setIsCreating(false);
        }
    };

    const confirmLogout = async () => {
        setLogoutModalVisible(false);
        await auth.signOut();
        logout();
    };

    return (
        <View style={styles.container}>
            <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor={theme.background} />

            <View style={[styles.bgCircle, styles.bgPink]} />
            <View style={[styles.bgCircle, styles.bgBlue]} />
            <View style={[styles.bgCircle, styles.bgYellow]} />

            <SafeAreaView style={styles.safeArea}>
                <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                    <Animated.View style={[styles.topBar, { opacity: fadeAnim }]}>
                        <View>
                            <Text style={styles.greetingText}>SALUT !</Text>
                        </View>

                        <View style={styles.topButtons}>
                            <TouchableOpacity onPress={() => navigation.navigate('GameRules')} style={styles.iconBtn}>
                                <Ionicons name="book-outline" size={22} color={theme.text} />
                            </TouchableOpacity>
                            <TouchableOpacity onPress={toggleTheme} style={styles.iconBtn}>
                                <Ionicons name={isDark ? "moon" : "sunny"} size={22} color={theme.text} />
                            </TouchableOpacity>
                            <TouchableOpacity 
                                onPress={() => setLogoutModalVisible(true)} 
                                style={[styles.iconBtn, { borderColor: theme.danger }]}
                            >
                                <Ionicons name="log-out-outline" size={22} color={theme.danger} />
                            </TouchableOpacity>
                        </View>
                    </Animated.View>

                    <Animated.View style={[styles.heroSection, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
                        <TouchableOpacity
                            onPress={() => navigation.navigate('UpdateProfile')}
                            activeOpacity={0.8}
                            style={styles.avatarContainer}
                        >
                            <Avatar avatarId={currentAvatarId} size={140} />
                            <View style={styles.settingsBadge}>
                                <Ionicons name="settings-sharp" size={20} color="#FFF" />
                            </View>
                        </TouchableOpacity>
                        <Text style={styles.heroPseudo}>{userProfile?.pseudo || 'Joueur'}</Text>
                    </Animated.View>

                    <Animated.View style={[styles.gamesSection, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
                        <TouchableOpacity
                            style={[
                                styles.gameButton, 
                                { borderColor: GAME_COLORS.most_likely, elevation: 0, shadowOpacity: 0 } // On retire l'ombre ici
                            ]}
                            activeOpacity={0.8}
                            onPress={handleCreateRoom}
                            disabled={isCreating}
                        >
                            {/* Icône de gauche (fixe) */}
                            <View style={[styles.gameBtnIcon, { backgroundColor: GAME_COLORS.most_likely + '15' }]}>
                                <Ionicons name="add" size={30} color={GAME_COLORS.most_likely} />
                            </View>

                            {/* Texte central */}
                            <View style={styles.gameBtnContent}>
                                <Text style={[styles.gameBtnTitle, { color: theme.text }]}>
                                    {isCreating ? 'CONNEXION...' : 'CRÉER UNE SALLE'}
                                </Text>
                                <Text style={styles.gameBtnSub}>Lancer une nouvelle partie</Text>
                            </View>

                            {/* Icône de droite : soit le Play, soit le chargement */}
                            <View style={{ width: 30, alignItems: 'center' }}>
                                {isCreating ? (
                                    <ActivityIndicator color={theme.textSecondary} size="small" />
                                ) : (
                                    <Ionicons name="play-circle-outline" size={28} color={theme.textSecondary} style={{ opacity: 0.3 }} />
                                )}
                            </View>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={[styles.gameButton, { borderColor: GAME_COLORS.meme_master, backgroundColor: isDark ? 'rgba(30, 144, 255, 0.05)' : theme.background }]}
                            activeOpacity={0.8}
                            onPress={() => navigation.navigate('JoinRoom')}
                        >
                            <View style={[styles.gameBtnIcon, { backgroundColor: GAME_COLORS.meme_master + '15' }]}>
                                <Ionicons name="search" size={26} color={GAME_COLORS.meme_master} />
                            </View>
                            <View style={styles.gameBtnContent}>
                                <Text style={[styles.gameBtnTitle, { color: theme.text }]}>REJOINDRE</Text>
                                <Text style={styles.gameBtnSub}>Via code ou QR</Text>
                            </View>
                            <Ionicons name="qr-code-outline" size={28} color={theme.textSecondary} style={{ opacity: 0.3 }} />
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={[styles.gameButton, { borderColor: GAME_COLORS.the_closest, backgroundColor: isDark ? 'rgba(46, 204, 113, 0.05)' : theme.background }]}
                            activeOpacity={0.8}
                            onPress={() => navigation.navigate('LocalSetup')}
                        >
                            <View style={[styles.gameBtnIcon, { backgroundColor: GAME_COLORS.the_closest + '15' }]}>
                                <Ionicons name="phone-portrait-outline" size={26} color={GAME_COLORS.the_closest} />
                            </View>
                            <View style={styles.gameBtnContent}>
                                <Text style={[styles.gameBtnTitle, { color: theme.text }]}>MODE LOCAL</Text>
                                <Text style={styles.gameBtnSub}>Sur un seul téléphone</Text>
                            </View>
                            <Ionicons name="people-outline" size={28} color={theme.textSecondary} style={{ opacity: 0.3 }} />
                        </TouchableOpacity>
                    </Animated.View>
                </ScrollView>
            </SafeAreaView>

            <Modal
                transparent
                visible={logoutModalVisible}
                animationType="fade"
                onRequestClose={() => setLogoutModalVisible(false)}
            >
                <View style={styles.modalOverlay}>
                    <Animated.View style={styles.resultCardNatural}>
                        <View style={[styles.statusIconFloat, { borderColor: theme.danger }]}>
                            <Ionicons name="log-out" size={32} color={theme.danger} />
                        </View>
                        <Text style={[styles.resultBigTitleNatural, { color: theme.text }]}>
                            DÉCONNEXION
                        </Text>
                        <Text style={styles.recallText}>
                            Es-tu sûr de vouloir nous quitter ?
                        </Text>
                        <View style={styles.divider} />
                        <View style={styles.actionButtonsContainer}>
                            <TouchableOpacity 
                                style={[styles.btnPrimary, { backgroundColor: theme.danger }]} 
                                onPress={confirmLogout}
                            >
                                <Text style={styles.btnPrimaryText}>QUITTER</Text>
                            </TouchableOpacity>
                            <TouchableOpacity 
                                style={styles.btnSecondary} 
                                onPress={() => setLogoutModalVisible(false)}
                            >
                                <Text style={styles.btnSecondaryText}>ANNULER</Text>
                            </TouchableOpacity>
                        </View>
                    </Animated.View>
                </View>
            </Modal>
        </View>
    );
}

// Les styles créés par createStyles (inchangés mais inclus pour que le fichier soit complet)
const createStyles = (theme: any) => StyleSheet.create({
    container: { flex: 1, backgroundColor: theme.background },
    safeArea: { flex: 1 },
    scrollContent: { paddingHorizontal: 24, paddingBottom: 50, paddingTop: Platform.OS === 'android' ? 50 : 20 },
    bgCircle: { position: 'absolute', width: 350, height: 350, borderRadius: 175, opacity: 0.04 },
    bgPink: { backgroundColor: GAME_COLORS.most_likely, top: -100, right: -100 },
    bgBlue: { backgroundColor: GAME_COLORS.meme_master, top: 200, left: -150 },
    bgYellow: { backgroundColor: GAME_COLORS.undercover, bottom: -50, right: -50 },
    topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
    greetingText: { fontSize: 26, color: theme.textSecondary, fontWeight: '900', letterSpacing: 1.5, opacity: 0.9 },
    topButtons: { flexDirection: 'row', gap: 10 },
    iconBtn: { width: 44, height: 44, borderRadius: 14, backgroundColor: theme.card, borderWidth: 1, borderColor: theme.border, justifyContent: 'center', alignItems: 'center' },
    heroSection: { alignItems: 'center', marginBottom: 40, marginTop: 20 },
    avatarContainer: { position: 'relative', marginBottom: 15 },
    settingsBadge: { position: 'absolute', bottom: 0, right: 0, backgroundColor: '#000', width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center', borderWidth: 4, borderColor: theme.background },
    heroPseudo: { fontSize: 28, fontWeight: '900', color: theme.text, letterSpacing: 0.5 },
    gamesSection: { gap: 20 },
    gameButton: { width: '100%', height: 95, borderRadius: 24, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 24, borderWidth: 1.5, shadowColor: "#000", shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 15, elevation: 4 },
    gameBtnIcon: { width: 52, height: 52, borderRadius: 18, justifyContent: 'center', alignItems: 'center', marginRight: 18 },
    gameBtnContent: { flex: 1 },
    gameBtnTitle: { fontSize: 17, fontWeight: '900', letterSpacing: 0.5, marginBottom: 3 },
    gameBtnSub: { color: theme.textSecondary, fontSize: 13, fontWeight: '600' },
    modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', alignItems: 'center', paddingHorizontal: 25 },
    resultCardNatural: { width: '100%', backgroundColor: theme.card, borderRadius: 30, padding: 30, alignItems: 'center', borderWidth: 1, borderColor: theme.border, position: 'relative' },
    statusIconFloat: { position: 'absolute', top: -30, backgroundColor: theme.background, width: 60, height: 60, borderRadius: 30, justifyContent: 'center', alignItems: 'center', borderWidth: 3 },
    resultBigTitleNatural: { fontSize: 22, fontWeight: '900', marginTop: 20, marginBottom: 15, letterSpacing: 1 },
    recallText: { color: theme.textSecondary, fontSize: 15, textAlign: 'center', lineHeight: 22, marginBottom: 5 },
    divider: { height: 1, width: '100%', backgroundColor: theme.border, marginVertical: 20 },
    actionButtonsContainer: { width: '100%', flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
    btnPrimary: { flex: 1, height: 55, borderRadius: 20, alignItems: 'center', justifyContent: 'center', elevation: 4 },
    btnPrimaryText: { color: '#FFF', fontWeight: '900', fontSize: 14, letterSpacing: 0.5 },
    btnSecondary: { flex: 1, height: 55, borderRadius: 20, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: theme.border },
    btnSecondaryText: { color: theme.textSecondary, fontWeight: 'bold', fontSize: 14 }
});