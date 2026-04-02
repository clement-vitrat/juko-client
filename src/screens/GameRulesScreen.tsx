import React, { useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Platform, Dimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors, GAME_COLORS } from '../constants/Colors';
import { useThemeStore } from '../store/themeStore'; // <--- IMPORT DU STORE

const { width } = Dimensions.get('window');

// Données des règles (Identiques à avant)
const GAMES_RULES = [
    {
        id: 'most_likely',
        title: 'BALANCE TON POTE',
        desc: 'Qui est le plus susceptible de... ?',
        icon: 'finger-print-outline', 
        color: '#E91E63',
        minPlayers: 3,
        rules: [
            "Une question s'affiche (ex: 'Qui finirait en prison ?').",
            "Tout le monde vote secrètement pour un joueur.",
            "Les résultats sont révélés.",
            "Celui qui a le plus de votes a perdu !"
        ]
    }, 
    {
        id: 'the_closest',
        title: 'LE JUSTE PIF',
        desc: 'Une question improbable, une réponse chiffrée.',
        icon: 'stats-chart-outline',
        color: '#2ECC71',
        minPlayers: 2,
        rules: [
            "Une question chiffrée est posée (ex: 'Combien de dents a un requin ?').",
            "Chacun tape son estimation.",
            "La vraie réponse est dévoilée.",
            "Le joueur le plus proche remporte la manche."
        ]
    }, 
    {
        id: 'tick_tock',
        title: 'TEMPS MORT',
        desc: 'Une syllabe imposée, une bombe qui circule.',
        icon: 'hourglass-outline',
        color: '#FF4500',
        minPlayers: 2,
        rules: [
            "Une syllabe est donnée (ex: 'PA').",
            "Trouvez un mot contenant ce son et passez le téléphone.",
            "Ne gardez pas le téléphone trop longtemps...",
            "Si la bombe explose dans vos mains, c'est perdu !"
        ]
    }, 
    {
        id: 'crypte',  
        title: 'CHARABIA',
        desc: 'Lisez la phrase phonétique à voix haute.',
        icon: 'mic-outline',
        color: '#00CED1',
        minPlayers: 2,
        rules: [
            "Une phrase incompréhensible s'affiche.",
            "Lisez-la à voix haute pour décoder le sens caché (phonétique).",
            "Exemple: 'Ah le batard' -> 'Alba Tard'.",
            "Le premier qui trouve la vraie phrase gagne."
        ]
    }, 
    {
        id: 'never_have_i_ever',
        title: 'JAMAIS DE LA VIE',
        desc: 'Avouez ce que vous avez fait.',
        icon: 'beer-outline',
        color: '#4169E1',
        minPlayers: 2,
        rules: [
            "Une affirmation apparaît (ex: 'Je n'ai jamais volé un truc').",
            "Si vous l'avez déjà fait, vous devez l'admettre (ou boire).",
            "C'est le moment de découvrir les secrets de vos potes."
        ]
    }, 
    {
        id: 'undercover',
        title: 'L\'INTRUS',
        desc: 'Un imposteur se cache parmi vous.',
        icon: 'glasses-outline', 
        color: '#F1C40F',
        minPlayers: 3,
        rules: [
            "Tout le monde a le même mot, sauf l'Intrus.",
            "Décrivez votre mot tour à tour avec un seul indice.",
            "Débattez et votez pour éliminer l'Intrus.",
            "L'Intrus gagne s'il n'est pas découvert."
        ]
    }, 
    {
        id: 'would_rather',
        title: 'PESTE OU CHOLÉRA',
        desc: 'Deux choix horribles. Choisissez votre camp.',
        icon: 'git-compare-outline',
        color: '#9B59B6',
        minPlayers: 2,
        rules: [
            "Un dilemme impossible est proposé.",
            "Votez pour l'option que vous préférez (ou détestez le moins).",
            "La majorité l'emporte, la minorité perd."
        ]
    }, 
    {
        id: 'red_flags',
        title: 'L\'AMOUR À RISQUE',
        desc: 'Le date parfait... avec un défaut horrible.',
        icon: 'heart-dislike-outline',
        color: '#DC143C',
        minPlayers: 2,
        rules: [
            "Un profil de rêve est présenté.",
            "Un 'Red Flag' (défaut tueur) est ajouté (ex: 'Il collectionne ses ongles').",
            "Décidez si vous validez le date ou si vous fuyez.",
            "Jugez les choix douteux de vos amis."
        ]
    }, 
    {
        id: 'phraseur',
        title: 'LE POÈTE RATÉ',
        desc: 'Complétez la phrase de la manière la plus drôle.',
        icon: 'create-outline',
        color: '#FF8C00',
        minPlayers: 3,
        rules: [
            "Une phrase à trous s'affiche.",
            "Complétez-la avec votre meilleure inspiration (ou la pire).",
            "Tout le monde vote pour la réponse la plus drôle.",
            "Le plus créatif remporte le point."
        ]
    }, 
    {
        id: 'pictionary',
        title: 'PICASSO DU DIMANCHE',
        desc: 'Dessinez (mal) et faites deviner le mot.',
        icon: 'color-palette-outline',
        color: '#FF00FF',
        minPlayers: 2,
        rules: [
            "Un mot vous est donné secrètement.",
            "Dessinez-le sur l'écran avant la fin du chrono.",
            "Les autres doivent deviner ce que c'est.",
            "Rires garantis face aux talents artistiques douteux."
        ]
    }, 
    {
        id: 'meme_master',
        title: 'GENIE DU MEME',
        desc: 'Une image virale, une légende hilarante.',
        icon: 'images-outline',
        color: '#1E90FF',
        minPlayers: 3,
        rules: [
            "Une image de Meme vierge apparaît.",
            "Écrivez la légende la plus drôle pour cette image.",
            "Votez pour le meilleur Meme créé.",
            "Celui qui fait le plus rire gagne."
        ]
    }, 
    {
        id: 'cite3',
        title: 'STRESS TEST',
        desc: '5 secondes pour citer 3 choses.',
        icon: 'alarm-outline',
        color: '#FF6347',
        minPlayers: 2,
        rules: [
            "Un thème est donné (ex: '3 excuses pour être en retard').",
            "Vous avez 5 secondes chrono pour répondre à voix haute.",
            "Si vous bégayez ou échouez, c'est perdu !",
            "Pression maximale garantie."
        ]
    },
];

export default function GameRulesScreen({ navigation }: any) {
    // 1. UTILISATION DU STORE GLOBAL POUR LE THÈME
    const isDark = useThemeStore((state) => state.isDarkMode);
    const theme = Colors[isDark ? 'dark' : 'light'];
    
    const styles = useMemo(() => createStyles(theme), [theme]);

    return (
        <View style={styles.container}>
            <SafeAreaView style={styles.safeArea}>
                
                {/* HEADER */}
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                        <Ionicons name="close" size={24} color={theme.text} />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>RÈGLES DES JEUX</Text>
                    <View style={{width: 44}} />
                </View>

                <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                    {/* PHRASE D'ACCROCHE AMÉLIORÉE */}
                    <Text style={styles.introText}>
                        Fini le baratin et les tricheurs : voici les règles officielles pour mettre tout le monde d'accord.
                    </Text>

                    {GAMES_RULES.map((game) => (
                        <View key={game.id} style={[styles.card, { borderColor: game.color + '40' }]}>
                            {/* En-tête de la carte avec couleur du jeu */}
                            <View style={[styles.cardHeader, { backgroundColor: game.color + '15' }]}>
                                <View style={[styles.iconContainer, { backgroundColor: game.color }]}>
                                    <Ionicons name={game.icon as any} size={20} color="#FFF" />
                                </View>
                                <View style={styles.headerTextContainer}>
                                    <Text style={[styles.cardTitle, { color: game.color }]}>{game.title}</Text>
                                    <Text style={styles.cardDesc}>{game.desc}</Text>
                                </View>
                                {/* Badge Joueurs */}
                                <View style={styles.playerBadge}>
                                    <Ionicons name="people" size={12} color={theme.textSecondary} />
                                    <Text style={styles.playerText}>{game.minPlayers}+</Text>
                                </View>
                            </View>

                            {/* Corps avec les règles */}
                            <View style={styles.cardBody}>
                                {game.rules.map((rule, rIndex) => (
                                    <View key={rIndex} style={styles.ruleRow}>
                                        <View style={[styles.bullet, { backgroundColor: game.color }]} />
                                        <Text style={styles.ruleText}>{rule}</Text>
                                    </View>
                                ))}
                            </View>
                        </View>
                    ))}
                    
                    <View style={{height: 40}} />
                </ScrollView>
            </SafeAreaView>
        </View>
    );
}

const createStyles = (theme: any) => StyleSheet.create({
    container: { flex: 1, backgroundColor: theme.background },
    safeArea: { flex: 1 },
    
    header: { 
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', 
        paddingHorizontal: 24, paddingTop: Platform.OS === 'android' ? 50 : 20, paddingBottom: 20 
    },
    backBtn: { 
        width: 44, height: 44, borderRadius: 14, 
        backgroundColor: theme.card, justifyContent: 'center', alignItems: 'center',
        borderWidth: 1, borderColor: theme.border,
        shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4, elevation: 2
    },
    headerTitle: { fontSize: 16, fontWeight: '900', color: theme.text, letterSpacing: 1.5 },
    
    scrollContent: { paddingHorizontal: 24 },
    
    // Intro Text Stylisé
    introText: { 
        color: theme.textSecondary, 
        textAlign: 'center', 
        marginBottom: 30, 
        fontSize: 14, 
        fontWeight: '600', 
        lineHeight: 22,
        paddingHorizontal: 10 
    },
    
    // Cards
    card: { 
        backgroundColor: theme.card, borderRadius: 20, marginBottom: 20, overflow: 'hidden',
        borderWidth: 1,
        shadowColor: "#000", shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 10, elevation: 3
    },
    cardHeader: { 
        flexDirection: 'row', alignItems: 'center', padding: 15,
        borderBottomWidth: 1, borderBottomColor: 'rgba(0,0,0,0.05)'
    },
    iconContainer: {
        width: 40, height: 40, borderRadius: 12,
        justifyContent: 'center', alignItems: 'center', marginRight: 12,
        shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.2, shadowRadius: 4, elevation: 2
    },
    headerTextContainer: { flex: 1 },
    cardTitle: { fontSize: 16, fontWeight: '900', letterSpacing: 0.5, marginBottom: 2 },
    cardDesc: { fontSize: 11, color: theme.text, opacity: 0.7, fontStyle: 'italic' },
    
    playerBadge: { 
        flexDirection: 'row', alignItems: 'center', 
        backgroundColor: theme.background, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 10,
        borderWidth: 1, borderColor: theme.border, marginLeft: 5
    },
    playerText: { fontSize: 10, fontWeight: '700', color: theme.textSecondary, marginLeft: 4 },

    cardBody: { padding: 15, paddingTop: 10 },
    ruleRow: { flexDirection: 'row', alignItems: 'flex-start', marginTop: 8 },
    bullet: { width: 6, height: 6, borderRadius: 3, marginTop: 7, marginRight: 10 },
    ruleText: { flex: 1, color: theme.text, fontSize: 13, lineHeight: 20, fontWeight: '500' }
});