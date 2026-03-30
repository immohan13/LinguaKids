import React, { useEffect, useRef } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, ScrollView,
  Animated, Dimensions, SafeAreaView, StatusBar,
} from 'react-native';
import { useAppContext } from '../context/AppContext';

const { width } = Dimensions.get('window');

const MENU_ITEMS = [
  { id: 'learn', title: 'Learn Words', emoji: '📚', color: '#FF6B9D', desc: 'Flashcards & new words' },
  { id: 'quiz', title: 'Quiz Time!', emoji: '🎯', color: '#4ECDC4', desc: 'Test what you know' },
  { id: 'coaching', title: 'Coach Me', emoji: '🎓', color: '#FFE66D', desc: 'Practice sessions' },
  { id: 'translate', title: 'Translate', emoji: '🗣️', color: '#A8E6CF', desc: 'Voice & text translation' },
  { id: 'progress', title: 'My Stars', emoji: '⭐', color: '#DDA0DD', desc: 'See your progress' },
];

export default function HomeScreen({ navigation }) {
  const { state } = useAppContext();
  const bounceAnim = useRef(new Animated.Value(0)).current;
  const fadeAnims = useRef(MENU_ITEMS.map(() => new Animated.Value(0))).current;
  const mascotBounce = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Mascot bounce animation
    Animated.loop(
      Animated.sequence([
        Animated.timing(mascotBounce, { toValue: -15, duration: 800, useNativeDriver: true }),
        Animated.timing(mascotBounce, { toValue: 0, duration: 800, useNativeDriver: true }),
      ])
    ).start();

    // Staggered card animations
    const animations = fadeAnims.map((anim, i) =>
      Animated.timing(anim, {
        toValue: 1,
        duration: 400,
        delay: i * 100,
        useNativeDriver: true,
      })
    );
    Animated.stagger(100, animations).start();
  }, []);

  const handleMenuPress = (id) => {
    if (!state.selectedLanguage && id !== 'translate') {
      navigation.navigate('LanguageSelect');
      return;
    }
    switch (id) {
      case 'learn': navigation.navigate('Categories', { mode: 'learn' }); break;
      case 'quiz': navigation.navigate('Categories', { mode: 'quiz' }); break;
      case 'coaching': navigation.navigate('Coaching'); break;
      case 'translate': navigation.navigate('Translate'); break;
      case 'progress': navigation.navigate('Progress'); break;
    }
  };

  const langName = state.selectedLanguage
    ? state.selectedLanguage.charAt(0).toUpperCase() + state.selectedLanguage.slice(1)
    : null;

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <Animated.Text style={[styles.mascot, { transform: [{ translateY: mascotBounce }] }]}>
            🌍
          </Animated.Text>
          <Text style={styles.title}>LinguaKids!</Text>
          <Text style={styles.subtitle}>Learn languages with fun! 🎉</Text>

          {/* Stats bar */}
          <View style={styles.statsRow}>
            <View style={styles.statBadge}>
              <Text style={styles.statEmoji}>⭐</Text>
              <Text style={styles.statText}>{state.totalStars}</Text>
            </View>
            <View style={styles.statBadge}>
              <Text style={styles.statEmoji}>🔥</Text>
              <Text style={styles.statText}>{state.dailyStreak} day{state.dailyStreak !== 1 ? 's' : ''}</Text>
            </View>
            {langName && (
              <TouchableOpacity
                style={styles.langBadge}
                onPress={() => navigation.navigate('LanguageSelect')}
              >
                <Text style={styles.statText}>🌐 {langName}</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Language picker prompt */}
        {!state.selectedLanguage && (
          <TouchableOpacity
            style={styles.pickLanguageBtn}
            onPress={() => navigation.navigate('LanguageSelect')}
          >
            <Text style={styles.pickLanguageText}>👆 Pick a language to start!</Text>
          </TouchableOpacity>
        )}

        {/* Menu Grid */}
        <View style={styles.menuGrid}>
          {MENU_ITEMS.map((item, index) => (
            <Animated.View
              key={item.id}
              style={[
                styles.menuCardWrapper,
                {
                  opacity: fadeAnims[index],
                  transform: [{
                    translateY: fadeAnims[index].interpolate({
                      inputRange: [0, 1],
                      outputRange: [30, 0],
                    }),
                  }],
                },
              ]}
            >
              <TouchableOpacity
                style={[styles.menuCard, { backgroundColor: item.color }]}
                onPress={() => handleMenuPress(item.id)}
                activeOpacity={0.8}
              >
                <Text style={styles.menuEmoji}>{item.emoji}</Text>
                <Text style={styles.menuTitle}>{item.title}</Text>
                <Text style={styles.menuDesc}>{item.desc}</Text>
              </TouchableOpacity>
            </Animated.View>
          ))}
        </View>

        {/* Daily tip */}
        <View style={styles.tipCard}>
          <Text style={styles.tipTitle}>💡 Daily Tip</Text>
          <Text style={styles.tipText}>
            Practice a little every day! Even 5 minutes helps you remember new words! 🧠✨
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a1a2e',
  },
  scrollContent: {
    paddingBottom: 30,
  },
  header: {
    alignItems: 'center',
    paddingTop: 20,
    paddingBottom: 15,
    paddingHorizontal: 20,
  },
  mascot: {
    fontSize: 60,
  },
  title: {
    fontSize: 36,
    fontWeight: '900',
    color: '#fff',
    marginTop: 8,
    letterSpacing: 1,
  },
  subtitle: {
    fontSize: 16,
    color: '#b8b8d4',
    marginTop: 4,
  },
  statsRow: {
    flexDirection: 'row',
    marginTop: 15,
    gap: 10,
  },
  statBadge: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.1)',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    alignItems: 'center',
    gap: 6,
  },
  langBadge: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,107,157,0.3)',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    alignItems: 'center',
  },
  statEmoji: {
    fontSize: 16,
  },
  statText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
  },
  pickLanguageBtn: {
    backgroundColor: '#FF6B9D',
    marginHorizontal: 20,
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: 'center',
    marginBottom: 10,
  },
  pickLanguageText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '800',
  },
  menuGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 12,
    justifyContent: 'center',
    gap: 12,
    marginTop: 10,
  },
  menuCardWrapper: {
    width: (width - 48) / 2,
  },
  menuCard: {
    borderRadius: 20,
    padding: 20,
    alignItems: 'center',
    minHeight: 140,
    justifyContent: 'center',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
  },
  menuEmoji: {
    fontSize: 40,
    marginBottom: 8,
  },
  menuTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#1a1a2e',
    textAlign: 'center',
  },
  menuDesc: {
    fontSize: 12,
    color: 'rgba(26,26,46,0.7)',
    marginTop: 4,
    textAlign: 'center',
  },
  tipCard: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    marginHorizontal: 20,
    marginTop: 20,
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  tipTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFE66D',
    marginBottom: 6,
  },
  tipText: {
    fontSize: 14,
    color: '#b8b8d4',
    lineHeight: 20,
  },
});
