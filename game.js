"use strict";

(() => {
  const startButton = document.querySelector("#start-button");
  const welcomeCard = document.querySelector("#welcome-card");
  const playArea = document.querySelector("#play-area");
  const treeScene = document.querySelector("#tree-scene");
  const longCard = document.querySelector("#long-card");
  const shortCard = document.querySelector("#short-card");
  const gameBoard = document.querySelector(".game-board");
  const musicPlayer = document.querySelector("#music-player");
  const youtubePlayer = document.querySelector("#youtube-player");
  const celebrationEffects = document.querySelector("#celebration-effects");
  const snowLayer = document.querySelector("#snow-layer");
  const santaFlight = document.querySelector("#santa-flight");
  const stepIndicator = document.querySelector(".step-indicator");
  const stepLabel = document.querySelector("#step-label");
  const tapHint = document.querySelector("#tap-hint");
  const tapMessage = document.querySelector("#tap-message");
  const soundButton = document.querySelector("#sound-button");
  const soundLabel = document.querySelector("#sound-label");
  const announcer = document.querySelector("#announcer");
  const audioStatus = document.querySelector("#audio-status");

  const messages = {
    introLong: "這是祥燈飾，祥祥的燈串。",
    introShort: "這是短燈飾，短短的燈串。",
    long: "祥燈飾，祥祥的！請點一下畫面任何地方，把祥燈飾掛上樹。",
    longComplete: "祥燈飾掛好了！",
    short: "短燈飾，短短的！請點一下畫面任何地方，把短燈飾也掛上樹。",
    shortComplete: "短燈飾掛好了！祥——短！聽聽聖誕歌吧！",
  };
  const phrases = {
    long: "祥",
    short: "短",
  };
  const youtubeEmbedUrl =
    "https://www.youtube-nocookie.com/embed/EsZ9tNunJuQ?autoplay=1&controls=1&playsinline=1&rel=0&list=PLDwe1hVop-7ctOnj-RoAolBCzurY3yUVN";
  const speechAvailable = "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;

  let phase = "ready";
  let celebrationStarted = false;
  let voiceEnabled = true;
  let lastSpeech = null;
  let voiceTimer = null;
  let santaTimer = null;
  let santaFlightTimer = null;
  let phraseIndex = 0;

  function speak(text, options = {}) {
    announcer.textContent = text;

    if (!voiceEnabled) {
      if (options.onUnavailable) {
        options.onUnavailable();
      }
      return;
    }

    lastSpeech = {
      text,
      rate: options.rate,
      pitch: options.pitch,
    };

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

    if (options.interrupt !== false) {
      window.speechSynthesis.cancel();
    }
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

  function beginLongStep() {
    if (phase === "intro") {
      highlightLights("long");
    }
  }

  function introduceShortLights() {
    if (phase !== "intro" && phase !== "ready") {
      return;
    }

    longCard.classList.remove("is-active");
    shortCard.classList.add("is-active");
    speak(messages.introShort, {
      onend: beginLongStep,
      onError: beginLongStep,
      onUnavailable: beginLongStep,
    });
  }

  function introduceLights() {
    shortCard.classList.remove("is-active");
    longCard.classList.add("is-active");
    speak(messages.introLong, {
      onend: introduceShortLights,
      onError: introduceShortLights,
      onUnavailable: introduceShortLights,
    });
  }

  function showConfetti() {
    playArea.classList.remove("is-celebrating");
    void playArea.offsetWidth;
    playArea.classList.add("is-celebrating");
    window.setTimeout(() => playArea.classList.remove("is-celebrating"), 1300);
  }

  function startSnowfall() {
    snowLayer.replaceChildren();

    for (let index = 0; index < 28; index += 1) {
      const snowflake = document.createElement("span");
      snowflake.className = "snowflake";
      snowflake.style.left = `${Math.random() * 100}%`;
      snowflake.style.setProperty("--flake-size", `${2 + Math.random() * 3}px`);
      snowflake.style.setProperty("--flake-drift", `${Math.random() * 90 - 45}px`);
      snowflake.style.setProperty("--flake-duration", `${7 + Math.random() * 8}s`);
      snowflake.style.setProperty("--flake-delay", `${-Math.random() * 15}s`);
      snowLayer.append(snowflake);
    }

    celebrationEffects.hidden = false;
    celebrationEffects.classList.add("is-active");
  }

  function scheduleSantaFlyover() {
    if (phase !== "complete") {
      return;
    }

    santaTimer = window.setTimeout(() => {
      if (phase !== "complete") {
        return;
      }

      const duration = 7 + Math.random() * 5;
      santaFlight.style.setProperty("--santa-top", `${10 + Math.random() * 52}%`);
      santaFlight.style.setProperty("--santa-duration", `${duration}s`);
      santaFlight.hidden = false;
      santaFlight.classList.remove("is-flying-left");
      void santaFlight.offsetWidth;
      santaFlight.classList.add("is-flying-left");

      santaFlightTimer = window.setTimeout(() => {
        santaFlight.classList.remove("is-flying-left");
        santaFlight.hidden = true;
        scheduleSantaFlyover();
      }, duration * 1000);
    }, 9000 + Math.random() * 16000);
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

  function stopCelebration() {
    window.clearInterval(voiceTimer);
    window.clearTimeout(santaTimer);
    window.clearTimeout(santaFlightTimer);
    voiceTimer = null;
    santaTimer = null;
    santaFlightTimer = null;
    celebrationEffects.classList.remove("is-active");
    celebrationEffects.hidden = true;
    snowLayer.replaceChildren();
    santaFlight.classList.remove("is-flying-left");
    santaFlight.hidden = true;
    window.speechSynthesis?.cancel();
  }

  function startCelebration() {
    if (celebrationStarted || phase !== "complete") {
      return;
    }
    celebrationStarted = true;
    stopCelebration();
    phraseIndex = 0;
    soundButton.hidden = false;
    treeScene.classList.add("is-finished", "is-shining");
    gameBoard.classList.add("is-playing-song");
    musicPlayer.hidden = false;
    youtubePlayer.src = youtubeEmbedUrl;
    startSnowfall();
    scheduleSantaFlyover();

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
            stepLabel.textContent = `${kind === "long" ? "祥——" : "短——"}${nextKind}！`;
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
    welcomeCard.classList.add("is-hiding");
    welcomeCard.setAttribute("aria-hidden", "true");
    updateStep("先認識兩款燈飾");
    introduceLights();

    window.setTimeout(() => {
      welcomeCard.hidden = true;
    }, 240);

    window.setTimeout(() => {
      if (phase === "intro") {
        highlightLights("long");
      }
    }, 15000);
  }

  function advance() {
    if (phase === "long" || phase === "short") {
      decorate(phase);
    } else if (phase === "complete") {
      stopCelebration();
      phase = "ready";
      celebrationStarted = false;
      gameBoard.classList.remove("is-playing-song");
      musicPlayer.hidden = true;
      soundButton.hidden = true;
      youtubePlayer.src = "about:blank";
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

    voiceEnabled = !voiceEnabled;
    soundButton.setAttribute("aria-pressed", String(voiceEnabled));
    soundButton.setAttribute("aria-label", voiceEnabled ? "關閉語音朗讀" : "開啟語音朗讀");
    soundButton.classList.toggle("is-muted", !voiceEnabled);
    soundLabel.textContent = voiceEnabled ? "語音開啟" : "語音關閉";

    if (!voiceEnabled) {
      window.speechSynthesis?.cancel();
    } else if (lastSpeech) {
      speak(lastSpeech.text, {
        rate: lastSpeech.rate,
        pitch: lastSpeech.pitch,
        interrupt: false,
      });
    }
  });

  playArea.addEventListener("keydown", (event) => {
    if ((event.key === "Enter" || event.key === " ") && phase !== "ready" && phase !== "intro") {
      event.preventDefault();
      advance();
    }
  });
})();
