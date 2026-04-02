import React, { useState, useEffect, useMemo } from 'react';
import { 
    View, 
    Text, 
    StyleSheet, 
    TextInput, 
    TouchableOpacity, 
    FlatList, 
    ScrollView, 
    Dimensions, 
    KeyboardAvoidingView, 
    Platform,
    StatusBar,
    Alert
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useUserStore } from '../store/userStore';
import { useGameStore } from '../store/gameStore'; 
import { useThemeStore } from '../store/themeStore'; // <--- IMPORT DU STORE GLOBAL
import { Ionicons } from '@expo/vector-icons';
import { localGameHandler } from '../managers/LocalGameHandler';
import Avatar from '../components/Avatar';
import { Colors, GAME_COLORS } from '../constants/Colors';
import { GAMES, GAME_CATEGORIES } from '../constants/GamesData';
import { AVATARS_LIST } from '../constants/AvatarAssets';

const { width } = Dimensions.get('window');

export default function LocalSetupScreen({ navigation }: any) {
    // 1. GESTION DU THÈME GLOBAL
    const isDark = useThemeStore((state) => state.isDarkMode);
    const theme = Colors[isDark ? 'dark' : 'light'];
    
    const styles = useMemo(() => createStyles(theme), [theme]);

    // --- STORE ---
    const { userProfile } = useUserStore();
    // On récupère la room pour restaurer les joueurs si on vient du Salon
    const room = useGameStore(state => state.room); 

    // --- ÉTATS ---
    const [step, setStep] = useState(1); // 1: Joueurs, 2: Jeu, 3: Config
    
    // Étape 1 : Joueurs
    const [players, setPlayers] = useState<any[]>([]);
    const [newPseudo, setNewPseudo] = useState("");

    // Étape 2 & 3 : Config Jeu
    const [selectedGameId, setSelectedGameId] = useState<string | null>(null);
    const [selectedVibe, setSelectedVibe] = useState('party');
    const DEFAULT_ROUNDS = 10;

    // --- INITIALISATION INTELLIGENTE ---
    useEffect(() => {
        // 1. Priorité : Restauration des joueurs existants (Retour Salon)
        if (room && room.players && room.players.length > 0) {
            setPlayers(room.players);
            // Si on a déjà des joueurs (retour du jeu), on va direct au choix du jeu !
            if (room.players.length >= 2) {
                setStep(2);
            }
        } 
        // 2. Sinon : Initialisation classique avec l'hôte
        else if (userProfile) {
            setPlayers([{
                id: userProfile.id || 'host',
                pseudo: userProfile.pseudo || 'Moi',
                avatar: (userProfile as any)?.avatarId || AVATARS_LIST[0].id,
                isHost: true 
            }]);
        } else {
            setPlayers([{
                id: 'host',
                pseudo: 'Moi',
                avatar: AVATARS_LIST[0].id,
                isHost: true
            }]);
        }
    }, []);

    // --- LOGIQUE JOUEURS ---
    const addPlayer = () => {
        if (newPseudo.trim().length > 0) {
            const avatarIndex = (players.length) % AVATARS_LIST.length;
            const autoAvatarId = AVATARS_LIST[avatarIndex].id;

            setPlayers([...players, { 
                id: `local_p${Date.now()}`, 
                pseudo: newPseudo.trim(), 
                avatar: autoAvatarId
            }]);
            setNewPseudo("");
        }
    };

    const removePlayer = (id: string) => {
        const playerToRemove = players.find(p => p.id === id);
        if (playerToRemove?.isHost) return;
        setPlayers(players.filter(p => p.id !== id));
    };

    // --- NAVIGATION ---
    const goBack = () => {
        if (step > 1) {
            setStep(step - 1);
        } else {
            navigation.navigate('Home');
        }
    };

    const selectGame = (gameId: string) => {
        setSelectedGameId(gameId);
        const cats = GAME_CATEGORIES[gameId] || GAME_CATEGORIES.default;
        setSelectedVibe(cats[0].id);
        setStep(3); 
    };

    const startGame = () => {
        if (!selectedGameId) return;
        
        localGameHandler.startGame(
            players, 
            selectedGameId, 
            { category: selectedVibe, rounds: DEFAULT_ROUNDS }
        );
        navigation.navigate('Game');
    };

    // --- RENDU : ÉTAPE 1 (JOUEURS) ---
    const renderStepPlayers = () => (
        <View style={styles.stepContent}>
            <View style={styles.headerBlock}>
                <Text style={styles.headerTitle}>QUI JOUE ?</Text>
                <Text style={styles.subHeader}>Ajoute tes amis pour jouer sur ce téléphone.</Text>
            </View>

            {/* Input Ajout */}
            <View style={styles.inputContainer}>
                <View style={styles.inputWrapper}>
                    <Ionicons name="person-add-outline" size={20} color={theme.textSecondary} style={{marginRight: 10}} />
                    <TextInput
                        style={styles.input}
                        value={newPseudo}
                        onChangeText={setNewPseudo}
                        placeholder="Prénom du joueur..."
                        placeholderTextColor={theme.textSecondary}
                        onSubmitEditing={addPlayer}
                        returnKeyType="done"
                    />
                </View>
                <TouchableOpacity 
                    style={[styles.addBtn, !newPseudo.trim() && { opacity: 0.5, backgroundColor: theme.border }]} 
                    onPress={addPlayer}
                    disabled={!newPseudo.trim()}
                >
                    <Ionicons name="add" size={28} color="#FFF" />
                </TouchableOpacity>
            </View>

            {/* Liste Joueurs */}
            <FlatList
                data={players}
                keyExtractor={item => item.id}
                style={styles.list}
                contentContainerStyle={{ paddingBottom: 120 }} 
                showsVerticalScrollIndicator={false}
                renderItem={({ item, index }) => (
                    <View style={styles.playerCard}>
                        <View style={styles.playerLeft}>
                            <View style={styles.avatarContainer}>
                                <Avatar avatarId={item.avatar} size={45} />
                                {item.isHost && (
                                    <View style={styles.hostBadge}>
                                        <Ionicons name="star" size={10} color="#FFF" />
                                    </View>
                                )}
                            </View>
                            <View>
                                <Text style={styles.playerPseudo}>{item.pseudo}</Text>
                                <Text style={styles.playerRole}>{item.isHost ? "C'est toi" : `Joueur ${index + 1}`}</Text>
                            </View>
                        </View>
                        
                        {!item.isHost && (
                            <TouchableOpacity onPress={() => removePlayer(item.id)} style={styles.deleteBtn}>
                                <Ionicons name="close-circle" size={24} color={theme.danger} />
                            </TouchableOpacity>
                        )}
                    </View>
                )}
            />

            {/* Footer Fixe */}
            <View style={styles.footerAction}>
                <TouchableOpacity 
                    style={[styles.mainBtn, players.length < 2 && { opacity: 0.5, backgroundColor: theme.border }]} 
                    disabled={players.length < 2}
                    onPress={() => setStep(2)}
                >
                    <Text style={[styles.mainBtnText, players.length < 2 && { color: theme.textSecondary }]}>
                        {players.length < 2 ? "2 JOUEURS MINIMUM" : `CONTINUER (${players.length})`}
                    </Text>
                    {players.length >= 2 && <Ionicons name="arrow-forward" size={20} color="#FFF" style={{ marginLeft: 10 }} />}
                </TouchableOpacity>
            </View>
        </View>
    );

    // --- RENDU : ÉTAPE 2 (CHOIX JEU) ---
    const renderStepGame = () => (
        <View style={styles.stepContent}>
            <View style={styles.headerBlock}>
                <Text style={styles.headerTitle}>CHOISIS UN JEU</Text>
                <Text style={styles.subHeader}>Quel mode pour cette partie ?</Text>
            </View>

            <ScrollView contentContainerStyle={{ paddingBottom: 20 }} showsVerticalScrollIndicator={false}>
                {GAMES.map((game) => {
                    const isLocked = players.length < game.minPlayers;
                    
                    return (
                        <TouchableOpacity 
                            key={game.id}
                            style={[
                                styles.gameCard, 
                                { borderColor: game.color },
                                isLocked && { opacity: 0.5, borderColor: theme.border }
                            ]}
                            onPress={() => !isLocked && selectGame(game.id)}
                            disabled={isLocked}
                        >
                            <View style={[styles.gameIconBox, { backgroundColor: isLocked ? theme.border : game.color + '20' }]}>
                                <Ionicons name={game.icon as any} size={28} color={isLocked ? theme.textSecondary : game.color} />
                            </View>
                            
                            <View style={{ flex: 1 }}>
                                <Text style={styles.gameTitle}>{game.title}</Text>
                                {isLocked ? (
                                    <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2 }}>
                                        <Ionicons name="lock-closed" size={12} color={theme.danger} style={{ marginRight: 4 }} />
                                        <Text style={[styles.gameDesc, { color: theme.danger, fontWeight: 'bold' }]}>
                                            {game.minPlayers} joueurs minimum
                                        </Text>
                                    </View>
                                ) : (
                                    <Text style={styles.gameDesc}>{game.desc}</Text>
                                )}
                            </View>
                            
                            {!isLocked && <Ionicons name="chevron-forward" size={24} color={theme.textSecondary} />}
                        </TouchableOpacity>
                    );
                })}
            </ScrollView>
        </View>
    );

    // --- RENDU : ÉTAPE 3 (CONFIG) ---
    const renderStepConfig = () => {
        const game = GAMES.find(g => g.id === selectedGameId);
        const categories = GAME_CATEGORIES[selectedGameId || 'default'] || GAME_CATEGORIES.default;
        const activeColor = game?.color || theme.primary;

        return (
            <View style={styles.stepContent}>
                <View style={styles.headerBlock}>
                    <Text style={styles.headerTitle}>CONFIGURATION</Text>
                    <Text style={[styles.subHeader, { color: activeColor, fontWeight: 'bold', marginTop: 5 }]}>
                        {game?.title.toUpperCase()}
                    </Text>
                </View>

                <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{paddingBottom: 120}}>
                    <Text style={styles.sectionLabel}>AMBIANCE</Text>
                    <View style={styles.vibeList}>
                        {categories.map((vibe: any) => {
                            const isSelected = selectedVibe === vibe.id;
                            return (
                                <TouchableOpacity 
                                    key={vibe.id}
                                    style={[
                                        styles.vibeCard, 
                                        isSelected && { borderColor: activeColor, backgroundColor: activeColor + '10' }
                                    ]}
                                    onPress={() => setSelectedVibe(vibe.id)}
                                >
                                    <View style={[styles.radioCircle, { borderColor: isSelected ? activeColor : theme.textSecondary }]}>
                                        {isSelected && <View style={[styles.radioDot, { backgroundColor: activeColor }]} />}
                                    </View>
                                    <View style={{flex: 1}}>
                                        <Text style={[styles.vibeTitle, isSelected && { color: activeColor }]}>{vibe.label}</Text>
                                        <Text style={styles.vibeDesc}>{vibe.desc}</Text>
                                    </View>
                                </TouchableOpacity>
                            );
                        })}
                    </View>
                </ScrollView>

                <View style={styles.footerAction}>
                    <TouchableOpacity 
                        style={[styles.mainBtn, { backgroundColor: activeColor }]} 
                        onPress={startGame}
                    >
                        <Text style={styles.mainBtnText}>C'EST PARTI !</Text>
                    </TouchableOpacity>
                </View>
            </View>
        );
    };

    return (
        <View style={styles.container}>
            <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor={theme.background} />
            
            <View style={[styles.bgCircle, styles.bgPink]} />
            <View style={[styles.bgCircle, styles.bgBlue]} />
            
            <SafeAreaView style={styles.safeArea}>
                <View style={styles.header}>
                    <TouchableOpacity onPress={goBack} style={styles.backBtn}>
                        <Ionicons name="arrow-back" size={24} color={theme.text} />
                    </TouchableOpacity>
                    <View style={styles.stepIndicator}>
                        <View style={[styles.stepDot, step >= 1 && { backgroundColor: theme.text }]} />
                        <View style={[styles.stepLine, step >= 2 && { backgroundColor: theme.text }]} />
                        <View style={[styles.stepDot, step >= 2 && { backgroundColor: theme.text }]} />
                        <View style={[styles.stepLine, step >= 3 && { backgroundColor: theme.text }]} />
                        <View style={[styles.stepDot, step >= 3 && { backgroundColor: theme.text }]} />
                    </View>
                    <View style={{width: 44}} /> 
                </View>

                <KeyboardAvoidingView 
                    behavior={Platform.OS === 'ios' ? 'padding' : undefined} 
                    style={{ flex: 1 }}
                >
                    {step === 1 && renderStepPlayers()}
                    {step === 2 && renderStepGame()}
                    {step === 3 && renderStepConfig()}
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
    bgBlue: { backgroundColor: GAME_COLORS.meme_master, bottom: -100, left: -80 },

    header: { 
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', 
        paddingHorizontal: 20, paddingVertical: 15, paddingTop: Platform.OS === 'android' ? 40 : 15
    },
    backBtn: { 
        width: 44, height: 44, borderRadius: 14, 
        backgroundColor: theme.card, justifyContent: 'center', alignItems: 'center',
        borderWidth: 1, borderColor: theme.border
    },
    stepIndicator: { flexDirection: 'row', alignItems: 'center' },
    stepDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: theme.border },
    stepLine: { width: 20, height: 2, backgroundColor: theme.border, marginHorizontal: 2 },

    headerBlock: { paddingHorizontal: 24, marginBottom: 20, marginTop: 10 },
    headerTitle: { fontSize: 28, fontWeight: '900', color: theme.text, letterSpacing: 0.5 },
    subHeader: { fontSize: 14, color: theme.textSecondary, marginTop: 5 },

    stepContent: { flex: 1 },
    list: { paddingHorizontal: 24 },

    inputContainer: { 
        flexDirection: 'row', paddingHorizontal: 24, marginBottom: 20, alignItems: 'center'
    },
    inputWrapper: { 
        flex: 1, flexDirection: 'row', alignItems: 'center', backgroundColor: theme.card, 
        height: 56, borderRadius: 16, paddingHorizontal: 15, borderWidth: 1, borderColor: theme.border
    },
    input: { flex: 1, color: theme.text, fontSize: 16, fontWeight: '600', height: '100%' },
    addBtn: { 
        width: 56, height: 56, borderRadius: 16, backgroundColor: theme.primary, 
        justifyContent: 'center', alignItems: 'center', marginLeft: 10,
        shadowColor: theme.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 4
    },

    playerCard: { 
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        backgroundColor: theme.card, padding: 12, borderRadius: 16, marginBottom: 12,
        borderWidth: 1, borderColor: theme.border
    },
    playerLeft: { flexDirection: 'row', alignItems: 'center' },
    avatarContainer: { position: 'relative', marginRight: 15 },
    hostBadge: { 
        position: 'absolute', bottom: -2, right: -2, backgroundColor: theme.primary, 
        width: 18, height: 18, borderRadius: 9, justifyContent: 'center', alignItems: 'center',
        borderWidth: 2, borderColor: theme.card 
    },
    playerPseudo: { color: theme.text, fontSize: 16, fontWeight: '700' },
    playerRole: { color: theme.textSecondary, fontSize: 12, marginTop: 2 },
    deleteBtn: { padding: 5 },

    gameCard: {
        flexDirection: 'row', alignItems: 'center', 
        backgroundColor: theme.card, marginHorizontal: 24, marginBottom: 15, 
        padding: 16, borderRadius: 20, borderWidth: 1.5,
        shadowColor: "#000", shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2
    },
    gameIconBox: { 
        width: 50, height: 50, borderRadius: 16, 
        justifyContent: 'center', alignItems: 'center', marginRight: 15 
    },
    gameTitle: { color: theme.text, fontSize: 16, fontWeight: '800', marginBottom: 4 },
    gameDesc: { color: theme.textSecondary, fontSize: 12, lineHeight: 16 },

    sectionLabel: { 
        color: theme.textSecondary, fontSize: 12, fontWeight: '800', 
        letterSpacing: 1, marginBottom: 15, paddingHorizontal: 24, marginTop: 10
    },
    vibeList: { paddingHorizontal: 24, marginBottom: 20 },
    vibeCard: {
        flexDirection: 'row', alignItems: 'center', 
        backgroundColor: theme.card, padding: 16, borderRadius: 16, marginBottom: 10,
        borderWidth: 1, borderColor: theme.border
    },
    radioCircle: { 
        width: 22, height: 22, borderRadius: 11, borderWidth: 2, 
        justifyContent: 'center', alignItems: 'center', marginRight: 15 
    },
    radioDot: { width: 12, height: 12, borderRadius: 6 },
    vibeTitle: { color: theme.text, fontSize: 15, fontWeight: '800', marginBottom: 4 },
    vibeDesc: { color: theme.textSecondary, fontSize: 12 },

    footerAction: { 
        position: 'absolute', bottom: 20, left: 24, right: 24
    },
    mainBtn: { 
        backgroundColor: theme.text, height: 58, borderRadius: 20, 
        flexDirection: 'row', justifyContent: 'center', alignItems: 'center',
        shadowColor: "#000", shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 8, elevation: 5
    },
    mainBtnText: { color: theme.background, fontSize: 16, fontWeight: '900', letterSpacing: 1 }
});