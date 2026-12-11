/**
 * GramKalyan (ಗ್ರಾಮ ಕಲ್ಯಾಣ) — Voice.js (TASK-2.3 & TASK-2.4)
 * Provides Web Speech Synthesis TTS narration (window.speechSynthesis)
 * at 0.85x rate for elderly comprehension in kn-IN and en-IN.
 * Seamlessly falls back to compressed Opus audio in /assets/audio/
 * if SpeechSynthesis is unavailable or errors.
 */

'use strict';

class GramKalyanVoice {
  constructor() {
    this.isSpeaking  = false;
    this.utterance   = null;
    this.audioPlayer = null;
    this.supported   = 'speechSynthesis' in window;
  }

  /**
   * Speak plain text via SpeechSynthesis.
   * @param {string} text
   * @param {string} lang — 'kn' or 'en'
   * @param {Function} [onStart]
   * @param {Function} [onEnd]
   */
  speak(text, lang, onStart, onEnd) {
    this.cancel();

    if (!this.supported) {
      if (onEnd) onEnd();
      return;
    }

    const langCode = (lang === 'kn') ? 'kn-IN' : 'en-IN';
    this.utterance  = new SpeechSynthesisUtterance(text);
    this.utterance.lang  = langCode;
    this.utterance.rate  = 0.85; // Mandated for elderly comprehension
    this.utterance.pitch = 1.0;

    this.utterance.onstart = () => {
      this.isSpeaking = true;
      if (onStart) onStart();
    };
    this.utterance.onend = () => {
      this.isSpeaking = false;
      if (onEnd) onEnd();
    };
    this.utterance.onerror = (e) => {
      console.warn('[GramKalyanVoice] Speech error:', e);
      this.isSpeaking = false;
      if (onEnd) onEnd();
    };

    window.speechSynthesis.speak(this.utterance);
  }

  /**
   * Play scheme summary audio with fallback to Opus file.
   * If speech synthesis is available, uses it. If not or if synthesis fails,
   * falls back to /assets/audio/${slug}-${lang}.opus.
   */
  playSchemeAudio(slug, lang, fallbackText, onStart, onEnd) {
    this.cancel();

    // Prefer SpeechSynthesis if available
    if (this.supported && fallbackText) {
      this.speak(fallbackText, lang, onStart, (err) => {
        if (err) {
          this._playOpusFallback(slug, lang, onStart, onEnd);
        } else {
          if (onEnd) onEnd();
        }
      });
      return;
    }

    // Fallback to Opus file
    this._playOpusFallback(slug, lang, onStart, onEnd);
  }

  _playOpusFallback(slug, lang, onStart, onEnd) {
    const audioPath = `/assets/audio/${slug}-${lang}.opus`;
    this.audioPlayer = new Audio(audioPath);

    this.audioPlayer.onplay = () => {
      this.isSpeaking = true;
      if (onStart) onStart();
    };
    this.audioPlayer.onended = () => {
      this.isSpeaking = false;
      if (onEnd) onEnd();
    };
    this.audioPlayer.onerror = (e) => {
      console.warn('[GramKalyanVoice] Audio file playback failed:', audioPath, e);
      this.isSpeaking = false;
      if (onEnd) onEnd();
    };

    this.audioPlayer.play().catch(e => {
      console.warn('[GramKalyanVoice] Audio play blocked or not found:', e);
      this.isSpeaking = false;
      if (onEnd) onEnd();
    });
  }

  /** Toggle Pause / Resume */
  togglePause() {
    if (this.audioPlayer && !this.audioPlayer.paused) {
      this.audioPlayer.pause();
      this.isSpeaking = false;
      return false;
    } else if (this.audioPlayer && this.audioPlayer.paused) {
      this.audioPlayer.play();
      this.isSpeaking = true;
      return true;
    }

    if (this.supported && window.speechSynthesis) {
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
        this.isSpeaking = true;
        return true;
      } else if (this.isSpeaking) {
        window.speechSynthesis.pause();
        return false;
      }
    }
    return false;
  }

  /** Cancel all playback */
  cancel() {
    if (this.audioPlayer) {
      this.audioPlayer.pause();
      this.audioPlayer.currentTime = 0;
      this.audioPlayer = null;
    }
    if (this.supported && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    this.isSpeaking = false;
  }

  isSupported() {
    return this.supported;
  }
}

// Expose globally for scheme-detail.js and eligibility.html
window.GramKalyanVoice = GramKalyanVoice;
window.gramVoice = new GramKalyanVoice();
