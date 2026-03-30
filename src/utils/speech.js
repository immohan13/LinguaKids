import { Platform } from 'react-native';

// Web-safe speech wrapper using the Web Speech API on web
// and expo-speech on native (Android/iOS)
let ExpoSpeech = null;

if (Platform.OS !== 'web') {
  ExpoSpeech = require('expo-speech');
}

export function speak(text, options = {}) {
  if (Platform.OS === 'web') {
    // Use the browser's built-in Web Speech API
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = options.language || 'en-US';
      utterance.rate = options.rate || 0.75;
      utterance.pitch = options.pitch || 1.0;
      window.speechSynthesis.speak(utterance);
    }
  } else if (ExpoSpeech) {
    ExpoSpeech.speak(text, options);
  }
}

export function stop() {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
  } else if (ExpoSpeech) {
    ExpoSpeech.stop();
  }
}
