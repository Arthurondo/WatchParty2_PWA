/**
 * tv-channels.js — Bibliothèque des chaînes TV
 * 
 * Sources des flux : IPTV open-source (iptv-org/iptv)
 * Note : Les flux m3u8 publics peuvent changer. Des flux de secours sont fournis.
 * 
 * Pour ajouter une chaîne : { name, logo, url, category }
 */

const TV_CHANNELS = [
  // ─── FRANÇAISES ──────────────────────────────────────────────────────────
  {
    name: "TF1",
    logo: "1️⃣",
    category: "Françaises",
    // Flux public (vérifiez la disponibilité)
    url: "https://raw.githubusercontent.com/iptv-org/iptv/master/streams/fr.m3u",
    directUrl: "https://hls.tf1.fr/tf1/live/1536652/tf1/index.m3u8",
    fallbackUrl: "https://stream.tf1.fr/tf1/live/hls/HD/tf1.m3u8"
  },
  {
    name: "France 2",
    logo: "2️⃣",
    category: "Françaises",
    directUrl: "https://stream-ec.france.tv/france-2/hls/France-2.m3u8",
    fallbackUrl: null
  },
  {
    name: "France 3",
    logo: "3️⃣",
    category: "Françaises",
    directUrl: "https://stream-ec.france.tv/france-3-ile-de-france/hls/France-3.m3u8",
    fallbackUrl: null
  },
  {
    name: "Canal+",
    logo: "➕",
    category: "Françaises",
    directUrl: "https://hls.canalplus.fr/canalplus/live/1536652/canalplus/index.m3u8",
    fallbackUrl: null,
    premium: true
  },
  {
    name: "France 4",
    logo: "4️⃣",
    category: "Françaises",
    directUrl: "https://stream-ec.france.tv/france-4/hls/France-4.m3u8",
    fallbackUrl: null
  },
  {
    name: "M6",
    logo: "6️⃣",
    category: "Françaises",
    directUrl: "https://hls.m6.fr/m6/live/index.m3u8",
    fallbackUrl: null
  },
  {
    name: "Arte",
    logo: "🎨",
    category: "Françaises",
    directUrl: "https://artesimulcast.akamaized.net/hls/live/2031003/artelive_fr/index.m3u8",
    fallbackUrl: null
  },
  {
    name: "C8",
    logo: "8️⃣",
    category: "Françaises",
    directUrl: null,
    fallbackUrl: null
  },
  {
    name: "TMC",
    logo: "📡",
    category: "Françaises",
    directUrl: null,
    fallbackUrl: null
  },
  {
    name: "TFX",
    logo: "✖️",
    category: "Françaises",
    directUrl: null,
    fallbackUrl: null
  },
  {
    name: "W9",
    logo: "9️⃣",
    category: "Françaises",
    directUrl: null,
    fallbackUrl: null
  },
  {
    name: "France 5",
    logo: "5️⃣",
    category: "Françaises",
    directUrl: "https://stream-ec.france.tv/france-5/hls/France-5.m3u8",
    fallbackUrl: null
  },

  // ─── INFO / NEWS ─────────────────────────────────────────────────────────
  {
    name: "BFM TV",
    logo: "📰",
    category: "Info",
    directUrl: "https://bfmtv-live.akamaized.net/hls/live/2035095/bfmtv/master_480.m3u8",
    fallbackUrl: "https://raw.githubusercontent.com/iptv-org/iptv/master/channels/fr.m3u"
  },
  {
    name: "CNews",
    logo: "🗞️",
    category: "Info",
    directUrl: "https://cnews-live.akamaized.net/hls/live/2007696/cnews/master_720.m3u8",
    fallbackUrl: null
  },
  {
    name: "LCI",
    logo: "📺",
    category: "Info",
    directUrl: null,
    fallbackUrl: null
  },
  {
    name: "France Info",
    logo: "ℹ️",
    category: "Info",
    directUrl: "https://stream-ec.france.tv/france-info/hls/France-info.m3u8",
    fallbackUrl: null
  },
  {
    name: "CNN",
    logo: "🌍",
    category: "Info",
    directUrl: "https://cnn-cnninternational-1-eu.samsung.wurl.tv/manifest/playlist.m3u8",
    fallbackUrl: "https://dai.google.com/linear/hls/event/Sid4xiTQTkCT1bvB0wTb7A/master.m3u8"
  },
  {
    name: "BBC News",
    logo: "🇬🇧",
    category: "Info",
    directUrl: "https://vs-hls-push-uk-live.akamaized.net/x=4/i=urn:bbc:pips:service:bbc_news24/pc_hd_abr_v2.m3u8",
    fallbackUrl: null
  },
  {
    name: "Al Jazeera",
    logo: "🌐",
    category: "Info",
    directUrl: "https://live-hls-web-aje.getaj.net/AJE/01.m3u8",
    fallbackUrl: null
  },
  {
    name: "BFMTV BFM Business",
    logo: "💹",
    category: "Info",
    directUrl: null,
    fallbackUrl: null
  },

  // ─── SPORT ───────────────────────────────────────────────────────────────
  {
    name: "Eurosport 1",
    logo: "🏅",
    category: "Sport",
    directUrl: null,
    fallbackUrl: null
  },
  {
    name: "L'Équipe",
    logo: "⚽",
    category: "Sport",
    directUrl: "https://lequipe-live.akamaized.net/hls/live/2043946/lequipetv/master_1500.m3u8",
    fallbackUrl: null
  },
  {
    name: "beIN Sports",
    logo: "🏆",
    category: "Sport",
    directUrl: null,
    fallbackUrl: null,
    premium: true
  },

  // ─── CULTURE / DÉCOUVERTE ─────────────────────────────────────────────────
  {
    name: "Tivi5Monde",
    logo: "🌍",
    category: "Culture",
    directUrl: "https://tivi5mondeplusafrique-lh.akamaihd.net/i/TIVI5MONDEPLUS_AFRIQUE@186292/master.m3u8",
    fallbackUrl: null
  },
  {
    name: "Euronews FR",
    logo: "🇪🇺",
    category: "Info",
    directUrl: "https://euronews-euronews-francais-1-eu.samsung.wurl.tv/manifest/playlist.m3u8",
    fallbackUrl: null
  },
  {
    name: "TV5 Monde",
    logo: "🗼",
    category: "Françaises",
    directUrl: "https://tv5mondeplusinfo-lh.akamaihd.net/i/TV5MONDEPLUS_INFO@586655/master.m3u8",
    fallbackUrl: null
  },

  // ─── MUSIQUE ─────────────────────────────────────────────────────────────
  {
    name: "NRJ Hits",
    logo: "🎵",
    category: "Musique",
    directUrl: null,
    fallbackUrl: null
  },
  {
    name: "MCM",
    logo: "🎸",
    category: "Musique",
    directUrl: null,
    fallbackUrl: null
  },

  // ─── DÉMO (flux toujours actifs pour tester) ─────────────────────────────
  {
    name: "Big Buck Bunny",
    logo: "🐰",
    category: "Démo",
    directUrl: "https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8",
    fallbackUrl: "https://devstreaming-cdn.apple.com/videos/streaming/examples/img_bipbop_adv_example_fmp4/master.m3u8"
  },
  {
    name: "Apple Demo HLS",
    logo: "🍎",
    category: "Démo",
    directUrl: "https://devstreaming-cdn.apple.com/videos/streaming/examples/bipbop_4x3/bipbop_4x3_variant.m3u8",
    fallbackUrl: null
  },
  {
    name: "Test Stream HD",
    logo: "🎬",
    category: "Démo",
    directUrl: "https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8",
    fallbackUrl: null
  }
];

// Catégories disponibles
const TV_CATEGORIES = [...new Set(TV_CHANNELS.map(c => c.category))];

/**
 * Renvoie le meilleur URL disponible pour une chaîne
 */
function getChannelUrl(channel) {
  return channel.directUrl || channel.fallbackUrl || null;
}

/**
 * Construit la grille TV complète
 */
function buildTvGrid(filter = "", category = "all") {
  const grid = document.getElementById("tvGrid");
  if (!grid) return;

  const inRoom = !!window.currentRoom;

  const filtered = TV_CHANNELS.filter(ch => {
    const matchText = ch.name.toLowerCase().includes(filter.toLowerCase());
    const matchCat = category === "all" || ch.category === category;
    return matchText && matchCat;
  });

  grid.innerHTML = filtered.map(ch => {
    const url = getChannelUrl(ch);
    const hasStream = !!url;
    return `
      <div class="tv-card ${!hasStream ? 'tv-card-unavailable' : ''}"
           onclick="${hasStream ? (inRoom ? `selectTvForRoom('${ch.name}', '${url}')` : `watchTv('${ch.name}', '${url}')`) : 'showToast(\"Flux non disponible\", \"error\")'}"
           title="${ch.name}${ch.premium ? ' (Premium)' : ''}${!hasStream ? ' (Flux non disponible)' : ''}">
        <span class="tv-card-logo">${ch.logo}</span>
        <div class="tv-card-name">${ch.name}</div>
        <div class="tv-card-cat">${ch.category}</div>
        ${hasStream ? '<span class="tv-card-live">● LIVE</span>' : '<span class="tv-card-live" style="background:var(--text-dim)">N/D</span>'}
        ${ch.premium ? '<span class="tv-card-live" style="background:#febc2e;color:#000;margin-left:2px">★ Premium</span>' : ''}
      </div>
    `;
  }).join('');

  // Add hover style for unavailable
  document.querySelectorAll('.tv-card-unavailable').forEach(el => {
    el.style.opacity = '0.5';
    el.style.cursor = 'not-allowed';
  });
}

/**
 * Construit les boutons de catégories
 */
function buildTvCategories() {
  const container = document.getElementById("tvCategories");
  if (!container) return;
  container.innerHTML = `
    <button class="tv-cat-btn active" onclick="filterTvCategory('all', this)">Toutes</button>
    ${TV_CATEGORIES.map(cat => `<button class="tv-cat-btn" onclick="filterTvCategory('${cat}', this)">${cat}</button>`).join('')}
  `;
}

let currentTvCategory = "all";

function filterTvCategory(cat, btn) {
  currentTvCategory = cat;
  document.querySelectorAll('.tv-cat-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  buildTvGrid(document.getElementById("tvSearch")?.value || "", cat);
}

function filterChannels(query) {
  buildTvGrid(query, currentTvCategory);
}

/**
 * Regarder une chaîne TV depuis la page TV (crée une salle)
 */
function watchTv(name, url) {
  // Pré-remplir et aller sur la page de création de salle
  document.getElementById("roomName").value = `📺 ${name}`;
  document.getElementById("videoUrl").value = url;
  // Activer l'onglet URL
  document.querySelectorAll('.video-tab-content').forEach(el => el.classList.remove('active'));
  document.getElementById("videoTabUrl").classList.add('active');
  document.querySelectorAll('#page-create .tab-mini').forEach((btn, i) => {
    btn.classList.toggle('active', i === 0);
  });
  showPage('create');
  showToast(`📺 ${name} sélectionnée`, 'success');
}

/**
 * Sélectionner une chaîne TV depuis le panneau média dans une salle
 */
function selectTvForRoom(name, url) {
  document.getElementById("newVideoUrl").value = url;
  // Switcher sur onglet URL
  document.querySelectorAll('#videoTabUrl2, #videoTabYoutube2, #videoTabFile2, #videoTabTv2').forEach(el => el.classList.remove('active'));
  document.getElementById("videoTabUrl2").classList.add('active');
  showToast(`📺 ${name} sélectionnée`, 'info');
}

/**
 * Construit la mini-grille TV dans le panneau média de la salle
 */
function buildTvMiniGrid() {
  const container = document.getElementById("tvMiniGrid");
  if (!container) return;
  container.innerHTML = TV_CHANNELS
    .filter(ch => getChannelUrl(ch))
    .map(ch => `
      <div class="tv-mini-card" onclick="selectTvForRoom('${ch.name}', '${getChannelUrl(ch)}')">
        <span>${ch.logo}</span>
        <small>${ch.name}</small>
      </div>
    `).join('');
}
