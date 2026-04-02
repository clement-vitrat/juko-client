import React, { useEffect, useState } from 'react';
import { ActivityIndicator, View, StatusBar, useColorScheme } from 'react-native';
import { NavigationContainer, DarkTheme, DefaultTheme } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore'; 
import { auth, db } from '../services/firebaseConfig';
import { useUserStore } from '../store/userStore';
import { Colors } from '../constants/Colors'; 

// --- IMPORTS DES ÉCRANS ---
import LoginScreen from '../screens/LoginScreen';
import SignupScreen from '../screens/SignupScreen';
import HomeScreen from '../screens/HomeScreen';
import JoinRoomScreen from '../screens/JoinRoomScreen';
import LobbyScreen from '../screens/LobbyScreen';
import AvatarSelectionScreen from '../screens/AvatarSelectionScreen';
import GameScreen from '../screens/GameScreen';
import WelcomeScreen from '../screens/WelcomeScreen';
import LocalSetupScreen from '../screens/LocalSetupScreen'; 
import UpdateProfileScreen from '../screens/UpdateProfileScreen';
import GameRulesScreen from '../screens/GameRulesScreen';

const Stack = createStackNavigator();

export default function AppNavigator() {
  const { setUser, setUserProfile } = useUserStore();
  
  // 1. Détecter le thème du système ('light' ou 'dark')
  const scheme = useColorScheme();
  
  // États locaux pour gérer le chargement initial
  const [initializing, setInitializing] = useState(true);
  const [user, setAuthUser] = useState<any>(null);

  // 2. Définition des Thèmes de Navigation basés sur Colors.ts
  const MyDarkTheme = {
    ...DarkTheme,
    colors: {
      ...DarkTheme.colors,
      primary: Colors.dark.tint,
      background: Colors.dark.background,
      card: Colors.dark.card,
      text: Colors.dark.text,
      border: Colors.dark.border,
      notification: Colors.dark.danger,
    },
  };

  const MyLightTheme = {
    ...DefaultTheme,
    colors: {
      ...DefaultTheme.colors,
      primary: Colors.light.tint,
      background: Colors.light.background,
      card: Colors.light.card,
      text: Colors.light.text,
      border: Colors.light.border,
      notification: Colors.light.danger,
    },
  };

  // Écouteur Auth Firebase
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        setUser(currentUser);
        setAuthUser(currentUser);

        try {
            const userDoc = await getDoc(doc(db, "users", currentUser.uid));
            if (userDoc.exists()) {
              setUserProfile(userDoc.data() as any);
            }
        } catch (e) {
            console.error("Erreur récupération profil:", e);
        }
      } else {
        setUser(null);
        setAuthUser(null);
        setUserProfile(null);
      }
      
      if (initializing) setInitializing(false);
    });

    return unsubscribe;
  }, []);

  // Écran de chargement (Splash Screen)
  if (initializing) {
    const currentTheme = scheme === 'dark' ? MyDarkTheme : MyLightTheme;
    return (
      <View style={{flex:1, backgroundColor: currentTheme.colors.background, justifyContent:'center', alignItems:'center'}}>
        <StatusBar 
            barStyle={scheme === 'dark' ? 'light-content' : 'dark-content'} 
            backgroundColor={currentTheme.colors.background}
        />
        <ActivityIndicator size="large" color={currentTheme.colors.primary} />
      </View>
    );
  }

  return (
    // 3. Appliquer le bon thème dynamiquement
    <NavigationContainer theme={scheme === 'dark' ? MyDarkTheme : MyLightTheme}>
      <StatusBar 
        barStyle={scheme === 'dark' ? 'light-content' : 'dark-content'} 
        backgroundColor="transparent" 
        translucent 
      />
      
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        
        {user ? (
          // --- SCENARIO 1 : UTILISATEUR CONNECTÉ ---
          <>
            <Stack.Screen name="Home" component={HomeScreen} />
            <Stack.Screen name="AvatarSelection" component={AvatarSelectionScreen} options={{ presentation: 'modal' }} />
            
            <Stack.Screen name="UpdateProfile" component={UpdateProfileScreen} />
            <Stack.Screen name="GameRules" component={GameRulesScreen} options={{ presentation: 'modal' }} />
            
            {/* Mode Online */}
            <Stack.Screen name="JoinRoom" component={JoinRoomScreen} />
            <Stack.Screen name="Lobby" component={LobbyScreen} />
            
            {/* Mode Local */}
            <Stack.Screen name="LocalSetup" component={LocalSetupScreen} />

            {/* Écran de Jeu Principal */}
            <Stack.Screen name="Game" component={GameScreen} options={{ gestureEnabled: false }} />
        </>
        ) : (
          // --- SCENARIO 2 : NON CONNECTÉ ---
          <>
            <Stack.Screen name="Welcome" component={WelcomeScreen} />
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="Signup" component={SignupScreen} />
          </>
        )}

      </Stack.Navigator>
    </NavigationContainer>
  );
}