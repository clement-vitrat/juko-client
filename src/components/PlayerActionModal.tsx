import React from 'react';
import { View, Text, Modal, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../constants/Colors';

export default function PlayerActionModal({ visible, targetPlayer, onClose, onReport, onBlock, isDark }: any) {
    const theme = Colors[isDark ? 'dark' : 'light'];

    if (!targetPlayer) return null;

    return (
        <Modal transparent visible={visible} animationType="fade" onRequestClose={onClose}>
            <TouchableOpacity style={styles.overlay} activeOpacity={1} onPress={onClose}>
                <View style={[styles.container, { backgroundColor: theme.card, borderColor: theme.border }]}>
                    
                    <Text style={[styles.title, { color: theme.text }]}>Actions sur {targetPlayer.pseudo}</Text>
                    
                    <TouchableOpacity style={styles.btn} onPress={onReport}>
                        <Ionicons name="flag" size={20} color={theme.danger} />
                        <Text style={[styles.btnText, { color: theme.danger }]}>Signaler ce joueur</Text>
                    </TouchableOpacity>

                    <TouchableOpacity style={styles.btn} onPress={onBlock}>
                        <Ionicons name="ban" size={20} color={theme.textSecondary} />
                        <Text style={[styles.btnText, { color: theme.text }]}>Bloquer (Masquer)</Text>
                    </TouchableOpacity>

                    <TouchableOpacity style={[styles.btn, { borderBottomWidth: 0 }]} onPress={onClose}>
                        <Text style={[styles.btnText, { color: theme.textSecondary }]}>Annuler</Text>
                    </TouchableOpacity>

                </View>
            </TouchableOpacity>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', alignItems: 'center', padding: 20 },
    container: { width: '80%', borderRadius: 20, padding: 20, borderWidth: 1 },
    title: { fontSize: 18, fontWeight: 'bold', marginBottom: 20, textAlign: 'center' },
    btn: { flexDirection: 'row', alignItems: 'center', paddingVertical: 15, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.1)', gap: 15 },
    btnText: { fontSize: 16, fontWeight: '600' }
});