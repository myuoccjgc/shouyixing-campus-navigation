/*
 * 首义行 · 语音＋震动提醒
 * 不依赖网络：优先调用安卓原生系统语音，浏览器使用 Web Speech API；
 * 语音不可用时仍保留震动，设置只保存在本机。
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.CampusVoice = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const STORAGE_KEY = 'shouyixing.guideMuted';
  const DEFAULT_OPTIONS = Object.freeze({ approachMeters: 15, rate: 1.02 });
  // 不同事件用不同节奏，声音听不清时也能分辨提醒的种类。
  const PATTERNS = Object.freeze({
    turn: [70],
    near: [45, 70, 45],
    rerouting: [90, 60, 90],
    rerouted: [80],
    arrived: [140, 70, 140, 70, 220]
  });

  function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
  }

  function cleanSpoken(value) {
    return String(value == null ? '' : value)
      .replace(/[·•]/g, '，')
      .replace(/\s+/g, ' ')
      .replace(/\s+([，、；：。！？])/g, '$1')
      .replace(/([，、；：。！？])\s+/g, '$1')
      .trim()
      .replace(/[。；，、！？.!?;]+$/, '');
  }

  function spokenDistance(metres) {
    const value = Number(metres);
    if (!Number.isFinite(value) || value < 3) return '就在前方';
    const rounded = Math.max(5, Math.round(value / 5) * 5);
    return `约${rounded}米`;
  }

  function cue(kind, text) {
    return { kind, text };
  }

  function startCue(destination, firstStep) {
    const title = cleanSpoken(destination) || '目的地';
    let text = `实时跟随已开启，前往${title}。`;
    if (firstStep && !['depart', 'finish'].includes(firstStep.type) && cleanSpoken(firstStep.title)) {
      text += `先${cleanSpoken(firstStep.title)}。`;
    } else {
      text += '请沿路线前行。';
    }
    return cue('start', text);
  }

  function resumeCue(step) {
    if (step && step.type !== 'finish' && cleanSpoken(step.title)) {
      return cue('resume', `继续实时跟随，${cleanSpoken(step.title)}。`);
    }
    return cue('resume', '继续实时跟随，请留意屏幕指引。');
  }

  function stepCue(step) {
    if (!step || step.type === 'finish' || !cleanSpoken(step.title)) return null;
    return cue('turn', `现在，${cleanSpoken(step.title)}。`);
  }

  function approachCue(nextStep, metres) {
    if (!nextStep || ['depart', 'finish'].includes(nextStep.type) || !cleanSpoken(nextStep.title)) return null;
    const distance = spokenDistance(metres);
    const lead = distance === '就在前方' ? distance : `前方${distance}`;
    return cue('turn', `${lead}，${cleanSpoken(nextStep.title)}。`);
  }

  function nearCue(destination) {
    return cue('near', `快到了，${cleanSpoken(destination) || '目的地'}就在附近。`);
  }

  function reroutingCue() {
    return cue('rerouting', '已偏离路线，正在重新规划。');
  }

  function reroutedCue(firstStep) {
    let text = '已偏离原路线，已为你重新规划。';
    if (firstStep && !['depart', 'finish'].includes(firstStep.type) && cleanSpoken(firstStep.title)) {
      text += `先${cleanSpoken(firstStep.title)}。`;
    } else {
      text += '请继续跟随。';
    }
    return cue('rerouted', text);
  }

  function arrivedCue(destination) {
    return cue('arrived', `已到达${cleanSpoken(destination) || '目的地'}附近，本次导航结束。`);
  }

  /*
   * 提醒规划器：只处理“什么时候该提醒”，不直接发声或震动。
   * 同一路口只提醒一次；定位精度不足时不触发提醒。
   */
  function createReminderDirector(route, options = {}) {
    const settings = Object.assign({}, DEFAULT_OPTIONS, options || {});
    let activeRoute = route;
    let steps = activeRoute && Array.isArray(activeRoute.steps) ? activeRoute.steps : [];
    let lastIndex = 0;
    let approachBoundary = null;
    let approachNextIndex = null;
    let nearSent = false;
    let arrivedSent = false;

    function reset(nextRoute, resetOptions = {}) {
      activeRoute = nextRoute;
      steps = activeRoute && Array.isArray(activeRoute.steps) ? activeRoute.steps : [];
      const requestedIndex = Number.isFinite(Number(resetOptions.index)) ? Math.round(Number(resetOptions.index)) : 0;
      lastIndex = clamp(requestedIndex, 0, Math.max(0, steps.length - 2));
      approachBoundary = null;
      approachNextIndex = null;
      nearSent = Boolean(resetOptions.nearSent);
      arrivedSent = Boolean(resetOptions.arrivedSent);
      if (resetOptions.preAnnounceNext && steps.length > 1) {
        const endM = Number(steps[lastIndex] && steps[lastIndex].endM);
        if (Number.isFinite(endM)) {
          approachBoundary = endM;
          approachNextIndex = lastIndex + 1;
        }
      }
    }

    function evaluate(result, context = {}) {
      const cues = [];
      if (!result || result.accepted === false || !steps.length) return cues;
      if (result.arrived) {
        if (!arrivedSent) {
          arrivedSent = true;
          cues.push(arrivedCue(context.destination));
        }
        return cues;
      }
      if (result.weak || result.quality === 'weak') return cues;
      const maxAuto = Math.max(0, steps.length - 2);
      const hinted = context.stepIndex != null ? Number(context.stepIndex) : Number(result.stepIndex);
      const index = clamp(Number.isFinite(hinted) ? Math.round(hinted) : 0, 0, maxAuto);
      if (index > lastIndex) {
        const alreadyAnnounced = approachNextIndex === index;
        lastIndex = index;
        if (!alreadyAnnounced) {
          const changed = stepCue(steps[index]);
          if (changed) cues.push(changed);
        }
        approachNextIndex = null;
      }
      if (result.near && !nearSent) {
        nearSent = true;
        cues.push(nearCue(context.destination));
      }
      const current = steps[lastIndex];
      const next = steps[lastIndex + 1];
      const endM = Number(current && current.endM);
      const nominalM = Number(result.nominalM);
      if (next && !['depart', 'finish'].includes(next.type) && Number.isFinite(endM) && Number.isFinite(nominalM)
        && approachBoundary !== endM) {
        const metres = endM - nominalM;
        if (metres >= 0 && metres <= settings.approachMeters) {
          const advanced = approachCue(next, metres);
          if (advanced) {
            approachBoundary = endM;
            approachNextIndex = lastIndex + 1;
            cues.push(advanced);
          }
        }
      }
      return cues;
    }

    function snapshot() {
      return { lastIndex, approachBoundary, approachNextIndex, nearSent, arrivedSent };
    }

    reset(route, { index: options.index || 0, preAnnounceNext: Boolean(options.preAnnounceNext) });
    return { reset, evaluate, snapshot };
  }

  function detectNative(root) {
    try {
      const cap = root && root.Capacitor;
      if (!cap) return null;
      if (cap.Plugins && cap.Plugins.VoiceGuide && typeof cap.Plugins.VoiceGuide.speak === 'function') return cap.Plugins.VoiceGuide;
      if (typeof cap.registerPlugin === 'function' && (!cap.isNativePlatform || cap.isNativePlatform())) {
        return cap.registerPlugin('VoiceGuide');
      }
    } catch (caught) { /* 原生能力不可用时自动使用浏览器能力 */ }
    return null;
  }

  function chooseZhVoice(voices) {
    if (!Array.isArray(voices) || !voices.length) return null;
    let best = null;
    let bestScore = -1;
    voices.forEach((voice) => {
      if (!voice) return;
      const lang = String(voice.lang || '').toLowerCase().replace('_', '-');
      let score = -1;
      if (lang === 'zh-cn' || lang === 'zh-hans-cn') score = 5;
      else if (lang.startsWith('zh-hans') || lang.startsWith('zh-cn')) score = 4;
      else if (lang.startsWith('zh')) score = 2;
      if (score < 0) return;
      if (voice.localService) score += 2;
      if (voice.default) score += 1;
      if (score > bestScore) { best = voice; bestScore = score; }
    });
    return best;
  }

  /*
   * 提醒输出控制器：统一管理静音设置、语音和震动能力，方便独立测试。
   * env 可注入 speechSynthesis / SpeechSynthesisUtterance / vibrate / storage / native。
   */
  function createReminderController(env = {}) {
    const globalRoot = typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : {});
    const injected = (key) => env && Object.prototype.hasOwnProperty.call(env, key);
    const speech = injected('speechSynthesis') ? env.speechSynthesis : globalRoot.speechSynthesis;
    const Utterance = injected('SpeechSynthesisUtterance') ? env.SpeechSynthesisUtterance : globalRoot.SpeechSynthesisUtterance;
    const vibrate = injected('vibrate') ? env.vibrate : (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function'
      ? navigator.vibrate.bind(navigator)
      : null);
    const storage = injected('storage') ? env.storage : (() => { try { return globalRoot.localStorage; } catch (caught) { return null; } })();
    const native = injected('native') ? env.native : detectNative(globalRoot);
    let nativeUsable = Boolean(native && typeof native.speak === 'function');
    const notifyChange = typeof env.onChange === 'function' ? env.onChange : () => {};
    const rate = Number.isFinite(Number(env.rate)) ? clamp(Number(env.rate), 0.6, 1.5) : DEFAULT_OPTIONS.rate;
    let muted = false;
    try { muted = Boolean(storage && storage.getItem(STORAGE_KEY) === '1'); } catch (caught) { muted = false; }
    let serial = 0;
    let lastCue = null;

    function hasWebSpeech() {
      return Boolean(speech && typeof speech.speak === 'function' && typeof Utterance === 'function');
    }

    function capabilities() {
      return {
        voice: Boolean(nativeUsable || hasWebSpeech()),
        native: nativeUsable,
        webSpeech: hasWebSpeech(),
        vibration: typeof vibrate === 'function'
      };
    }

    function notifyCapabilities() {
      try { notifyChange(); } catch (caught) { /* 界面刷新失败不影响已经开始的提醒 */ }
    }

    function describe() {
      const caps = capabilities();
      if (muted) {
        return { muted: true, available: caps.voice || caps.vibration, label: '提醒已静音', note: '点击恢复语音与震动提醒', icon: 'mute', disabled: false };
      }
      if (!caps.voice && !caps.vibration) {
        return { muted: false, available: false, label: '此设备不支持提醒', note: '请留意屏幕文字与方向指引', icon: 'mute', disabled: true };
      }
      if (caps.voice && caps.vibration) {
        return { muted: false, available: true, label: '语音＋震动', note: '转弯、重算与到达时提醒', icon: 'voice', disabled: false };
      }
      if (caps.voice) {
        return { muted: false, available: true, label: '语音提醒', note: '转弯、重算与到达时播报', icon: 'voice', disabled: false };
      }
      return { muted: false, available: true, label: '震动提醒', note: '此设备不支持语音，已改用震动', icon: 'voice', disabled: false };
    }

    function cancelAll() {
      serial += 1;
      if (native && nativeUsable && typeof native.stop === 'function') {
        try {
          const result = native.stop();
          if (result && typeof result.catch === 'function') result.catch(() => {});
        } catch (caught) { /* 原生语音已停止或不可用 */ }
      }
      if (speech && typeof speech.cancel === 'function') {
        try { speech.cancel(); } catch (caught) { /* 浏览器语音已停止 */ }
      }
      if (typeof vibrate === 'function') {
        try { vibrate(0); } catch (caught) { /* 无法停止时忽略 */ }
      }
    }

    function setMuted(value, options = {}) {
      muted = Boolean(value);
      if (muted) cancelAll();
      if (options.persist !== false) {
        try { if (storage) storage.setItem(STORAGE_KEY, muted ? '1' : '0'); } catch (caught) { /* 隐私模式下仅本次生效 */ }
      }
      return muted;
    }

    function toggleMuted() {
      return setMuted(!muted);
    }

    function speakWeb(text, token) {
      if (!hasWebSpeech()) return false;
      try {
        if (typeof speech.cancel === 'function') speech.cancel();
        const utterance = new Utterance(text);
        utterance.lang = 'zh-CN';
        utterance.rate = rate;
        utterance.pitch = 1;
        const voice = typeof speech.getVoices === 'function' ? chooseZhVoice(speech.getVoices()) : null;
        if (voice) utterance.voice = voice;
        speech.speak(utterance);
        return true;
      } catch (caught) {
        return false;
      }
    }

    function speakText(text, token) {
      if (nativeUsable && native && typeof native.speak === 'function') {
        try {
          const result = native.speak({ text, lang: 'zh-CN', rate });
          if (result && typeof result.then === 'function') {
            result.catch(() => {
              nativeUsable = false;
              notifyCapabilities();
              if (!muted && token === serial) speakWeb(text, token);
            });
          }
          return true;
        } catch (caught) {
          nativeUsable = false;
          notifyCapabilities();
        }
      }
      return speakWeb(text, token);
    }

    function announce(input) {
      const item = typeof input === 'string' ? { kind: 'info', text: input } : (input || {});
      const text = cleanSpoken(item.text);
      if (!text) return { kind: item.kind || 'info', spoken: false, vibrated: false, muted };
      if (muted) return { kind: item.kind || 'info', text, spoken: false, vibrated: false, muted: true };
      const token = ++serial;
      const spoken = speakText(text, token);
      const pattern = item.pattern === undefined ? PATTERNS[item.kind] : item.pattern;
      let vibrated = false;
      if (Array.isArray(pattern) && pattern.length && typeof vibrate === 'function') {
        try { vibrated = vibrate(pattern.slice()) !== false; } catch (caught) { vibrated = false; }
      }
      lastCue = { kind: item.kind || 'info', text, spoken, vibrated, muted: false, at: Date.now() };
      return lastCue;
    }

    function stop() {
      cancelAll();
    }

    return {
      announce, stop, setMuted, toggleMuted, describe, capabilities,
      get muted() { return muted; },
      get lastCue() { return lastCue; }
    };
  }

  return {
    STORAGE_KEY, PATTERNS, DEFAULT_OPTIONS,
    spokenDistance, cleanSpoken, startCue, resumeCue, stepCue, approachCue, nearCue,
    reroutingCue, reroutedCue, arrivedCue,
    createReminderDirector, createReminderController, chooseZhVoice
  };
});
