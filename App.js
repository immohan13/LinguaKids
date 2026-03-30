import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { AppProvider } from './src/context/AppContext';

import HomeScreen from './src/screens/HomeScreen';
import LanguageSelectScreen from './src/screens/LanguageSelectScreen';
import CategoriesScreen from './src/screens/CategoriesScreen';
import FlashcardScreen from './src/screens/FlashcardScreen';
import QuizScreen from './src/screens/QuizScreen';
import CoachingScreen from './src/screens/CoachingScreen';
import TranslateScreen from './src/screens/TranslateScreen';
import ProgressScreen from './src/screens/ProgressScreen';

const Stack = createNativeStackNavigator();

const screenOptions = {
  headerStyle: { backgroundColor: '#1a1a2e' },
  headerTintColor: '#fff',
  headerTitleStyle: { fontWeight: '800' },
  headerShadowVisible: false,
  contentStyle: { backgroundColor: '#1a1a2e' },
};

export default function App() {
  return (
    <AppProvider>
      <NavigationContainer>
        <Stack.Navigator screenOptions={screenOptions}>
          <Stack.Screen
            name="Home"
            component={HomeScreen}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="LanguageSelect"
            component={LanguageSelectScreen}
            options={{ title: '🌍 Pick Language' }}
          />
          <Stack.Screen
            name="Categories"
            component={CategoriesScreen}
            options={{ title: '📂 Topics' }}
          />
          <Stack.Screen
            name="Flashcard"
            component={FlashcardScreen}
            options={{ title: '📚 Learn' }}
          />
          <Stack.Screen
            name="Quiz"
            component={QuizScreen}
            options={{ title: '🎯 Quiz' }}
          />
          <Stack.Screen
            name="Coaching"
            component={CoachingScreen}
            options={{ title: '🎓 Coach' }}
          />
          <Stack.Screen
            name="Translate"
            component={TranslateScreen}
            options={{ title: '🗣️ Translate' }}
          />
          <Stack.Screen
            name="Progress"
            component={ProgressScreen}
            options={{ title: '⭐ Progress' }}
          />
        </Stack.Navigator>
      </NavigationContainer>
    </AppProvider>
  );
}
