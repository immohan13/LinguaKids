import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, Animated,
  SafeAreaView, Dimensions, ScrollView,
} from 'react-native';
import { speak } from '../utils/speech';
import { useAppContext } from '../context/AppContext';
import { getWordsForLanguage, getPronunciationKey, getSpeechCode } from '../utils/helpers';

const { width } = Dimensions.get('window');

function shuffleArray(arr) {
  const shuffled = [...arr];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

export default function QuizScreen({ route, navigation }) {
  const { categoryId, categoryName } = route.params;
  const { state, dispatch } = useAppContext();
  const languageId = state.selectedLanguage;
  const words = getWordsForLanguage(languageId, categoryId);
  const pronKey = getPronunciationKey(languageId);
  const speechCode = getSpeechCode(languageId);

  const [quizWords, setQuizWords] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [options, setOptions] = useState([]);
  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const [isCorrect, setIsCorrect] = useState(null);
  const [score, setScore] = useState(0);
  const [mistakes, setMistakes] = useState([]);
  const [quizDone, setQuizDone] = useState(false);

  const shakeAnim = useRef(new Animated.Value(0)).current;
  const celebrateAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const shuffled = shuffleArray(words).slice(0, Math.min(10, words.length));
    setQuizWords(shuffled);
  }, []);

  useEffect(() => {
    if (quizWords.length > 0 && currentIndex < quizWords.length) {
      generateOptions();
    }
  }, [currentIndex, quizWords]);

  const generateOptions = () => {
    const correct = quizWords[currentIndex];
    const wrongOptions = words
      .filter(w => w.meaning !== correct.meaning)
      .sort(() => Math.random() - 0.5)
      .slice(0, 3);

    const allOptions = shuffleArray([correct, ...wrongOptions]);
    setOptions(allOptions);
    setSelectedAnswer(null);
    setIsCorrect(null);
  };

  const handleAnswer = (option, index) => {
    if (selectedAnswer !== null) return;

    const correct = quizWords[currentIndex];
    const isRight = option.meaning === correct.meaning;

    setSelectedAnswer(index);
    setIsCorrect(isRight);

    if (isRight) {
      setScore(score + 1);
      // Celebrate animation
      Animated.sequence([
        Animated.timing(celebrateAnim, { toValue: 1, duration: 300, useNativeDriver: true }),
        Animated.timing(celebrateAnim, { toValue: 0, duration: 300, useNativeDriver: true }),
      ]).start();
      dispatch({ type: 'ADD_STARS', payload: 1 });
    } else {
      setMistakes([...mistakes, { word: correct, yourAnswer: option.meaning, correctAnswer: correct.meaning }]);
      // Shake animation
      Animated.sequence([
        Animated.timing(shakeAnim, { toValue: 10, duration: 50, useNativeDriver: true }),
        Animated.timing(shakeAnim, { toValue: -10, duration: 50, useNativeDriver: true }),
        Animated.timing(shakeAnim, { toValue: 10, duration: 50, useNativeDriver: true }),
        Animated.timing(shakeAnim, { toValue: 0, duration: 50, useNativeDriver: true }),
      ]).start();
    }

    // Auto advance after delay
    setTimeout(() => {
      if (currentIndex < quizWords.length - 1) {
        setCurrentIndex(currentIndex + 1);
      } else {
        // Quiz complete
        const finalScore = isRight ? score + 1 : score;
        dispatch({
          type: 'RECORD_QUIZ_SCORE',
          payload: { languageId, categoryId, score: finalScore },
        });
        dispatch({ type: 'ADD_STARS', payload: finalScore >= quizWords.length * 0.8 ? 5 : 2 });
        setQuizDone(true);
      }
    }, 1200);
  };

  const speakCurrentWord = () => {
    if (quizWords[currentIndex]) {
      speak(quizWords[currentIndex].word, {
        language: speechCode,
        rate: 0.75,
        pitch: 1.1,
      });
    }
  };

  // Quiz complete screen
  if (quizDone) {
    const total = quizWords.length;
    const pct = Math.round((score / total) * 100);
    const emoji = pct >= 80 ? '🎉' : pct >= 50 ? '👍' : '💪';
    const message = pct >= 80 ? 'Amazing job!' : pct >= 50 ? 'Good work!' : 'Keep practicing!';

    return (
      <SafeAreaView style={styles.container}>
        <ScrollView contentContainerStyle={styles.resultContent}>
          <Text style={styles.resultEmoji}>{emoji}</Text>
          <Text style={styles.resultTitle}>{message}</Text>
          <Text style={styles.resultScore}>{score} / {total}</Text>
          <Text style={styles.resultPct}>{pct}% correct</Text>

          {/* Stars earned */}
          <View style={styles.starsEarned}>
            <Text style={styles.starsText}>
              ⭐ +{score >= total * 0.8 ? score + 5 : score + 2} stars earned!
            </Text>
          </View>

          {/* Mistakes review */}
          {mistakes.length > 0 && (
            <View style={styles.mistakesSection}>
              <Text style={styles.mistakesTitle}>📝 Let's review your mistakes:</Text>
              {mistakes.map((m, i) => (
                <View key={i} style={styles.mistakeCard}>
                  <Text style={styles.mistakeWord}>{m.word.word}</Text>
                  <Text style={styles.mistakeInfo}>
                    ❌ You said: {m.yourAnswer}
                  </Text>
                  <Text style={styles.mistakeCorrect}>
                    ✅ Correct: {m.correctAnswer}
                  </Text>
                  <TouchableOpacity
                    onPress={() => {
                      speak(m.word.word, { language: speechCode, rate: 0.7, pitch: 1.1 });
                    }}
                  >
                    <Text style={styles.listenBtn}>🔊 Listen again</Text>
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          )}

          <View style={styles.resultButtons}>
            <TouchableOpacity
              style={styles.retryBtn}
              onPress={() => {
                setQuizDone(false);
                setCurrentIndex(0);
                setScore(0);
                setMistakes([]);
                setQuizWords(shuffleArray(words).slice(0, Math.min(10, words.length)));
              }}
            >
              <Text style={styles.retryBtnText}>🔄 Try Again</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.homeBtn}
              onPress={() => navigation.popToTop()}
            >
              <Text style={styles.homeBtnText}>🏠 Home</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (quizWords.length === 0) {
    return (
      <SafeAreaView style={styles.container}>
        <Text style={styles.emptyText}>Loading quiz...</Text>
      </SafeAreaView>
    );
  }

  const currentWord = quizWords[currentIndex];

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.quizContent}>
        {/* Progress */}
        <View style={styles.quizHeader}>
          <Text style={styles.quizProgress}>
            Question {currentIndex + 1} / {quizWords.length}
          </Text>
          <Text style={styles.quizScore}>⭐ {score}</Text>
        </View>

        <View style={styles.progressBar}>
          <View
            style={[
              styles.progressFill,
              { width: `${((currentIndex + 1) / quizWords.length) * 100}%` },
            ]}
          />
        </View>

        {/* Question */}
        <Animated.View style={[styles.questionCard, { transform: [{ translateX: shakeAnim }] }]}>
          <Text style={styles.questionLabel}>What does this mean?</Text>
          <Text style={styles.questionWord}>{currentWord.word}</Text>
          {currentWord[pronKey] && (
            <Text style={styles.questionPron}>{currentWord[pronKey]}</Text>
          )}
          <TouchableOpacity style={styles.listenQuizBtn} onPress={speakCurrentWord}>
            <Text style={styles.listenQuizText}>🔊 Listen</Text>
          </TouchableOpacity>
        </Animated.View>

        {/* Options */}
        <View style={styles.optionsGrid}>
          {options.map((option, index) => {
            let btnStyle = styles.optionBtn;
            let textColor = '#fff';

            if (selectedAnswer !== null) {
              if (option.meaning === currentWord.meaning) {
                btnStyle = [styles.optionBtn, styles.optionCorrect];
              } else if (index === selectedAnswer && !isCorrect) {
                btnStyle = [styles.optionBtn, styles.optionWrong];
              }
            }

            return (
              <TouchableOpacity
                key={index}
                style={btnStyle}
                onPress={() => handleAnswer(option, index)}
                disabled={selectedAnswer !== null}
                activeOpacity={0.7}
              >
                <Text style={[styles.optionText, { color: textColor }]}>
                  {option.meaning}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Feedback */}
        {selectedAnswer !== null && (
          <Animated.View
            style={[
              styles.feedbackBox,
              {
                backgroundColor: isCorrect ? '#4ECDC4' : '#FF6B6B',
                transform: [{
                  scale: celebrateAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [1, 1.1],
                  }),
                }],
              },
            ]}
          >
            <Text style={styles.feedbackText}>
              {isCorrect ? '🎉 Correct! Great job!' : `😊 Not quite! It means: ${currentWord.meaning}`}
            </Text>
          </Animated.View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a1a2e',
  },
  quizContent: {
    paddingVertical: 20,
    paddingHorizontal: 20,
  },
  emptyText: {
    color: '#fff',
    fontSize: 18,
    textAlign: 'center',
    marginTop: 100,
  },
  quizHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  quizProgress: {
    color: '#b8b8d4',
    fontSize: 15,
    fontWeight: '600',
  },
  quizScore: {
    color: '#FFE66D',
    fontSize: 18,
    fontWeight: '800',
  },
  progressBar: {
    height: 6,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 20,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#4ECDC4',
    borderRadius: 3,
  },
  questionCard: {
    backgroundColor: '#fff',
    borderRadius: 24,
    padding: 28,
    alignItems: 'center',
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    marginBottom: 20,
  },
  questionLabel: {
    fontSize: 15,
    color: '#888',
    fontWeight: '600',
    marginBottom: 8,
  },
  questionWord: {
    fontSize: 42,
    fontWeight: '900',
    color: '#1a1a2e',
    textAlign: 'center',
    marginBottom: 6,
  },
  questionPron: {
    fontSize: 18,
    color: '#FF6B9D',
    fontWeight: '600',
    marginBottom: 12,
  },
  listenQuizBtn: {
    backgroundColor: '#4ECDC4',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
  },
  listenQuizText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 15,
  },
  optionsGrid: {
    gap: 12,
  },
  optionBtn: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    paddingVertical: 18,
    paddingHorizontal: 20,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
  },
  optionCorrect: {
    backgroundColor: '#4ECDC4',
    borderColor: '#4ECDC4',
  },
  optionWrong: {
    backgroundColor: '#FF6B6B',
    borderColor: '#FF6B6B',
  },
  optionText: {
    fontSize: 18,
    fontWeight: '700',
  },
  feedbackBox: {
    marginTop: 20,
    padding: 16,
    borderRadius: 16,
    alignItems: 'center',
  },
  feedbackText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
  },
  // Results screen
  resultContent: {
    paddingVertical: 30,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  resultEmoji: {
    fontSize: 80,
    marginBottom: 10,
  },
  resultTitle: {
    fontSize: 32,
    fontWeight: '900',
    color: '#fff',
  },
  resultScore: {
    fontSize: 48,
    fontWeight: '900',
    color: '#4ECDC4',
    marginTop: 10,
  },
  resultPct: {
    fontSize: 18,
    color: '#b8b8d4',
    marginTop: 4,
  },
  starsEarned: {
    backgroundColor: 'rgba(255,230,109,0.15)',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 20,
    marginTop: 15,
  },
  starsText: {
    color: '#FFE66D',
    fontSize: 18,
    fontWeight: '700',
  },
  mistakesSection: {
    width: '100%',
    marginTop: 25,
  },
  mistakesTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FF8B94',
    marginBottom: 12,
  },
  mistakeCard: {
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 14,
    padding: 16,
    marginBottom: 10,
    borderLeftWidth: 4,
    borderLeftColor: '#FF6B6B',
  },
  mistakeWord: {
    fontSize: 24,
    fontWeight: '800',
    color: '#fff',
    marginBottom: 6,
  },
  mistakeInfo: {
    fontSize: 14,
    color: '#FF8B94',
    marginBottom: 3,
  },
  mistakeCorrect: {
    fontSize: 14,
    color: '#4ECDC4',
    marginBottom: 6,
  },
  listenBtn: {
    color: '#4ECDC4',
    fontSize: 14,
    fontWeight: '600',
  },
  resultButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 25,
    width: '100%',
  },
  retryBtn: {
    flex: 1,
    backgroundColor: '#FF6B9D',
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: 'center',
  },
  retryBtnText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '800',
  },
  homeBtn: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.1)',
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: 'center',
  },
  homeBtnText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '800',
  },
});
