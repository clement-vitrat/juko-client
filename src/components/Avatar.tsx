import React, { memo } from 'react'; // Import de 'memo'
import { Image, View, StyleSheet } from 'react-native';
import { getAvatarById } from '../constants/AvatarAssets';

interface AvatarProps {
  avatarId: string;
  size?: number;
  selected?: boolean;
}

// 1. On définit le composant normalement
function AvatarComponent({ avatarId, size = 100, selected = false }: AvatarProps) {
  const avatarData = getAvatarById(avatarId);
  const borderRadius = size / 2;

  return (
    <View style={[
      styles.container, 
      { 
        width: size, 
        height: size, 
        borderRadius: borderRadius,
        borderWidth: 4, 
        borderColor: selected ? '#06D6A0' : 'transparent', 
      }
    ]}>
      <View style={[styles.bg, { borderRadius: borderRadius }]} />
      <Image 
        source={{ uri: avatarData.uri }} 
        style={{ width: '100%', height: '100%', borderRadius: borderRadius }}
        resizeMode="cover"
        // Optimisation Image React Native
        fadeDuration={0} 
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'center',
    margin: 5,
    backgroundColor: '#1E1E2E',
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 5,
  },
  bg: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#2E2E3E',
  }
});

// 2. On exporte la version "Mémorisée" (Ultra Rapide)
// React ne re-rendra le composant QUE si 'selected' ou 'avatarId' change.
export default memo(AvatarComponent, (prevProps, nextProps) => {
    return prevProps.selected === nextProps.selected && prevProps.avatarId === nextProps.avatarId;
});