import japaneseWords from '../data/japanese';
import chineseWords from '../data/chinese';
import koreanWords from '../data/korean';

const LANGUAGE_DATA = {
  japanese: japaneseWords,
  chinese: chineseWords,
  korean: koreanWords,
};

export function getWordsForLanguage(languageId, categoryId) {
  const langData = LANGUAGE_DATA[languageId];
  if (!langData) return [];
  return langData[categoryId] || [];
}

export function getPronunciationKey(languageId) {
  // Returns the key used for romanization in each language data
  switch (languageId) {
    case 'japanese': return 'romaji';
    case 'chinese': return 'pinyin';
    case 'korean': return 'romanized';
    default: return 'romanized';
  }
}

export function getSpeechCode(languageId) {
  const codes = {
    japanese: 'ja-JP',
    chinese: 'zh-CN',
    korean: 'ko-KR',
    spanish: 'es-ES',
    french: 'fr-FR',
    hindi: 'hi-IN',
  };
  return codes[languageId] || 'en-US';
}

// Free translation using MyMemory API
const LANG_CODES = {
  japanese: 'ja',
  chinese: 'zh-CN',
  korean: 'ko',
  spanish: 'es',
  french: 'fr',
  hindi: 'hi',
};

export async function translateText(text, fromLang, toLang) {
  const from = LANG_CODES[fromLang] || fromLang || 'en';
  const to = LANG_CODES[toLang] || toLang || 'en';

  try {
    const encodedText = encodeURIComponent(text);
    const url = `https://api.mymemory.translated.net/get?q=${encodedText}&langpair=${from}|${to}`;
    const response = await fetch(url);
    const data = await response.json();

    if (data.responseStatus === 200 && data.responseData) {
      return {
        translatedText: data.responseData.translatedText,
        success: true,
      };
    }
    return { translatedText: 'Translation not available', success: false };
  } catch {
    return { translatedText: 'Could not connect to translation service', success: false };
  }
}
