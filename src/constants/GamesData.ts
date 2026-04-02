
// --- DONNÉES DES JEUX ---
export const GAMES = [
    {
        id: 'most_likely',
        title: 'BALANCE TON POTE',
        desc: 'Qui est le plus susceptible de... ? Dénoncez vos amis sans pitié.',
        icon: 'finger-print-outline', 
        color: '#E91E63',
        minPlayers: 3
    }, {
        id: 'the_closest',
        title: 'LE JUSTE PIF',
        desc: 'Une question improbable, une réponse chiffrée. Soyez le moins faux possible.',
        icon: 'stats-chart-outline',
        color: '#2ECC71',
        minPlayers: 2
    }, {
        id: 'tick_tock',
        title: 'TEMPS MORT',
        desc: 'Une syllabe imposée, une bombe qui circule. Trouvez un mot vite !',
        icon: 'hourglass-outline',
        color: '#FF4500',
        minPlayers: 2
    }, {
        id: 'crypte',  
        title: 'CHARABIA',
        desc: 'Lisez la phrase phonétique à voix haute pour trouver le sens caché.',
        icon: 'mic-outline',
        color: '#00CED1',
        minPlayers: 2
    }, {
        id: 'never_have_i_ever',
        title: 'JAMAIS DE LA VIE',
        desc: 'Avouez ce que vous avez fait. Les dossiers ressortent !',
        icon: 'beer-outline',
        color: '#4169E1',
        minPlayers: 2
    }, {
        id: 'undercover',
        title: 'L\'INTRUS',
        desc: 'Un imposteur se cache parmi vous. Démasquez-le avant qu\'il ne gagne.',
        icon: 'glasses-outline', 
        color: '#F1C40F',
        minPlayers: 3
    }, {
        id: 'would_rather',
        title: 'PESTE OU CHOLÉRA',
        desc: 'Deux choix horribles. Choisissez votre camp dans des dilemmes impossibles.',
        icon: 'git-compare-outline',
        color: '#9B59B6',
        minPlayers: 2
    }, {
        id: 'red_flags',
        title: 'L\'AMOUR À RISQUE',
        desc: 'Le date parfait... avec un défaut horrible. Tu dates ou tu fuis ?',
        icon: 'heart-dislike-outline',
        color: '#DC143C',
        minPlayers: 2
    }, {
        id: 'phraseur',
        title: 'LE POÈTE RATÉ',
        desc: 'Complétez la phrase à trous de la manière la plus drôle (ou sale).',
        icon: 'create-outline',
        color: '#FF8C00',
        minPlayers: 3
    }, {
        id: 'pictionary',
        title: 'PICASSO DU DIMANCHE',
        desc: 'Dessinez (mal) et faites deviner le mot avant la fin du chrono.',
        icon: 'color-palette-outline',
        color: '#FF00FF',
        minPlayers: 2
    }, {
        id: 'meme_master',
        title: 'GENIE DU MEME',
        desc: 'Une image virale, une légende hilarante à inventer.',
        icon: 'images-outline',
        color: '#1E90FF',
        minPlayers: 3
    }, {
        id: 'cite3',
        title: 'STRESS TEST',
        desc: '5 secondes pour citer 3 choses. Panique garantie !',
        icon: 'alarm-outline',
        color: '#FF6347',
        minPlayers: 2
    },
];


// --- CATÉGORIES DYNAMIQUES ---
export const GAME_CATEGORIES: any = {
    most_likely: [
        { id: 'party', label: 'AMBIANCE', desc: 'Fous rires garantis.' },
        { id: 'hot', label: 'GLAMOUR', desc: 'Chaud et piquant.' },
        { id: 'trash', label: 'SANS FILTRE', desc: 'Vérités qui font mal.' }
    ],
    the_closest: [
        { id: 'general', label: 'CULTURE G', desc: 'Faits réels & records.' },
        { id: 'fun', label: 'INSOLITE', desc: 'Statistiques absurdes.' }
    ],
    crypte: [ 
        { id: 'easy', label: 'DÉBUTANT', desc: 'Mots simples.' },
        { id: 'medium', label: 'HABITUÉ', desc: 'Phrases complètes.' },
        { id: 'hard', label: 'EXPERT', desc: 'Articulations en feu.' }
    ],
    never_have_i_ever: [
        { id: 'party', label: 'SOFT', desc: 'Pour s\'échauffer.' },
        { id: 'hot', label: 'INTIME', desc: 'Secrets inavouables.' }, 
        { id: 'trash', label: 'AUDACIEUX', desc: 'Dossiers gênants.' }
    ],
    red_flags: [
        { id: 'party', label: 'CRUSH', desc: 'Défauts mignons.' },
        { id: 'hot', label: 'PASSION', desc: 'Love & Sexe.' }, 
        { id: 'trash', label: 'TOXIC', desc: 'À fuir absolument.' }
    ],
    would_rather: [
        { id: 'party', label: 'DÉLIRE', desc: 'Choix farfelus.' },
        { id: 'hot', label: 'TENTATION', desc: 'Désirs & Plaisirs.' },
        { id: 'trash', label: 'IMPOSSIBLE', desc: 'Le pire du pire.' }
    ],
    phraseur: [
        { id: 'party', label: 'CRÉATIF', desc: 'Place à l\'imagination.' },
        { id: 'hot', label: 'CHARME', desc: 'Mots doux & Coquins.' },
        { id: 'trash', label: 'SARCASME', desc: 'Humour noir.' }
    ],
    cite3: [
        { id: 'party', label: 'SPEED', desc: 'Culture Pop & Fun.' },
        { id: 'hot', label: 'CHAUD', desc: 'Adultes seulement.' },
        { id: 'soft', label: 'ZEN', desc: 'Tout public.' }
    ],
    pictionary: [
        { id: 'easy', label: 'GRIBOUILLAGE', desc: 'Objets du quotidien.' },
        { id: 'medium', label: 'ESQUISSE', desc: 'Actions & Verbes.' },
        { id: 'hard', label: 'PICASSO', desc: 'Concepts abstraits.' }
    ],
    tick_tock: [
        { id: 'party', label: 'EFFICACE', desc: 'Mots courants.' },
        { id: 'hard', label: 'CERVEAU', desc: 'Vocabulaire expert.' }
    ],
    default: [
        { id: 'party', label: 'CLASSIQUE', desc: 'Mode standard.' }
    ]
};