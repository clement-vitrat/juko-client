import React, { useEffect, useRef } from 'react';
import * as NavigationBar from 'expo-navigation-bar';
import { 
    View, 
    Text, 
    StyleSheet, 
    TouchableOpacity, 
    Animated, 
    Dimensions, 
    StatusBar,
    Platform
} from 'react-native';

const { width, height } = Dimensions.get('window');

const COLORS = ['#7B61FF', '#FF4D80', '#4ECDC4', '#FFD166', '#6C4DFF'];

export default function WelcomeScreen({ navigation }: any) {
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const moveAnim = useRef(new Animated.Value(40)).current;

    // 30 Bulles pour un effet festif riche
    const particles = useRef([...Array(30)].map(() => ({
        animY: new Animated.Value(0),
        animX: new Animated.Value(Math.random() * 20 - 10),
        size: Math.random() * 45 + 5,
        x: Math.random() * width,
        y: Math.random() * height,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        duration: 2500 + Math.random() * 3000
    }))).current;

    useEffect(() => {
        NavigationBar.setVisibilityAsync("hidden");
        NavigationBar.setBehaviorAsync('inset-touch');
                
        // Animation d'entrée
        Animated.parallel([
            Animated.timing(fadeAnim, { toValue: 1, duration: 1200, useNativeDriver: true }),
            Animated.spring(moveAnim, { toValue: 0, friction: 7, useNativeDriver: true })
        ]).start();

        // Animation des bulles
        particles.forEach(p => {
            const loop = (anim: Animated.Value, toVal: number) => {
                Animated.loop(
                    Animated.sequence([
                        Animated.timing(anim, { toValue: toVal, duration: p.duration, useNativeDriver: true }),
                        Animated.timing(anim, { toValue: 0, duration: p.duration, useNativeDriver: true })
                    ])
                ).start();
            };
            loop(p.animY, -50 - Math.random() * 50);
            loop(p.animX, Math.random() * 40 - 20);
        });
    }, []);

    return (
        <View style={styles.container}>
            {/* HIDE NAVIGATION BARS */}
            <StatusBar hidden />

            {/* --- ARRIÈRE PLAN BULLES --- */}
            {particles.map((p, i) => (
                <Animated.View key={i} style={[
                    styles.particle,
                    {
                        width: p.size,
                        height: p.size,
                        borderRadius: p.size / 2,
                        backgroundColor: p.color,
                        left: p.x,
                        top: p.y,
                        opacity: 0.12,
                        transform: [{ translateY: p.animY }, { translateX: p.animX }]
                    }
                ]} />
            ))}

            <View style={styles.content}>
                
                {/* --- HEADER LOGO AVEC REFLET --- */}
                <View style={styles.header}>
                    <Animated.View style={[styles.logoRow, { opacity: fadeAnim, transform: [{ scale: fadeAnim }] }]}>
                        <Text style={[styles.logoLetter, { color: '#7B61FF' }]}>J</Text>
                        <Text style={[styles.logoLetter, { color: '#FF4D80' }]}>U</Text>
                        <Text style={[styles.logoLetter, { color: '#4ECDC4' }]}>K</Text>
                        <Text style={[styles.logoLetter, { color: '#FFD166' }]}>O</Text>
                    </Animated.View>
                        
                    <Animated.View style={{ opacity: fadeAnim, transform: [{ scale: fadeAnim }] }}>
                            {/* Petit reflet blanc transparent dessous */}
                            <View style={styles.logoReflection} />

                        <Text style={styles.partyGameText}>PARTY GAME</Text>
                    </Animated.View>
                </View>

                {/* --- SLOGAN --- */}
                <Animated.View style={[styles.centerSection, { opacity: fadeAnim, transform: [{ translateY: moveAnim }] }]}>
                    <Text style={styles.slogan}>
                        MOINS DE RÈGLES,{'\n'}
                        <Text style={{ color: '#FF4D80' }}>PLUS DE RIRES.</Text>
                    </Text>
                    <Text style={styles.subSlogan}>
                        Prêts à défier vos proches ?{'\n'}L'aventure commence ici, à plusieurs.
                    </Text>
                </Animated.View>

                {/* --- FOOTER / BOUTON --- */}
                <View style={styles.footer}>
                    <Animated.View style={{ width: '100%', opacity: fadeAnim, transform: [{ translateY: moveAnim }] }}>
                        <TouchableOpacity 
                            style={styles.btn} 
                            activeOpacity={0.8}
                            onPress={() => navigation?.navigate('Signup')}
                        >
                            <Text style={styles.btnText}>LANCER LE FUN</Text>
                        </TouchableOpacity>
                    </Animated.View>

                    <View style={styles.buildInfo}>
                        <Text style={styles.buildText}>V 1.0.1  •  STABLE BUILD 2026</Text>
                    </View>
                </View>

            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { 
        flex: 1, 
        backgroundColor: '#12121A',
    },
    particle: { position: 'absolute' },
    content: { 
        flex: 1, 
        paddingHorizontal: 40, 
        justifyContent: 'space-between',
        paddingVertical: height * 0.08 // Espacement intelligent selon l'écran
    },
    header: { 
        alignItems: 'center', 
        marginTop: 40 
    },
    logoRow: { flexDirection: 'row' },
    logoLetter: {
        fontSize: 120,
        fontWeight: '900',
        letterSpacing: -5,
        textShadowColor: 'rgba(255, 255, 255, 0.2)',
        textShadowOffset: { width: 0, height: 10 },
        textShadowRadius: 15,
    },
    logoReflection: {
        height: 15,
        width: '100%',
        backgroundColor: 'rgba(255, 255, 255, 0.1)',
        borderRadius: 20,
        marginTop: -15,
        transform: [{ scaleX: 0.8 }, { translateY: 5 }],
        zIndex: 1
    },
    partyGameText: {
        color: 'rgba(255, 255, 255, 0.4)',
        fontSize: 12,
        fontWeight: '800',
        letterSpacing: 8,
        textAlign: 'center',
    },
    centerSection: { 
        alignItems: 'center' 
    },
    slogan: {
        fontSize: 32,
        color: '#FFF',
        fontWeight: '900',
        textAlign: 'center',
        lineHeight: 38,
    },
    subSlogan: {
        fontSize: 15,
        color: 'rgba(255,255,255,0.4)',
        marginTop: 15,
        textAlign: 'center',
        fontWeight: '500'
    },
    footer: { 
        alignItems: 'center' 
    },
    btn: {
        height: 65,
        backgroundColor: '#7B61FF',
        borderRadius: 35,
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#7B61FF',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.3,
        shadowRadius: 12,
        elevation: 8,
    },
    btnText: { 
        color: '#FFF', 
        fontSize: 19, 
        fontWeight: '900', 
        letterSpacing: 1.5 
    },
    buildInfo: {
        marginTop: 35,
        opacity: 0.3
    },
    buildText: { 
        color: '#FFF', 
        fontSize: 10, 
        fontWeight: 'bold', 
        letterSpacing: 1 
    },
});