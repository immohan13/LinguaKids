import React, { createContext, useContext, useReducer, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const AppContext = createContext();

const initialState = {
  selectedLanguage: null,
  progress: {},      // { [languageId]: { [categoryId]: { learned: [], quizScores: [] } } }
  totalStars: 0,
  dailyStreak: 0,
  lastLoginDate: null,
  favorites: [],
};

function appReducer(state, action) {
  switch (action.type) {
    case 'SET_LANGUAGE':
      return { ...state, selectedLanguage: action.payload };

    case 'MARK_WORD_LEARNED': {
      const { languageId, categoryId, wordIndex } = action.payload;
      const langProgress = state.progress[languageId] || {};
      const catProgress = langProgress[categoryId] || { learned: [], quizScores: [] };
      const learned = catProgress.learned.includes(wordIndex)
        ? catProgress.learned
        : [...catProgress.learned, wordIndex];
      return {
        ...state,
        progress: {
          ...state.progress,
          [languageId]: {
            ...langProgress,
            [categoryId]: { ...catProgress, learned },
          },
        },
      };
    }

    case 'RECORD_QUIZ_SCORE': {
      const { languageId, categoryId, score } = action.payload;
      const langProgress = state.progress[languageId] || {};
      const catProgress = langProgress[categoryId] || { learned: [], quizScores: [] };
      return {
        ...state,
        progress: {
          ...state.progress,
          [languageId]: {
            ...langProgress,
            [categoryId]: {
              ...catProgress,
              quizScores: [...catProgress.quizScores, score],
            },
          },
        },
      };
    }

    case 'ADD_STARS':
      return { ...state, totalStars: state.totalStars + action.payload };

    case 'UPDATE_STREAK': {
      const today = new Date().toDateString();
      if (state.lastLoginDate === today) return state;
      const yesterday = new Date(Date.now() - 86400000).toDateString();
      const newStreak = state.lastLoginDate === yesterday ? state.dailyStreak + 1 : 1;
      return { ...state, dailyStreak: newStreak, lastLoginDate: today };
    }

    case 'TOGGLE_FAVORITE': {
      const key = action.payload;
      const favorites = state.favorites.includes(key)
        ? state.favorites.filter(f => f !== key)
        : [...state.favorites, key];
      return { ...state, favorites };
    }

    case 'LOAD_STATE':
      return { ...state, ...action.payload };

    default:
      return state;
  }
}

export function AppProvider({ children }) {
  const [state, dispatch] = useReducer(appReducer, initialState);

  // Load saved state
  useEffect(() => {
    (async () => {
      try {
        const saved = await AsyncStorage.getItem('linguakids_state');
        if (saved) {
          dispatch({ type: 'LOAD_STATE', payload: JSON.parse(saved) });
        }
      } catch (e) {
        // ignore load errors
      }
    })();
  }, []);

  // Save state on changes
  useEffect(() => {
    (async () => {
      try {
        await AsyncStorage.setItem('linguakids_state', JSON.stringify(state));
      } catch (e) {
        // ignore save errors
      }
    })();
  }, [state]);

  // Update streak on mount
  useEffect(() => {
    dispatch({ type: 'UPDATE_STREAK' });
  }, []);

  return (
    <AppContext.Provider value={{ state, dispatch }}>
      {children}
    </AppContext.Provider>
  );
}

export function useAppContext() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useAppContext must be used within AppProvider');
  }
  return context;
}

export default AppContext;
