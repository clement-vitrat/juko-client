import { create } from 'zustand';
import { Appearance, ColorSchemeName } from 'react-native';

interface ThemeState {
    isDarkMode: boolean;
    toggleTheme: () => void;
    setTheme: (scheme: ColorSchemeName) => void;
}

export const useThemeStore = create<ThemeState>((set) => ({
    // On initialise avec la préférence système du téléphone
    isDarkMode: Appearance.getColorScheme() === 'dark',
    
    // Action pour basculer manuellement
    toggleTheme: () => set((state) => ({ isDarkMode: !state.isDarkMode })),
    
    // Action pour forcer un thème spécifique (utile si besoin)
    setTheme: (scheme) => set({ isDarkMode: scheme === 'dark' }),
}));