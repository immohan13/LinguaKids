import React from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, ScrollView,
  SafeAreaView, Dimensions,
} from 'react-native';
import { useAppContext } from '../context/AppContext';
import { CATEGORIES } from '../data/categories';
import { getWordsForLanguage } from '../utils/helpers';

const { width } = Dimensions.get('window');

export default function CategoriesScreen({ navigation, route }) {
  const { mode } = route.params; // 'learn' or 'quiz'
  const { state } = useAppContext();
  const languageId = state.selectedLanguage;

  const handleCategoryPress = (category) => {
    const words = getWordsForLanguage(languageId, category.id);
    if (words.length === 0) return;

    if (mode === 'learn') {
      navigation.navigate('Flashcard', { categoryId: category.id, categoryName: category.name });
    } else {
      navigation.navigate('Quiz', { categoryId: category.id, categoryName: category.name });
    }
  };

  const getProgress = (categoryId) => {
    const langProgress = state.progress[languageId] || {};
    const catProgress = langProgress[categoryId] || { learned: [], quizScores: [] };
    const words = getWordsForLanguage(languageId, categoryId);
    if (words.length === 0) return 0;
    return Math.round((catProgress.learned.length / words.length) * 100);
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>
          {mode === 'learn' ? '📚 Pick a Topic!' : '🎯 Quiz Time!'}
        </Text>
        <Text style={styles.subtitle}>
          {mode === 'learn'
            ? 'Choose what you want to learn today'
            : 'Test your knowledge!'}
        </Text>

        <View style={styles.grid}>
          {CATEGORIES.map((cat) => {
            const words = getWordsForLanguage(languageId, cat.id);
            const progress = getProgress(cat.id);
            const hasWords = words.length > 0;

            return (
              <TouchableOpacity
                key={cat.id}
                style={[
                  styles.catCard,
                  { backgroundColor: hasWords ? cat.color : '#444' },
                ]}
                onPress={() => handleCategoryPress(cat)}
                activeOpacity={0.8}
                disabled={!hasWords}
              >
                <Text style={styles.catEmoji}>{cat.emoji}</Text>
                <Text style={styles.catName}>{cat.name}</Text>
                <Text style={styles.wordCount}>{words.length} words</Text>
                {progress > 0 && (
                  <View style={styles.progressBar}>
                    <View style={[styles.progressFill, { width: `${progress}%` }]} />
                  </View>
                )}
              </TouchableOpacity>
            );
          })}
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
  content: {
    paddingVertical: 20,
    paddingHorizontal: 15,
  },
  title: {
    fontSize: 28,
    fontWeight: '900',
    color: '#fff',
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 15,
    color: '#b8b8d4',
    textAlign: 'center',
    marginTop: 6,
    marginBottom: 20,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 12,
  },
  catCard: {
    width: (width - 48) / 2,
    borderRadius: 18,
    padding: 16,
    alignItems: 'center',
    minHeight: 120,
    justifyContent: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
  },
  catEmoji: {
    fontSize: 36,
    marginBottom: 6,
  },
  catName: {
    fontSize: 16,
    fontWeight: '800',
    color: '#1a1a2e',
  },
  wordCount: {
    fontSize: 12,
    color: 'rgba(26,26,46,0.6)',
    marginTop: 2,
  },
  progressBar: {
    width: '80%',
    height: 6,
    backgroundColor: 'rgba(0,0,0,0.15)',
    borderRadius: 3,
    marginTop: 8,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#1a1a2e',
    borderRadius: 3,
  },
});
