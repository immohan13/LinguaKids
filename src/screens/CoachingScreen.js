import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, Animated,
  SafeAreaView, ScrollView, Dimensions,
} from 'react-native';
import { speak } from '../utils/speech';
import { useAppContext } from '../context/AppContext';
import { getWordsForLanguage, getPronunciationKey, getSpeechCode } from '../utils/helpers';
import { CATEGORIES } from '../data/categories';

const { width } = Dimensions.get('window');

const COACHING_TYPES = [
  { id: 'listen_choose', name: 'Listen & Choose', emoji: '👂', desc: 'Hear the word, pick the meaning' },
  { id: 'match', name: 'Match Game', emoji: '🔗', desc: 'Match words to meanings' },
  { id: 'fill_blank', name: 'Fill the Blank', emoji: '✏️', desc: 'Complete the sentence' },
  { id: 'repeat_after', name: 'Repeat After Me', emoji: '🗣️', desc: 'Listen and practice saying' },
];

function shuffleArray(arr) {
  const shuffled = [...arr];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

export default function CoachingScreen({ navigation }) {
  const { state, dispatch } = useAppContext();
  const languageId = state.selectedLanguage;
  const speechCode = getSpeechCode(languageId);
  const pronKey = getPronunciationKey(languageId);

  const [selectedType, setSelectedType] = useState(null);
  const [sessionWords, setSessionWords] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [options, setOptions] = useState([]);
  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const [isCorrect, setIsCorrect] = useState(null);
  const [score, setScore] = useState(0);
  const [sessionDone, setSessionDone] = useState(false);
  const [matchPairs, setMatchPairs] = useState([]);
  const [matchedPairs, setMatchedPairs] = useState([]);
  const [selectedMatchItem, setSelectedMatchItem] = useState(null);
  const [repeatStep, setRepeatStep] = useState('listen'); // listen, try, feedback

  const pulseAnim = useRef(new Animated.Value(1)).current;

  // Gather all words for coaching
  const getAllWords = () => {
    let allWords = [];
    CATEGORIES.forEach(cat => {
      const words = getWordsForLanguage(languageId, cat.id);
      allWords = [...allWords, ...words];
    });
    return allWords;
  };

  const startSession = (type) => {
    setSelectedType(type);
    const allWords = getAllWords();
    const selected = shuffleArray(allWords).slice(0, type === 'match' ? 6 : 8);
    setSessionWords(selected);
    setCurrentIndex(0);
    setScore(0);
    setSessionDone(false);
    setSelectedAnswer(null);
    setIsCorrect(null);

    if (type === 'match') {
      setupMatchGame(selected);
    } else if (type === 'listen_choose' || type === 'fill_blank') {
      setupChoiceQuestion(selected, 0, allWords);
    }
  };

  const setupChoiceQuestion = (words, index, allWords) => {
    if (index >= words.length) {
      setSessionDone(true);
      dispatch({ type: 'ADD_STARS', payload: score >= words.length * 0.7 ? 5 : 2 });
      return;
    }
    const correct = words[index];
    const wrong = allWords
      .filter(w => w.meaning !== correct.meaning)
      .sort(() => Math.random() - 0.5)
      .slice(0, 3);
    setOptions(shuffleArray([correct, ...wrong]));
    setSelectedAnswer(null);
    setIsCorrect(null);

    if (selectedType === 'listen_choose' || (!selectedType && 'listen_choose')) {
      setTimeout(() => {
        speak(correct.word, { language: speechCode, rate: 0.7, pitch: 1.1 });
      }, 500);
    }
  };

  const setupMatchGame = (words) => {
    const pairs = words.map((w, i) => ({
      id: i,
      word: w.word,
      meaning: w.meaning,
      pronunciation: w[pronKey],
    }));
    const wordItems = pairs.map(p => ({ ...p, type: 'word', matched: false }));
    const meaningItems = shuffleArray(pairs.map(p => ({ ...p, type: 'meaning', matched: false })));
    setMatchPairs([...wordItems, ...meaningItems]);
    setMatchedPairs([]);
    setSelectedMatchItem(null);
  };

  const handleChoiceAnswer = (option, index) => {
    if (selectedAnswer !== null) return;
    const correct = sessionWords[currentIndex];
    const isRight = option.meaning === correct.meaning;
    setSelectedAnswer(index);
    setIsCorrect(isRight);
    if (isRight) setScore(s => s + 1);

    // Animate
    Animated.sequence([
      Animated.timing(pulseAnim, { toValue: 1.05, duration: 150, useNativeDriver: true }),
      Animated.timing(pulseAnim, { toValue: 1, duration: 150, useNativeDriver: true }),
    ]).start();

    setTimeout(() => {
      const nextIdx = currentIndex + 1;
      if (nextIdx >= sessionWords.length) {
        setSessionDone(true);
        const finalScore = isRight ? score + 1 : score;
        dispatch({ type: 'ADD_STARS', payload: finalScore >= sessionWords.length * 0.7 ? 5 : 2 });
      } else {
        setCurrentIndex(nextIdx);
        setupChoiceQuestion(sessionWords, nextIdx, getAllWords());
      }
    }, 1200);
  };

  const handleMatchItem = (item, index) => {
    if (item.matched) return;

    if (selectedMatchItem === null) {
      setSelectedMatchItem({ item, index });
      if (item.type === 'word') {
        speak(item.word, { language: speechCode, rate: 0.75 });
      }
    } else {
      // Check if they match
      const first = selectedMatchItem.item;
      if (first.type === item.type) {
        // Same type, just select the new one
        setSelectedMatchItem({ item, index });
        if (item.type === 'word') {
          speak(item.word, { language: speechCode, rate: 0.75 });
        }
        return;
      }
      if (first.id === item.id) {
        // Match!
        const updated = matchPairs.map(p =>
          p.id === item.id ? { ...p, matched: true } : p
        );
        setMatchPairs(updated);
        setMatchedPairs([...matchedPairs, item.id]);
        setScore(s => s + 1);
        dispatch({ type: 'ADD_STARS', payload: 1 });
      }
      setSelectedMatchItem(null);

      // Check if match game is done
      if (matchedPairs.length + 1 >= sessionWords.length) {
        setTimeout(() => setSessionDone(true), 500);
      }
    }
  };

  const handleRepeatNext = () => {
    if (currentIndex < sessionWords.length - 1) {
      setCurrentIndex(currentIndex + 1);
      setRepeatStep('listen');
    } else {
      setSessionDone(true);
      dispatch({ type: 'ADD_STARS', payload: 3 });
    }
  };

  // Type selection menu
  if (!selectedType) {
    return (
      <SafeAreaView style={styles.container}>
        <ScrollView contentContainerStyle={styles.menuContent}>
          <Text style={styles.menuEmoji}>🎓</Text>
          <Text style={styles.menuTitle}>Coaching Session</Text>
          <Text style={styles.menuSubtitle}>Choose your practice style!</Text>

          {COACHING_TYPES.map((type) => (
            <TouchableOpacity
              key={type.id}
              style={styles.typeCard}
              onPress={() => startSession(type.id)}
              activeOpacity={0.8}
            >
              <Text style={styles.typeEmoji}>{type.emoji}</Text>
              <View style={styles.typeInfo}>
                <Text style={styles.typeName}>{type.name}</Text>
                <Text style={styles.typeDesc}>{type.desc}</Text>
              </View>
              <Text style={styles.typeArrow}>→</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </SafeAreaView>
    );
  }

  // Session complete
  if (sessionDone) {
    return (
      <SafeAreaView style={styles.container}>
        <ScrollView contentContainerStyle={styles.doneContent}>
          <Text style={styles.doneEmoji}>🎉</Text>
          <Text style={styles.doneTitle}>Session Complete!</Text>
          <Text style={styles.doneScore}>
            {selectedType === 'repeat_after'
              ? 'Great practice!'
              : `Score: ${score} / ${sessionWords.length}`}
          </Text>
          <Text style={styles.doneStars}>⭐ Stars earned!</Text>

          <View style={styles.doneButtons}>
            <TouchableOpacity
              style={styles.againBtn}
              onPress={() => startSession(selectedType)}
            >
              <Text style={styles.againBtnText}>🔄 Again</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.backBtn}
              onPress={() => setSelectedType(null)}
            >
              <Text style={styles.backBtnText}>← Back</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // Listen & Choose mode
  if (selectedType === 'listen_choose') {
    const currentWord = sessionWords[currentIndex];
    return (
      <SafeAreaView style={styles.container}>
        <ScrollView contentContainerStyle={styles.sessionContent}>
          <Text style={styles.sessionHeader}>
            👂 Listen & Choose • {currentIndex + 1}/{sessionWords.length}
          </Text>

          <View style={styles.listenCard}>
            <Text style={styles.listenEmoji}>🔊</Text>
            <Text style={styles.listenInstruction}>Listen to the word and choose its meaning!</Text>
            <TouchableOpacity
              style={styles.playBtn}
              onPress={() => speak(currentWord.word, { language: speechCode, rate: 0.65, pitch: 1.1 })}
            >
              <Text style={styles.playBtnText}>▶ Play Again</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.choiceGrid}>
            {options.map((opt, i) => {
              let style = styles.choiceBtn;
              if (selectedAnswer !== null) {
                if (opt.meaning === currentWord.meaning) {
                  style = [styles.choiceBtn, styles.choiceCorrect];
                } else if (i === selectedAnswer && !isCorrect) {
                  style = [styles.choiceBtn, styles.choiceWrong];
                }
              }
              return (
                <TouchableOpacity
                  key={i}
                  style={style}
                  onPress={() => handleChoiceAnswer(opt, i)}
                  disabled={selectedAnswer !== null}
                >
                  <Text style={styles.choiceText}>{opt.meaning}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {selectedAnswer !== null && (
            <View style={[styles.feedback, { backgroundColor: isCorrect ? '#4ECDC4' : '#FF6B6B' }]}>
              <Text style={styles.feedbackText}>
                {isCorrect
                  ? '✅ Perfect!'
                  : `The word was: ${currentWord.word} (${currentWord.meaning})`}
              </Text>
            </View>
          )}
        </ScrollView>
      </SafeAreaView>
    );
  }

  // Fill the Blank mode
  if (selectedType === 'fill_blank') {
    const currentWord = sessionWords[currentIndex];
    const blankExample = currentWord.example?.replace(currentWord.word, '______') || 'No example available';

    return (
      <SafeAreaView style={styles.container}>
        <ScrollView contentContainerStyle={styles.sessionContent}>
          <Text style={styles.sessionHeader}>
            ✏️ Fill the Blank • {currentIndex + 1}/{sessionWords.length}
          </Text>

          <View style={styles.blankCard}>
            <Text style={styles.blankInstruction}>Which word fits the blank?</Text>
            <Text style={styles.blankSentence}>{blankExample}</Text>
            <Text style={styles.blankHint}>Hint: {currentWord.meaning}</Text>
          </View>

          <View style={styles.choiceGrid}>
            {options.map((opt, i) => {
              let style = styles.choiceBtn;
              if (selectedAnswer !== null) {
                if (opt.word === currentWord.word) {
                  style = [styles.choiceBtn, styles.choiceCorrect];
                } else if (i === selectedAnswer && !isCorrect) {
                  style = [styles.choiceBtn, styles.choiceWrong];
                }
              }
              return (
                <TouchableOpacity
                  key={i}
                  style={style}
                  onPress={() => {
                    if (selectedAnswer !== null) return;
                    const isRight = opt.word === currentWord.word;
                    setSelectedAnswer(i);
                    setIsCorrect(isRight);
                    if (isRight) setScore(s => s + 1);
                    setTimeout(() => {
                      const nextIdx = currentIndex + 1;
                      if (nextIdx >= sessionWords.length) {
                        setSessionDone(true);
                        dispatch({ type: 'ADD_STARS', payload: (isRight ? score + 1 : score) >= sessionWords.length * 0.7 ? 5 : 2 });
                      } else {
                        setCurrentIndex(nextIdx);
                        setupChoiceQuestion(sessionWords, nextIdx, getAllWords());
                      }
                    }, 1200);
                  }}
                  disabled={selectedAnswer !== null}
                >
                  <Text style={styles.choiceText}>{opt.word}</Text>
                  {opt[pronKey] && <Text style={styles.choiceSub}>{opt[pronKey]}</Text>}
                </TouchableOpacity>
              );
            })}
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // Match Game mode
  if (selectedType === 'match') {
    const wordItems = matchPairs.filter(p => p.type === 'word');
    const meaningItems = matchPairs.filter(p => p.type === 'meaning');

    return (
      <SafeAreaView style={styles.container}>
        <ScrollView contentContainerStyle={styles.sessionContent}>
          <Text style={styles.sessionHeader}>🔗 Match Game • {matchedPairs.length}/{sessionWords.length}</Text>
          <Text style={styles.matchInstruction}>Tap a word, then tap its meaning!</Text>

          <View style={styles.matchColumns}>
            <View style={styles.matchCol}>
              <Text style={styles.matchColTitle}>Words</Text>
              {wordItems.map((item, i) => (
                <TouchableOpacity
                  key={`w-${i}`}
                  style={[
                    styles.matchItem,
                    item.matched && styles.matchItemMatched,
                    selectedMatchItem?.item.type === 'word' && selectedMatchItem?.item.id === item.id && styles.matchItemSelected,
                  ]}
                  onPress={() => handleMatchItem(item, i)}
                  disabled={item.matched}
                >
                  <Text style={[styles.matchItemText, item.matched && styles.matchItemTextMatched]}>
                    {item.word}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.matchCol}>
              <Text style={styles.matchColTitle}>Meanings</Text>
              {meaningItems.map((item, i) => (
                <TouchableOpacity
                  key={`m-${i}`}
                  style={[
                    styles.matchItem,
                    styles.matchItemMeaning,
                    item.matched && styles.matchItemMatched,
                    selectedMatchItem?.item.type === 'meaning' && selectedMatchItem?.item.id === item.id && styles.matchItemSelected,
                  ]}
                  onPress={() => handleMatchItem(item, i)}
                  disabled={item.matched}
                >
                  <Text style={[styles.matchItemText, item.matched && styles.matchItemTextMatched]}>
                    {item.meaning}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // Repeat After Me mode
  if (selectedType === 'repeat_after') {
    const currentWord = sessionWords[currentIndex];
    return (
      <SafeAreaView style={styles.container}>
        <ScrollView contentContainerStyle={styles.sessionContent}>
          <Text style={styles.sessionHeader}>
            🗣️ Repeat After Me • {currentIndex + 1}/{sessionWords.length}
          </Text>

          <View style={styles.repeatCard}>
            <Text style={styles.repeatWord}>{currentWord.word}</Text>
            {currentWord[pronKey] && (
              <Text style={styles.repeatPron}>{currentWord[pronKey]}</Text>
            )}
            <Text style={styles.repeatMeaning}>{currentWord.meaning}</Text>

            {repeatStep === 'listen' && (
              <>
                <Text style={styles.repeatInstruction}>Step 1: Listen carefully!</Text>
                <TouchableOpacity
                  style={styles.repeatListenBtn}
                  onPress={() => {
                    speak(currentWord.word, { language: speechCode, rate: 0.55, pitch: 1.0 });
                    setTimeout(() => setRepeatStep('try'), 2000);
                  }}
                >
                  <Text style={styles.repeatListenText}>🔊 Listen</Text>
                </TouchableOpacity>
              </>
            )}

            {repeatStep === 'try' && (
              <>
                <Text style={styles.repeatInstruction}>Step 2: Now say it out loud!</Text>
                <Text style={styles.repeatTip}>Try saying: "{currentWord[pronKey] || currentWord.word}"</Text>
                <TouchableOpacity
                  style={styles.repeatListenBtn}
                  onPress={() => {
                    speak(currentWord.word, { language: speechCode, rate: 0.5, pitch: 1.0 });
                  }}
                >
                  <Text style={styles.repeatListenText}>🔊 Listen Again</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.repeatListenBtn, { backgroundColor: '#4ECDC4', marginTop: 10 }]}
                  onPress={() => setRepeatStep('feedback')}
                >
                  <Text style={styles.repeatListenText}>✅ I said it!</Text>
                </TouchableOpacity>
              </>
            )}

            {repeatStep === 'feedback' && (
              <>
                <Text style={styles.repeatInstruction}>Great job! 🌟</Text>
                <View style={styles.repeatExampleBox}>
                  <Text style={styles.repeatExampleLabel}>Example usage:</Text>
                  <Text style={styles.repeatExample}>{currentWord.example}</Text>
                  <Text style={styles.repeatExampleMeaning}>{currentWord.exampleMeaning}</Text>
                  <TouchableOpacity
                    onPress={() => speak(currentWord.example, { language: speechCode, rate: 0.6 })}
                  >
                    <Text style={styles.repeatListenLink}>🔊 Listen to example</Text>
                  </TouchableOpacity>
                </View>
                <TouchableOpacity
                  style={[styles.repeatListenBtn, { backgroundColor: '#FF6B9D', marginTop: 15 }]}
                  onPress={handleRepeatNext}
                >
                  <Text style={styles.repeatListenText}>
                    {currentIndex < sessionWords.length - 1 ? 'Next Word →' : 'Finish! 🎉'}
                  </Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return null;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#1a1a2e' },
  menuContent: { paddingVertical: 30, paddingHorizontal: 20, alignItems: 'center' },
  menuEmoji: { fontSize: 50 },
  menuTitle: { fontSize: 28, fontWeight: '900', color: '#fff', marginTop: 10 },
  menuSubtitle: { fontSize: 15, color: '#b8b8d4', marginTop: 6, marginBottom: 25 },
  typeCard: {
    flexDirection: 'row', alignItems: 'center', width: '100%',
    backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 18,
    padding: 18, marginBottom: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)',
  },
  typeEmoji: { fontSize: 36, marginRight: 15 },
  typeInfo: { flex: 1 },
  typeName: { fontSize: 18, fontWeight: '800', color: '#fff' },
  typeDesc: { fontSize: 13, color: '#b8b8d4', marginTop: 3 },
  typeArrow: { fontSize: 24, color: '#FF6B9D', fontWeight: '700' },

  sessionContent: { paddingVertical: 20, paddingHorizontal: 20 },
  sessionHeader: { fontSize: 18, fontWeight: '800', color: '#FFE66D', textAlign: 'center', marginBottom: 15 },

  listenCard: { backgroundColor: '#fff', borderRadius: 20, padding: 24, alignItems: 'center', marginBottom: 20 },
  listenEmoji: { fontSize: 50 },
  listenInstruction: { fontSize: 16, color: '#555', marginTop: 10, textAlign: 'center' },
  playBtn: { backgroundColor: '#4ECDC4', paddingHorizontal: 24, paddingVertical: 12, borderRadius: 20, marginTop: 12 },
  playBtnText: { color: '#fff', fontWeight: '700', fontSize: 16 },

  choiceGrid: { gap: 10 },
  choiceBtn: {
    backgroundColor: 'rgba(255,255,255,0.1)', paddingVertical: 16, paddingHorizontal: 18,
    borderRadius: 14, borderWidth: 2, borderColor: 'rgba(255,255,255,0.12)', alignItems: 'center',
  },
  choiceCorrect: { backgroundColor: '#4ECDC4', borderColor: '#4ECDC4' },
  choiceWrong: { backgroundColor: '#FF6B6B', borderColor: '#FF6B6B' },
  choiceText: { fontSize: 17, fontWeight: '700', color: '#fff' },
  choiceSub: { fontSize: 13, color: 'rgba(255,255,255,0.7)', marginTop: 2 },

  feedback: { marginTop: 15, padding: 14, borderRadius: 14, alignItems: 'center' },
  feedbackText: { color: '#fff', fontSize: 15, fontWeight: '700', textAlign: 'center' },

  blankCard: { backgroundColor: '#fff', borderRadius: 20, padding: 24, alignItems: 'center', marginBottom: 20 },
  blankInstruction: { fontSize: 15, color: '#888', fontWeight: '600' },
  blankSentence: { fontSize: 22, fontWeight: '800', color: '#1a1a2e', textAlign: 'center', marginVertical: 12 },
  blankHint: { fontSize: 14, color: '#FF6B9D', fontWeight: '600' },

  matchInstruction: { color: '#b8b8d4', textAlign: 'center', marginBottom: 15, fontSize: 14 },
  matchColumns: { flexDirection: 'row', gap: 10 },
  matchCol: { flex: 1 },
  matchColTitle: { color: '#FFE66D', fontWeight: '700', textAlign: 'center', marginBottom: 8, fontSize: 14 },
  matchItem: {
    backgroundColor: 'rgba(255,107,157,0.15)', padding: 14, borderRadius: 12,
    marginBottom: 8, alignItems: 'center', borderWidth: 2, borderColor: 'transparent',
  },
  matchItemMeaning: { backgroundColor: 'rgba(78,205,196,0.15)' },
  matchItemSelected: { borderColor: '#FFE66D' },
  matchItemMatched: { backgroundColor: 'rgba(78,205,196,0.4)', opacity: 0.6 },
  matchItemText: { color: '#fff', fontWeight: '700', fontSize: 14, textAlign: 'center' },
  matchItemTextMatched: { textDecorationLine: 'line-through' },

  repeatCard: { backgroundColor: '#fff', borderRadius: 24, padding: 28, alignItems: 'center' },
  repeatWord: { fontSize: 40, fontWeight: '900', color: '#1a1a2e' },
  repeatPron: { fontSize: 18, color: '#FF6B9D', fontWeight: '600', marginTop: 4 },
  repeatMeaning: { fontSize: 16, color: '#666', marginTop: 4, marginBottom: 20 },
  repeatInstruction: { fontSize: 17, fontWeight: '700', color: '#1a1a2e', marginBottom: 10 },
  repeatTip: { fontSize: 15, color: '#4ECDC4', fontWeight: '600', marginBottom: 15 },
  repeatListenBtn: {
    backgroundColor: '#FF6B9D', paddingHorizontal: 28, paddingVertical: 14,
    borderRadius: 20, minWidth: 160, alignItems: 'center',
  },
  repeatListenText: { color: '#fff', fontWeight: '800', fontSize: 16 },
  repeatListenLink: { color: '#4ECDC4', fontWeight: '600', marginTop: 8 },
  repeatExampleBox: {
    backgroundColor: '#f5f5ff', borderRadius: 14, padding: 16, width: '100%',
    alignItems: 'center', marginBottom: 5,
  },
  repeatExampleLabel: { fontSize: 13, color: '#888', fontWeight: '600' },
  repeatExample: { fontSize: 20, fontWeight: '800', color: '#1a1a2e', marginTop: 6, textAlign: 'center' },
  repeatExampleMeaning: { fontSize: 14, color: '#666', marginTop: 4, fontStyle: 'italic' },

  doneContent: { paddingVertical: 40, paddingHorizontal: 20, alignItems: 'center' },
  doneEmoji: { fontSize: 80 },
  doneTitle: { fontSize: 30, fontWeight: '900', color: '#fff', marginTop: 15 },
  doneScore: { fontSize: 22, color: '#4ECDC4', fontWeight: '700', marginTop: 10 },
  doneStars: { fontSize: 18, color: '#FFE66D', marginTop: 10 },
  doneButtons: { flexDirection: 'row', gap: 12, marginTop: 30, width: '100%' },
  againBtn: { flex: 1, backgroundColor: '#FF6B9D', paddingVertical: 16, borderRadius: 16, alignItems: 'center' },
  againBtnText: { color: '#fff', fontSize: 17, fontWeight: '800' },
  backBtn: { flex: 1, backgroundColor: 'rgba(255,255,255,0.1)', paddingVertical: 16, borderRadius: 16, alignItems: 'center' },
  backBtnText: { color: '#fff', fontSize: 17, fontWeight: '800' },
});
