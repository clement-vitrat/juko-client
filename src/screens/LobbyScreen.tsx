import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
    View, 
    Text, 
    StyleSheet, 
    FlatList, 
    TouchableOpacity, 
    ScrollView, 
    Modal, 
    Share, 
    Dimensions, 
    TextInput, 
    KeyboardAvoidingView, 
    Platform,
    StatusBar,
    ActivityIndicator,
    Animated,
    Easing 
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useGameStore } from '../store/gameStore';
import { socketService } from '../services/socketService';
import { useThemeStore } from '../store/themeStore'; // <--- IMPORT DU STORE
import { Colors } from '../constants/Colors';
import Avatar from '../components/Avatar';
import { Ionicons } from '@expo/vector-icons';
import QRCode from 'react-native-qrcode-svg';

// 👇 IMPORT DES DONNÉES DEPUIS LE FICHIER EXTERNE
import { GAMES, GAME_CATEGORIES } from '../constants/GamesData';

const { width } = Dimensions.get('window');

export default function LobbyScreen({ navigation }: any) {
  // 1. GESTION DU THÈME GLOBAL
  const isDark = useThemeStore((state) => state.isDarkMode);
  const theme = Colors[isDark ? 'dark' : 'light'];
  
  const styles = useMemo(() => createStyles(theme), [theme]);

  const { room, isHost, lobbyMessages } = useGameStore();

  // États UI
  const [step, setStep] = useState(1);
  const [showQR, setShowQR] = useState(false);
  const [showExitModal, setShowExitModal] = useState(false);
  const [selectedPlayer, setSelectedPlayer] = useState<any>(null);

  // États Chat & Ranking
  const [chatVisible, setChatVisible] = useState(false);
  const [rankingVisible, setRankingVisible] = useState(false);
  const [messageText, setMessageText] = useState("");
  
  // Animation d'attente (Pulsation)
  const pulseAnim = useRef(new Animated.Value(1)).current;

  // Ref pour le scroll du chat
  const flatListRef = useRef<FlatList>(null);

  // Config Jeu
  const [selectedGameId, setSelectedGameId] = useState<string | null>(null);
  const [selectedVibe, setSelectedVibe] = useState<string | null>(null);
  const [selectedRounds, setSelectedRounds] = useState(10); 

  // --- EFFETS ---

  // Navigation automatique
  useEffect(() => {
    if (room && room.status === 'playing') {
      setShowQR(false);
      setChatVisible(false);
      setRankingVisible(false);
      navigation.navigate('Game');
    }
  }, [room?.status]);

  // Scroll automatique chat
  useEffect(() => {
    if (chatVisible && lobbyMessages.length > 0) {
      setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);
    }
  }, [lobbyMessages, chatVisible]);

  // Lancement de l'animation de pulsation
  useEffect(() => {
    if (!isHost) {
        Animated.loop(
            Animated.sequence([
                Animated.timing(pulseAnim, {
                    toValue: 1.15,
                    duration: 1000,
                    easing: Easing.inOut(Easing.ease),
                    useNativeDriver: true,
                }),
                Animated.timing(pulseAnim, {
                    toValue: 1,
                    duration: 1000,
                    easing: Easing.inOut(Easing.ease),
                    useNativeDriver: true,
                }),
            ])
        ).start();
    }
  }, [isHost]);

  // --- ACTIONS ---

  const selectGame = (gameId: string) => {
    setSelectedGameId(gameId);
    const cats = GAME_CATEGORIES[gameId] || GAME_CATEGORIES.default;
    setSelectedVibe(cats[0].id);
  };

  const handleStartGame = () => {
    if (!room || !selectedGameId || !selectedVibe) return;
    socketService.startGame({
      roomId: room.id,
      gameType: selectedGameId,
      config: { category: selectedVibe, rounds: selectedRounds }
    });
  };

  const shareRoom = () => {
    if (room?.id) {
        Share.share({ message: `Rejoins la partie sur Juko ! Code : ${room.id}` });
    }
  };

  const handleExitAction = () => {
    if (!room) return;
    socketService.leaveRoom(room.id);
    setShowExitModal(false);
    navigation.navigate('Home');
  };

  const handleKickPlayer = () => {
    if (selectedPlayer && room) {
      socketService.kickPlayer(room.id, selectedPlayer.id);
    }
    setSelectedPlayer(null);
  };

  const handleSendChat = () => {
    if (!messageText.trim()) return;
    if (!room) return;
    socketService.sendChatMessage(room.id, messageText);
    setMessageText("");
  };

  // --- MODALE CHAT ---
  const renderChatModal = () => (
    <Modal visible={chatVisible} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setChatVisible(false)}>
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : undefined} 
        style={{ flex: 1, backgroundColor: theme.background }}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0} 
      >
        <View style={styles.chatHeaderModern}>
            <View style={styles.chatHeaderContent}>
                <View style={styles.onlineBadge} />
                <Text style={styles.chatHeaderTitle}>Discussion</Text>
            </View>
            <TouchableOpacity onPress={() => setChatVisible(false)} style={styles.closeBtnModern}>
                <Ionicons name="close" size={20} color={theme.textSecondary} />
            </TouchableOpacity>
        </View>

        <FlatList
            ref={flatListRef}
            data={lobbyMessages}
            keyExtractor={(_, i) => i.toString()}
            style={styles.chatListModern}
            contentContainerStyle={{ paddingVertical: 20, paddingHorizontal: 15 }}
            showsVerticalScrollIndicator={false}
            renderItem={({ item }) => {
                const isMe = item.senderId === socketService.socket?.id || item.sender === (room?.players.find((p:any) => p.id === socketService.socket?.id)?.pseudo);
                return (
                    <View style={[styles.msgRow, isMe ? styles.msgRowMe : styles.msgRowOther]}>
                        {!isMe && <Avatar avatarId={item.avatar} size={32} />}
                        <View style={[styles.msgBubble, isMe ? styles.bubbleMe : styles.bubbleOther]}>
                            {!isMe && <Text style={styles.msgSender}>{item.sender}</Text>}
                            <Text style={[styles.msgText, isMe ? styles.msgTextMe : styles.msgTextOther]}>{item.text}</Text>
                        </View>
                    </View>
                );
            }}
        />

        <View style={styles.chatInputContainer}>
            <TextInput
                style={styles.chatInputModern}
                value={messageText}
                onChangeText={setMessageText}
                placeholder="Écris un message..."
                placeholderTextColor={theme.textSecondary}
                onSubmitEditing={handleSendChat}
                returnKeyType="send"
            />
            <TouchableOpacity 
                style={styles.sendBtnPaperPlane} 
                onPress={handleSendChat} 
                disabled={!messageText.trim()}
            >
                <Ionicons 
                    name="paper-plane" 
                    size={26} 
                    color={messageText.trim() ? theme.primary : theme.textSecondary} 
                />
            </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );

  // --- MODALE CLASSEMENT ---
  const renderRankingModal = () => {
    const sortedPlayers = [...(room?.players || [])].sort((a, b) => b.score - a.score);

    return (
      <Modal visible={rankingVisible} animationType="fade" transparent>
        <TouchableOpacity style={styles.modalOverlay} onPress={() => setRankingVisible(false)} activeOpacity={1}>
          <View style={styles.rankingCard}>
            <View style={styles.rankingHeader}>
                <Text style={styles.rankingTitle}>Classement</Text>
                <View style={styles.rankingSubtitleBar} />
            </View>

            <ScrollView style={{ width: '100%', maxHeight: 400 }} showsVerticalScrollIndicator={false}>
              {sortedPlayers.map((p, index) => {
                let rankColor = theme.textSecondary;
                let rankWeight: any = '600';
                if (index === 0) { rankColor = "#FFD700"; rankWeight='900'; }
                else if (index === 1) { rankColor = "#C0C0C0"; rankWeight='800'; }
                else if (index === 2) { rankColor = "#CD7F32"; rankWeight='700'; }

                return (
                    <View key={p.id} style={styles.rankRowPro}>
                        <View style={styles.rankLeft}>
                            <Text style={[styles.rankPositionPro, { color: rankColor, fontWeight: rankWeight }]}>
                                {index + 1}
                            </Text>
                            <Avatar avatarId={p.avatar} size={38} />
                            <Text style={styles.rankPseudoPro} numberOfLines={1}>{p.pseudo}</Text>
                        </View>
                        <Text style={styles.scoreValuePro}>{p.score} pts</Text>
                    </View>
                );
              })}
            </ScrollView>

            <TouchableOpacity style={styles.btnCloseRanking} onPress={() => setRankingVisible(false)}>
              <Text style={styles.btnCloseText}>Fermer</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
    );
  };

  // --- MODALE QR CODE ---
  const renderQRModal = () => (
    <Modal visible={showQR} transparent={true} animationType="fade">
        <TouchableOpacity style={styles.modalOverlay} onPress={() => setShowQR(false)} activeOpacity={1}>
          <View style={styles.qrCard}>
            <View style={styles.qrHeader}>
                <Text style={styles.qrTitle}>Rejoindre la partie</Text>
            </View>
            <View style={styles.qrContainer}>
                <QRCode value={room?.id || "Juko"} size={180} backgroundColor="white" color="black" />
            </View>
            <View style={styles.codeDisplay}>
                <Text style={styles.codeLabel}>CODE SALLE</Text>
                <Text style={styles.codeValue}>{room?.id}</Text>
            </View>
            <TouchableOpacity style={styles.shareBtnOutline} onPress={shareRoom}>
                <Text style={styles.shareBtnTextOutline}>Partager ce code</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
  );

  if (!room) return <View style={styles.center}><Text style={{ color: theme.text }}>Chargement...</Text></View>;

  const playerCount = room.players.length;
  const playerTitle = playerCount > 1 ? `JOUEURS (${playerCount})` : `JOUEUR (${playerCount})`;

  // --- ÉTAPE 1 : SÉLECTION JEU ---
  const renderStepGameSelection = () => (
    <View style={styles.stepContainer}>
      <Text style={styles.stepHeader}>SÉLECTIONNE UN MODE</Text>
      <ScrollView contentContainerStyle={{ paddingBottom: 10 }} showsVerticalScrollIndicator={false}>
        {GAMES.map((game) => {
          const isSelected = selectedGameId === game.id;
          const isLocked = playerCount < game.minPlayers;

          return (
            <TouchableOpacity
              key={game.id}
              style={[
                styles.gameCard,
                isSelected && { backgroundColor: theme.card, borderColor: game.color, borderWidth: 1 },
                isLocked && { opacity: 0.4, backgroundColor: theme.background }
              ]}
              onPress={() => !isLocked && selectGame(game.id)}
              activeOpacity={isLocked ? 1 : 0.9}
              disabled={isLocked}
            >
              <View style={[styles.gameIconBox, { backgroundColor: isSelected ? game.color : theme.border }]}>
                <Ionicons name={game.icon as any} size={26} color={isSelected ? '#FFF' : theme.textSecondary} />
              </View>
              
              <View style={styles.gameInfo}>
                <Text style={[styles.gameTitle, isSelected && { color: theme.text }]}>{game.title}</Text>
                {isLocked ? (
                    <View style={styles.lockedContainer}>
                        <Ionicons name="lock-closed" size={12} color={theme.danger} style={{marginRight: 4}}/>
                        <Text style={styles.lockedText}>{game.minPlayers} JOUEURS MINIMUM</Text>
                    </View>
                ) : (
                    <Text style={styles.gameDesc}>{game.desc}</Text>
                )}
              </View>
              
              {isSelected && <Ionicons name="checkmark-circle" size={25} color={game.color} />}
            </TouchableOpacity>
          );
        })}
      </ScrollView>
      
      {(() => {
          const selectedGame = GAMES.find(g => g.id === selectedGameId);
          const isGameSelected = !!selectedGameId && !!selectedGame;
          const hasEnoughPlayers = isGameSelected ? playerCount >= selectedGame!.minPlayers : false;
          const canProceed = isGameSelected && hasEnoughPlayers;
          
          let btnText = "SUIVANT";
          if (!isGameSelected) btnText = "CHOISIR UN JEU";
          else if (!hasEnoughPlayers) btnText = "JOUEURS MANQUANTS";
          
          return (
            <TouchableOpacity 
                style={[styles.nextButton, !canProceed && { backgroundColor: theme.border, opacity: 0.5 }]} 
                onPress={() => canProceed && setStep(2)}
                disabled={!canProceed}
            >
                <Text style={[styles.nextButtonText, !canProceed && { color: theme.textSecondary }]}>{btnText}</Text>
            </TouchableOpacity>
          );
      })()}
    </View>
  );

  // --- ÉTAPE 2 : CONFIGURATION ---
  const renderStepConfig = () => {
    const game = GAMES.find(g => g.id === selectedGameId);
    const categories = GAME_CATEGORIES[selectedGameId || 'default'] || GAME_CATEGORIES.default;
    const activeColor = game?.color || theme.primary;

    return (
      <View style={styles.stepContainer}>
        <View style={styles.configHeader}>
          <Text style={styles.stepHeader}>CHOISIS UNE AMBIANCE</Text>
          <Text style={{ color: activeColor, fontWeight: 'bold', fontSize: 14, marginTop: -10, marginBottom: 10 }}>{game?.title.toUpperCase()}</Text>
        </View>

        <ScrollView showsVerticalScrollIndicator={false}>
          <View style={styles.vibeList}>
            {categories.map((vibe: any) => {
              const isSelected = selectedVibe === vibe.id;
              return (
                <TouchableOpacity
                  key={vibe.id}
                  style={[
                    styles.vibeCardVertical,
                    isSelected && { borderColor: activeColor, borderWidth: 2, backgroundColor: theme.card }
                  ]}
                  onPress={() => setSelectedVibe(vibe.id)}
                  activeOpacity={0.8}
                >
                  <View style={styles.vibeContent}>
                    <View style={[styles.vibeBadge, { 
                        backgroundColor: isSelected ? activeColor : theme.border,
                        borderColor: isSelected ? activeColor : theme.border
                    }]}>
                      <Text style={[styles.vibeLabel, { color: isSelected ? '#FFF' : theme.textSecondary }]}>
                        {vibe.label}
                      </Text>
                    </View>
                    <Text style={styles.vibeDescVertical}>{vibe.desc}</Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </ScrollView>

        <View style={styles.actionFooter}>
          <TouchableOpacity style={styles.backButton} onPress={() => setStep(1)}>
            <Ionicons name="arrow-back" size={24} color={theme.text} />
          </TouchableOpacity>

          <TouchableOpacity style={[styles.startButton, { backgroundColor: activeColor }]} onPress={handleStartGame}>
            <Text style={styles.startButtonText}>LANCER LA PARTIE</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor={theme.background} />

      <View style={styles.topBar}>
        <View>
          <Text style={styles.labelCode}>CODE SALLE</Text>
          <Text style={styles.codeText}>{room?.id}</Text>
        </View>
        <View style={styles.actionsRow}>
          <TouchableOpacity style={[styles.squareBtn, { backgroundColor: 'rgba(255, 215, 0, 0.15)', borderColor: '#FFD700' }]} onPress={() => setRankingVisible(true)}>
            <Ionicons name="trophy" size={20} color="#FFD700" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.squareBtn} onPress={() => setChatVisible(true)}>
            <Ionicons name="chatbubble-ellipses-outline" size={20} color={theme.text} />
            {lobbyMessages.length > 0 && <View style={styles.chatBadgeHeader} />}
          </TouchableOpacity>
          <TouchableOpacity style={styles.squareBtn} onPress={() => setShowQR(true)}>
            <Ionicons name="qr-code-outline" size={20} color={theme.text} />
          </TouchableOpacity>
          <TouchableOpacity style={[styles.squareBtn, { backgroundColor: 'rgba(255, 69, 58, 0.1)' }]} onPress={() => setShowExitModal(true)}>
            <Ionicons name={isHost ? "trash-outline" : "log-out-outline"} size={20} color={theme.danger} />
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.playersArea}>
        <Text style={styles.sectionTitle}>{playerTitle}</Text>
        <FlatList
          data={room.players}
          keyExtractor={(item) => item.id}
          numColumns={4}
          contentContainerStyle={{ paddingTop: 10 }}
          columnWrapperStyle={{ justifyContent: 'space-around' }}
          renderItem={({ item }) => (
            <TouchableOpacity style={styles.playerWrapper} disabled={!isHost || item.id === room.players.find((p: any) => p.isHost)?.id} onPress={() => setSelectedPlayer(item)}>
              <View style={styles.avatarBox}>
                <Avatar avatarId={item.avatar} size={55} />
                {item.isHost && <View style={styles.hostBadge}><Ionicons name="star" size={10} color="#FFF" /></View>}
              </View>
              <Text style={styles.pseudoText} numberOfLines={1}>{item.pseudo}</Text>
            </TouchableOpacity>
          )}
        />
      </View>

      <View style={styles.bottomSheet}>
        <View style={styles.handle} />
        {isHost ? (step === 1 ? renderStepGameSelection() : renderStepConfig()) : (
          <View style={styles.center}>
            {/* ANIMATION DE PULSATION REMPLAÇANT L'ÉMOJI */}
            <Animated.View style={{ transform: [{ scale: pulseAnim }], marginBottom: 20 }}>
                <Ionicons name="hourglass-outline" size={60} color={theme.textSecondary} />
            </Animated.View>
            <Text style={styles.waitTitle}>En attente de l'hôte...</Text>
            <Text style={styles.waitSub}>Le jeu va bientôt commencer</Text>
          </View>
        )}
      </View>

      {renderChatModal()}
      {renderRankingModal()}
      {renderQRModal()}

      {/* --- MODALE QUIT / DELETE --- */}
      <Modal visible={showExitModal} transparent={true} animationType="fade">
        <TouchableOpacity style={styles.modalOverlay} onPress={() => setShowExitModal(false)} activeOpacity={1}>
          <View style={styles.popupCard}>
            <View style={[styles.popupIconCircle, { backgroundColor: 'rgba(255, 69, 58, 0.1)' }]}>
                <Ionicons name={isHost ? "trash" : "log-out"} size={32} color={theme.danger} />
            </View>
            <Text style={styles.popupTitle}>{isHost ? "Supprimer le salon ?" : "Quitter le salon ?"}</Text>
            <Text style={styles.popupDesc}>
                {isHost 
                    ? "Cela mettra fin à la partie pour tous les joueurs connectés." 
                    : "Vous ne pourrez plus rejoindre cette partie en cours."}
            </Text>
            <View style={styles.popupActions}>
              <TouchableOpacity style={styles.btnPopupCancel} onPress={() => setShowExitModal(false)}>
                <Text style={styles.btnPopupCancelText}>Annuler</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.btnPopupDestructive} onPress={handleExitAction}>
                <Text style={styles.btnPopupDestructiveText}>{isHost ? "Supprimer" : "Quitter"}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* --- MODALE KICK PLAYER --- */}
      <Modal visible={!!selectedPlayer} transparent={true} animationType="fade">
        <TouchableOpacity style={styles.modalOverlay} onPress={() => setSelectedPlayer(null)} activeOpacity={1}>
          <View style={styles.popupCard}>
            <View style={[styles.popupIconCircle, { backgroundColor: 'rgba(255, 69, 58, 0.1)' }]}>
                <Ionicons name="person-remove" size={32} color={theme.danger} />
            </View>
            <Text style={styles.popupTitle}>Exclure {selectedPlayer?.pseudo} ?</Text>
            <Text style={styles.popupDesc}>Ce joueur sera retiré de la partie. Il pourra revenir avec le code.</Text>
            <View style={styles.popupActions}>
              <TouchableOpacity style={styles.btnPopupCancel} onPress={() => setSelectedPlayer(null)}>
                <Text style={styles.btnPopupCancelText}>Annuler</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.btnPopupDestructive} onPress={handleKickPlayer}>
                <Text style={styles.btnPopupDestructiveText}>Exclure</Text>
              </TouchableOpacity>
            </View>
          </View>
        </TouchableOpacity>
      </Modal>

    </SafeAreaView>
  );
}

const createStyles = (theme: any) => StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.background },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  
  // Header
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 25, paddingTop: 40 },
  labelCode: { color: theme.textSecondary, fontSize: 10, fontWeight: 'bold', letterSpacing: 1 },
  codeText: { color: theme.text, fontSize: 32, fontWeight: '900', letterSpacing: 1 },
  actionsRow: { flexDirection: 'row', gap: 10 },
  squareBtn: { width: 42, height: 42, borderRadius: 12, backgroundColor: theme.card, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: theme.border },
  chatBadgeHeader: { position: 'absolute', top: 8, right: 8, width: 8, height: 8, borderRadius: 4, backgroundColor: theme.danger },

  // Players
  playersArea: { flex: 1, paddingHorizontal: 10 },
  sectionTitle: { color: theme.textSecondary, fontSize: 11, fontWeight: 'bold', marginLeft: 15, marginBottom: 10, letterSpacing: 1 },
  playerWrapper: { alignItems: 'center', marginBottom: 20, width: '25%' },
  avatarBox: { position: 'relative' },
  hostBadge: { position: 'absolute', bottom: 0, right: 0, backgroundColor: theme.primary, borderRadius: 10, width: 18, height: 18, justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: theme.background },
  pseudoText: { color: theme.text, fontSize: 11, fontWeight: '600', marginTop: 5 },

  // Bottom Sheet
  bottomSheet: { backgroundColor: theme.card, height: '55%', borderTopLeftRadius: 30, borderTopRightRadius: 30, paddingHorizontal: 20, paddingBottom: 20, shadowColor: "#000", shadowOffset: { width: 0, height: -10 }, shadowOpacity: 0.1, shadowRadius: 30, elevation: 20 },
  handle: { width: 40, height: 4, backgroundColor: theme.border, borderRadius: 2, alignSelf: 'center', marginTop: 15, marginBottom: 10 },
  stepContainer: { flex: 1 },
  stepHeader: { color: theme.textSecondary, fontSize: 12, fontWeight: '900', letterSpacing: 1, marginBottom: 15, textTransform: 'uppercase', textAlign: 'center' },

  // Game Card
  gameCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: theme.background, padding: 14, borderRadius: 16, marginBottom: 10, borderWidth: 1, borderColor: theme.border },
  gameIconBox: { width: 48, height: 48, borderRadius: 14, justifyContent: 'center', alignItems: 'center', marginRight: 15 },
  gameInfo: { flex: 1 },
  gameTitle: { color: theme.text, fontSize: 15, fontWeight: 'bold', marginBottom: 3 },
  gameDesc: { color: theme.textSecondary, fontSize: 11, lineHeight: 16 },
  
  lockedContainer: { flexDirection: 'row', alignItems: 'center', marginTop: 2 },
  lockedText: { color: theme.danger, fontWeight: '800', fontSize: 10, letterSpacing: 0.5 },

  nextButton: { flexDirection:'row', backgroundColor: theme.text, padding: 16, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginTop: 5 },
  nextButtonText: { color: theme.background, fontWeight: '900', fontSize: 14, letterSpacing: 1 },

  configHeader: { alignItems: 'center', marginBottom: 10 },
  
  // --- AMBIANCES ---
  vibeList: { gap: 8, marginTop: 10 },
  vibeCardVertical: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.background,
    paddingVertical: 12, 
    paddingHorizontal: 15,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: theme.border,
  },
  vibeContent: { alignItems: 'center' },
  vibeBadge: { 
    paddingHorizontal: 12, paddingVertical: 5, borderRadius: 8, marginBottom: 6,
    alignItems: 'center', justifyContent: 'center', borderWidth: 1
  },
  vibeLabel: { fontSize: 12, fontWeight: '900', letterSpacing: 0.5 },
  vibeDescVertical: { color: theme.textSecondary, fontSize: 12, textAlign: 'center' },

  actionFooter: { flexDirection: 'row', gap: 10, marginTop: 'auto' },
  backButton: { width: 56, height: 56, borderRadius: 16, backgroundColor: theme.border, justifyContent: 'center', alignItems: 'center' },
  startButton: { flex: 1, height: 56, borderRadius: 16, flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  startButtonText: { color: '#FFF', fontSize: 16, fontWeight: '900', letterSpacing: 0.5 },

  // --- MODAL SYSTEM ---
  modalOverlay: { flex: 1, backgroundColor: theme.overlay, justifyContent: 'center', alignItems: 'center', padding: 20 },
  
  // --- POPUP PRO (EXIT / KICK) ---
  popupCard: { backgroundColor: theme.card, borderRadius: 24, padding: 30, width: '90%', maxWidth: 340, alignItems: 'center', borderWidth: 1, borderColor: theme.border, shadowColor: "#000", shadowOffset: {width:0, height:10}, shadowOpacity: 0.3, shadowRadius: 20, elevation: 15 },
  popupIconCircle: { width: 70, height: 70, borderRadius: 35, justifyContent: 'center', alignItems: 'center', marginBottom: 20 },
  popupTitle: { color: theme.text, fontSize: 20, fontWeight: 'bold', marginBottom: 10, textAlign: 'center' },
  popupDesc: { color: theme.textSecondary, fontSize: 15, textAlign: 'center', marginBottom: 25, lineHeight: 22 },
  popupActions: { flexDirection: 'row', gap: 15, width: '100%' },
  btnPopupCancel: { flex: 1, backgroundColor: theme.border, padding: 15, borderRadius: 14, alignItems: 'center' },
  btnPopupCancelText: { color: theme.text, fontWeight: '600', fontSize: 15 },
  btnPopupDestructive: { flex: 1, backgroundColor: theme.danger, padding: 15, borderRadius: 14, alignItems: 'center' },
  btnPopupDestructiveText: { color: '#FFF', fontWeight: 'bold', fontSize: 15 },

  // --- CHAT PRO ---
  chatHeaderModern: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 15, borderBottomWidth: 1, borderBottomColor: theme.border, marginTop: Platform.OS === 'ios' ? 40 : 0 },
  chatHeaderContent: { flexDirection: 'row', alignItems: 'center' },
  onlineBadge: { width: 8, height: 8, borderRadius: 4, backgroundColor: theme.success, marginRight: 8 },
  chatHeaderTitle: { color: theme.text, fontSize: 16, fontWeight: 'bold' },
  closeBtnModern: { padding: 5, backgroundColor: theme.border, borderRadius: 20 },
  chatListModern: { flex: 1 },
  msgRow: { flexDirection: 'row', marginBottom: 15, alignItems: 'flex-end', width: '100%' },
  msgRowMe: { justifyContent: 'flex-end' },
  msgRowOther: { justifyContent: 'flex-start' },
  msgBubble: { maxWidth: '75%', paddingVertical: 12, paddingHorizontal: 16, borderRadius: 20, borderWidth: 0 },
  bubbleMe: { backgroundColor: theme.primary, borderBottomRightRadius: 4 },
  bubbleOther: { backgroundColor: theme.card, borderBottomLeftRadius: 4, marginLeft: 8 },
  msgSender: { color: theme.textSecondary, fontSize: 10, marginBottom: 4, fontWeight: 'bold', marginLeft: 2 },
  msgText: { fontSize: 15, lineHeight: 22 },
  msgTextMe: { color: '#FFF' },
  msgTextOther: { color: theme.text },
  chatInputContainer: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 15, paddingVertical: 10, borderTopWidth: 1, borderTopColor: theme.border, marginBottom: Platform.OS === 'ios' ? 10 : 0, backgroundColor: theme.background },
  chatInputModern: { flex: 1, backgroundColor: theme.card, color: theme.text, borderRadius: 25, paddingHorizontal: 20, height: 45, fontSize: 15, marginRight: 10, borderWidth: 0 },
  sendBtnPaperPlane: { width: 45, height: 45, justifyContent: 'center', alignItems: 'center' },

  // --- RANKING PRO ---
  rankingCard: { backgroundColor: theme.card, width: '100%', borderRadius: 30, padding: 25, borderWidth: 1, borderColor: theme.border, maxHeight: '80%' },
  rankingHeader: { alignItems: 'center', marginBottom: 20 },
  rankingTitle: { fontSize: 20, fontWeight: 'bold', color: theme.text },
  rankingSubtitleBar: { height: 4, width: 40, backgroundColor: theme.primary, borderRadius: 2, marginTop: 10 },
  rankRowPro: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: theme.border },
  rankLeft: { flexDirection: 'row', alignItems: 'center' },
  rankPositionPro: { fontSize: 16, width: 30, textAlign: 'center', marginRight: 10 },
  rankPseudoPro: { fontSize: 15, fontWeight: '600', color: theme.text, marginLeft: 12 },
  scoreValuePro: { fontSize: 16, fontWeight: 'bold', color: theme.primary },
  btnCloseRanking: { marginTop: 20, alignSelf: 'center', paddingVertical: 10 },
  btnCloseText: { color: theme.textSecondary, fontSize: 14, fontWeight: '600' },

  // --- QR CODE ---
  qrCard: { backgroundColor: theme.card, width: '85%', borderRadius: 30, padding: 30, alignItems: 'center', shadowColor: "#000", shadowOffset: {width:0, height:10}, shadowOpacity: 0.2, shadowRadius: 20, elevation: 10 },
  qrHeader: { alignItems: 'center', marginBottom: 25 },
  qrTitle: { fontSize: 20, fontWeight: 'bold', color: theme.text, marginTop: 5 },
  qrContainer: { padding: 15, backgroundColor: '#FFF', borderRadius: 20, shadowColor: "#000", shadowOffset: {width:0, height:4}, shadowOpacity: 0.1, shadowRadius: 10 },
  codeDisplay: { marginTop: 25, alignItems: 'center' },
  codeLabel: { fontSize: 12, fontWeight: '900', color: theme.textSecondary, letterSpacing: 2, marginBottom: 5 },
  codeValue: { fontSize: 36, fontWeight: '900', color: theme.text, letterSpacing: 2 },
  shareBtnOutline: { marginTop: 30, paddingVertical: 12, paddingHorizontal: 30, borderRadius: 25, borderWidth: 1, borderColor: theme.border, backgroundColor: 'transparent' },
  shareBtnTextOutline: { color: theme.text, fontWeight: '600', fontSize: 14 },

  waitTitle: { color: theme.text, fontSize: 18, fontWeight: 'bold' },
  waitSub: { color: theme.textSecondary }
});