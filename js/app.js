import { MACHINES, PRIZE_BY_ID, TOTAL_UNIQUE_PRIZES, RARITY_META, SKILL_TIPS } from './data.js';
import { audio } from './audio.js';
import { ClawEngine } from './physics.js';
import { ClawRenderer } from './renderer.js';

const STORAGE_KEY = 'tw_claw_master_v1_state';

function loadState() {
  const defaults = {
    coins: 300,
    machineId: 'plush',
    pity: { plush: 0, snacks: 0, figures: 0, legend: 0 },
    collection: {}, // { prizeId: count }
    topperId: null,
    totalWins: 0,
    sandboxMode: false,
    muted: false
  };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    return {
      ...defaults,
      ...parsed,
      pity: { ...defaults.pity, ...(parsed.pity || {}) },
      collection: { ...(parsed.collection || {}) }
    };
  } catch (_) {
    return defaults;
  }
}

const state = loadState();
function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (_) {}
}

// DOM Elements
const canvas = document.getElementById('claw-canvas');
const coinCountEl = document.getElementById('coin-count');
const dexCountEl = document.getElementById('dex-count');
const btnFreeCoins = document.getElementById('btn-free-coins');
const btnSandbox = document.getElementById('btn-sandbox');
const btnMute = document.getElementById('btn-mute');
const machineTabsEl = document.getElementById('machine-tabs');
const machineTitleBadgeEl = document.getElementById('machine-title-badge');
const guaranteeTextEl = document.getElementById('guarantee-text');
const guaranteeBarFillEl = document.getElementById('guarantee-bar-fill');
const phaseBannerEl = document.getElementById('phase-banner');
const btnLeft = document.getElementById('btn-left');
const btnRight = document.getElementById('btn-right');
const btnMainAction = document.getElementById('btn-main-action');
const mainActionLabelEl = document.getElementById('main-action-label');
const mainActionSubEl = document.getElementById('main-action-sub');
const btnRestock = document.getElementById('btn-restock');
const btnOpenWall = document.getElementById('btn-open-wall');
const tipBarEl = document.getElementById('tip-bar');

const shelfSummaryEl = document.getElementById('shelf-summary');
const liveShelfGridEl = document.getElementById('live-shelf-grid');
const machineCostTagEl = document.getElementById('machine-cost-tag');
const machineDescEl = document.getElementById('machine-desc');
const machineRosterEl = document.getElementById('machine-roster');
const btnSnapshot = document.getElementById('btn-snapshot');
const btnFullWall = document.getElementById('btn-full-wall');

const unboxModal = document.getElementById('unbox-modal');
const unboxBadgeEl = document.getElementById('unbox-badge');
const unboxToyStage = document.getElementById('unbox-toy-stage');
const unboxEmojiEl = document.getElementById('unbox-emoji');
const unboxTitleEl = document.getElementById('unbox-title');
const unboxRarityEl = document.getElementById('unbox-rarity');
const unboxValueEl = document.getElementById('unbox-value');
const unboxQuoteEl = document.getElementById('unbox-quote');
const btnSetTopper = document.getElementById('btn-set-topper');
const btnCloseUnbox = document.getElementById('btn-close-unbox');

const wallModal = document.getElementById('wall-modal');
const wallModalBody = document.getElementById('wall-modal-body');
const btnCloseWall = document.getElementById('btn-close-wall');
const btnWallDone = document.getElementById('btn-wall-done');
const btnModalSnapshot = document.getElementById('btn-modal-snapshot');
const toastEl = document.getElementById('toast');

let toastTimer = null;
function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastEl.hidden = true;
  }, 2400);
}

function getMachine() {
  return MACHINES.find((m) => m.id === state.machineId) || MACHINES[0];
}

function isGuaranteeReady() {
  const m = getMachine();
  return state.sandboxMode || (state.pity[m.id] || 0) >= m.guarantee;
}

let activeUnboxPrize = null;
let currentWallTab = 'owned';
let tipIndex = 0;

// Initialize Engine & Renderer
audio.setMuted(state.muted);
const renderer = new ClawRenderer(canvas);
const engine = new ClawEngine(getMachine(), {
  onDrop: () => audio.drop(),
  onDoubleTap: () => audio.doubleTap(),
  onGrab: () => audio.grab(),
  onWhoosh: () => audio.whoosh(),
  onSlip: () => audio.slip(),
  onBump: (intensity) => audio.bump(intensity),
  onPrizeWon: (prize, winBonus) => {
    audio.win();
    state.collection[prize.id] = (state.collection[prize.id] || 0) + 1;
    state.totalWins += 1;
    // Reset pity for this machine when a prize is won!
    state.pity[getMachine().id] = 0;
    if (!state.topperId) {
      state.topperId = prize.id;
      engine.topperPrizeId = prize.id;
    }
    saveState();
    renderAllUI();
    openUnboxModal(prize, winBonus);
  },
  onRoundEnd: ({ wonCount }) => {
    if (wonCount === 0 && engine.prizes.length < 4) {
      engine.populateMachine(getMachine(), 'gunspot');
      showToast('🔄 台主自動幫你補滿新娃娃囉！');
    }
    if (isGuaranteeReady() && !state.sandboxMode) {
      audio.guaranteeReady();
      showToast('🌟 保夾額度達成！下一夾黃金鎖爪 100% 必出！');
    }
    updateControlsUI();
  }
});
engine.topperPrizeId = state.topperId;

// Expose clean diagnostic handle for automated tests
window.__CLAW_APP__ = { engine, state, getMachine };

// UI Renderers
function renderMachineTabs() {
  machineTabsEl.innerHTML = '';
  for (const m of MACHINES) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `machine-tab${m.id === state.machineId ? ' active' : ''}`;
    btn.dataset.machine = m.id;
    const pityVal = state.pity[m.id] || 0;
    btn.innerHTML = `
      <div class="machine-tab-top">
        <span>${m.shortName}</span>
        <span class="machine-tab-badge">${m.badge}</span>
      </div>
      <div class="machine-tab-sub">NT$${m.cost}/夾 • 保夾 ${pityVal}/${m.guarantee}</div>
    `;
    btn.addEventListener('click', () => {
      if (m.id === state.machineId) return;
      state.machineId = m.id;
      engine.setMachine(m);
      engine.topperPrizeId = state.topperId;
      saveState();
      audio.restock();
      renderAllUI();
      showToast(`🕹️ 切換至「${m.name}」`);
    });
    machineTabsEl.appendChild(btn);
  }
}

function renderShelfPanel() {
  const entries = Object.entries(state.collection).filter(([, c]) => c > 0);
  const totalCount = entries.reduce((sum, [, c]) => sum + c, 0);
  const totalValue = entries.reduce((sum, [id, c]) => sum + (PRIZE_BY_ID[id]?.value || 0) * c, 0);

  shelfSummaryEl.textContent = `已夾獲 ${totalCount} 隻戰利品 • 總價值 NT$${totalValue}`;
  dexCountEl.textContent = `${entries.length} / ${TOTAL_UNIQUE_PRIZES}`;

  liveShelfGridEl.innerHTML = '';
  if (entries.length === 0) {
    liveShelfGridEl.innerHTML = `
      <div class="shelf-empty">
        <div class="empty-icon">🧸✨</div>
        <p>你的房間展示架還空空的～<br />快按下「🪙 投幣開夾」，夾到的娃娃會立刻擺上來喔！</p>
      </div>
    `;
  } else {
    for (const [id, count] of entries) {
      const p = PRIZE_BY_ID[id];
      if (!p) continue;
      const card = document.createElement('button');
      card.type = 'button';
      card.className = `shelf-item${state.topperId === id ? ' topper' : ''}`;
      card.title = `點擊捏捏 ${p.name}！`;
      card.innerHTML = `
        ${state.topperId === id ? '<span class="shelf-item-star" title="目前機台看板幸運物">⭐</span>' : ''}
        <span class="shelf-item-count">×${count}</span>
        <span class="shelf-item-emoji">${p.emoji}</span>
        <span class="shelf-item-name">${p.name}</span>
      `;
      card.addEventListener('click', () => {
        audio.squeak();
        card.classList.remove('boing');
        void card.offsetWidth;
        card.classList.add('boing');
        showToast(`${p.emoji} ${p.name}：${p.quote}`);
      });
      liveShelfGridEl.appendChild(card);
    }
  }

  // Render current machine prize roster
  const m = getMachine();
  machineCostTagEl.textContent = `每夾 NT$${m.cost}`;
  machineDescEl.textContent = m.desc;
  machineRosterEl.innerHTML = '';
  for (const p of m.prizes) {
    const owned = (state.collection[p.id] || 0) > 0;
    const rm = RARITY_META[p.rarity] || RARITY_META.R;
    const chip = document.createElement('div');
    chip.className = `roster-chip${owned ? ' collected' : ''}`;
    chip.innerHTML = `
      <span class="roster-chip-emoji">${p.emoji}</span>
      <div class="roster-chip-info">
        <span class="roster-chip-name">${p.name}</span>
        <span class="roster-chip-rarity" style="color:${rm.color}">${p.rarity} ${owned ? '✓ 已收' : '• ' + p.tag}</span>
      </div>
    `;
    machineRosterEl.appendChild(chip);
  }
}

function updateControlsUI() {
  const m = getMachine();
  const pity = state.pity[m.id] || 0;
  const pct = state.sandboxMode ? 100 : Math.min(100, Math.round((pity / m.guarantee) * 100));
  const ready = isGuaranteeReady();

  coinCountEl.textContent = `NT$${state.coins}`;
  machineTitleBadgeEl.textContent = m.name;
  guaranteeTextEl.textContent = state.sandboxMode
    ? '⚡ 必中練功模式開啟中（100% 鎖爪）'
    : ready
      ? '🌟 保夾滿額！本夾黃金鎖爪必中！'
      : `保夾進度：NT$${pity} / NT$${m.guarantee}`;
  guaranteeBarFillEl.style.width = `${pct}%`;
  guaranteeBarFillEl.classList.toggle('ready', ready);

  btnSandbox.classList.toggle('active', state.sandboxMode);
  btnMute.textContent = state.muted ? '🔇' : '🔊';

  btnMainAction.classList.remove('drop-mode', 'double-mode');
  if (engine.phase === 'IDLE') {
    mainActionLabelEl.textContent = '🪙 投幣開夾';
    mainActionSubEl.textContent = `NT$${m.cost} / 夾（空白鍵）`;
    phaseBannerEl.textContent = ready
      ? '🌟 黃金保夾就緒！按「投幣開夾」100% 帶回家！'
      : '按下「🪙 投幣開夾」，用左右鍵甩爪瞄準！';
  } else if (engine.phase === 'READY') {
    btnMainAction.classList.add('drop-mode');
    mainActionLabelEl.textContent = '🦾 抓！下爪';
    mainActionSubEl.textContent = '下降中再按可「⚡ 二段頓點」';
    phaseBannerEl.textContent = '← → 移動或快速交替甩爪，瞄準按下「抓！下爪」';
  } else if (engine.phase === 'DESCENDING') {
    btnMainAction.classList.add('double-mode');
    mainActionLabelEl.textContent = '⚡ 二段頓點收爪！';
    mainActionSubEl.textContent = '精準停爪，大幅提高咬合力！';
    phaseBannerEl.textContent = '⚡ 趁現在再按一次可「二段頓點」精準收爪！';
  } else if (engine.phase === 'CLOSING' || engine.phase === 'ASCENDING') {
    mainActionLabelEl.textContent = '⏳ 抓緊升高中…';
    mainActionSubEl.textContent = '加油！撐住別滑掉！';
    phaseBannerEl.textContent = engine.grabbed ? '🙌 夾起來啦！穩住往洞口衝！' : '爪子收回中…';
  } else {
    mainActionLabelEl.textContent = '🎁 運送至洞口…';
    mainActionSubEl.textContent = '準備出洞！';
    phaseBannerEl.textContent = '🚚 往取物洞口移動中…';
  }
}

function renderAllUI() {
  renderMachineTabs();
  renderShelfPanel();
  updateControlsUI();
}

// Celebratory Prize Unbox Modal
function openUnboxModal(prize, winBonus) {
  activeUnboxPrize = prize;
  const rm = RARITY_META[prize.rarity] || RARITY_META.R;
  unboxBadgeEl.textContent =
    winBonus === 'double'
      ? '🎊 神手雙殺！一夾出兩隻！'
      : winBonus === 'swing'
        ? '🔥 甩爪神技出洞！'
        : winBonus === 'guarantee'
          ? '🌟 保夾必中大獎出洞！'
          : '🎉 恭喜出洞！獲得新戰利品！';
  unboxEmojiEl.textContent = prize.emoji;
  unboxTitleEl.textContent = prize.name;
  unboxRarityEl.textContent = rm.label;
  unboxRarityEl.style.color = rm.color;
  unboxRarityEl.style.background = rm.bg;
  unboxValueEl.textContent = `收藏價 NT$${prize.value}`;
  unboxQuoteEl.textContent = prize.quote;
  unboxModal.hidden = false;
}

unboxToyStage.addEventListener('click', () => {
  audio.squeak();
  unboxEmojiEl.classList.remove('boing');
  void unboxEmojiEl.offsetWidth;
  unboxEmojiEl.classList.add('boing');
});

btnSetTopper.addEventListener('click', () => {
  if (!activeUnboxPrize) return;
  state.topperId = activeUnboxPrize.id;
  engine.topperPrizeId = activeUnboxPrize.id;
  saveState();
  renderShelfPanel();
  showToast(`⭐ 已將「${activeUnboxPrize.name}」設為機台看板幸運物！`);
  unboxModal.hidden = true;
});

btnCloseUnbox.addEventListener('click', () => {
  unboxModal.hidden = true;
});

// Full Display Wall Modal
function renderWallModal() {
  wallModalBody.innerHTML = '';
  document.querySelectorAll('.wall-tab').forEach((t) => {
    t.classList.toggle('active', t.dataset.walltab === currentWallTab);
  });

  if (currentWallTab === 'owned') {
    const entries = Object.entries(state.collection).filter(([, c]) => c > 0);
    if (entries.length === 0) {
      wallModalBody.innerHTML = `
        <div class="shelf-empty" style="grid-column:1/-1">
          <div class="empty-icon">🏠🧸</div>
          <p>還沒夾到娃娃喔！快回機台試試甩爪或開啟「⚡ 必中」模式體驗一下吧！</p>
        </div>
      `;
      return;
    }
    for (const [id, count] of entries) {
      const p = PRIZE_BY_ID[id];
      if (!p) continue;
      const rm = RARITY_META[p.rarity] || RARITY_META.R;
      const card = document.createElement('div');
      card.className = 'dex-card';
      card.innerHTML = `
        <div class="dex-emoji">${p.emoji}</div>
        <div class="dex-name">${p.name} ×${count}</div>
        <div class="dex-meta" style="color:${rm.color}">${rm.label} • NT$${p.value}</div>
        <div class="dex-btn-row">
          <button class="dex-act-btn star-btn" type="button">${state.topperId === id ? '★看板中' : '⭐設看板'}</button>
          <button class="dex-act-btn sell-btn" type="button">🪙換$${p.value}</button>
        </div>
      `;
      card.querySelector('.dex-emoji').addEventListener('click', () => {
        audio.squeak();
        showToast(`${p.emoji} ${p.quote}`);
      });
      card.querySelector('.star-btn').addEventListener('click', () => {
        state.topperId = id;
        engine.topperPrizeId = id;
        saveState();
        renderShelfPanel();
        renderWallModal();
        showToast(`⭐ 已設「${p.name}」為機台看板幸運物！`);
      });
      card.querySelector('.sell-btn').addEventListener('click', () => {
        if ((state.collection[id] || 0) <= 0) return;
        state.collection[id] -= 1;
        if (state.collection[id] <= 0) {
          delete state.collection[id];
          if (state.topperId === id) {
            state.topperId = null;
            engine.topperPrizeId = null;
          }
        }
        state.coins += p.value;
        audio.coin();
        saveState();
        renderAllUI();
        renderWallModal();
        showToast(`🪙 兌換 1 隻「${p.name}」，獲得 +NT$${p.value} 代幣！`);
      });
      wallModalBody.appendChild(card);
    }
  } else {
    // Full 24-prize encyclopedia
    for (const m of MACHINES) {
      for (const p of m.prizes) {
        const count = state.collection[p.id] || 0;
        const rm = RARITY_META[p.rarity] || RARITY_META.R;
        const card = document.createElement('div');
        card.className = `dex-card${count === 0 ? ' locked' : ''}`;
        card.innerHTML = `
          <div class="dex-emoji">${count > 0 ? p.emoji : '❓'}</div>
          <div class="dex-name">${count > 0 ? p.name : '尚未夾獲'}</div>
          <div class="dex-meta" style="color:${rm.color}">${rm.label} • ${m.shortName}</div>
          <div class="dex-meta">${count > 0 ? `已收集 ×${count}` : p.tag}</div>
        `;
        wallModalBody.appendChild(card);
      }
    }
  }
}

function openWallModal(tab = 'owned') {
  currentWallTab = tab;
  renderWallModal();
  wallModal.hidden = false;
}

document.querySelectorAll('.wall-tab').forEach((btn) => {
  btn.addEventListener('click', () => {
    currentWallTab = btn.dataset.walltab;
    renderWallModal();
  });
});

btnOpenWall.addEventListener('click', () => openWallModal('owned'));
btnFullWall.addEventListener('click', () => openWallModal('dex'));
btnCloseWall.addEventListener('click', () => (wallModal.hidden = true));
btnWallDone.addEventListener('click', () => (wallModal.hidden = true));

// Export Display Wall Postcard PNG
function exportShelfPostcard() {
  const c = document.createElement('canvas');
  c.width = 960;
  c.height = 600;
  const ctx = c.getContext('2d');

  // Warm illuminated wood room background
  const bg = ctx.createLinearGradient(0, 0, 0, 600);
  bg.addColorStop(0, '#2a183f');
  bg.addColorStop(1, '#140c24');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 960, 600);

  // Header neon banner
  ctx.fillStyle = '#fef08a';
  ctx.font = '900 32px "Noto Sans TC", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('🏠 我的台灣夜市夾娃娃戰利品展示牆 🧸', 480, 58);

  const entries = Object.entries(state.collection).filter(([, cnt]) => cnt > 0);
  const totalCount = entries.reduce((s, [, cnt]) => s + cnt, 0);
  const totalValue = entries.reduce((s, [id, cnt]) => s + (PRIZE_BY_ID[id]?.value || 0) * cnt, 0);

  ctx.fillStyle = '#a5b4cf';
  ctx.font = '700 18px "Noto Sans TC", sans-serif';
  ctx.fillText(`圖鑑收集 ${entries.length}/${TOTAL_UNIQUE_PRIZES} 種 • 累計戰利品 ${totalCount} 隻 • 總價值 NT$${totalValue}`, 480, 94);

  // Draw 3 wooden display shelves
  for (let row = 0; row < 3; row++) {
    const sy = 228 + row * 142;
    ctx.fillStyle = '#6f4528';
    ctx.fillRect(54, sy, 852, 16);
    ctx.fillStyle = '#3d2212';
    ctx.fillRect(54, sy + 16, 852, 8);
  }

  if (entries.length === 0) {
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '700 24px "Noto Sans TC", sans-serif';
    ctx.fillText('展示牆準備就緒！快去夜市夾娃娃神手夾滿一整牆吧！', 480, 315);
  } else {
    entries.slice(0, 18).forEach(([id, cnt], idx) => {
      const p = PRIZE_BY_ID[id];
      if (!p) return;
      const col = idx % 6;
      const row = Math.floor(idx / 6);
      const x = 132 + col * 139;
      const y = 178 + row * 142;

      ctx.font = '56px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(p.emoji, x, y);

      ctx.fillStyle = '#ffffff';
      ctx.font = '800 14px "Noto Sans TC", sans-serif';
      ctx.fillText(`${p.name} ×${cnt}`, x, y + 34);
    });
  }

  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.font = '700 14px "Noto Sans TC", sans-serif';
  ctx.fillText('台灣夜市夾娃娃機神手 • 免費線上離線 PWA', 480, 578);

  const link = document.createElement('a');
  link.download = `tw-claw-wall-${Date.now()}.png`;
  link.href = c.toDataURL('image/png');
  link.click();
  showToast('📸 已下載專屬戰利品展示牆明信片！');
}

btnSnapshot.addEventListener('click', exportShelfPostcard);
btnModalSnapshot.addEventListener('click', exportShelfPostcard);

// Main Play Action (Coin -> Drop -> Double-Tap)
function handleMainAction() {
  if (engine.phase === 'IDLE') {
    const m = getMachine();
    if (state.coins < m.cost) {
      state.coins += 200;
      showToast('🪙 代幣不足！自動免費幫你補發 +NT$200 繼續爽夾！');
    }
    state.coins -= m.cost;
    const guaranteeForThisPlay = isGuaranteeReady();
    if (!guaranteeForThisPlay && !state.sandboxMode) {
      state.pity[m.id] = (state.pity[m.id] || 0) + m.cost;
    }
    audio.coin();
    engine.startRound(guaranteeForThisPlay || isGuaranteeReady(), state.sandboxMode);
    saveState();
    renderAllUI();
    return;
  }

  const res = engine.triggerAction();
  if (res !== 'NONE') {
    updateControlsUI();
  }
}

btnMainAction.addEventListener('click', handleMainAction);

// Holdable Left / Right movement controls (Pointer + Mouse + Touch + Keyboard)
function bindHoldButton(btn, dir) {
  const start = (e) => {
    e.preventDefault();
    btn.classList.add('pressed');
    if (engine.phase === 'READY') {
      engine.setMoveDir(dir);
      audio.startMotor();
    }
  };
  const end = () => {
    btn.classList.remove('pressed');
    if (engine.moveDir === dir) {
      engine.setMoveDir(0);
      audio.stopMotor();
    }
  };
  btn.addEventListener('pointerdown', start);
  btn.addEventListener('pointerup', end);
  btn.addEventListener('pointerleave', end);
  btn.addEventListener('pointercancel', end);
}

bindHoldButton(btnLeft, -1);
bindHoldButton(btnRight, 1);

// Keyboard support
window.addEventListener('keydown', (e) => {
  if (!unboxModal.hidden || !wallModal.hidden) {
    if (e.key === 'Escape') {
      unboxModal.hidden = true;
      wallModal.hidden = true;
    }
    return;
  }
  if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
    e.preventDefault();
    btnLeft.classList.add('pressed');
    if (engine.phase === 'READY') {
      engine.setMoveDir(-1);
      audio.startMotor();
    }
  } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
    e.preventDefault();
    btnRight.classList.add('pressed');
    if (engine.phase === 'READY') {
      engine.setMoveDir(1);
      audio.startMotor();
    }
  } else if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowDown') {
    e.preventDefault();
    handleMainAction();
  }
});

window.addEventListener('keyup', (e) => {
  if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
    btnLeft.classList.remove('pressed');
    if (engine.moveDir === -1) {
      engine.setMoveDir(0);
      audio.stopMotor();
    }
  } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
    btnRight.classList.remove('pressed');
    if (engine.moveDir === 1) {
      engine.setMoveDir(0);
      audio.stopMotor();
    }
  }
});

// Utility buttons
btnFreeCoins.addEventListener('click', () => {
  state.coins += 200;
  audio.coin();
  saveState();
  updateControlsUI();
  showToast('🪙 免費兌幣機叮噹響！獲得 +NT$200 代幣！');
});

btnSandbox.addEventListener('click', () => {
  state.sandboxMode = !state.sandboxMode;
  saveState();
  updateControlsUI();
  showToast(state.sandboxMode ? '⚡ 已開啟「必中練功模式」！爪力 100% 鎖死！' : '🕹️ 已切回「真實夜市手感」模式！');
});

btnMute.addEventListener('click', () => {
  state.muted = !state.muted;
  audio.setMuted(state.muted);
  saveState();
  updateControlsUI();
});

btnRestock.addEventListener('click', () => {
  if (engine.phase !== 'IDLE' && engine.phase !== 'READY') {
    showToast('⏳ 等爪子收完再叫台主補貨喔！');
    return;
  }
  engine.populateMachine(getMachine(), 'gunspot');
  audio.restock();
  showToast('🔄 台主已重新補貨，還貼心幫你擺了一隻「槍位」在擋板旁！');
});

// Rotate helpful skill tips every 8s
setInterval(() => {
  tipIndex = (tipIndex + 1) % SKILL_TIPS.length;
  tipBarEl.textContent = SKILL_TIPS[tipIndex];
}, 8000);

// Main 60fps loop
let lastTs = performance.now();
let lastPhase = engine.phase;
function loop(ts) {
  const dt = Math.min(0.033, (ts - lastTs) / 1000);
  lastTs = ts;

  engine.step(dt);
  if (engine.phase !== 'READY') {
    audio.stopMotor();
  }
  if (engine.phase !== lastPhase) {
    lastPhase = engine.phase;
    updateControlsUI();
  }

  renderer.render(engine, dt, { guaranteeReady: isGuaranteeReady() });
  requestAnimationFrame(loop);
}

renderAllUI();
requestAnimationFrame(loop);

// Register Service Worker
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
