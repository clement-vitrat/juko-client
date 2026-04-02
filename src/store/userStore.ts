import { create } from 'zustand';

// User profile interface matching Firestore data
interface UserProfile {
    /** Unique user ID */
    id: string;
    /** Display nickname */
    pseudo: string;
    /** User email address */
    email: string;
    /** Avatar configuration */
    avatar: {
        color: string;
        face: string; 
        accessory: string; 
    };
}

// Global user state management
interface UserState {
    /** The Firebase Auth object */
    user: any | null;
    /** The Firestore user profile data */
    userProfile: UserProfile | null;

    /** Sets the Firebase Auth user object */
    setUser: (user: any) => void;
    /** Sets the user profile data */
    setUserProfile: (profile: UserProfile | null) => void;
    /** Logs out the user and clears state */
    logout: () => void;
}

export const useUserStore = create<UserState>((set) => ({
    // --- INITIAL VALUES ---
    user: null,
    userProfile: null,

    // --- ACTIONS ---

    /** Update auth user */
    setUser: (user) => set({ user }),
    /** Update profile data */
    setUserProfile: (userProfile) => set({ userProfile }),
    /** Clear all user data */
    logout: () => set({ user: null, userProfile: null }),
}));