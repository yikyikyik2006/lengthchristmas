"use strict";

(() => {
  const startButton = document.querySelector("#start-button");
  const welcomeCard = document.querySelector("#welcome-card");
  const playArea = document.querySelector("#play-area");
  const treeScene = document.querySelector("#tree-scene");
  const longCard = document.querySelector("#long-card");
  const shortCard = document.querySelector("#short-card");
  const stepIndicator = document.querySelector(".step-indicator");
  const stepLabel = document.querySelector("#step-label");
  const tapHint = document.querySelector("#tap-hint");
  const tapMessage = document.querySelector("#tap-message");
  const soundButton = document.querySelector("#sound-button");
  const soundLabel = document.querySelector("#sound-label");
  const announcer = document.querySelector("#announcer");
  const audioStatus = document.querySelector("#audio-status");

  const messages = {
    intro:
      "聖誕樹需要兩款漂亮的燈飾。這是長燈飾，長長的燈串。這是短燈飾，短短的燈串。先來放長燈飾！",
    long: "長燈飾，長長的！請點一下畫面任何地方，把長燈飾掛上樹。",
    longComplete: "長燈飾掛好了！",
    short: "短燈飾，短短的！請點一下畫面任何地方，把短燈飾也掛上樹。",
    shortComplete: "短燈飾掛好了！長——短！聽聽聖誕歌吧！",
  };
  const phrases = {
    long: "長",
    short: "短",
  };
  const melody = [523.25, 523.25, 587.33, 659.25, 523.25, 659.25, 783.99, 698.46, 659.25, 587.33, 440, 523.25, 493.88, 392, 440, 523.25];
  const speechAvailable = "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;

  let phase = "ready";
  let celebrationStarted = false;
  let musicTimer = null;
  let voiceTimer = null;
  let audioContext = null;
  let melodyIndex = 0;
  let phraseIndex = 0;

  function speak(text, options = {}) {
    announcer.textContent = text;

    if (!speechAvailable) {
      showAudioStatus("這部裝置不支援語音朗讀，請看畫面提示繼續玩。");
      if (options.onUnavailable) {
        options.onUnavailable();
      }
      return;
    }

    const utterance = new SpeechSynthesisUtterance(text);
    const voices = window.speechSynthesis.getVoices();
    const cantoneseVoice = voices.find((voice) => /yue|zh[-_]HK/i.test(`${voice.lang} ${voice.name}`));
    const chineseVoice = voices.find((voice) => /zh[-_]/i.test(voice.lang));

    utterance.lang = cantoneseVoice ? cantoneseVoice.lang : chineseVoice ? chineseVoice.lang : "zh-HK";
    if (cantoneseVoice || chineseVoice) {
      utterance.voice = cantoneseVoice || chineseVoice;
    }
    utterance.rate = options.rate || 0.84;
    utterance.pitch = options.pitch || 1.12;
    utterance.onend = options.onend || null;
    utterance.onerror = (event) => {
      if (event.error === "canceled" || event.error === "interrupted") {
        return;
      }
      showAudioStatus("語音暫時無法播放，請檢查裝置的語音設定。");
      if (options.onError) {
        options.onError();
      }
    };

    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
  }

  function showAudioStatus(message) {
    audioStatus.textContent = message;
    audioStatus.hidden = false;
  }

  function updateStep(label, active = true) {
    stepLabel.textContent = label;
    stepIndicator.classList.toggle("is-active", active);
    stepIndicator.classList.toggle("is-complete", !active && phase === "complete");
  }

  function showHint(message) {
    tapMessage.textContent = message;
    tapHint.hidden = false;
  }

  function highlightLights(kind) {
    const isLong = kind === "long";
    const card = isLong ? longCard : shortCard;
    const otherCard = isLong ? shortCard : longCard;
    const text = isLong ? "長燈飾" : "短燈飾";

    phase = kind;
    card.classList.add("is-active");
    otherCard.classList.remove("is-active");
    updateStep(`輪到${text}`);
    showHint(isLong ? "輕輕點一下畫面，把長燈飾掛上樹！" : "再輕輕點一下畫面，把短燈飾也掛上樹！");
    speak(messages[kind]);
  }

  function showConfetti() {
    playArea.classList.remove("is-celebrating");
    void playArea.offsetWidth;
    playArea.classList.add("is-celebrating");
    window.setTimeout(() => playArea.classList.remove("is-celebrating"), 1300);
  }

  function nextLight() {
    if (phase === "long-animation") {
      treeScene.classList.add("show-long");
      treeScene.classList.remove("flash-long");
      longCard.classList.remove("is-active");
      longCard.classList.add("is-done");
      phase = "long-added";
      speak(messages.longComplete, {
        onend: () => highlightLights("short"),
        onUnavailable: () => highlightLights("short"),
      });
      window.setTimeout(() => {
        if (phase === "long-added") {
          highlightLights("short");
        }
      }, 1700);
      return;
    }

    if (phase === "short-animation") {
      treeScene.classList.add("show-short");
      treeScene.classList.remove("flash-short");
      shortCard.classList.remove("is-active");
      shortCard.classList.add("is-done");
      phase = "complete";
      celebrationStarted = false;
      stepIndicator.classList.remove("is-active");
      stepIndicator.classList.add("is-complete");
      updateStep("聖誕樹亮起來了！");
      showHint("長——短！一起聽聖誕歌！");
      showConfetti();
      speak(messages.shortComplete, {
        onend: startCelebration,
        onError: startCelebration,
        onUnavailable: startCelebration,
      });
    }
  }

  function decorate(kind) {
    if (phase !== kind) {
      return;
    }

    phase = `${kind}-animation`;
    tapHint.hidden = true;
    treeScene.classList.add(`flash-${kind}`);
    treeScene.classList.add("is-finishing-string");
    treeScene.style.setProperty("--arriving-lights", kind === "long" ? "long" : "short");

    const rows = treeScene.querySelectorAll(`.${kind}-string`);
    rows.forEach((row, index) => {
      row.animate(
        [
          { opacity: 0, transform: "translate(-50%, -50%) translateY(-17px) scale(0.88)" },
          { opacity: 1, transform: "translate(-50%, -50%) translateY(0) scale(1)" },
        ],
        {
          duration: 580 + index * 125,
          delay: index * 155,
          easing: "cubic-bezier(.2,.8,.2,1)",
          fill: "both",
        },
      );
    });

    updateStep(kind === "long" ? "長燈飾正在掛上去…" : "短燈飾正在掛上去…");
    window.setTimeout(nextLight, 1850);
  }

  function playNote(frequency) {
    if (!audioContext || audioContext.state !== "running") {
      return;
    }

    const oscillator = audioContext.createOscillator();
    const volume = audioContext.createGain();
    const now = audioContext.currentTime;

    oscillator.type = "sine";
    oscillator.frequency.value = frequency;
    volume.gain.setValueAtTime(0.0001, now);
    volume.gain.exponentialRampToValueAtTime(0.055, now + 0.035);
    volume.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);
    oscillator.connect(volume);
    volume.connect(audioContext.destination);
    oscillator.start(now);
    oscillator.stop(now + 0.38);
  }

  function prepareMusic() {
    const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextConstructor) {
      showAudioStatus("這部裝置不支援播放音樂；仍可繼續欣賞燈飾。");
      return;
    }

    try {
      audioContext = new AudioContextConstructor();
      resumeMusicContext();
    } catch (error) {
      audioContext = null;
      showAudioStatus("音樂暫時無法播放，請檢查裝置的音訊設定。");
    }
  }

  function resumeMusicContext() {
    if (!audioContext || audioContext.state !== "suspended") {
      return;
    }

    audioContext.resume().catch(() => {
      showAudioStatus("音樂暫時無法播放，請檢查裝置的音訊設定。");
    });
  }

  function stopCelebration() {
    window.clearInterval(musicTimer);
    window.clearInterval(voiceTimer);
    musicTimer = null;
    voiceTimer = null;
    window.speechSynthesis?.cancel();
  }

  function startCelebration() {
    if (celebrationStarted || phase !== "complete") {
      return;
    }
    celebrationStarted = true;
    stopCelebration();
    phraseIndex = 0;
    melodyIndex = 0;
    treeScene.classList.add("is-finished", "is-shining");
    soundLabel.textContent = "重聽語音";

    resumeMusicContext();

    musicTimer = window.setInterval(() => {
      playNote(melody[melodyIndex]);
      melodyIndex = (melodyIndex + 1) % melody.length;
    }, 390);

    const speakNextPhrase = () => {
      const kind = phraseIndex % 2 === 0 ? "long" : "short";
      const nextKind = kind === "long" ? "short" : "long";
      treeScene.classList.toggle("flash-long", kind === "long");
      treeScene.classList.toggle("flash-short", kind === "short");
      speak(phrases[kind], {
        rate: kind === "long" ? 0.64 : 0.86,
        pitch: kind === "long" ? 0.95 : 1.2,
      });
      phraseIndex += 1;

      if (phase === "complete") {
        window.setTimeout(() => {
          if (phase === "complete") {
            stepLabel.textContent = `${kind === "long" ? "長——" : "短——"}${nextKind}！`;
          }
        }, 500);
      }
    };

    speakNextPhrase();
    voiceTimer = window.setInterval(speakNextPhrase, 1260);
  }

  function startGame() {
    if (phase !== "ready") {
      return;
    }

    phase = "intro";
    prepareMusic();
    welcomeCard.classList.add("is-hiding");
    welcomeCard.setAttribute("aria-hidden", "true");
    soundButton.disabled = true;
    updateStep("先認識兩款燈飾");
    longCard.classList.add("is-active");
    shortCard.classList.add("is-active");

    window.setTimeout(() => {
      welcomeCard.hidden = true;
    }, 240);

    speak(messages.intro, {
      onend: () => highlightLights("long"),
      onUnavailable: () => highlightLights("long"),
      onError: () => {
        if (phase === "intro") {
          highlightLights("long");
        }
      },
    });

    window.setTimeout(() => {
      if (phase === "intro") {
        highlightLights("long");
      }
    }, 10000);
  }

  function advance() {
    if (phase === "long" || phase === "short") {
      decorate(phase);
    } else if (phase === "complete") {
      stopCelebration();
      phase = "ready";
      celebrationStarted = false;
      treeScene.classList.remove(
        "show-long",
        "show-short",
        "flash-long",
        "flash-short",
        "is-finished",
        "is-shining",
        "is-finishing-string",
      );
      treeScene.querySelectorAll(".string-image").forEach((row) => row.getAnimations().forEach((animation) => animation.cancel()));
      longCard.classList.remove("is-active", "is-done");
      shortCard.classList.remove("is-active", "is-done");
      welcomeCard.hidden = false;
      welcomeCard.classList.remove("is-hiding");
      welcomeCard.removeAttribute("aria-hidden");
      tapHint.hidden = true;
      soundButton.disabled = false;
      soundLabel.textContent = "聽一聽";
      updateStep("準備好了嗎？", false);
    }
  }

  startButton.addEventListener("click", (event) => {
    event.stopPropagation();
    startGame();
  });

  document.addEventListener("pointerdown", (event) => {
    if (event.target.closest("button")) {
      return;
    }
    if (event.isPrimary === false && event.pointerType === "mouse") {
      return;
    }
    advance();
  });

  soundButton.addEventListener("click", (event) => {
    event.stopPropagation();

    if (phase === "complete") {
      speak(messages.shortComplete);
    } else if (phase === "long" || phase === "long-animation" || phase === "long-added") {
      speak(messages.long);
    } else if (phase === "short" || phase === "short-animation") {
      speak(messages.short);
    } else if (phase === "ready") {
      speak(messages.intro);
    }
  });

  playArea.addEventListener("keydown", (event) => {
    if ((event.key === "Enter" || event.key === " ") && phase !== "ready" && phase !== "intro") {
      event.preventDefault();
      advance();
    }
  });
})();
