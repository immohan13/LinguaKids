import React from 'react';
import {
  View, Text, StyleSheet, SafeAreaView, ScrollView, Dimensions,
} from 'react-native';
import { useAppContext } from '../context/AppContext';
import { getWordsForLanguage } from '../utils/helpers';
import { CATEGORIES, LANGUAGES } from '../data/categories';

const { width } = Dimensions.get('window');

export default function ProgressScreen() {
  const { state } = useAppContext();
  const languageId = state.selectedLanguage;
  const langInfo = LANGUAGES.find(l => l.id === languageId);

  const getLanguageStats = () => {
    const langProgress = state.progress[languageId] || {};
    let totalLearned = 0;
    let totalWords = 0;
    let totalQuizzes = 0;
    let avgScore = 0;
    let allScores = [];

    CATEGORIES.forEach(cat => {
      const words = getWordsForLanguage(languageId, cat.id);
      const catProgress = langProgress[cat.id] || { learned: [], quizScores: [] };
      totalWords += words.length;
      totalLearned += catProgress.learned.length;
      totalQuizzes += catProgress.quizScores.length;
      allScores = [...allScores, ...catProgress.quizScores];
    });

    if (allScores.length > 0) {
      avgScore = Math.round(allScores.reduce((a, b) => a + b, 0) / allScores.length);
    }

    return { totalLearned, totalWords, totalQuizzes, avgScore };
  };

  const stats = languageId ? getLanguageStats() : null;

  const StarDisplay = ({ count }) => {
    const filled = Math.min(count, 5);
    return (
      <Text style={styles.starDisplay}>
        {'⭐'.repeat(filled)}{'☆'.repeat(Math.max(0, 5 - filled))}
      </Text>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.headerEmoji}>⭐</Text>
        <Text style={styles.title}>My Progress</Text>

        {/* Overall stats */}
        <View style={styles.overallCard}>
          <View style={styles.overallRow}>
            <View style={styles.statBox}>
              <Text style={styles.statNumber}>{state.totalStars}</Text>
              <Text style={styles.statLabel}>Total Stars</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statBox}>
              <Text style={styles.statNumber}>{state.dailyStreak}</Text>
              <Text style={styles.statLabel}>Day Streak</Text>
            </View>
          </View>
        </View>

        {/* Streak encouragement */}
        <View style={styles.streakCard}>
          <Text style={styles.streakEmoji}>
            {state.dailyStreak >= 7 ? '🏆' : state.dailyStreak >= 3 ? '🔥' : '💪'}
          </Text>
          <Text style={styles.streakText}>
            {state.dailyStreak >= 7
              ? 'Incredible! A whole week of learning!'
              : state.dailyStreak >= 3
                ? 'Great streak! Keep going!'
                : 'Keep practicing every day for a streak!'}
          </Text>
        </View>

        {/* Language progress */}
        {languageId && stats && (
          <View style={styles.langSection}>
            <Text style={styles.langSectionTitle}>
              {langInfo?.flag} {langInfo?.name} Progress
            </Text>

            <View style={styles.langStatsGrid}>
              <View style={styles.langStatCard}>
                <Text style={styles.langStatEmoji}>📝</Text>
                <Text style={styles.langStatNumber}>{stats.totalLearned}</Text>
                <Text style={styles.langStatLabel}>Words Learned</Text>
              </View>
              <View style={styles.langStatCard}>
                <Text style={styles.langStatEmoji}>📊</Text>
                <Text style={styles.langStatNumber}>{stats.totalWords}</Text>
                <Text style={styles.langStatLabel}>Total Words</Text>
              </View>
              <View style={styles.langStatCard}>
                <Text style={styles.langStatEmoji}>🎯</Text>
                <Text style={styles.langStatNumber}>{stats.totalQuizzes}</Text>
                <Text style={styles.langStatLabel}>Quizzes Taken</Text>
              </View>
              <View style={styles.langStatCard}>
                <Text style={styles.langStatEmoji}>📈</Text>
                <Text style={styles.langStatNumber}>{stats.avgScore}</Text>
                <Text style={styles.langStatLabel}>Avg Score</Text>
              </View>
            </View>

            {/* Overall progress bar */}
            <View style={styles.totalProgressBar}>
              <View style={styles.totalProgressHeader}>
                <Text style={styles.totalProgressLabel}>Overall Progress</Text>
                <Text style={styles.totalProgressPct}>
                  {stats.totalWords > 0 ? Math.round((stats.totalLearned / stats.totalWords) * 100) : 0}%
                </Text>
              </View>
              <View style={styles.progressBarBg}>
                <View
                  style={[
                    styles.progressBarFill,
                    {
                      width: `${stats.totalWords > 0 ? (stats.totalLearned / stats.totalWords) * 100 : 0}%`,
                    },
                  ]}
                />
              </View>
            </View>

            {/* Per-category breakdown */}
            <Text style={styles.breakdownTitle}>Category Breakdown</Text>
            {CATEGORIES.map(cat => {
              const words = getWordsForLanguage(languageId, cat.id);
              if (words.length === 0) return null;
              const langProgress = state.progress[languageId] || {};
              const catProgress = langProgress[cat.id] || { learned: [], quizScores: [] };
              const pct = Math.round((catProgress.learned.length / words.length) * 100);

              return (
                <View key={cat.id} style={styles.catRow}>
                  <Text style={styles.catRowEmoji}>{cat.emoji}</Text>
                  <View style={styles.catRowInfo}>
                    <View style={styles.catRowHeader}>
                      <Text style={styles.catRowName}>{cat.name}</Text>
                      <Text style={styles.catRowPct}>{pct}%</Text>
                    </View>
                    <View style={styles.catProgressBg}>
                      <View
                        style={[styles.catProgressFill, { width: `${pct}%`, backgroundColor: cat.color }]}
                      />
                    </View>
                    <Text style={styles.catRowDetail}>
                      {catProgress.learned.length}/{words.length} words • {catProgress.quizScores.length} quizzes
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>
        )}

        {!languageId && (
          <View style={styles.noLangCard}>
            <Text style={styles.noLangEmoji}>🌍</Text>
            <Text style={styles.noLangText}>
              Pick a language from the home screen to see your detailed progress!
            </Text>
          </View>
        )}

        {/* Achievements */}
        <View style={styles.achieveSection}>
          <Text style={styles.achieveTitle}>🏅 Achievements</Text>
          {[
            { name: 'First Word!', desc: 'Learn your first word', unlocked: state.totalStars > 0, emoji: '🌟' },
            { name: '10 Stars!', desc: 'Earn 10 stars', unlocked: state.totalStars >= 10, emoji: '✨' },
            { name: '50 Stars!', desc: 'Earn 50 stars', unlocked: state.totalStars >= 50, emoji: '💫' },
            { name: '100 Stars!', desc: 'Earn 100 stars', unlocked: state.totalStars >= 100, emoji: '🌠' },
            { name: '3-Day Streak', desc: 'Practice 3 days in a row', unlocked: state.dailyStreak >= 3, emoji: '🔥' },
            { name: 'Week Warrior', desc: 'Practice 7 days in a row', unlocked: state.dailyStreak >= 7, emoji: '🏆' },
          ].map((a, i) => (
            <View key={i} style={[styles.achieveCard, !a.unlocked && styles.achieveCardLocked]}>
              <Text style={styles.achieveEmoji}>{a.emoji}</Text>
              <View style={styles.achieveInfo}>
                <Text style={[styles.achieveName, !a.unlocked && styles.achieveNameLocked]}>
                  {a.name}
                </Text>
                <Text style={styles.achieveDesc}>{a.desc}</Text>
              </View>
              <Text style={styles.achieveStatus}>{a.unlocked ? '✅' : '🔒'}</Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#1a1a2e' },
  content: { paddingVertical: 20, paddingHorizontal: 20, paddingBottom: 40 },
  headerEmoji: { fontSize: 50, textAlign: 'center' },
  title: { fontSize: 28, fontWeight: '900', color: '#fff', textAlign: 'center', marginTop: 8, marginBottom: 20 },

  overallCard: {
    backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 20, padding: 20,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)',
  },
  overallRow: { flexDirection: 'row', alignItems: 'center' },
  statBox: { flex: 1, alignItems: 'center' },
  statNumber: { fontSize: 36, fontWeight: '900', color: '#FFE66D' },
  statLabel: { fontSize: 14, color: '#b8b8d4', marginTop: 4, fontWeight: '600' },
  statDivider: { width: 1, height: 50, backgroundColor: 'rgba(255,255,255,0.15)' },

  streakCard: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,107,157,0.12)',
    borderRadius: 16, padding: 16, marginTop: 15, gap: 12,
    borderWidth: 1, borderColor: 'rgba(255,107,157,0.2)',
  },
  streakEmoji: { fontSize: 30 },
  streakText: { flex: 1, color: '#FF8B94', fontWeight: '600', fontSize: 14, lineHeight: 20 },

  langSection: { marginTop: 25 },
  langSectionTitle: { fontSize: 20, fontWeight: '800', color: '#fff', marginBottom: 15 },
  langStatsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 15 },
  langStatCard: {
    width: (width - 50) / 2, backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 16, padding: 16, alignItems: 'center',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
  },
  langStatEmoji: { fontSize: 24 },
  langStatNumber: { fontSize: 28, fontWeight: '900', color: '#4ECDC4', marginTop: 4 },
  langStatLabel: { fontSize: 12, color: '#b8b8d4', marginTop: 2, fontWeight: '600' },

  totalProgressBar: { marginBottom: 20 },
  totalProgressHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  totalProgressLabel: { color: '#b8b8d4', fontWeight: '600', fontSize: 14 },
  totalProgressPct: { color: '#4ECDC4', fontWeight: '800', fontSize: 14 },
  progressBarBg: { height: 10, backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 5, overflow: 'hidden' },
  progressBarFill: { height: '100%', backgroundColor: '#4ECDC4', borderRadius: 5 },

  breakdownTitle: { fontSize: 17, fontWeight: '800', color: '#FFE66D', marginBottom: 12 },
  catRow: {
    flexDirection: 'row', alignItems: 'center', marginBottom: 12, gap: 12,
    backgroundColor: 'rgba(255,255,255,0.04)', borderRadius: 12, padding: 12,
  },
  catRowEmoji: { fontSize: 28 },
  catRowInfo: { flex: 1 },
  catRowHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  catRowName: { color: '#fff', fontWeight: '700', fontSize: 14 },
  catRowPct: { color: '#4ECDC4', fontWeight: '800', fontSize: 14 },
  catProgressBg: { height: 6, backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 3, overflow: 'hidden' },
  catProgressFill: { height: '100%', borderRadius: 3 },
  catRowDetail: { fontSize: 11, color: '#888', marginTop: 4 },

  noLangCard: {
    alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 18, padding: 30, marginTop: 25,
  },
  noLangEmoji: { fontSize: 40, marginBottom: 10 },
  noLangText: { color: '#b8b8d4', fontSize: 15, textAlign: 'center', lineHeight: 22 },

  achieveSection: { marginTop: 25 },
  achieveTitle: { fontSize: 20, fontWeight: '800', color: '#fff', marginBottom: 12 },
  achieveCard: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,230,109,0.08)',
    borderRadius: 14, padding: 14, marginBottom: 8, gap: 12,
    borderWidth: 1, borderColor: 'rgba(255,230,109,0.15)',
  },
  achieveCardLocked: { backgroundColor: 'rgba(255,255,255,0.03)', borderColor: 'rgba(255,255,255,0.05)' },
  achieveEmoji: { fontSize: 28 },
  achieveInfo: { flex: 1 },
  achieveName: { color: '#FFE66D', fontWeight: '700', fontSize: 15 },
  achieveNameLocked: { color: '#666' },
  achieveDesc: { color: '#888', fontSize: 12, marginTop: 2 },
  achieveStatus: { fontSize: 20 },
  starDisplay: { fontSize: 20 },
});
