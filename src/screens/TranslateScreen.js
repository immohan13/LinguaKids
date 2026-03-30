import React, { useState, useRef, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, TextInput,
  SafeAreaView, ScrollView, Dimensions, ActivityIndicator,
  KeyboardAvoidingView, Platform, Animated,
} from 'react-native';
import { speak } from '../utils/speech';
import { isAvailable as isVoiceAvailable, startListening, stopListening } from '../utils/speechRecognition';
import { useAppContext } from '../context/AppContext';
import { translateText, getSpeechCode } from '../utils/helpers';
import { LANGUAGES } from '../data/categories';

const { width } = Dimensions.get('window');

export default function TranslateScreen() {
  const { state } = useAppContext();

  const [inputText, setInputText] = useState('');
  const [translatedText, setTranslatedText] = useState('');
  const [fromLang, setFromLang] = useState('english');
  const [toLang, setToLang] = useState(state.selectedLanguage || 'japanese');
  const [isLoading, setIsLoading] = useState(false);
  const [showFromPicker, setShowFromPicker] = useState(false);
  const [showToPicker, setShowToPicker] = useState(false);
  const [history, setHistory] = useState([]);
  const [isListening, setIsListening] = useState(false);
  const [interimText, setInterimText] = useState('');
  const micPulse = useRef(new Animated.Value(1)).current;
  const voiceAvailable = isVoiceAvailable();

  // Pulsing animation while recording
  useEffect(() => {
    if (isListening) {
      const pulse = Animated.loop(
        Animated.sequence([
          Animated.timing(micPulse, { toValue: 1.3, duration: 600, useNativeDriver: true }),
          Animated.timing(micPulse, { toValue: 1, duration: 600, useNativeDriver: true }),
        ])
      );
      pulse.start();
      return () => pulse.stop();
    } else {
      micPulse.setValue(1);
    }
  }, [isListening]);

  const handleVoiceInput = () => {
    if (isListening) {
      stopListening();
      setIsListening(false);
      setInterimText('');
      return;
    }

    const lang = allLanguages.find(l => l.id === fromLang);
    const speechCode = lang?.speechCode || getSpeechCode(fromLang);

    setIsListening(true);
    setInterimText('');

    startListening({
      language: speechCode,
      onResult: ({ transcript, isFinal }) => {
        if (isFinal) {
          setInputText(prev => (prev ? prev + ' ' : '') + transcript);
          setInterimText('');
        } else {
          setInterimText(transcript);
        }
      },
      onError: (err) => {
        setIsListening(false);
        setInterimText('');
      },
      onEnd: () => {
        setIsListening(false);
        setInterimText('');
      },
    });
  };

  const allLanguages = [
    { id: 'english', name: 'English', flag: '🇺🇸', speechCode: 'en-US' },
    ...LANGUAGES,
  ];

  const handleTranslate = async () => {
    if (!inputText.trim()) return;
    setIsLoading(true);
    const result = await translateText(inputText.trim(), fromLang, toLang);
    setTranslatedText(result.translatedText);
    setIsLoading(false);

    if (result.success) {
      setHistory(prev => [
        { from: inputText.trim(), to: result.translatedText, fromLang, toLang, timestamp: Date.now() },
        ...prev.slice(0, 19),
      ]);
    }
  };

  const swapLanguages = () => {
    setFromLang(toLang);
    setToLang(fromLang);
    setInputText(translatedText);
    setTranslatedText('');
  };

  const speakText = (text, langId) => {
    const lang = allLanguages.find(l => l.id === langId);
    const code = lang?.speechCode || getSpeechCode(langId);
    speak(text, { language: code, rate: 0.75, pitch: 1.1 });
  };

  const getLangDisplay = (langId) => {
    const lang = allLanguages.find(l => l.id === langId);
    return lang ? `${lang.flag} ${lang.name}` : langId;
  };

  const LanguagePicker = ({ visible, onSelect, onClose, selected }) => {
    if (!visible) return null;
    return (
      <View style={styles.pickerOverlay}>
        <View style={styles.pickerContent}>
          <Text style={styles.pickerTitle}>Select Language</Text>
          {allLanguages.map(lang => (
            <TouchableOpacity
              key={lang.id}
              style={[styles.pickerItem, selected === lang.id && styles.pickerItemSelected]}
              onPress={() => { onSelect(lang.id); onClose(); }}
            >
              <Text style={styles.pickerFlag}>{lang.flag}</Text>
              <Text style={styles.pickerName}>{lang.name}</Text>
              {selected === lang.id && <Text style={styles.pickerCheck}>✓</Text>}
            </TouchableOpacity>
          ))}
          <TouchableOpacity style={styles.pickerCloseBtn} onPress={onClose}>
            <Text style={styles.pickerCloseText}>Close</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Text style={styles.title}>🗣️ Translate</Text>
          <Text style={styles.subtitle}>Type or speak to translate!</Text>

          {/* Language selector row */}
          <View style={styles.langRow}>
            <TouchableOpacity
              style={styles.langSelector}
              onPress={() => setShowFromPicker(true)}
            >
              <Text style={styles.langSelectorText}>{getLangDisplay(fromLang)}</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.swapBtn} onPress={swapLanguages}>
              <Text style={styles.swapText}>⇄</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.langSelector}
              onPress={() => setShowToPicker(true)}
            >
              <Text style={styles.langSelectorText}>{getLangDisplay(toLang)}</Text>
            </TouchableOpacity>
          </View>

          {/* Input area */}
          <View style={styles.inputCard}>
            <TextInput
              style={styles.textInput}
              value={inputText}
              onChangeText={setInputText}
              placeholder="Type or tap 🎤 to speak..."
              placeholderTextColor="#888"
              multiline
              maxLength={500}
            />
            {interimText !== '' && (
              <Text style={styles.interimText}>🎤 {interimText}</Text>
            )}
            <View style={styles.inputActions}>
              {voiceAvailable && (
                <Animated.View style={{ transform: [{ scale: isListening ? micPulse : 1 }] }}>
                  <TouchableOpacity
                    style={[styles.actionBtn, isListening && styles.micActiveBtn]}
                    onPress={handleVoiceInput}
                  >
                    <Text style={styles.actionBtnText}>{isListening ? '⏹️' : '🎤'}</Text>
                  </TouchableOpacity>
                </Animated.View>
              )}
              {inputText.length > 0 && (
                <TouchableOpacity
                  style={styles.actionBtn}
                  onPress={() => speakText(inputText, fromLang)}
                >
                  <Text style={styles.actionBtnText}>🔊</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity
                style={styles.actionBtn}
                onPress={() => { setInputText(''); setTranslatedText(''); setInterimText(''); }}
              >
                <Text style={styles.actionBtnText}>✕</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Listening indicator */}
          {isListening && (
            <View style={styles.listeningBanner}>
              <Text style={styles.listeningText}>🎤 Listening... Speak now!</Text>
              <TouchableOpacity onPress={handleVoiceInput}>
                <Text style={styles.listeningStop}>Stop</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Translate button */}
          <TouchableOpacity
            style={[styles.translateBtn, (!inputText.trim() || isLoading) && styles.translateBtnDisabled]}
            onPress={handleTranslate}
            disabled={!inputText.trim() || isLoading}
          >
            {isLoading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.translateBtnText}>✨ Translate</Text>
            )}
          </TouchableOpacity>

          {/* Result area */}
          {translatedText !== '' && (
            <View style={styles.resultCard}>
              <Text style={styles.resultLabel}>Translation:</Text>
              <Text style={styles.resultText}>{translatedText}</Text>
              <View style={styles.resultActions}>
                <TouchableOpacity
                  style={styles.resultActionBtn}
                  onPress={() => speakText(translatedText, toLang)}
                >
                  <Text style={styles.resultActionText}>🔊 Listen</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.resultActionBtn}
                  onPress={() => speakText(translatedText, toLang)}
                >
                  <Text style={styles.resultActionText}>🐢 Slow</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {/* Quick phrases */}
          <View style={styles.quickSection}>
            <Text style={styles.quickTitle}>⚡ Quick Phrases</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {['Hello!', 'Thank you!', 'How are you?', 'My name is...', 'I love you!', 'Where is the bathroom?', 'Goodbye!'].map((phrase, i) => (
                <TouchableOpacity
                  key={i}
                  style={styles.quickChip}
                  onPress={() => { setInputText(phrase); }}
                >
                  <Text style={styles.quickChipText}>{phrase}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          {/* Translation History */}
          {history.length > 0 && (
            <View style={styles.historySection}>
              <Text style={styles.historyTitle}>📋 Recent Translations</Text>
              {history.slice(0, 5).map((item, i) => (
                <TouchableOpacity
                  key={i}
                  style={styles.historyItem}
                  onPress={() => {
                    setInputText(item.from);
                    setTranslatedText(item.to);
                    setFromLang(item.fromLang);
                    setToLang(item.toLang);
                  }}
                >
                  <Text style={styles.historyFrom}>{item.from}</Text>
                  <Text style={styles.historyArrow}>→</Text>
                  <Text style={styles.historyTo}>{item.to}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </ScrollView>

        {/* Language pickers */}
        <LanguagePicker
          visible={showFromPicker}
          selected={fromLang}
          onSelect={setFromLang}
          onClose={() => setShowFromPicker(false)}
        />
        <LanguagePicker
          visible={showToPicker}
          selected={toLang}
          onSelect={setToLang}
          onClose={() => setShowToPicker(false)}
        />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#1a1a2e' },
  content: { paddingVertical: 20, paddingHorizontal: 20 },
  title: { fontSize: 28, fontWeight: '900', color: '#fff', textAlign: 'center' },
  subtitle: { fontSize: 15, color: '#b8b8d4', textAlign: 'center', marginTop: 4, marginBottom: 20 },

  langRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginBottom: 15, gap: 10 },
  langSelector: {
    flex: 1, backgroundColor: 'rgba(255,255,255,0.08)', paddingVertical: 14,
    paddingHorizontal: 12, borderRadius: 14, alignItems: 'center',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)',
  },
  langSelectorText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  swapBtn: {
    backgroundColor: '#FF6B9D', width: 44, height: 44, borderRadius: 22,
    justifyContent: 'center', alignItems: 'center',
  },
  swapText: { color: '#fff', fontSize: 20, fontWeight: '800' },

  inputCard: {
    backgroundColor: '#fff', borderRadius: 18, padding: 16, minHeight: 100,
    marginBottom: 12,
  },
  textInput: { fontSize: 18, color: '#1a1a2e', minHeight: 60, textAlignVertical: 'top' },
  inputActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 8 },
  actionBtn: {
    backgroundColor: '#f0f0f0', width: 36, height: 36, borderRadius: 18,
    justifyContent: 'center', alignItems: 'center',
  },
  micActiveBtn: { backgroundColor: '#FF6B9D' },
  actionBtnText: { fontSize: 16 },
  interimText: {
    fontSize: 14, color: '#999', fontStyle: 'italic', marginTop: 4, paddingHorizontal: 2,
  },
  listeningBanner: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    backgroundColor: 'rgba(255,107,157,0.15)', paddingVertical: 10, paddingHorizontal: 16,
    borderRadius: 12, marginBottom: 12, gap: 12,
  },
  listeningText: { color: '#FF6B9D', fontWeight: '700', fontSize: 15 },
  listeningStop: { color: '#fff', fontWeight: '800', backgroundColor: '#FF6B9D', paddingHorizontal: 14, paddingVertical: 6, borderRadius: 10, overflow: 'hidden' },

  translateBtn: {
    backgroundColor: '#4ECDC4', paddingVertical: 16, borderRadius: 16,
    alignItems: 'center', marginBottom: 15,
  },
  translateBtnDisabled: { opacity: 0.5 },
  translateBtnText: { color: '#fff', fontSize: 18, fontWeight: '800' },

  resultCard: {
    backgroundColor: 'rgba(78,205,196,0.12)', borderRadius: 18, padding: 20,
    borderWidth: 1, borderColor: 'rgba(78,205,196,0.3)', marginBottom: 20,
  },
  resultLabel: { fontSize: 13, color: '#4ECDC4', fontWeight: '600', marginBottom: 6 },
  resultText: { fontSize: 24, fontWeight: '800', color: '#fff', lineHeight: 32 },
  resultActions: { flexDirection: 'row', gap: 10, marginTop: 12 },
  resultActionBtn: {
    backgroundColor: 'rgba(255,255,255,0.1)', paddingHorizontal: 16, paddingVertical: 10,
    borderRadius: 12,
  },
  resultActionText: { color: '#4ECDC4', fontWeight: '700', fontSize: 14 },

  quickSection: { marginBottom: 20 },
  quickTitle: { fontSize: 16, fontWeight: '700', color: '#FFE66D', marginBottom: 10 },
  quickChip: {
    backgroundColor: 'rgba(255,255,255,0.1)', paddingHorizontal: 16, paddingVertical: 10,
    borderRadius: 20, marginRight: 8, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)',
  },
  quickChipText: { color: '#fff', fontWeight: '600', fontSize: 14 },

  historySection: { marginBottom: 20 },
  historyTitle: { fontSize: 16, fontWeight: '700', color: '#b8b8d4', marginBottom: 10 },
  historyItem: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.05)',
    padding: 12, borderRadius: 12, marginBottom: 6, gap: 8,
  },
  historyFrom: { flex: 1, color: '#fff', fontSize: 14, fontWeight: '600' },
  historyArrow: { color: '#FF6B9D', fontWeight: '700' },
  historyTo: { flex: 1, color: '#4ECDC4', fontSize: 14, fontWeight: '600', textAlign: 'right' },

  pickerOverlay: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.8)', justifyContent: 'center', paddingHorizontal: 30,
  },
  pickerContent: { backgroundColor: '#2a2a4a', borderRadius: 20, padding: 20 },
  pickerTitle: { fontSize: 20, fontWeight: '800', color: '#fff', textAlign: 'center', marginBottom: 15 },
  pickerItem: {
    flexDirection: 'row', alignItems: 'center', paddingVertical: 14, paddingHorizontal: 16,
    borderRadius: 12, marginBottom: 4,
  },
  pickerItemSelected: { backgroundColor: 'rgba(255,107,157,0.2)' },
  pickerFlag: { fontSize: 24, marginRight: 12 },
  pickerName: { flex: 1, color: '#fff', fontSize: 16, fontWeight: '600' },
  pickerCheck: { color: '#4ECDC4', fontSize: 18, fontWeight: '800' },
  pickerCloseBtn: {
    marginTop: 10, paddingVertical: 14, backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 12, alignItems: 'center',
  },
  pickerCloseText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
