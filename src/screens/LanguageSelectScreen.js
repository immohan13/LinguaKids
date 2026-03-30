import React from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, ScrollView,
  SafeAreaView, Dimensions,
} from 'react-native';
import { useAppContext } from '../context/AppContext';
import { LANGUAGES } from '../data/categories';

const { width } = Dimensions.get('window');

export default function LanguageSelectScreen({ navigation }) {
  const { dispatch } = useAppContext();

  const handleSelect = (languageId) => {
    dispatch({ type: 'SET_LANGUAGE', payload: languageId });
    navigation.goBack();
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.headerEmoji}>🌍</Text>
        <Text style={styles.title}>Choose a Language!</Text>
        <Text style={styles.subtitle}>Which language do you want to learn today?</Text>

        <View style={styles.grid}>
          {LANGUAGES.map((lang) => (
            <TouchableOpacity
              key={lang.id}
              style={styles.languageCard}
              onPress={() => handleSelect(lang.id)}
              activeOpacity={0.8}
            >
              <Text style={styles.flag}>{lang.flag}</Text>
              <Text style={styles.langName}>{lang.name}</Text>
              <Text style={styles.nativeName}>{lang.nativeName}</Text>
            </TouchableOpacity>
          ))}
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
    paddingVertical: 30,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  headerEmoji: {
    fontSize: 50,
    marginBottom: 10,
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
    marginTop: 6,
    marginBottom: 25,
    textAlign: 'center',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 15,
  },
  languageCard: {
    width: (width - 60) / 2,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  flag: {
    fontSize: 50,
    marginBottom: 10,
  },
  langName: {
    fontSize: 18,
    fontWeight: '800',
    color: '#fff',
  },
  nativeName: {
    fontSize: 14,
    color: '#b8b8d4',
    marginTop: 4,
  },
});
