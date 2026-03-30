import { Platform } from 'react-native';

// Cross-platform speech recognition wrapper
// Web: uses the browser's SpeechRecognition API (Chrome, Edge, Safari)
// Native: uses expo-speech-recognition if available

let nativeModule = null;
if (Platform.OS !== 'web') {
  try {
    nativeModule = require('expo-speech-recognition');
  } catch {
    // expo-speech-recognition not installed or needs dev build
  }
}

// Check if speech recognition is available on this platform
export function isAvailable() {
  if (Platform.OS === 'web') {
    return typeof window !== 'undefined' &&
      ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window);
  }
  return nativeModule != null;
}

// Start listening and return results via callbacks
// options: { language: 'en-US', onResult, onError, onEnd }
export function startListening(options = {}) {
  const { language = 'en-US', onResult, onError, onEnd } = options;

  if (Platform.OS === 'web') {
    return startWebListening({ language, onResult, onError, onEnd });
  }
  return startNativeListening({ language, onResult, onError, onEnd });
}

// --- Web implementation ---
let webRecognition = null;

function startWebListening({ language, onResult, onError, onEnd }) {
  if (!isAvailable()) {
    onError?.('Speech recognition not supported in this browser');
    return;
  }

  // Stop any existing session
  if (webRecognition) {
    try { webRecognition.abort(); } catch {}
  }

  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  webRecognition = new SpeechRecognition();
  webRecognition.lang = language;
  webRecognition.interimResults = true;
  webRecognition.continuous = false;
  webRecognition.maxAlternatives = 1;

  webRecognition.onresult = (event) => {
    let transcript = '';
    let isFinal = false;
    for (let i = 0; i < event.results.length; i++) {
      transcript += event.results[i][0].transcript;
      if (event.results[i].isFinal) isFinal = true;
    }
    onResult?.({ transcript, isFinal });
  };

  webRecognition.onerror = (event) => {
    if (event.error === 'no-speech') {
      onEnd?.();
    } else {
      onError?.(event.error || 'Speech recognition error');
    }
  };

  webRecognition.onend = () => {
    onEnd?.();
  };

  webRecognition.start();
}

export function stopListening() {
  if (Platform.OS === 'web') {
    if (webRecognition) {
      try { webRecognition.stop(); } catch {}
      webRecognition = null;
    }
  } else if (nativeModule) {
    try { nativeModule.ExpoSpeechRecognitionModule?.abort(); } catch {}
  }
}

// --- Native implementation (expo-speech-recognition) ---
function startNativeListening({ language, onResult, onError, onEnd }) {
  if (!nativeModule) {
    onError?.('Speech recognition requires a development build on this device');
    return;
  }

  try {
    const { ExpoSpeechRecognitionModule, addSpeechRecognitionListener } = nativeModule;

    const resultListener = addSpeechRecognitionListener('result', (event) => {
      const transcript = event.results?.[0]?.transcript || '';
      const isFinal = event.isFinal;
      onResult?.({ transcript, isFinal });
    });

    const errorListener = addSpeechRecognitionListener('error', (event) => {
      onError?.(event.error || 'Recognition error');
      resultListener.remove();
      errorListener.remove();
      endListener.remove();
    });

    const endListener = addSpeechRecognitionListener('end', () => {
      onEnd?.();
      resultListener.remove();
      errorListener.remove();
      endListener.remove();
    });

    ExpoSpeechRecognitionModule.start({ lang: language, interimResults: true });
  } catch (e) {
    onError?.('Could not start speech recognition');
  }
}
