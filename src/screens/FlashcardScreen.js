import React, { useState, useRef, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, Animated,
  SafeAreaView, Dimensions, ScrollView,
} from 'react-native';
import { speak } from '../utils/speech';
import { useAppContext } from '../context/AppContext';
import { getWordsForLanguage, getPronunciationKey, getSpeechCode } from '../utils/helpers';

const { width } = Dimensions.get('window');

export default function FlashcardScreen({ route }) {
  const { categoryId, categoryName } = route.params;
  const { state, dispatch } = useAppContext();
  const languageId = state.selectedLanguage;
  const words = getWordsForLanguage(languageId, categoryId);
  const pronKey = getPronunciationKey(languageId);
  const speechCode = getSpeechCode(languageId);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [showMeaning, setShowMeaning] = useState(false);
  const [showExample, setShowExample] = useState(false);
  const flipAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const currentWord = words[currentIndex];

  useEffect(() => {
    // Mark word as learned when viewed
    dispatch({
      type: 'MARK_WORD_LEARNED',
      payload: { languageId, categoryId, wordIndex: currentIndex },
    });
  }, [currentIndex]);

  const flipCard = () => {
    setShowMeaning(!showMeaning);
    Animated.spring(flipAnim, {
      toValue: showMeaning ? 0 : 1,
      friction: 8,
      tension: 10,
      useNativeDriver: true,
    }).start();
  };

  const speakWord = () => {
    // Pulse animation
    Animated.sequence([
      Animated.timing(scaleAnim, { toValue: 1.1, duration: 100, useNativeDriver: true }),
      Animated.timing(scaleAnim, { toValue: 1, duration: 100, useNativeDriver: true }),
    ]).start();

    speak(currentWord.word, {
      language: speechCode,
      rate: 0.75,
      pitch: 1.1,
    });
  };

  const nextWord = () => {
    if (currentIndex < words.length - 1) {
      Animated.timing(slideAnim, {
        toValue: -width,
        duration: 200,
        useNativeDriver: true,
      }).start(() => {
        setCurrentIndex(currentIndex + 1);
        setShowMeaning(false);
        setShowExample(false);
        flipAnim.setValue(0);
        slideAnim.setValue(width);
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }).start();
      });
    }
  };

  const prevWord = () => {
    if (currentIndex > 0) {
      Animated.timing(slideAnim, {
        toValue: width,
        duration: 200,
        useNativeDriver: true,
      }).start(() => {
        setCurrentIndex(currentIndex - 1);
        setShowMeaning(false);
        setShowExample(false);
        flipAnim.setValue(0);
        slideAnim.setValue(-width);
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }).start();
      });
    }
  };

  if (!currentWord) {
    return (
      <SafeAreaView style={styles.container}>
        <Text style={styles.emptyText}>No words available yet!</Text>
      </SafeAreaView>
    );
  }

  const frontRotation = flipAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '180deg'],
  });

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Progress indicator */}
        <View style={styles.progressRow}>
          <Text style={styles.progressText}>
            {categoryName} • {currentIndex + 1} / {words.length}
          </Text>
          <View style={styles.progressBar}>
            <View
              style={[
                styles.progressFill,
                { width: `${((currentIndex + 1) / words.length) * 100}%` },
              ]}
            />
          </View>
        </View>

        {/* Flashcard */}
        <Animated.View
          style={[
            styles.card,
            {
              transform: [
                { translateX: slideAnim },
                { perspective: 1000 },
              ],
            },
          ]}
        >
          <TouchableOpacity onPress={flipCard} activeOpacity={0.9} style={styles.cardTouchable}>
            {/* Main word */}
            <Text style={styles.mainWord}>{currentWord.word}</Text>

            {/* Pronunciation */}
            {currentWord[pronKey] && (
              <Text style={styles.pronunciation}>{currentWord[pronKey]}</Text>
            )}

            {/* Speak button */}
            <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
              <TouchableOpacity style={styles.speakBtn} onPress={speakWord}>
                <Text style={styles.speakEmoji}>🔊</Text>
                <Text style={styles.speakText}>Listen</Text>
              </TouchableOpacity>
            </Animated.View>

            {/* Meaning (shown on tap) */}
            {showMeaning && (
              <View style={styles.meaningBox}>
                <Text style={styles.meaningLabel}>Meaning:</Text>
                <Text style={styles.meaningText}>{currentWord.meaning}</Text>
              </View>
            )}

            {!showMeaning && (
              <Text style={styles.tapHint}>👆 Tap card to reveal meaning!</Text>
            )}
          </TouchableOpacity>
        </Animated.View>

        {/* Example section */}
        <TouchableOpacity
          style={styles.exampleBtn}
          onPress={() => setShowExample(!showExample)}
        >
          <Text style={styles.exampleBtnText}>
            {showExample ? '🔽 Hide Example' : '💬 Show Example'}
          </Text>
        </TouchableOpacity>

        {showExample && (
          <View style={styles.exampleCard}>
            <Text style={styles.exampleNative}>{currentWord.example}</Text>
            <TouchableOpacity
              onPress={() => {
                speak(currentWord.example, { language: speechCode, rate: 0.7, pitch: 1.1 });
              }}
            >
              <Text style={styles.listenExample}>🔊 Listen to example</Text>
            </TouchableOpacity>
            <Text style={styles.exampleTranslation}>{currentWord.exampleMeaning}</Text>
          </View>
        )}

        {/* Navigation arrows */}
        <View style={styles.navRow}>
          <TouchableOpacity
            style={[styles.navBtn, currentIndex === 0 && styles.navBtnDisabled]}
            onPress={prevWord}
            disabled={currentIndex === 0}
          >
            <Text style={styles.navBtnText}>⬅️ Previous</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.navBtn, styles.navBtnNext, currentIndex === words.length - 1 && styles.navBtnDisabled]}
            onPress={nextWord}
            disabled={currentIndex === words.length - 1}
          >
            <Text style={styles.navBtnText}>Next ➡️</Text>
          </TouchableOpacity>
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
    paddingVertical: 20,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  emptyText: {
    color: '#fff',
    fontSize: 18,
    textAlign: 'center',
    marginTop: 100,
  },
  progressRow: {
    width: '100%',
    marginBottom: 20,
  },
  progressText: {
    color: '#b8b8d4',
    fontSize: 14,
    marginBottom: 6,
    textAlign: 'center',
  },
  progressBar: {
    height: 6,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#FF6B9D',
    borderRadius: 3,
  },
  card: {
    width: width - 40,
    backgroundColor: '#fff',
    borderRadius: 24,
    elevation: 8,
    shadowColor: '#FF6B9D',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    overflow: 'hidden',
  },
  cardTouchable: {
    padding: 30,
    alignItems: 'center',
  },
  mainWord: {
    fontSize: 48,
    fontWeight: '900',
    color: '#1a1a2e',
    textAlign: 'center',
    marginBottom: 8,
  },
  pronunciation: {
    fontSize: 20,
    color: '#FF6B9D',
    fontWeight: '600',
    marginBottom: 15,
  },
  speakBtn: {
    flexDirection: 'row',
    backgroundColor: '#4ECDC4',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 25,
    alignItems: 'center',
    gap: 8,
    marginBottom: 15,
  },
  speakEmoji: {
    fontSize: 22,
  },
  speakText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  meaningBox: {
    backgroundColor: '#f0f7ff',
    padding: 16,
    borderRadius: 12,
    width: '100%',
    alignItems: 'center',
    marginTop: 5,
  },
  meaningLabel: {
    fontSize: 13,
    color: '#888',
    fontWeight: '600',
  },
  meaningText: {
    fontSize: 24,
    fontWeight: '800',
    color: '#1a1a2e',
    marginTop: 4,
  },
  tapHint: {
    fontSize: 14,
    color: '#aaa',
    marginTop: 5,
  },
  exampleBtn: {
    marginTop: 15,
    paddingVertical: 12,
    paddingHorizontal: 24,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  exampleBtnText: {
    color: '#FFE66D',
    fontSize: 16,
    fontWeight: '700',
  },
  exampleCard: {
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 16,
    padding: 20,
    width: '100%',
    marginTop: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  exampleNative: {
    fontSize: 22,
    color: '#fff',
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 8,
  },
  listenExample: {
    fontSize: 14,
    color: '#4ECDC4',
    fontWeight: '600',
    marginBottom: 8,
  },
  exampleTranslation: {
    fontSize: 15,
    color: '#b8b8d4',
    textAlign: 'center',
    fontStyle: 'italic',
  },
  navRow: {
    flexDirection: 'row',
    marginTop: 25,
    gap: 15,
    width: '100%',
    justifyContent: 'center',
  },
  navBtn: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 16,
    flex: 1,
    alignItems: 'center',
  },
  navBtnNext: {
    backgroundColor: '#FF6B9D',
  },
  navBtnDisabled: {
    opacity: 0.3,
  },
  navBtnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
});
