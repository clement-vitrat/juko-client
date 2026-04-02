/**
 * COULEURS DES JEUX (CONSTANTES)
 */
export const GAME_COLORS = {
    most_likely: '#E91E63',       // Rose Framboise
    the_closest: '#2ECC71',       // Vert Émeraude
    tick_tock: '#FF4500',         // Orange Rouge
    crypte: '#00CED1',            // Turquoise
    never_have_i_ever: '#4169E1', // Bleu Royal
    undercover: '#F1C40F',        // Jaune Moutarde
    would_rather: '#9B59B6',      // Violet Améthyste
    red_flags: '#DC143C',         // Rouge Cramoisi
    phraseur: '#FF8C00',          // Orange Foncé
    pictionary: '#FF00FF',        // Magenta Néon
    meme_master: '#1E90FF',       // Dodger Blue
    cite3: '#FF6347'              // Rouge Tomate
};

const common = {
    primary: '#6C4DFF',
    accent: '#FFD166',
    success: '#06D6A0',
    error: '#EF476F',
    danger: '#FF453A',
    overlay: 'rgba(0,0,0,0.9)',
    ...GAME_COLORS
};

export const Colors = {
    light: {
        ...common,
        background: '#FFFFFF',
        card: '#F4F4F6',
        text: '#12121A',
        textSecondary: '#6B7280',
        border: 'rgba(0,0,0,0.1)',
        tint: common.primary,
    },
    dark: {
        ...common,
        background: '#12121A',
        card: '#1E1E2E',
        text: '#FFFFFF',
        textSecondary: '#8F90A6',
        border: 'rgba(255,255,255,0.1)',
        tint: common.primary,
    },
};

// Permet de garder la compatibilité si vous utilisez encore COLORS ailleurs
export const COLORS = Colors.dark;