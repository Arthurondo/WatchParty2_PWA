/**
 * app.js — WatchParty PWA
 * 
 * Logique principale :
 * - Navigation entre pages
 * - Création / rejoint de salles Firebase
 * - Synchronisation vidéo en temps réel
 * - Chat en direct
 * - Réactions flottantes
 * - Thème clair/sombre
 * - PWA install
 */

'use strict';

// ════════════════════════════════════════════════════════════════════════════
// ÉTAT GLOBAL
// ════════════════════════════════════════════════════════════════════════════

/** @type {object|null} Firebase DB instance */
let db = null;

/** @type {object} Firebase ref/set/push/etc. */
let FB = {};

/** @type {string|null} Code de la salle courante */
let currentRoom = null;

/** @type {string} Pseudo de l'utilisateur courant */
let currentUser = localStorage.getItem('wp_username') || '';

/** @type {string} Onglet vidéo actif par prefix */
let activeVideoTab = { '': 'url', '2': 'url2' };

/** @type {boolean} Indique si l'utilisateur est en train de synchroniser */
let isSyncing = false;

/** @type {HLS|null} Instance HLS.js */
let hlsInstance = null;

/** @type {object|null} YouTube Player API */
let ytPlayer = null;

/** @type {boolean} YT API chargée */
let ytApiLoaded = false;

/** @type {boolean} En attente de sync YT */
let ytSyncPending = false;

/** @type {object} Listeners Firebase à détacher au départ */
let roomListeners = {};

/** @type {number} Timestamp du dernier seek envoyé (évite boucles) */
let lastSeekTs = 0;

/** @type {MediaSource|null} Pour fichiers locaux */
let localObjectUrl = null;

// ════════════════════════════════════════════════════════════════════════════
// INIT
// ════════════════════════════════════════════════════════════════════════════

window.addEventListener('firebase-ready', () => {
  const { initializeApp, getDatabase, ref, set, get, push, onValue, onChildAdded, serverTimestamp, off } =
    window.__firebaseModules;

  try {
    const app = initializeApp(window.__firebaseConfig);
    db = getDatabase(app);
    FB = { ref, set, get, push, onValue, onChildAdded, serverTimestamp, off };
    console.log('✅ Firebase initialisé');
  } catch (e) {
    console.warn('⚠️ Firebase non configuré — mode démo local activé');
    // En mode démo, les fonctions Firebase seront simulées
    db = null;
  }
});

document.addEventListener('DOMContentLoaded', () => {
  // Thème
  const savedTheme = localStorage.getItem('wp_theme') || 'dark';
  document.documentElement.setAttribute('data-theme', savedTheme);
  updateThemeIcon(savedTheme);

  // Page depuis URL (ex : ?room=ABC123)
  const params = new URLSearchParams(location.search);
  const roomFromUrl = params.get('room');
  if (roomFromUrl) {
    document.getElementById('joinInput').value = roomFromUrl.toUpperCase();
    showPage('join');
  } else {
    showPage('home');
  }

  // Build TV grids
  buildTvCategories();
  buildTvGrid();

  // Build streaming grids on create page
  buildStreamingGrid('streamingGrid');

  // Emoji picker click outside
  document.addEventListener('click', (e) => {
    const picker = document.getElementById('emojiPicker');
    if (picker && !picker.contains(e.target) && !e.target.closest('.btn-icon')) {
      picker.style.display = 'none';
    }
  });

  // Emoji grid — click on any emoji char
  const emojiGrid = document.querySelector('.emoji-grid');
  if (emojiGrid) {
    emojiGrid.addEventListener('click', (e) => {
      // Each char wrapped in a span
      if (e.target.tagName === 'SPAN') {
        insertEmoji(e.target.textContent.trim());
      }
    });
    // Wrap each emoji in a span
    const raw = emojiGrid.textContent;
    const emojis = [...raw].filter(c => c.trim());
    emojiGrid.innerHTML = emojis.map(e => `<span>${e}</span>`).join('');
  }

  // PWA install
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    window._deferredPrompt = e;
    document.getElementById('installBtn').style.display = 'inline-flex';
  });

  // Service worker
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('service-worker.js')
      .then(() => console.log('✅ Service Worker enregistré'))
      .catch(e => console.warn('SW:', e));
  }

  // Offline/online banner
  window.addEventListener('offline', () => {
    document.body.insertAdjacentHTML('beforeend', '<div class="offline-banner" id="offlineBanner">⚠️ Pas de connexion — certaines fonctionnalités sont désactivées</div>');
  });
  window.addEventListener('online', () => {
    document.getElementById('offlineBanner')?.remove();
  });
});

// ════════════════════════════════════════════════════════════════════════════
// NAVIGATION
// ════════════════════════════════════════════════════════════════════════════

function showPage(pageId) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  const target = document.getElementById(`page-${pageId}`);
  if (target) {
    target.classList.add('active');
    // Scroll to top
    window.scrollTo(0, 0);
  }
  // Highlight nav
  document.querySelectorAll('.nav-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.page === pageId);
  });
  // Build TV grids when entering
  if (pageId === 'tv') {
    buildTvGrid('', currentTvCategory);
  }
}

// ════════════════════════════════════════════════════════════════════════════
// THÈME
// ════════════════════════════════════════════════════════════════════════════

function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme');
  const next = current === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  localStorage.setItem('wp_theme', next);
  updateThemeIcon(next);
}

function updateThemeIcon(theme) {
  const btn = document.getElementById('themeToggle');
  if (btn) btn.textContent = theme === 'dark' ? '🌙' : '☀️';
}

// ════════════════════════════════════════════════════════════════════════════
// PWA INSTALL
// ════════════════════════════════════════════════════════════════════════════

function installPWA() {
  if (window._deferredPrompt) {
    window._deferredPrompt.prompt();
    window._deferredPrompt.userChoice.then(choice => {
      if (choice.outcome === 'accepted') showToast('App installée ! 🎉', 'success');
      window._deferredPrompt = null;
    });
  }
}

// ════════════════════════════════════════════════════════════════════════════
// UTILS
// ════════════════════════════════════════════════════════════════════════════

/** Génère un code alphanumérique unique */
function generateRoomCode(len = 6) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  return Array.from({ length: len }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
}

/** Toast notification */
function showToast(msg, type = 'info', duration = 3500) {
  const icons = { success: '✅', error: '❌', info: 'ℹ️' };
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<span>${icons[type]}</span> ${msg}`;
  document.getElementById('toastContainer').appendChild(toast);
  setTimeout(() => {
    toast.style.animation = 'slideOutRight .25s ease forwards';
    toast.addEventListener('animationend', () => toast.remove());
  }, duration);
}

/** Copier texte dans presse-papier */
async function copyToClipboard(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Fallback
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
    return true;
  }
}

/** Format temps MM:SS */
function formatTime(sec) {
  if (!isFinite(sec)) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

/** Extraire video ID YouTube */
function getYoutubeId(url) {
  const regexps = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&\n?#]+)/,
    /youtube\.com\/shorts\/([^&\n?#]+)/
  ];
  for (const r of regexps) {
    const m = url.match(r);
    if (m) return m[1];
  }
  return null;
}

/** Vérifier si une URL est un flux HLS */
function isHlsUrl(url) {
  return url && (url.includes('.m3u8') || url.includes('m3u'));
}

// ════════════════════════════════════════════════════════════════════════════
// ONGLETS VIDÉO (form)
// ════════════════════════════════════════════════════════════════════════════

function setVideoTab(tabId, btn) {
  // tabId examples: 'url', 'youtube', 'file', 'tv', 'url2', 'youtube2', 'file2', 'tv2', 'streaming', 'streaming2'
  // Find the parent tabs-mini container, hide all sibling tab-contents, show the target
  const parent = btn.closest('.tabs-mini');
  if (parent) {
    parent.querySelectorAll('.tab-mini').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    // Find the adjacent tab contents (next siblings of parent, within the same form-group)
    const formGroup = parent.closest('.form-group') || parent.parentElement;
    formGroup.querySelectorAll('.video-tab-content').forEach(el => el.classList.remove('active'));
  }

  // Show target tab by ID
  const target = document.getElementById(`videoTab${capitalize(tabId)}`);
  if (target) target.classList.add('active');

  // Build TV mini if needed
  if (tabId === 'tv2') buildTvMiniGrid();
  // Build streaming grid if needed
  if (tabId === 'streaming') buildStreamingGrid('streamingGrid');
  if (tabId === 'streaming2') buildStreamingGrid('streamingGrid2');
}

function capitalize(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

// Gestion fichier local (page create)
function handleFileSelect(input) {
  if (input.files[0]) {
    document.getElementById('fileDropText').textContent = `📁 ${input.files[0].name}`;
  }
}

function handleRoomFileSelect(input) {
  if (input.files[0]) {
    document.getElementById('fileDropText2').textContent = `📁 ${input.files[0].name}`;
  }
}

// ════════════════════════════════════════════════════════════════════════════
// CRÉATION DE SALLE
// ════════════════════════════════════════════════════════════════════════════

async function createRoom() {
  const username = document.getElementById('createUsername').value.trim() || `Invité${Math.floor(Math.random()*100)}`;
  const name = document.getElementById('roomName').value.trim() || 'Ma salle WatchParty';
  const code = generateRoomCode();

  // Détecter la source vidéo via l'onglet actif (data-tab attribute)
  let mediaInfo = { type: 'none', url: '', title: '' };

  const activeTab = document.querySelector('#page-create .tab-mini.active');
  const tabId = activeTab ? activeTab.dataset.tab : 'url';

  if (tabId === 'url') {
    const url = document.getElementById('videoUrl').value.trim();
    if (url) mediaInfo = { type: isHlsUrl(url) ? 'hls' : 'direct', url, title: url };
  } else if (tabId === 'youtube') {
    const url = document.getElementById('videoYoutube').value.trim();
    const ytId = url ? getYoutubeId(url) : null;
    if (ytId) mediaInfo = { type: 'youtube', url, ytId, title: 'YouTube' };
  } else if (tabId === 'file') {
    const file = document.getElementById('videoFile').files[0];
    if (file) {
      localObjectUrl = URL.createObjectURL(file);
      mediaInfo = { type: 'local', url: localObjectUrl, title: file.name };
    }
  } else if (tabId === 'streaming') {
    const url = document.getElementById('streamingUrl').value.trim();
    const service = document.getElementById('streamingService').value;
    if (url) mediaInfo = { type: 'streaming', url, service, title: service };
  }

  currentUser = username;
  localStorage.setItem('wp_username', username);

  // Données salle Firebase
  const roomData = {
    code,
    name,
    creator: username,
    createdAt: Date.now(),
    media: mediaInfo,
    state: { playing: false, currentTime: 0, updatedAt: Date.now(), updatedBy: username },
    viewers: { [username]: { joinedAt: Date.now(), pseudo: username } }
  };

  if (db) {
    try {
      await FB.set(FB.ref(db, `rooms/${code}`), roomData);
      showToast(`Salle ${code} créée !`, 'success');
      enterRoom(code, name, mediaInfo);
    } catch (e) {
      showToast('Erreur Firebase : ' + e.message, 'error');
      console.error(e);
    }
  } else {
    // Mode démo — local seulement (Firebase non configuré)
    showToast('⚠️ Firebase non configuré — salle locale (sync désactivée)', 'info');
    enterRoom(code, name, mediaInfo, true);
  }
}

// ════════════════════════════════════════════════════════════════════════════
// REJOINDRE UNE SALLE
// ════════════════════════════════════════════════════════════════════════════

async function joinRoom() {
  const username = document.getElementById('joinUsername').value.trim() || `Invité${Math.floor(Math.random()*100)}`;
  const code = document.getElementById('joinInput').value.trim().toUpperCase();

  if (!code || code.length < 4) {
    showToast('Entrez un code de salle valide', 'error');
    return;
  }

  currentUser = username;
  localStorage.setItem('wp_username', username);

  if (!db) {
    showToast('⚠️ Firebase non configuré', 'error');
    return;
  }

  try {
    const snap = await FB.get(FB.ref(db, `rooms/${code}`));
    if (!snap.exists()) {
      showToast('Salle introuvable', 'error');
      return;
    }
    const data = snap.val();

    // S'enregistrer comme viewer
    await FB.set(FB.ref(db, `rooms/${code}/viewers/${username}`), {
      joinedAt: Date.now(),
      pseudo: username
    });

    showToast(`Vous avez rejoint "${data.name}" !`, 'success');
    enterRoom(code, data.name, data.media || { type: 'none', url: '' });
  } catch (e) {
    showToast('Erreur : ' + e.message, 'error');
    console.error(e);
  }
}

// ════════════════════════════════════════════════════════════════════════════
// ENTRER DANS UNE SALLE
// ════════════════════════════════════════════════════════════════════════════

function enterRoom(code, name, mediaInfo, localMode = false) {
  currentRoom = code;

  // UI
  document.getElementById('roomTitle').textContent = name || `Salle ${code}`;
  document.getElementById('roomCode').textContent = `Code : ${code}`;
  showPage('room');

  // Charger le média
  if (mediaInfo && mediaInfo.type !== 'none' && mediaInfo.url) {
    loadMedia(mediaInfo);
  }

  if (!localMode && db) {
    // Écouter les changements Firebase
    setupRoomListeners(code);
  }

  // Message de bienvenue dans le chat
  addChatMessage({ type: 'system', text: `✨ Bienvenue dans la salle ${code} !` });
  addChatMessage({ type: 'system', text: `👋 ${currentUser} a rejoint la salle` });

  // Notification aux autres
  if (db) {
    FB.push(FB.ref(db, `rooms/${code}/messages`), {
      type: 'system',
      text: `👋 ${currentUser} a rejoint la salle`,
      ts: Date.now()
    });
  }
}

// ════════════════════════════════════════════════════════════════════════════
// FIREBASE LISTENERS
// ════════════════════════════════════════════════════════════════════════════

function setupRoomListeners(code) {
  // Détacher les anciens listeners
  cleanupListeners();

  // 1. État vidéo (play/pause/seek)
  const stateRef = FB.ref(db, `rooms/${code}/state`);
  const stateOff = FB.onValue(stateRef, (snap) => {
    if (!snap.exists()) return;
    const state = snap.val();
    // Ignorer si c'est notre propre update
    if (state.updatedBy === currentUser && Date.now() - state.updatedAt < 1000) return;
    syncVideoState(state);
  });
  roomListeners.state = () => FB.off(stateRef, 'value', stateOff);

  // 2. Messages chat
  const msgRef = FB.ref(db, `rooms/${code}/messages`);
  const msgOff = FB.onChildAdded(msgRef, (snap) => {
    const msg = snap.val();
    if (!msg) return;
    addChatMessage(msg);
  });
  roomListeners.messages = () => FB.off(msgRef, 'child_added', msgOff);

  // 3. Viewers (compteur)
  const viewRef = FB.ref(db, `rooms/${code}/viewers`);
  const viewOff = FB.onValue(viewRef, (snap) => {
    const viewers = snap.val() || {};
    const count = Object.keys(viewers).length;
    document.getElementById('viewerCount').textContent = `👁 ${count}`;
  });
  roomListeners.viewers = () => FB.off(viewRef, 'value', viewOff);

  // 4. Changement de média
  const mediaRef = FB.ref(db, `rooms/${code}/media`);
  const mediaOff = FB.onValue(mediaRef, (snap) => {
    if (!snap.exists()) return;
    const media = snap.val();
    if (media && media.url) loadMedia(media);
  });
  roomListeners.media = () => FB.off(mediaRef, 'value', mediaOff);

  // 5. Réactions
  const reactRef = FB.ref(db, `rooms/${code}/reactions`);
  const reactOff = FB.onChildAdded(reactRef, (snap) => {
    const r = snap.val();
    if (r && r.emoji && r.user !== currentUser) {
      spawnFloatingReaction(r.emoji);
    }
  });
  roomListeners.reactions = () => FB.off(reactRef, 'child_added', reactOff);
}

function cleanupListeners() {
  Object.values(roomListeners).forEach(fn => { try { fn(); } catch {} });
  roomListeners = {};
}

// ════════════════════════════════════════════════════════════════════════════
// SYNCHRONISATION VIDÉO
// ════════════════════════════════════════════════════════════════════════════

/** Applique un état reçu de Firebase au lecteur local */
function syncVideoState(state) {
  isSyncing = true;

  const video = document.getElementById('videoPlayer');
  const isYt = document.getElementById('youtubeWrapper').style.display !== 'none';

  if (isYt && ytPlayer && typeof ytPlayer.getPlayerState === 'function') {
    // YouTube
    if (Math.abs(ytPlayer.getCurrentTime() - state.currentTime) > 2) {
      ytPlayer.seekTo(state.currentTime, true);
    }
    if (state.playing) ytPlayer.playVideo();
    else ytPlayer.pauseVideo();
  } else if (video && video.src) {
    // Native video
    if (Math.abs(video.currentTime - state.currentTime) > 2) {
      video.currentTime = state.currentTime;
    }
    if (state.playing && video.paused) video.play().catch(() => {});
    else if (!state.playing && !video.paused) video.pause();
  }

  setTimeout(() => { isSyncing = false; }, 500);
}

/** Envoyer un état à Firebase */
function pushVideoState(playing, currentTime) {
  if (isSyncing || !currentRoom || !db) return;
  FB.set(FB.ref(db, `rooms/${currentRoom}/state`), {
    playing,
    currentTime,
    updatedAt: Date.now(),
    updatedBy: currentUser
  });
}

// ════════════════════════════════════════════════════════════════════════════
// LECTEUR VIDÉO
// ════════════════════════════════════════════════════════════════════════════

function loadMedia(mediaInfo) {
  const placeholder = document.getElementById('playerPlaceholder');
  const video = document.getElementById('videoPlayer');
  const ytWrapper = document.getElementById('youtubeWrapper');
  const sw = document.getElementById('streamingWrapper');

  // Reset all panels
  placeholder.style.display = 'none';
  video.style.display = 'none';
  ytWrapper.style.display = 'none';
  if (sw) sw.style.display = 'none';

  // Cleanup HLS
  if (hlsInstance) { hlsInstance.destroy(); hlsInstance = null; }

  if (mediaInfo.type === 'streaming') {
    // Mode streaming côte à côte (Netflix, Prime, Disney+, etc.)
    loadStreamingContent(mediaInfo);

  } else if (mediaInfo.type === 'youtube' || (mediaInfo.url && getYoutubeId(mediaInfo.url))) {
    // YouTube
    const ytId = mediaInfo.ytId || getYoutubeId(mediaInfo.url);
    if (!ytId) { placeholder.style.display = 'flex'; return; }
    ytWrapper.style.display = 'block';
    loadYoutubePlayer(ytId);

  } else if (mediaInfo.type === 'hls' || isHlsUrl(mediaInfo.url)) {
    // HLS stream (m3u8)
    video.style.display = 'block';
    loadHlsStream(video, mediaInfo.url);

  } else if (mediaInfo.url) {
    // Direct MP4 / local
    video.style.display = 'block';
    video.src = mediaInfo.url;
    video.load();
    attachVideoEvents(video);
  } else {
    placeholder.style.display = 'flex';
  }
}

function loadHlsStream(video, url) {
  if (Hls.isSupported()) {
    hlsInstance = new Hls({
      enableWorker: true,
      lowLatencyMode: true,
      backBufferLength: 30
    });
    hlsInstance.loadSource(url);
    hlsInstance.attachMedia(video);
    hlsInstance.on(Hls.Events.MANIFEST_PARSED, () => {
      video.play().catch(() => {});
    });
    hlsInstance.on(Hls.Events.ERROR, (e, data) => {
      if (data.fatal) {
        showToast('Erreur de flux : ' + data.details, 'error');
      }
    });
  } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
    // Safari natif
    video.src = url;
    video.play().catch(() => {});
  } else {
    showToast('HLS non supporté sur ce navigateur', 'error');
  }
  attachVideoEvents(video);
}

function attachVideoEvents(video) {
  // Eviter les doublons
  video.onplay = () => { if (!isSyncing) pushVideoState(true, video.currentTime); };
  video.onpause = () => { if (!isSyncing) pushVideoState(false, video.currentTime); };
  video.onseeked = () => {
    const now = Date.now();
    if (!isSyncing && now - lastSeekTs > 500) {
      lastSeekTs = now;
      pushVideoState(!video.paused, video.currentTime);
    }
  };
}

// ─── YouTube Player ─────────────────────────────────────────────────────────

function loadYoutubePlayer(ytId) {
  if (!ytApiLoaded) {
    // Charger l'API YouTube
    if (!document.getElementById('yt-api-script')) {
      const tag = document.createElement('script');
      tag.id = 'yt-api-script';
      tag.src = 'https://www.youtube.com/iframe_api';
      document.head.appendChild(tag);
    }
    ytSyncPending = ytId;
    return;
  }

  if (ytPlayer) {
    ytPlayer.loadVideoById(ytId);
    return;
  }

  ytPlayer = new YT.Player('youtubePlayer', {
    videoId: ytId,
    playerVars: { autoplay: 1, controls: 1, rel: 0 },
    events: {
      onReady: (e) => { e.target.playVideo(); },
      onStateChange: (e) => {
        if (isSyncing) return;
        if (e.data === YT.PlayerState.PLAYING) pushVideoState(true, e.target.getCurrentTime());
        if (e.data === YT.PlayerState.PAUSED)  pushVideoState(false, e.target.getCurrentTime());
      }
    }
  });
}

// Callback YouTube API ready
window.onYouTubeIframeAPIReady = function() {
  ytApiLoaded = true;
  if (ytSyncPending) {
    loadYoutubePlayer(ytSyncPending);
    ytSyncPending = null;
  }
};

// ════════════════════════════════════════════════════════════════════════════
// CHANGER DE MÉDIA DANS UNE SALLE
// ════════════════════════════════════════════════════════════════════════════

async function changeMedia() {
  if (!currentRoom) return;

  let mediaInfo = { type: 'none', url: '', title: '' };
  const activeTab = document.querySelector('#mediaPanel .tab-mini.active');
  const tabId = activeTab ? activeTab.dataset.tab : 'url2';

  if (tabId === 'url2') {
    const url = document.getElementById('newVideoUrl').value.trim();
    if (url) mediaInfo = { type: isHlsUrl(url) ? 'hls' : 'direct', url, title: url };
  } else if (tabId === 'youtube2') {
    const url = document.getElementById('newYoutubeUrl').value.trim();
    const ytId = url ? getYoutubeId(url) : null;
    if (ytId) mediaInfo = { type: 'youtube', url, ytId, title: 'YouTube' };
  } else if (tabId === 'file2') {
    const file = document.getElementById('newVideoFile').files[0];
    if (file) {
      if (localObjectUrl) URL.revokeObjectURL(localObjectUrl);
      localObjectUrl = URL.createObjectURL(file);
      mediaInfo = { type: 'local', url: localObjectUrl, title: file.name };
    }
  } else if (tabId === 'streaming2') {
    const url = document.getElementById('streamingUrl2').value.trim();
    const service = document.getElementById('streamingService2').value;
    if (url) mediaInfo = { type: 'streaming', url, service, title: service };
  }

  if (mediaInfo.type === 'none') {
    showToast('Entrez une URL valide', 'error');
    return;
  }

  // Sauvegarder dans Firebase
  if (db) {
    await FB.set(FB.ref(db, `rooms/${currentRoom}/media`), mediaInfo);
    await FB.set(FB.ref(db, `rooms/${currentRoom}/state`), {
      playing: false, currentTime: 0, updatedAt: Date.now(), updatedBy: currentUser
    });
    // Notifier dans le chat
    FB.push(FB.ref(db, `rooms/${currentRoom}/messages`), {
      type: 'system',
      text: `🎬 ${currentUser} a changé la vidéo`,
      ts: Date.now()
    });
  } else {
    loadMedia(mediaInfo);
  }

  toggleMediaPanel();
  showToast('Média chargé !', 'success');
}

// ════════════════════════════════════════════════════════════════════════════
// CHAT
// ════════════════════════════════════════════════════════════════════════════

function addChatMessage(msg) {
  const container = document.getElementById('chatMessages');
  if (!container) return;

  const div = document.createElement('div');
  const isSelf = msg.author === currentUser;
  const isSystem = msg.type === 'system';

  div.className = `chat-msg ${isSelf ? 'self' : ''} ${isSystem ? 'system' : ''}`;

  if (isSystem) {
    div.innerHTML = `<div class="chat-bubble">${msg.text}</div>`;
  } else {
    div.innerHTML = `
      ${!isSelf ? `<div class="chat-msg-author">${msg.author || 'Invité'}</div>` : ''}
      <div class="chat-bubble">${escapeHtml(msg.text)}</div>
    `;
  }

  container.appendChild(div);
  container.scrollTop = container.scrollHeight;
}

function sendMessage() {
  const input = document.getElementById('chatInput');
  const text = input.value.trim();
  if (!text) return;

  const msg = {
    type: 'text',
    author: currentUser,
    text,
    ts: Date.now()
  };

  // Afficher localement
  addChatMessage(msg);

  // Envoyer Firebase
  if (db && currentRoom) {
    FB.push(FB.ref(db, `rooms/${currentRoom}/messages`), msg);
  }

  input.value = '';
  document.getElementById('emojiPicker').style.display = 'none';
}

function insertEmoji(emoji) {
  const input = document.getElementById('chatInput');
  input.value += emoji;
  input.focus();
}

function toggleEmojiPicker() {
  const picker = document.getElementById('emojiPicker');
  picker.style.display = picker.style.display === 'none' ? 'block' : 'none';
}

function escapeHtml(text) {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ════════════════════════════════════════════════════════════════════════════
// RÉACTIONS
// ════════════════════════════════════════════════════════════════════════════

function sendReaction(emoji) {
  spawnFloatingReaction(emoji);

  if (db && currentRoom) {
    FB.push(FB.ref(db, `rooms/${currentRoom}/reactions`), {
      emoji,
      user: currentUser,
      ts: Date.now()
    });
  }
}

function spawnFloatingReaction(emoji) {
  const container = document.getElementById('reactionsFloating');
  if (!container) return;

  const el = document.createElement('div');
  el.className = 'floating-reaction';
  el.textContent = emoji;
  el.style.left = `${10 + Math.random() * 80}%`;
  container.appendChild(el);

  el.addEventListener('animationend', () => el.remove());
}

// ════════════════════════════════════════════════════════════════════════════
// UI HELPERS
// ════════════════════════════════════════════════════════════════════════════

function toggleMediaPanel() {
  const panel = document.getElementById('mediaPanel');
  const isHidden = panel.style.display === 'none';
  panel.style.display = isHidden ? 'block' : 'none';
  if (isHidden) buildTvMiniGrid();
}

function toggleChat() {
  const chat = document.getElementById('roomChat');
  chat.classList.toggle('hidden');
}

function copyRoomLink() {
  if (!currentRoom) return;
  const url = `${location.origin}${location.pathname}?room=${currentRoom}`;
  copyToClipboard(url).then(() => showToast('Lien copié ! 🔗', 'success'));
}

function leaveRoom() {
  // Cleanup
  cleanupListeners();
  if (hlsInstance) { hlsInstance.destroy(); hlsInstance = null; }
  if (localObjectUrl) { URL.revokeObjectURL(localObjectUrl); localObjectUrl = null; }

  const video = document.getElementById('videoPlayer');
  video.pause();
  video.src = '';
  video.style.display = 'none';

  document.getElementById('youtubeWrapper').style.display = 'none';
  const sw = document.getElementById('streamingWrapper');
  if (sw) sw.style.display = 'none';
  document.getElementById('playerPlaceholder').style.display = 'flex';
  document.getElementById('chatMessages').innerHTML = '';
  document.getElementById('mediaPanel').style.display = 'none';

  // Retirer le viewer de Firebase
  if (db && currentRoom) {
    FB.set(FB.ref(db, `rooms/${currentRoom}/viewers/${currentUser}`), null);
  }

  currentRoom = null;
  showPage('home');
}

// ════════════════════════════════════════════════════════════════════════════
// DRAG & DROP fichier
// ════════════════════════════════════════════════════════════════════════════

['fileDrop'].forEach(id => {
  const el = document.getElementById(id);
  if (!el) return;
  el.addEventListener('dragover', (e) => { e.preventDefault(); el.classList.add('drag-over'); });
  el.addEventListener('dragleave', () => el.classList.remove('drag-over'));
  el.addEventListener('drop', (e) => {
    e.preventDefault();
    el.classList.remove('drag-over');
    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith('video/')) {
      const input = el.querySelector('input[type="file"]');
      // Simulate file selection
      const dt = new DataTransfer();
      dt.items.add(file);
      input.files = dt.files;
      document.getElementById('fileDropText').textContent = `📁 ${file.name}`;
    }
  });
  el.addEventListener('click', () => el.querySelector('input[type="file"]').click());
});

// ════════════════════════════════════════════════════════════════════════════
// SERVICES DE STREAMING (Netflix, Prime Video, Disney+, etc.)
// ════════════════════════════════════════════════════════════════════════════

/**
 * Catalogue des services de streaming supportés.
 * Ces services bloquent les iframes pour des raisons de sécurité (X-Frame-Options).
 * WatchParty propose donc un mode "Côte à côte" : chaque utilisateur ouvre le
 * contenu dans un onglet séparé, et la synchronisation play/pause/seek se fait
 * via Firebase. Un guide d'extension optionnel permet une sync plus profonde.
 */
const STREAMING_SERVICES = [
  {
    id: 'netflix',
    name: 'Netflix',
    logo: '🎬',
    color: '#e50914',
    baseUrl: 'https://www.netflix.com',
    searchUrl: 'https://www.netflix.com/search?q=',
    embedBlocked: true,
    placeholder: 'https://www.netflix.com/watch/...',
    hint: 'Collez le lien du film depuis Netflix (ex: netflix.com/watch/70143836)',
    icon: `<svg viewBox="0 0 111 30" width="80" fill="#e50914"><path d="M105.06 0v18.75l-10.7-18.75H82.24v28.04l-10.4-28.04H60.02L49.86 27.2 39.6 0H27.9L17.63 27.18 7.5 0H0l14.15 30h13.6l9.18-20.67L46.1 30h13.6L74 0h-7.37l-9.82 26.44V0H47.8v27.82L37.47 0zm0 0"/></svg>`
  },
  {
    id: 'prime',
    name: 'Prime Video',
    logo: '🎥',
    color: '#00a8e1',
    baseUrl: 'https://www.primevideo.com',
    searchUrl: 'https://www.primevideo.com/?phrase=',
    embedBlocked: true,
    placeholder: 'https://www.primevideo.com/detail/...',
    hint: 'Collez le lien depuis Prime Video',
    icon: `<svg viewBox="0 0 400 120" width="80"><text y="85" font-size="72" font-family="Arial" font-weight="bold" fill="#00a8e1">prime</text></svg>`
  },
  {
    id: 'disney',
    name: 'Disney+',
    logo: '✨',
    color: '#113ccf',
    baseUrl: 'https://www.disneyplus.com',
    searchUrl: 'https://www.disneyplus.com/search/',
    embedBlocked: true,
    placeholder: 'https://www.disneyplus.com/video/...',
    hint: 'Collez le lien depuis Disney+',
    icon: `<svg viewBox="0 0 200 60" width="80"><text y="48" font-size="52" font-family="Arial" font-weight="bold" fill="#113ccf">Disney+</text></svg>`
  },
  {
    id: 'hbomax',
    name: 'Max (HBO)',
    logo: '📺',
    color: '#002be7',
    baseUrl: 'https://www.max.com',
    searchUrl: 'https://www.max.com/search?q=',
    embedBlocked: true,
    placeholder: 'https://www.max.com/movies/...',
    hint: 'Collez le lien depuis Max / HBO Max',
    icon: null
  },
  {
    id: 'appletv',
    name: 'Apple TV+',
    logo: '🍎',
    color: '#555',
    baseUrl: 'https://tv.apple.com',
    searchUrl: 'https://tv.apple.com/search?term=',
    embedBlocked: true,
    placeholder: 'https://tv.apple.com/movie/...',
    hint: 'Collez le lien depuis Apple TV+',
    icon: null
  },
  {
    id: 'crunchyroll',
    name: 'Crunchyroll',
    logo: '🍥',
    color: '#f47521',
    baseUrl: 'https://www.crunchyroll.com',
    searchUrl: 'https://www.crunchyroll.com/search?q=',
    embedBlocked: true,
    placeholder: 'https://www.crunchyroll.com/watch/...',
    hint: 'Collez le lien depuis Crunchyroll',
    icon: null
  },
  {
    id: 'mubi',
    name: 'MUBI',
    logo: '🎞️',
    color: '#2a2a2a',
    baseUrl: 'https://mubi.com',
    searchUrl: 'https://mubi.com/films/',
    embedBlocked: true,
    placeholder: 'https://mubi.com/films/...',
    hint: 'Collez le lien depuis MUBI',
    icon: null
  }
];

/** Construit la grille de sélection des services de streaming */
function buildStreamingGrid(containerId) {
  const container = document.getElementById(containerId);
  if (!container) return;
  container.innerHTML = STREAMING_SERVICES.map(s => `
    <div class="streaming-card" onclick="selectStreamingService('${s.id}', '${containerId}')"
         style="--s-color:${s.color}" data-service-id="${s.id}">
      <span class="streaming-logo">${s.logo}</span>
      <span class="streaming-name">${s.name}</span>
    </div>
  `).join('');
}

/** Sélectionne un service et affiche les champs associés */
function selectStreamingService(serviceId, containerId) {
  const service = STREAMING_SERVICES.find(s => s.id === serviceId);
  if (!service) return;

  // Mettre en surbrillance la carte sélectionnée
  const container = document.getElementById(containerId);
  container.querySelectorAll('.streaming-card').forEach(c => c.classList.remove('active'));
  container.querySelector(`[data-service-id="${serviceId}"]`)?.classList.add('active');

  // Déterminer les IDs des champs selon le contexte (create vs room)
  const isRoom = containerId === 'streamingGrid2';
  const inputId = isRoom ? 'streamingUrl2' : 'streamingUrl';
  const selectId = isRoom ? 'streamingService2' : 'streamingService';
  const detailId = isRoom ? 'streamingDetail2' : 'streamingDetail';

  // Mettre à jour les champs
  const input = document.getElementById(inputId);
  const select = document.getElementById(selectId);
  const detail = document.getElementById(detailId);

  if (input) input.placeholder = service.placeholder;
  if (select) select.value = service.name;
  if (detail) {
    detail.innerHTML = `
      <div class="streaming-hint">
        <span>${service.logo}</span>
        <div>
          <strong>${service.name}</strong><br>
          <small>${service.hint}</small>
        </div>
        <a href="${service.baseUrl}" target="_blank" class="btn btn-ghost btn-sm" style="flex-shrink:0">
          Ouvrir ${service.name} →
        </a>
      </div>
      <div class="streaming-warning">
        ⚠️ <strong>Mode côte à côte :</strong> Chaque participant ouvre le contenu dans son propre compte ${service.name}.
        WatchParty synchronise le <em>play/pause/seek</em> via Firebase. 
        <a href="#" onclick="showStreamingExtensionGuide();return false">En savoir plus →</a>
      </div>
    `;
    detail.style.display = 'block';
  }
}

/** Affiche le guide d'utilisation du mode streaming */
function showStreamingExtensionGuide() {
  showToast('📖 Guide affiché dans la console — voir README', 'info', 6000);
  console.info(`
  ═══════════════════════════════════════════════════════════
  WATCHPARTY — MODE STREAMING (Netflix, Prime, Disney+, etc.)
  ═══════════════════════════════════════════════════════════

  Les plateformes de streaming BLOQUENT l'intégration iframe
  pour des raisons de DRM et de sécurité. C'est une limitation
  technique imposée par ces services, non par WatchParty.

  ┌─ COMMENT ÇA MARCHE ──────────────────────────────────────┐
  │                                                           │
  │  1. Chaque participant ouvre son propre compte Netflix,   │
  │     Prime Video, Disney+, etc.                            │
  │                                                           │
  │  2. Vous collez le lien du contenu dans WatchParty       │
  │     (ex: netflix.com/watch/70143836)                      │
  │                                                           │
  │  3. Tout le monde clique "Ouvrir dans un onglet"          │
  │                                                           │
  │  4. WatchParty synchronise le play/pause via Firebase     │
  │     → utilisez les boutons ▶ ⏸ ⏩ dans WatchParty        │
  │                                                           │
  │  5. Le chat reste ouvert dans WatchParty                  │
  │                                                           │
  └───────────────────────────────────────────────────────────┘

  Pour une sync automatique plus profonde, l'extension
  navigateur "Teleparty" (ex Netflix Party) peut compléter
  WatchParty pour les utilisateurs avancés.
  `);
}

/** Charge un contenu streaming dans le lecteur (mode côte à côte) */
function loadStreamingContent(mediaInfo) {
  const service = STREAMING_SERVICES.find(s => s.name === mediaInfo.service) || {};
  const placeholder = document.getElementById('playerPlaceholder');
  const video = document.getElementById('videoPlayer');
  const ytWrapper = document.getElementById('youtubeWrapper');
  let sw = document.getElementById('streamingWrapper');

  // Reset
  video.style.display = 'none';
  ytWrapper.style.display = 'none';
  placeholder.style.display = 'none';

  // Créer le wrapper streaming si pas encore là
  if (!sw) {
    sw = document.createElement('div');
    sw.id = 'streamingWrapper';
    sw.style.cssText = 'width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;background:#000;gap:1.5rem;padding:2rem;';
    document.getElementById('playerWrapper').appendChild(sw);
  }
  sw.style.display = 'flex';

  const logoEl = service.logo || '🎬';
  const color = service.color || 'var(--accent)';

  sw.innerHTML = `
    <div style="text-align:center;max-width:480px;">
      <div style="font-size:4rem;margin-bottom:1rem;">${logoEl}</div>
      <h3 style="font-family:var(--font-display);font-size:1.4rem;color:#fff;margin-bottom:.5rem;">${service.name || 'Streaming'}</h3>
      <p style="color:rgba(255,255,255,0.5);font-size:.85rem;margin-bottom:1.5rem;word-break:break-all;">${mediaInfo.url}</p>

      <div class="streaming-sync-panel">
        <div class="sync-info">
          <span class="sync-dot" id="syncDot">●</span>
          <span id="syncStatus">En attente de synchronisation…</span>
        </div>
        <div class="sync-controls">
          <button class="sync-btn" onclick="streamingSync('play')" title="Play (sync tous)">
            <svg width="22" height="22" viewBox="0 0 24 24"><polygon points="5,3 19,12 5,21" fill="currentColor"/></svg>
          </button>
          <button class="sync-btn" onclick="streamingSync('pause')" title="Pause (sync tous)">
            <svg width="22" height="22" viewBox="0 0 24 24"><rect x="6" y="4" width="4" height="16" fill="currentColor"/><rect x="14" y="4" width="4" height="16" fill="currentColor"/></svg>
          </button>
          <div class="sync-time-input">
            <input type="text" id="syncSeekInput" placeholder="0:00" style="width:70px;text-align:center;" />
            <button class="sync-btn" onclick="streamingSync('seek')" title="Aller à ce timestamp">⏩</button>
          </div>
        </div>
        <p class="sync-hint">Ces boutons synchronisent la lecture pour tous — chacun doit être sur le même contenu dans son onglet ${service.name || 'streaming'}.</p>
      </div>

      <div style="display:flex;gap:.75rem;justify-content:center;flex-wrap:wrap;margin-top:1.5rem;">
        <a href="${mediaInfo.url}" target="_blank" class="btn btn-primary" style="background:${color};border:none;">
          ▶ Ouvrir dans ${service.name || 'le service'}
        </a>
        <button class="btn btn-ghost" onclick="copyToClipboard('${mediaInfo.url}').then(()=>showToast('Lien copié !','success'))">
          🔗 Copier le lien pour les amis
        </button>
      </div>
    </div>
  `;

  // Écouter les commandes de sync de la salle
  watchStreamingSyncCommands();
}

/** Envoie une commande de sync streaming à tous les participants */
function streamingSync(action) {
  let currentTime = 0;
  if (action === 'seek') {
    const raw = document.getElementById('syncSeekInput')?.value || '0';
    // Parser MM:SS ou secondes
    if (raw.includes(':')) {
      const [m, s] = raw.split(':').map(Number);
      currentTime = (m * 60) + (s || 0);
    } else {
      currentTime = parseFloat(raw) || 0;
    }
  }

  const cmd = { action, currentTime, sentBy: currentUser, ts: Date.now() };

  // Afficher feedback local
  updateSyncStatus(action, currentTime);

  // Envoyer via Firebase
  if (db && currentRoom) {
    FB.set(FB.ref(db, `rooms/${currentRoom}/streamingCmd`), cmd);
    FB.push(FB.ref(db, `rooms/${currentRoom}/messages`), {
      type: 'system',
      text: `${action === 'play' ? '▶ Play' : action === 'pause' ? '⏸ Pause' : `⏩ Aller à ${formatTime(currentTime)}`} — par ${currentUser}`,
      ts: Date.now()
    });
  }
}

function updateSyncStatus(action, time) {
  const dot = document.getElementById('syncDot');
  const status = document.getElementById('syncStatus');
  if (!status) return;
  const labels = { play: '▶ En lecture', pause: '⏸ En pause', seek: `⏩ Aller à ${formatTime(time)}` };
  if (dot) { dot.style.color = action === 'play' ? '#28c840' : '#febc2e'; }
  if (status) status.textContent = labels[action] || action;
}

/** Écoute les commandes streaming Firebase */
function watchStreamingSyncCommands() {
  if (!db || !currentRoom) return;
  const cmdRef = FB.ref(db, `rooms/${currentRoom}/streamingCmd`);
  const off = FB.onValue(cmdRef, (snap) => {
    if (!snap.exists()) return;
    const cmd = snap.val();
    if (!cmd || cmd.sentBy === currentUser) return;
    updateSyncStatus(cmd.action, cmd.currentTime);
    showToast(`${cmd.sentBy} : ${cmd.action === 'play' ? '▶ Play' : cmd.action === 'pause' ? '⏸ Pause' : `⏩ ${formatTime(cmd.currentTime)}`}`, 'info', 2500);
  });
  roomListeners.streamingCmd = () => FB.off(cmdRef, 'value', off);
}

