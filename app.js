(function () {
  const storageKey = "totel-quiz-state-v1";
  const markedKey = "totel-quiz-marked-v1";
  const rewardKey = "totel-quiz-rewards-v1";
  const letters = ["A", "B", "C", "D"];
  const answersPerTicket = 5;
  const answersPerStage = 20;
  const pityLimit = 5;
  const dustPerTicket = 10;
  const cardsPerChapter = 6;
  const imageAssets = [
    { id: "virgo", name: "处女座", image: "pic/处女座.png", rarity: "传说" },
    { id: "pegasus", name: "天马圣斗士", image: "pic/天马圣斗士.png", rarity: "勇气" },
    { id: "maomao", name: "杭州小毛毛", image: "pic/杭州小毛毛.png", rarity: "灵感" },
    { id: "dragon", name: "紫龙毛毛", image: "pic/紫龙毛毛.png", rarity: "坚韧" },
    { id: "gold", name: "黄金圣斗士", image: "pic/黄金圣斗士.png", rarity: "传说" },
    { id: "shanghai", name: "上海", image: "pic/上海.jpg", rarity: "旅程" },
    { id: "armor", name: "修复圣衣", image: "pic/修复圣衣.png", rarity: "锻造" },
    { id: "sagittarius", name: "射手座", image: "pic/射手座.png", rarity: "星矢" },
    { id: "napoleon", name: "拿破仑", image: "pic/拿破仑.png", rarity: "史诗" },
    { id: "mona", name: "蒙娜丽莎", image: "pic/蒙娜丽莎.png", rarity: "名画" },
  ];

  const els = {
    progressText: document.getElementById("progressText"),
    questionNumber: document.getElementById("questionNumber"),
    statePill: document.getElementById("statePill"),
    questionText: document.getElementById("questionText"),
    options: document.getElementById("options"),
    feedback: document.getElementById("feedback"),
    quizPanel: document.getElementById("quizPanel"),
    prevBtn: document.getElementById("prevBtn"),
    nextBtn: document.getElementById("nextBtn"),
    answerSheetBtn: document.getElementById("answerSheetBtn"),
    reviewBtn: document.getElementById("reviewBtn"),
    codexBtn: document.getElementById("codexBtn"),
    drawBtn: document.getElementById("drawBtn"),
    stageText: document.getElementById("stageText"),
    correctRewardText: document.getElementById("correctRewardText"),
    ticketText: document.getElementById("ticketText"),
    pityText: document.getElementById("pityText"),
    rewardPopup: document.getElementById("rewardPopup"),
    rewardPopupTitle: document.getElementById("rewardPopupTitle"),
    rewardPopupText: document.getElementById("rewardPopupText"),
    sheetOverlay: document.getElementById("sheetOverlay"),
    closeSheetBtn: document.getElementById("closeSheetBtn"),
    answerGrid: document.getElementById("answerGrid"),
    sheetSummary: document.getElementById("sheetSummary"),
    codexOverlay: document.getElementById("codexOverlay"),
    closeCodexBtn: document.getElementById("closeCodexBtn"),
    ownedGalleryBtn: document.getElementById("ownedGalleryBtn"),
    ownedGalleryPanel: document.getElementById("ownedGalleryPanel"),
    ownedGalleryGrid: document.getElementById("ownedGalleryGrid"),
    ownedGallerySummary: document.getElementById("ownedGallerySummary"),
    chapterMapPanel: document.getElementById("chapterMapPanel"),
    chapterMapTitle: document.getElementById("chapterMapTitle"),
    chapterMapText: document.getElementById("chapterMapText"),
    chapterMap: document.getElementById("chapterMap"),
    promoteBtn: document.getElementById("promoteBtn"),
    rulesBtn: document.getElementById("rulesBtn"),
    rulesPanel: document.getElementById("rulesPanel"),
    codexGrid: document.getElementById("codexGrid"),
    codexSummary: document.getElementById("codexSummary"),
    drawResult: document.getElementById("drawResult"),
    cardViewer: document.getElementById("cardViewer"),
    cardViewerStage: document.getElementById("cardViewerStage"),
    cardViewerTitle: document.getElementById("cardViewerTitle"),
    cardViewerImage: document.getElementById("cardViewerImage"),
    cardViewerPieces: document.getElementById("cardViewerPieces"),
    closeCardViewerBtn: document.getElementById("closeCardViewerBtn"),
    rewardLog: document.getElementById("rewardLog"),
    reviewOverlay: document.getElementById("reviewOverlay"),
    closeReviewBtn: document.getElementById("closeReviewBtn"),
    reviewSearch: document.getElementById("reviewSearch"),
    showMarkedBtn: document.getElementById("showMarkedBtn"),
    reviewList: document.getElementById("reviewList"),
    reviewSummary: document.getElementById("reviewSummary"),
  };

  let questions = shuffle(window.QUESTION_BANK || []);
  let currentIndex = 0;
  let records = {};
  let markedWords = new Set();
  let rewards = createEmptyRewards();
  let cards = buildChapterCards(1);
  let pendingRewardMessage = "";
  let showMarkedOnly = false;
  let drawing = false;
  let rewardPopupTimer = 0;
  let audioContext = null;

  init();

  function init() {
    restoreState();
    bindEvents();
    renderQuestion();
  }

  function bindEvents() {
    els.prevBtn.addEventListener("click", () => goTo(currentIndex - 1));
    els.nextBtn.addEventListener("click", () => goTo(currentIndex + 1));
    els.answerSheetBtn.addEventListener("click", openSheet);
    els.reviewBtn.addEventListener("click", openReview);
    els.codexBtn.addEventListener("click", openCodex);
    els.drawBtn.addEventListener("click", drawFragment);
    els.rewardPopup.addEventListener("click", claimPopupReward);
    els.ownedGalleryBtn.addEventListener("click", toggleOwnedGallery);
    els.promoteBtn.addEventListener("click", promoteChapter);
    els.rulesBtn.addEventListener("click", toggleRulesPanel);
    els.closeSheetBtn.addEventListener("click", closeSheet);
    els.closeReviewBtn.addEventListener("click", closeReview);
    els.closeCodexBtn.addEventListener("click", closeCodex);
    els.closeCardViewerBtn.addEventListener("click", closeCardViewer);
    els.reviewSearch.addEventListener("input", renderReview);
    els.showMarkedBtn.addEventListener("click", () => {
      showMarkedOnly = !showMarkedOnly;
      els.showMarkedBtn.classList.toggle("active", showMarkedOnly);
      els.showMarkedBtn.textContent = showMarkedOnly ? "显示全部" : "只看重点";
      renderReview();
    });
    els.sheetOverlay.addEventListener("click", (event) => {
      if (event.target === els.sheetOverlay) closeSheet();
    });
    els.reviewOverlay.addEventListener("click", (event) => {
      if (event.target === els.reviewOverlay) closeReview();
    });
    els.codexOverlay.addEventListener("click", (event) => {
      if (event.target === els.codexOverlay) closeCodex();
    });
    document.addEventListener("keydown", (event) => {
      if (event.key !== "Escape") return;
      if (!els.cardViewer.hidden) {
        closeCardViewer();
        return;
      }
      if (!els.sheetOverlay.hidden) closeSheet();
      if (!els.reviewOverlay.hidden) closeReview();
      if (!els.codexOverlay.hidden) closeCodex();
    });
    window.addEventListener("resize", syncAllMosaics);
  }

  function renderQuestion() {
    if (!questions.length) {
      els.questionText.textContent = "题库为空";
      return;
    }

    const question = questions[currentIndex];
    const record = records[question.id];

    els.progressText.textContent = `第 ${currentIndex + 1} / ${questions.length} 题`;
    els.questionNumber.textContent = currentIndex + 1;
    els.questionText.textContent = question.prompt;
    els.prevBtn.disabled = currentIndex === 0;
    els.nextBtn.disabled = currentIndex === questions.length - 1;

    setStatePill(record);
    setFeedback(record);
    renderOptions(question, record);
    renderRewards();
    saveState();
  }

  function renderOptions(question, record) {
    els.options.innerHTML = "";
    question.options.forEach((word, index) => {
      const button = document.createElement("button");
      const selected = record && record.choice === word;
      const isAnswer = word === question.answer;
      button.className = "option";
      button.type = "button";
      button.dataset.word = word;
      if (selected) button.classList.add("selected", record.correct ? "correct" : "wrong");
      if (record && isAnswer) button.classList.add("answer");
      button.innerHTML = `
        <span class="option-key">${letters[index]}</span>
        <span class="option-word"></span>
      `;
      button.querySelector(".option-word").textContent = word;
      button.addEventListener("click", () => chooseAnswer(question, word));
      els.options.appendChild(button);
    });
  }

  function chooseAnswer(question, word) {
    const correct = word === question.answer;
    const previous = records[question.id];
    records[question.id] = {
      choice: word,
      correct,
      answeredAt: Date.now(),
    };
    if (correct && (!previous || !previous.correct)) {
      awardCorrectAnswer(question);
    }
    playResultSound(correct, question);
    flash(correct);
    renderQuestion();
  }

  function awardCorrectAnswer(question) {
    const id = String(question.id);
    if (rewards.correctIds.includes(id)) return;

    const before = rewards.correctIds.length;
    rewards.correctIds.push(id);
    const after = rewards.correctIds.length;
    let ticketGain = 0;

    if (Math.floor(after / answersPerTicket) > Math.floor(before / answersPerTicket)) {
      ticketGain += 1;
    }
    if (Math.floor(after / answersPerStage) > Math.floor(before / answersPerStage)) {
      ticketGain += 1;
    }

    if (ticketGain > 0) {
      rewards.tickets += ticketGain;
      const label = ticketGain > 1 ? `闯关奖励 +${ticketGain} 张抽奖券` : "答题奖励 +1 张抽奖券";
      addRewardLog(label);
      pendingRewardMessage = label;
      showTicketRewardPopup(label, ticketGain);
    }
    saveRewards();
  }

  function playResultSound(correct, question) {
    if (correct) {
      playWordAudio(question);
      return;
    }
    playBattleStart();
  }

  function playWordAudio(question) {
    if (!question.audio) {
      playDingDong();
      return;
    }
    const audio = new Audio(encodeURI(question.audio));
    audio.play().catch(() => playDingDong());
  }

  function getAudioContext() {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    if (!audioContext) audioContext = new AudioCtor();
    if (audioContext.state === "suspended") audioContext.resume();
    return audioContext;
  }

  function tone(frequency, start, duration, type, volume) {
    const context = getAudioContext();
    if (!context) return;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, context.currentTime + start);
    gain.gain.setValueAtTime(0, context.currentTime + start);
    gain.gain.linearRampToValueAtTime(volume, context.currentTime + start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + start + duration);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start(context.currentTime + start);
    oscillator.stop(context.currentTime + start + duration + 0.03);
  }

  function playDingDong() {
    tone(880, 0, 0.16, "sine", 0.16);
    tone(1320, 0.16, 0.22, "sine", 0.14);
  }

  function playBattleStart() {
    tone(164, 0, 0.18, "sawtooth", 0.12);
    tone(220, 0.12, 0.18, "sawtooth", 0.12);
    tone(110, 0.28, 0.28, "square", 0.10);
    tone(330, 0.34, 0.16, "triangle", 0.08);
  }

  function flash(correct) {
    const className = correct ? "flash-correct" : "flash-wrong";
    els.quizPanel.classList.remove("flash-correct", "flash-wrong");
    void els.quizPanel.offsetWidth;
    els.quizPanel.classList.add(className);
  }

  function setStatePill(record) {
    els.statePill.className = "state-pill";
    if (!record) {
      els.statePill.textContent = "未作答";
      return;
    }
    if (record.correct) {
      els.statePill.textContent = "正确";
      els.statePill.classList.add("correct");
      return;
    }
    els.statePill.textContent = "错误";
    els.statePill.classList.add("wrong");
  }

  function setFeedback(record) {
    els.feedback.className = "feedback";
    if (!record) {
      els.feedback.textContent = "";
      return;
    }
    if (record.correct) {
      els.feedback.textContent = pendingRewardMessage || "恭喜你，答对了！首次答对会推进闯关奖励。";
      pendingRewardMessage = "";
      els.feedback.classList.add("correct");
      return;
    }
    els.feedback.textContent = "回答错误";
    els.feedback.classList.add("wrong");
  }

  function goTo(index) {
    if (index < 0 || index >= questions.length) return;
    currentIndex = index;
    renderQuestion();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function openSheet() {
    renderSheet();
    els.sheetOverlay.hidden = false;
    els.closeSheetBtn.focus();
  }

  function closeSheet() {
    els.sheetOverlay.hidden = true;
  }

  function openReview() {
    renderReview();
    els.reviewOverlay.hidden = false;
    els.reviewSearch.focus();
  }

  function closeReview() {
    els.reviewOverlay.hidden = true;
  }

  function openCodex() {
    els.codexOverlay.hidden = false;
    renderCodex();
    syncAllMosaics();
    els.closeCodexBtn.focus();
  }

  function closeCodex() {
    els.codexOverlay.hidden = true;
    closeCardViewer();
  }

  function renderSheet() {
    const values = Object.values(records);
    const done = values.length;
    const right = values.filter((item) => item.correct).length;
    const wrong = done - right;
    els.sheetSummary.textContent = `已答 ${done} 题，正确 ${right} 题，错误 ${wrong} 题`;
    els.answerGrid.innerHTML = "";

    questions.forEach((question, index) => {
      const record = records[question.id];
      const button = document.createElement("button");
      button.type = "button";
      button.className = "answer-dot";
      if (record) button.classList.add(record.correct ? "correct" : "wrong");
      if (index === currentIndex) button.classList.add("current");
      button.textContent = index + 1;
      button.title = `第 ${index + 1} 题`;
      button.addEventListener("click", () => {
        closeSheet();
        goTo(index);
      });
      els.answerGrid.appendChild(button);
    });
  }

  function renderReview() {
    const keyword = els.reviewSearch.value.trim().toLowerCase();
    const source = window.QUESTION_BANK || [];
    const filtered = source.filter((question) => {
      const marked = markedWords.has(String(question.id));
      if (showMarkedOnly && !marked) return false;
      if (!keyword) return true;
      const haystack = `${question.word} ${question.phonetic} ${question.prompt}`.toLowerCase();
      return haystack.includes(keyword);
    });

    els.reviewSummary.textContent = `共 ${source.length} 个单词，已标注 ${markedWords.size} 个重点，当前显示 ${filtered.length} 个`;
    els.reviewList.innerHTML = "";

    if (!filtered.length) {
      const empty = document.createElement("div");
      empty.className = "review-empty";
      empty.textContent = "没有匹配的词条";
      els.reviewList.appendChild(empty);
      return;
    }

    const fragment = document.createDocumentFragment();
    filtered.forEach((question) => {
      const marked = markedWords.has(String(question.id));
      const item = document.createElement("article");
      item.className = marked ? "review-item marked" : "review-item";
      item.innerHTML = `
        <div class="review-word"></div>
        <div class="review-phonetic"></div>
        <div class="review-meaning"></div>
        <button class="mark-button" type="button"></button>
      `;
      item.querySelector(".review-word").textContent = question.word;
      item.querySelector(".review-phonetic").textContent = question.phonetic || "-";
      item.querySelector(".review-meaning").textContent = question.prompt;
      const button = item.querySelector(".mark-button");
      button.classList.toggle("active", marked);
      button.textContent = marked ? "已重点" : "重点";
      button.addEventListener("click", () => toggleMarked(question.id));
      fragment.appendChild(item);
    });
    els.reviewList.appendChild(fragment);
  }

  function renderRewards() {
    const correctCount = rewards.correctIds.length;
    const stage = Math.floor(correctCount / answersPerStage) + 1;
    const nextTicketAt = (Math.floor(correctCount / answersPerTicket) + 1) * answersPerTicket;
    els.stageText.textContent = `第 ${stage} 关 / 图鉴第 ${rewards.chapter} 章`;
    els.correctRewardText.textContent = `${correctCount} 题`;
    els.ticketText.textContent = `${rewards.tickets} 张`;
    const pityStep = Math.min(rewards.pity, pityLimit - 1);
    els.pityText.textContent = pityStep >= pityLimit - 1 ? "下抽必出" : `${pityStep} / ${pityLimit}`;
    els.pityText.title = `连续 ${pityLimit - 1} 次没有新碎片后，第 ${pityLimit} 抽必出未拥有碎片。抽到新碎片后保底进度清零。`;
    if (isChapterComplete()) {
      els.drawBtn.disabled = false;
      els.drawBtn.textContent = "图鉴完成，前往晋级";
      return;
    }
    els.drawBtn.disabled = drawing || rewards.tickets <= 0;
    if (drawing) {
      els.drawBtn.textContent = "抽取中...";
      return;
    }
    if (rewards.tickets > 0) {
      els.drawBtn.textContent = `抽取碎片（${rewards.tickets}）`;
      return;
    }
    if (rewards.dust >= dustPerTicket) {
      els.drawBtn.disabled = false;
      els.drawBtn.textContent = `幸运尘兑换（${rewards.dust}/${dustPerTicket}）`;
      return;
    }
    els.drawBtn.textContent = `${nextTicketAt - correctCount} 题后抽奖`;
  }

  function renderCodex() {
    const ownedPieces = countOwnedPieces();
    const totalPieces = cards.reduce((sum, card) => sum + card.pieces, 0);
    const completed = cards.filter((card) => isCardComplete(card)).length;
    const knownCompleted = getKnownCards().filter((card) => isCardComplete(card)).length;
    els.codexSummary.textContent = `第 ${rewards.chapter} 章：已收集 ${ownedPieces} / ${totalPieces} 个碎片，完成 ${completed} / ${cards.length} 张卡片，幸运尘 ${rewards.dust}（${dustPerTicket} 尘 = 1 抽）`;
    els.ownedGalleryBtn.textContent = `已获得图鉴（${knownCompleted}）`;
    els.codexGrid.innerHTML = "";

    const fragment = document.createDocumentFragment();
    cards.forEach((card) => {
      const owned = getOwnedSet(card.id);
      const complete = owned.size >= card.pieces;
      const item = document.createElement("article");
      item.className = complete ? "codex-card complete" : "codex-card";
      item.innerHTML = `
        <button class="card-art-wrap" type="button">
          <span class="card-mosaic">
            <img class="card-art" alt="">
            <span class="mosaic-pieces"></span>
          </span>
        </button>
        <div class="card-info">
          <div>
            <div class="card-name"></div>
            <div class="card-rarity"></div>
          </div>
          <strong class="card-progress"></strong>
        </div>
        <div class="piece-grid"></div>
      `;
      const image = item.querySelector(".card-art");
      const mosaic = item.querySelector(".card-mosaic");
      const mosaicPieces = item.querySelector(".mosaic-pieces");
      image.src = encodeURI(card.image);
      image.alt = card.name;
      image.style.opacity = complete ? "0.18" : "0.11";
      renderMosaicPieces(mosaicPieces, card, owned);
      bindMosaicSync(mosaic, image, mosaicPieces);
      item.querySelector(".card-art-wrap").addEventListener("click", () => openCardViewer(card, owned.size, complete));
      item.querySelector(".card-name").textContent = card.name;
      item.querySelector(".card-rarity").textContent = `${card.rarity}卡`;
      item.querySelector(".card-progress").textContent = `${owned.size}/${card.pieces}`;

      const pieceGrid = item.querySelector(".piece-grid");
      const { columns } = getCardGrid(card);
      pieceGrid.style.gridTemplateColumns = `repeat(${columns}, minmax(0, 1fr))`;
      for (let index = 0; index < card.pieces; index += 1) {
        const piece = document.createElement("span");
        const hasPiece = owned.has(index);
        piece.className = hasPiece ? "piece owned" : "piece";
        if (hasPiece) {
          applyPieceImage(piece, card, index);
          piece.title = `${card.name} 碎片 ${index + 1}`;
        } else {
          piece.textContent = index + 1;
        }
        pieceGrid.appendChild(piece);
      }
      fragment.appendChild(item);
    });
    els.codexGrid.appendChild(fragment);
    if (!els.ownedGalleryPanel.hidden) renderOwnedGallery();
    renderChapterMap();
    renderRewardLog();
    renderRewards();
  }

  function toggleOwnedGallery() {
    const expanded = els.ownedGalleryPanel.hidden;
    els.ownedGalleryPanel.hidden = !expanded;
    els.ownedGalleryBtn.setAttribute("aria-expanded", String(expanded));
    if (expanded) renderOwnedGallery();
  }

  function renderOwnedGallery() {
    const completedCards = getKnownCards().filter((card) => isCardComplete(card));
    els.ownedGallerySummary.textContent = completedCards.length ? `共 ${completedCards.length} 张完整图鉴` : "暂未集齐完整图鉴";
    els.ownedGalleryGrid.innerHTML = "";

    if (!completedCards.length) {
      const empty = document.createElement("div");
      empty.className = "owned-gallery-empty";
      empty.textContent = "收齐一张卡片的所有碎片后，会在这里显示完整图片。";
      els.ownedGalleryGrid.appendChild(empty);
      return;
    }

    const fragment = document.createDocumentFragment();
    completedCards.forEach((card) => {
      const item = document.createElement("article");
      item.className = "owned-gallery-card";
      item.innerHTML = `
        <img alt="">
        <div class="owned-gallery-info">
          <div>
            <strong></strong>
            <span></span>
          </div>
          <a class="download-button" href="" download="">下载保存</a>
        </div>
      `;
      const image = item.querySelector("img");
      const link = item.querySelector(".download-button");
      image.src = encodeURI(card.image);
      image.alt = card.name;
      item.querySelector("strong").textContent = card.name;
      item.querySelector("span").textContent = `${card.rarity}卡 · ${card.pieces}/${card.pieces}`;
      link.href = encodeURI(card.image);
      link.download = `${card.name}.png`;
      fragment.appendChild(item);
    });
    els.ownedGalleryGrid.appendChild(fragment);
  }

  function renderChapterMap() {
    const complete = isChapterComplete();
    els.chapterMapPanel.hidden = !complete;
    if (!complete) return;

    const currentLocation = getMapLocation(rewards.chapter);
    const nextLocation = getMapLocation(rewards.chapter + 1);
    els.chapterMapTitle.textContent = `第 ${rewards.chapter} 章图鉴已完成`;
    els.chapterMapText.textContent = `小毛毛已抵达「${currentLocation}」，晋级后将前往「${nextLocation}」，开启新的 6 张图片收集。`;
    els.promoteBtn.textContent = `晋级到第 ${rewards.chapter + 1} 章`;
    els.chapterMap.innerHTML = "";

    const fragment = document.createDocumentFragment();
    [rewards.chapter - 1, rewards.chapter, rewards.chapter + 1].forEach((chapter, index) => {
      if (chapter < 1) return;
      const node = document.createElement("div");
      node.className = "map-node";
      if (chapter < rewards.chapter) node.classList.add("passed");
      if (chapter === rewards.chapter) node.classList.add("current");
      if (chapter === rewards.chapter + 1) node.classList.add("next");
      node.innerHTML = `
        <span class="map-dot"></span>
        <strong></strong>
        <small></small>
      `;
      node.querySelector("strong").textContent = getMapLocation(chapter);
      node.querySelector("small").textContent = `第 ${chapter} 章`;
      if (index < 2) node.appendChild(createMapRoad());
      fragment.appendChild(node);
    });

    const avatar = document.createElement("div");
    avatar.className = "map-avatar";
    avatar.innerHTML = `<img src="${encodeURI("pic/杭州小毛毛.png")}" alt="小毛毛头像">`;
    els.chapterMap.appendChild(fragment);
    els.chapterMap.appendChild(avatar);
  }

  function createMapRoad() {
    const road = document.createElement("span");
    road.className = "map-road";
    return road;
  }

  function promoteChapter() {
    if (!isChapterComplete()) return;
    els.chapterMapPanel.classList.add("promoting");
    els.promoteBtn.disabled = true;
    window.setTimeout(() => {
      rewards.chapter += 1;
      rewards.pity = 0;
      cards = buildChapterCards(rewards.chapter);
      addRewardLog(`晋级第 ${rewards.chapter} 章，开启新的图片集`);
      saveRewards();
      els.chapterMapPanel.classList.remove("promoting");
      els.promoteBtn.disabled = false;
      els.drawResult.hidden = true;
      closeCardViewer();
      renderCodex();
      showRewardToast(`已晋级第 ${rewards.chapter} 章，新的 6 张图鉴已开启。`);
    }, 920);
  }

  function openCardViewer(card, ownedCount, complete) {
    els.cardViewerTitle.textContent = complete ? card.name : `${card.name}（${ownedCount}/${card.pieces}）`;
    const owned = getOwnedSet(card.id);
    els.cardViewerImage.src = encodeURI(card.image);
    els.cardViewerImage.alt = card.name;
    els.cardViewerImage.style.opacity = complete ? "0.18" : "0.12";
    renderMosaicPieces(els.cardViewerPieces, card, owned);
    els.cardViewer.hidden = false;
    bindMosaicSync(els.cardViewerStage, els.cardViewerImage, els.cardViewerPieces);
    els.closeCardViewerBtn.focus();
  }

  function closeCardViewer() {
    els.cardViewer.hidden = true;
  }

  function renderMosaicPieces(container, card, owned) {
    container.innerHTML = "";
    const { columns, rows } = getCardGrid(card);
    container.style.gridTemplateColumns = `repeat(${columns}, minmax(0, 1fr))`;
    container.style.gridTemplateRows = `repeat(${rows}, minmax(0, 1fr))`;
    for (let index = 0; index < card.pieces; index += 1) {
      const tile = document.createElement("span");
      tile.className = owned.has(index) ? "mosaic-piece owned" : "mosaic-piece";
      if (owned.has(index)) {
        applyPieceImage(tile, card, index);
      }
      container.appendChild(tile);
    }
  }

  function bindMosaicSync(stage, image, pieces) {
    const sync = () => syncMosaic(stage, image, pieces);
    if (image.complete) sync();
    image.addEventListener("load", sync, { once: true });
    window.setTimeout(sync, 0);
    window.setTimeout(sync, 80);
  }

  function syncAllMosaics() {
    document.querySelectorAll(".card-mosaic, .card-viewer-stage").forEach((stage) => {
      const image = stage.querySelector("img");
      const pieces = stage.querySelector(".mosaic-pieces");
      if (image && pieces) syncMosaic(stage, image, pieces);
    });
  }

  function syncMosaic(stage, image, pieces) {
    const stageWidth = stage.clientWidth;
    const stageHeight = stage.clientHeight;
    const imageWidth = image.naturalWidth || image.width;
    const imageHeight = image.naturalHeight || image.height;
    if (!stageWidth || !stageHeight || !imageWidth || !imageHeight) return;

    const gap = stage.classList.contains("card-viewer-stage") ? 20 : 18;
    const maxWidth = Math.max(1, stageWidth - gap);
    const maxHeight = Math.max(1, stageHeight - gap);
    const scale = Math.min(maxWidth / imageWidth, maxHeight / imageHeight);
    const width = Math.floor(imageWidth * scale);
    const height = Math.floor(imageHeight * scale);
    const left = Math.floor((stageWidth - width) / 2);
    const top = Math.floor((stageHeight - height) / 2);

    image.style.width = `${width}px`;
    image.style.height = `${height}px`;
    pieces.style.width = `${width}px`;
    pieces.style.height = `${height}px`;
    pieces.style.left = `${left}px`;
    pieces.style.top = `${top}px`;
  }

  function renderRewardLog() {
    els.rewardLog.innerHTML = "";
    if (!rewards.log.length) {
      const empty = document.createElement("div");
      empty.className = "reward-empty";
      empty.textContent = "还没有奖励记录";
      els.rewardLog.appendChild(empty);
      return;
    }

    rewards.log.slice(0, 8).forEach((entry) => {
      const item = document.createElement("div");
      item.className = "reward-log-item";
      item.textContent = entry;
      els.rewardLog.appendChild(item);
    });
  }

  function toggleRulesPanel() {
    const expanded = els.rulesPanel.hidden;
    els.rulesPanel.hidden = !expanded;
    els.rulesBtn.setAttribute("aria-expanded", String(expanded));
  }

  function drawFragment() {
    if (drawing) return;
    if (isChapterComplete()) {
      openCodex();
      renderChapterMap();
      els.chapterMapPanel.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    if (rewards.tickets <= 0 && rewards.dust >= dustPerTicket) {
      rewards.dust -= dustPerTicket;
      rewards.tickets += 1;
      addRewardLog(`幸运尘兑换 1 张抽奖券（-${dustPerTicket}）`);
    }
    if (rewards.tickets <= 0) {
      showRewardToast(`抽奖券不足。${dustPerTicket} 个幸运尘可以兑换 1 抽，继续答题或收集重复碎片吧。`);
      return;
    }

    drawing = true;
    hideRewardPopup();
    rewards.tickets -= 1;
    rewards.totalDraws += 1;
    const guaranteed = rewards.pity >= pityLimit - 1;
    const drop = pickFragmentDrop(guaranteed);
    showDrawMachine(guaranteed);
    renderRewards();
    openCodex();

    window.setTimeout(() => {
      if (!drop) {
        rewards.dust += 3;
        addRewardLog("图鉴已满，转化为幸运尘 +3");
        finishDraw("图鉴已满，奖励转化为幸运尘 +3", null);
        return;
      }

      if (drop.isNew) {
        const owned = getOwnedSet(drop.card.id);
        owned.add(drop.piece);
        rewards.fragments[drop.card.id] = Array.from(owned).sort((a, b) => a - b);
        rewards.pity = 0;
        addRewardLog(`获得「${drop.card.name}」碎片 ${drop.piece + 1}`);
        const message = `获得新碎片：${drop.card.name} ${drop.piece + 1}/${drop.card.pieces}`;
        if (isCardComplete(drop.card)) {
          addRewardLog(`完成卡片「${drop.card.name}」`);
        }
        finishDraw(message, drop);
      } else {
        rewards.dust += 1;
        rewards.pity += 1;
        addRewardLog(`重复碎片转化为幸运尘 +1`);
        finishDraw(`抽到重复碎片，幸运尘 +1；保底进度 ${rewards.pity}/${pityLimit}`, drop);
      }
    }, 1450);
  }

  function finishDraw(message, drop) {
    drawing = false;
    saveRewards();
    renderRewards();
    showDrawResult(message, drop);
    if (!els.codexOverlay.hidden) renderCodex();
  }

  function pickFragmentDrop(guaranteed) {
    const missing = getMissingPieces();
    if (!missing.length) return null;
    const shouldGiveNew = guaranteed || Math.random() < 0.65;
    if (shouldGiveNew) return randomItem(missing);

    const ownedCards = cards.filter((card) => getOwnedSet(card.id).size > 0);
    if (!ownedCards.length) return randomItem(missing);
    const card = randomItem(ownedCards);
    const ownedPieces = Array.from(getOwnedSet(card.id));
    return {
      card,
      piece: randomItem(ownedPieces),
      isNew: false,
    };
  }

  function getMissingPieces() {
    const missing = [];
    cards.forEach((card) => {
      const owned = getOwnedSet(card.id);
      for (let index = 0; index < card.pieces; index += 1) {
        if (!owned.has(index)) missing.push({ card, piece: index, isNew: true });
      }
    });
    return missing;
  }

  function getOwnedSet(cardId) {
    const pieces = Array.isArray(rewards.fragments[cardId]) ? rewards.fragments[cardId] : [];
    return new Set(pieces);
  }

  function isCardComplete(card) {
    return getOwnedSet(card.id).size >= card.pieces;
  }

  function countOwnedPieces() {
    return cards.reduce((sum, card) => sum + getOwnedSet(card.id).size, 0);
  }

  function isChapterComplete() {
    return cards.length > 0 && cards.every((card) => isCardComplete(card));
  }

  function buildChapterCards(chapter) {
    const level = getLevelConfig(chapter);
    if (level && Array.isArray(level.cards)) {
      return level.cards.slice(0, cardsPerChapter).map((card, index) => ({
        id: String(card.id || `level-${chapter}-card-${index + 1}`),
        name: String(card.name || `图鉴 ${index + 1}`),
        image: String(card.image),
        pieces: Number.isInteger(card.pieces) ? card.pieces : 6,
        rarity: String(card.rarity || getMapLocation(chapter)),
        chapter,
      }));
    }

    return Array.from({ length: cardsPerChapter }, (_, index) => {
      const asset = imageAssets[(index + chapter - 1) % imageAssets.length];
      return createCardFromAsset(asset, `fallback-${chapter}-${asset.id}-${index + 1}`, 6, chapter);
    });
  }

  function createCardFromAsset(asset, id, pieces, chapter) {
    const location = getMapLocation(chapter);
    return {
      id,
      name: chapter === 1 ? asset.name : `${location} · ${asset.name}`,
      image: asset.image,
      pieces,
      rarity: asset.rarity,
      chapter,
    };
  }

  function getKnownCards() {
    const known = [];
    for (let chapter = 1; chapter <= rewards.chapter; chapter += 1) {
      known.push(...buildChapterCards(chapter));
    }
    return known;
  }

  function getMapLocation(chapter) {
    const level = getLevelConfig(chapter);
    return level && level.name ? String(level.name) : `第 ${chapter} 关`;
  }

  function getLevelConfig(chapter) {
    const levels = Array.isArray(window.PIC_LEVELS) ? window.PIC_LEVELS : [];
    if (!levels.length) return null;
    return levels.find((level) => level.chapter === chapter) || levels[(chapter - 1) % levels.length];
  }

  function showDrawMachine(guaranteed) {
    els.drawResult.hidden = false;
    els.drawResult.innerHTML = "";
    els.drawResult.className = guaranteed ? "draw-result drawing guaranteed" : "draw-result drawing";
    els.drawResult.innerHTML = `
      <div class="draw-machine" aria-hidden="true">
        <div class="machine-window">
          <span></span>
          <span></span>
          <span></span>
        </div>
        <div class="machine-slot"></div>
        <div class="machine-light"></div>
      </div>
      <div class="draw-status">
        <strong>${guaranteed ? "保底能量启动中" : "抽卡机器启动中"}</strong>
        <span>${guaranteed ? "这次必定生成一个未拥有碎片" : `连续 ${pityLimit - 1} 次重复后，下次必出新碎片`}</span>
      </div>
    `;
  }

  function showDrawResult(message, drop) {
    els.drawResult.hidden = false;
    els.drawResult.innerHTML = "";
    els.drawResult.className = drop && drop.isNew ? "draw-result reveal new-piece" : "draw-result reveal";
    if (drop && drop.card) els.drawResult.appendChild(createPiecePreview(drop.card, drop.piece));
    const text = document.createElement("strong");
    text.textContent = message;
    els.drawResult.appendChild(text);
    openCodex();
  }

  function createPiecePreview(card, pieceIndex) {
    const preview = document.createElement("div");
    preview.className = "draw-piece-preview";
    applyPieceImage(preview, card, pieceIndex);
    preview.setAttribute("aria-label", `${card.name} 碎片 ${pieceIndex + 1}`);
    return preview;
  }

  function getCardGrid(card) {
    const columns = card.pieces >= 8 ? 4 : 3;
    return {
      columns,
      rows: Math.ceil(card.pieces / columns),
    };
  }

  function applyPieceImage(element, card, pieceIndex) {
    const { columns, rows } = getCardGrid(card);
    const x = columns === 1 ? 0 : ((pieceIndex % columns) / (columns - 1)) * 100;
    const y = rows === 1 ? 0 : (Math.floor(pieceIndex / columns) / (rows - 1)) * 100;
    element.style.backgroundImage = `url("${encodeURI(card.image)}")`;
    element.style.backgroundSize = `${columns * 100}% ${rows * 100}%`;
    element.style.backgroundPosition = `${x}% ${y}%`;
  }

  function showRewardToast(message) {
    els.feedback.className = "feedback correct";
    els.feedback.textContent = message;
  }

  function showTicketRewardPopup(label, ticketGain) {
    window.clearTimeout(rewardPopupTimer);
    els.rewardPopupTitle.textContent = "恭喜获得奖励";
    els.rewardPopupText.textContent = `${label}，点击立即抽取碎片`;
    els.rewardPopup.dataset.ticketGain = String(ticketGain);
    els.rewardPopup.hidden = false;
    els.rewardPopup.classList.remove("hiding");
    void els.rewardPopup.offsetWidth;
    els.rewardPopup.classList.add("showing");
    rewardPopupTimer = window.setTimeout(hideRewardPopup, 5200);
  }

  function claimPopupReward() {
    hideRewardPopup();
    if (rewards.tickets > 0 && !drawing) {
      openCodex();
      drawFragment();
      return;
    }
    openCodex();
  }

  function hideRewardPopup() {
    window.clearTimeout(rewardPopupTimer);
    if (els.rewardPopup.hidden) return;
    els.rewardPopup.classList.remove("showing");
    els.rewardPopup.classList.add("hiding");
    rewardPopupTimer = window.setTimeout(() => {
      els.rewardPopup.hidden = true;
      els.rewardPopup.classList.remove("hiding");
    }, 260);
  }

  function addRewardLog(message) {
    rewards.log.unshift(`${new Date().toLocaleString()} ${message}`);
    rewards.log = rewards.log.slice(0, 20);
  }

  function toggleMarked(id) {
    const key = String(id);
    if (markedWords.has(key)) {
      markedWords.delete(key);
    } else {
      markedWords.add(key);
    }
    saveMarked();
    renderReview();
  }

  function restoreState() {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey));
      if (saved) {
        if (Array.isArray(saved.order) && saved.order.length === questions.length) {
          const byId = new Map((window.QUESTION_BANK || []).map((item) => [item.id, item]));
          const restored = saved.order.map((id) => byId.get(id)).filter(Boolean);
          if (restored.length === questions.length) questions = restored;
        }
        if (saved.records && typeof saved.records === "object") records = saved.records;
        if (Number.isInteger(saved.currentIndex)) {
          currentIndex = Math.min(Math.max(saved.currentIndex, 0), questions.length - 1);
        }
      }
    } catch {
      records = {};
    }

    try {
      const savedMarked = JSON.parse(localStorage.getItem(markedKey));
      if (Array.isArray(savedMarked)) markedWords = new Set(savedMarked.map(String));
    } catch {
      markedWords = new Set();
    }

    restoreRewards();
  }

  function saveState() {
    const payload = {
      order: questions.map((question) => question.id),
      currentIndex,
      records,
    };
    localStorage.setItem(storageKey, JSON.stringify(payload));
  }

  function saveMarked() {
    localStorage.setItem(markedKey, JSON.stringify(Array.from(markedWords)));
  }

  function restoreRewards() {
    const correctIds = Object.entries(records)
      .filter(([, record]) => record && record.correct)
      .map(([id]) => String(id));

    try {
      const saved = JSON.parse(localStorage.getItem(rewardKey));
      if (saved && typeof saved === "object") {
        rewards = normalizeRewards(saved);
        cards = buildChapterCards(rewards.chapter);
        correctIds.forEach((id) => {
          if (!rewards.correctIds.includes(id)) rewards.correctIds.push(id);
        });
        return;
      }
    } catch {
      rewards = createEmptyRewards();
    }

    rewards = createEmptyRewards();
    cards = buildChapterCards(rewards.chapter);
    rewards.correctIds = correctIds;
    rewards.tickets = Math.floor(correctIds.length / answersPerTicket) + Math.floor(correctIds.length / answersPerStage);
    if (rewards.tickets > 0) addRewardLog(`按历史答题补发 ${rewards.tickets} 张抽奖券`);
    saveRewards();
  }

  function normalizeRewards(saved) {
    const next = createEmptyRewards();
    next.correctIds = Array.isArray(saved.correctIds) ? saved.correctIds.map(String) : [];
    next.tickets = Number.isInteger(saved.tickets) ? Math.max(0, saved.tickets) : 0;
    next.totalDraws = Number.isInteger(saved.totalDraws) ? Math.max(0, saved.totalDraws) : 0;
    next.pity = Number.isInteger(saved.pity) ? Math.max(0, saved.pity) : 0;
    next.dust = Number.isInteger(saved.dust) ? Math.max(0, saved.dust) : 0;
    next.chapter = Number.isInteger(saved.chapter) ? Math.max(1, saved.chapter) : 1;
    next.log = Array.isArray(saved.log) ? saved.log.slice(0, 20).map(String) : [];
    if (saved.fragments && typeof saved.fragments === "object") {
      const knownCards = [];
      for (let chapter = 1; chapter <= next.chapter; chapter += 1) {
        knownCards.push(...buildChapterCards(chapter));
      }
      knownCards.forEach((card) => {
        const values = Array.isArray(saved.fragments[card.id]) ? saved.fragments[card.id] : [];
        next.fragments[card.id] = values
          .filter((value) => Number.isInteger(value) && value >= 0 && value < card.pieces)
          .filter((value, index, array) => array.indexOf(value) === index)
          .sort((a, b) => a - b);
      });
    }
    return next;
  }

  function createEmptyRewards() {
    return {
      correctIds: [],
      tickets: 0,
      totalDraws: 0,
      pity: 0,
      dust: 0,
      chapter: 1,
      fragments: {},
      log: [],
    };
  }

  function saveRewards() {
    localStorage.setItem(rewardKey, JSON.stringify(rewards));
  }

  function randomItem(items) {
    return items[Math.floor(Math.random() * items.length)];
  }

  function shuffle(items) {
    const copy = items.slice();
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }
})();
