const recognitionErrors = {
  'not-allowed': 'Microphone permission was denied. Allow it in your browser or type below.',
  'service-not-allowed': 'Your browser blocked speech recognition. You can still type below.',
  'audio-capture': 'No microphone was found. Check your input device or type below.',
  'no-speech': 'No speech was detected. Try again or type below.',
  'no-match': 'Your words were unclear. Try saying them again or type below.',
  'network': 'The browser’s speech service could not connect. Try again or type below.',
  'language-not-supported': 'The browser could not recognize this language. Switch languages or type below.',
  'aborted': 'Listening stopped. Tap the microphone to try again, or type below.',
  'timeout': 'The browser did not finish recognition. Try again or type below.',
};

const startLimit = 15000;
const firstSpeechLimit = 10000;
const pauseLimit = 2500;
const recordingLimit = 35000;
const finishLimit = 2500;

const localizedErrors = {
  hi: {
    'not-allowed': 'माइक की अनुमति नहीं मिली। ब्राउज़र में अनुमति दें या लिखें।',
    'service-not-allowed': 'ब्राउज़र ने बोली की पहचान रोक दी। अपना जवाब लिखें।',
    'audio-capture': 'माइक नहीं मिला। अपना माइक जाँचें या लिखें।',
    'no-speech': 'आवाज़ नहीं मिली। फिर बोलें या लिखें।',
    'no-match': 'शब्द साफ़ नहीं मिले। फिर बोलें या लिखें।',
    network: 'ब्राउज़र की वॉइस सेवा से संपर्क नहीं हुआ। फिर कोशिश करें या लिखें।',
    'language-not-supported': 'ब्राउज़र यह बोली नहीं पहचान सका। सेटिंग में पहचान की भाषा बदलें या लिखें।',
    aborted: 'सुनना बंद है। फिर बोलें या लिखें।',
    timeout: 'ब्राउज़र ने बोली की पहचान पूरी नहीं की। फिर कोशिश करें या लिखें।',
    fallback: 'माइक शुरू नहीं हुआ। फिर कोशिश करें या लिखें।',
  },
  hinglish: {
    'not-allowed': 'Mic ki permission nahi mili. Browser mein allow karo ya type karo.',
    'service-not-allowed': 'Browser ne speech recognition block kiya. Answer type karo.',
    'audio-capture': 'Mic nahi mila. Mic check karo ya type karo.',
    'no-speech': 'Speech nahi mili. Phir bolo ya type karo.',
    'no-match': 'Words clear nahi mile. Phir bolo ya type karo.',
    network: 'Browser ki speech service connect nahi hui. Dobara try karo ya type karo.',
    'language-not-supported': 'Browser yeh speech language nahi pehchan saka. Settings mein language badlo ya type karo.',
    aborted: 'Listening band hai. Phir bolo ya type karo.',
    timeout: 'Browser ne recognition complete nahi kiya. Dobara try karo ya type karo.',
    fallback: 'Mic start nahi hua. Dobara try karo ya type karo.',
  },
};

export function recognitionMessage(error, language = 'en') {
  const messages = localizedErrors[language];
  if (messages) return Object.hasOwn(messages, error) ? messages[error] : messages.fallback;
  return Object.hasOwn(recognitionErrors, error)
    ? recognitionErrors[error]
    : 'The microphone could not start. Try again or type below.';
}

export function createRecognition(browser, clock = globalThis) {
  const Recognition = browser.SpeechRecognition || browser.webkitSpeechRecognition;
  let active = null;

  return {
    available: Boolean(Recognition),
    start(language, { onListen, onPreview, onProcessing, onFinish }) {
      if (!Recognition || active) return;

      let attempt;
      try {
        attempt = new Recognition();
        attempt.lang = language;
        attempt.continuous = true;
        attempt.interimResults = true;
      } catch {
        onFinish({ error: 'start-failed' });
        return;
      }

      let finalText = '';
      let interimText = '';
      let lowConfidence = false;
      let error;
      let speechActive = false;
      let stopping = false;
      let silenceTimer;
      let limitTimer;
      const capture = {
        stop: () => beginProcessing(),
        cancel() {
          clearTimers();
          active = null;
          abort();
        },
      };
      active = capture;

      function clearTimers() {
        clock.clearTimeout(silenceTimer);
        clock.clearTimeout(limitTimer);
      }

      function abort() {
        try {
          attempt.abort();
        } catch {
          // The browser may already have ended this capture.
        }
      }

      function finish() {
        if (active !== capture) return;
        clearTimers();
        active = null;
        const text = [finalText, interimText].filter(Boolean).join(' ');
        if (text) {
          onFinish({ text, provisional: Boolean(interimText || lowConfidence || (error && error !== 'no-speech')) });
        } else {
          onFinish({ error: error || 'no-speech' });
        }
      }

      function beginProcessing() {
        if (active !== capture || stopping) return;
        stopping = true;
        clearTimers();
        onProcessing();
        limitTimer = clock.setTimeout(() => {
          error ||= 'timeout';
          abort();
          finish();
        }, finishLimit);

        if (!error || error === 'no-match') {
          try {
            attempt.stop();
          } catch {
            error = 'start-failed';
            abort();
            finish();
          }
        }
      }

      function waitForSpeech(delay) {
        clock.clearTimeout(silenceTimer);
        if (!stopping && !speechActive) {
          silenceTimer = clock.setTimeout(beginProcessing, delay);
        }
      }

      attempt.onstart = () => {
        if (active !== capture || stopping) return;
        clock.clearTimeout(limitTimer);
        limitTimer = clock.setTimeout(beginProcessing, recordingLimit);
        waitForSpeech(firstSpeechLimit);
        onListen();
      };
      attempt.onspeechstart = () => {
        if (active !== capture || stopping) return;
        speechActive = true;
        clock.clearTimeout(silenceTimer);
      };
      attempt.onspeechend = () => {
        if (active !== capture) return;
        speechActive = false;
        waitForSpeech(pauseLimit);
      };
      attempt.onresult = (event) => {
        if (active !== capture) return;

        const results = Array.from(event.results);
        const joinResults = (isFinal) => results.filter((result) => result.isFinal === isFinal)
          .map((result) => result[0].transcript.trim()).filter(Boolean).join(' ');
        finalText = joinResults(true);
        interimText = joinResults(false);
        lowConfidence = results.some((result) => result.isFinal
          && result[0].confidence > 0 && result[0].confidence < 0.5);
        if (error === 'no-match') error = undefined;
        onPreview({ finalText, interimText });
        waitForSpeech(pauseLimit);
      };
      attempt.onnomatch = () => {
        if (active !== capture || stopping) return;
        error = 'no-match';
        waitForSpeech(pauseLimit);
      };
      attempt.onerror = (event) => {
        if (active !== capture) return;
        error = event.error;
        beginProcessing();
      };
      attempt.onend = finish;

      limitTimer = clock.setTimeout(() => {
        error = 'timeout';
        beginProcessing();
        abort();
        finish();
      }, startLimit);
      try {
        attempt.start();
      } catch (cause) {
        error = cause.name === 'NotAllowedError' ? 'not-allowed' : 'start-failed';
        finish();
      }
    },
    stop() {
      active?.stop();
    },
    cancel() {
      active?.cancel();
    },
  };
}

export function createSpeaker(browser, clock = globalThis) {
  const synthesis = browser.speechSynthesis;
  const available = Boolean(synthesis && browser.SpeechSynthesisUtterance);
  const canPause = available && typeof synthesis.pause === 'function' && typeof synthesis.resume === 'function';
  let current = null;
  let playbackTimer;
  let watchdog;
  let paused = false;
  const playbackFailure = 'Speech playback failed. You can read the tutor’s reply in the conversation.';

  function selectVoice(locale) {
    const voices = synthesis.getVoices();
    const language = locale.split('-')[0].toLowerCase();
    return voices.find((voice) => voice.lang.toLowerCase() === locale.toLowerCase())
      || voices.find((voice) => voice.lang.toLowerCase().split('-')[0] === language);
  }

  function availability(locale) {
    if (!available) return 'unavailable';
    if (locale === 'hi-IN' && !selectVoice(locale)) return 'missing-hindi';
    return 'ready';
  }

  function stop() {
    if (!current) return;
    current = null;
    clock.clearTimeout(playbackTimer);
    watchdog = undefined;
    synthesis.cancel();
    if (paused) {
      paused = false;
      synthesis.resume();
    }
  }

  function watch(callback, delay) {
    clock.clearTimeout(playbackTimer);
    watchdog = { callback, delay };
    if (!paused) playbackTimer = clock.setTimeout(callback, delay);
  }

  return {
    availability,
    stop,
    canPause,
    get paused() { return paused; },
    togglePause() {
      if (!canPause || !current) return;
      paused = !paused;
      if (paused) {
        clock.clearTimeout(playbackTimer);
        synthesis.pause();
      } else {
        synthesis.resume();
        if (watchdog) watch(watchdog.callback, watchdog.delay);
      }
    },
    onVoicesChange(callback) {
      synthesis?.addEventListener('voiceschanged', callback);
    },
    speak(text, locale, { onStart, onFinish, rate = 0.92 }) {
      stop();
      if (availability(locale) !== 'ready') return false;

      let utterance;
      try {
        utterance = new browser.SpeechSynthesisUtterance(text);
      } catch {
        onFinish(playbackFailure);
        return false;
      }
      const voice = selectVoice(locale);
      if (voice) utterance.voice = voice;
      utterance.lang = voice?.lang || locale;
      utterance.rate = Number.isFinite(rate) ? Math.max(0.75, Math.min(1.2, rate)) : 0.92;
      current = utterance;

      function finish(error) {
        if (current !== utterance) return;
        current = null;
        clock.clearTimeout(playbackTimer);
        watchdog = undefined;
        if (paused) {
          paused = false;
          synthesis.resume();
        }
        onFinish(error);
      }

      function timeout() {
        if (current !== utterance) return;
        stop();
        onFinish(playbackFailure);
      }

      utterance.onstart = () => {
        if (current !== utterance) return;
        watch(timeout, Math.max(20000, text.length * 160 / utterance.rate + 5000));
        onStart();
      };
      utterance.onend = () => finish();
      utterance.onerror = () => finish(playbackFailure);
      watch(timeout, 8000);

      try {
        synthesis.speak(utterance);
      } catch {
        finish(playbackFailure);
      }
      return true;
    },
  };
}
