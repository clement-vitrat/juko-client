import React, { useEffect } from 'react';
import AppNavigator from './src/navigation/AppNavigator';
import { StatusBar } from 'expo-status-bar';
import { socketService } from './src/services/socketService'; 
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

// Configuration du comportement des notifications
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export default function App() {
  useEffect(() => {
    // 1. Connexion Socket
    try {
      socketService.connect(); 
    } catch (e) {
      console.log("Erreur Socket");
    }

    // 2. Programmation des notifications officielles
    setupNotifications();

  }, []);

  return (
    <>
      <StatusBar style="light" />
      <AppNavigator />
    </>
  );
}

async function setupNotifications() {
  const { status } = await Notifications.requestPermissionsAsync();
  if (status !== 'granted') return;

  // On nettoie tout avant de reprogrammer proprement
  await Notifications.cancelAllScheduledNotificationsAsync();

  // --- 1. 5 MINUTES APRÈS INSTALLATION (Une seule fois) ---
  await Notifications.scheduleNotificationAsync({
    content: {
      title: "Alors, JUKO te plaît ? 😇",
      body: "Prends 2 minutes pour découvrir tous nos modes de jeux et invite tes potes ! 🔥",
      sound: true,
    },
    trigger: { 
      seconds: 300, 
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL 
    } as Notifications.NotificationTriggerInput,
  });

  // --- 2. CHAQUE JOUR À 11H00 ---
  await Notifications.scheduleNotificationAsync({
    content: {
      title: "C'est l'heure du duel ! ⚔️",
      body: "La pause de 11h arrive, c'est le moment parfait pour une petite partie de JUKO.",
      sound: true,
    },
    trigger: {
      hour: 11,
      minute: 35,
      repeats: true,
      type: Notifications.SchedulableTriggerInputTypes.CALENDAR,
    } as Notifications.NotificationTriggerInput,
  });

  // --- 3. TOUS LES 3 JOURS À 18H30 ---
  // Note: On la règle sur un intervalle de répétition
  await Notifications.scheduleNotificationAsync({
    content: {
      title: "Tu nous manques... 🥺",
      body: "Ça fait longtemps qu'on n'a pas rigolé ensemble. On se fait une partie ? ✨",
      sound: true,
    },
    trigger: {
      hour: 18,
      minute: 30,
      repeats: true,
      // Le système calculera le prochain passage à 18h30
      type: Notifications.SchedulableTriggerInputTypes.CALENDAR,
    } as Notifications.NotificationTriggerInput,
  });
}