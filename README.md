# 🎬 WatchParty PWA

> Regardez films, séries et chaînes TV ensemble, même à distance. Synchronisation en temps réel via Firebase.

![WatchParty](https://img.shields.io/badge/PWA-Ready-brightgreen) ![Firebase](https://img.shields.io/badge/Firebase-Realtime_DB-orange) ![GitHub Pages](https://img.shields.io/badge/Deploy-GitHub_Pages-blue)

---

## 📁 Structure du projet

```
watchparty-pwa/
├── index.html          # App principale (toutes les pages)
├── style.css           # Design complet (dark/light)
├── app.js              # Logique Firebase, sync vidéo, chat
├── tv-channels.js      # Bibliothèque chaînes TV + flux m3u8
├── manifest.json       # Config PWA installable
├── service-worker.js   # Cache offline
├── generate-icons.py   # Script de génération des icônes
├── icons/
│   ├── icon-72.png
│   ├── icon-96.png
│   ├── icon-128.png
│   ├── icon-144.png
│   ├── icon-152.png
│   ├── icon-192.png    ← icône principale
│   ├── icon-384.png
│   └── icon-512.png
└── README.md
```

---

## ⚙️ Configuration Firebase (OBLIGATOIRE)

1. Allez sur [https://console.firebase.google.com](https://console.firebase.google.com)
2. Créez un nouveau projet
3. Dans "Build" → **Realtime Database** → "Créer une base de données"
   - Choisissez une région (ex : `europe-west1`)
   - Démarrez en **mode test** (règles ouvertes pendant 30 jours)
4. Dans les paramètres du projet → "Vos applications" → ajoutez une **app web**
5. Copiez la configuration Firebase

6. Dans `index.html`, remplacez la section `firebaseConfig` :

```javascript
const firebaseConfig = {
  apiKey: "AIzaSy...",               // ← Votre clé
  authDomain: "mon-projet.firebaseapp.com",
  databaseURL: "https://mon-projet-default-rtdb.firebaseio.com",
  projectId: "mon-projet",
  storageBucket: "mon-projet.appspot.com",
  messagingSenderId: "123456789",
  appId: "1:123456789:web:abcdef"
};
```

### Règles Firebase Realtime Database (recommandé)

Dans Firebase Console → Realtime Database → Règles :

```json
{
  "rules": {
    "rooms": {
      "$roomCode": {
        ".read": true,
        ".write": true,
        "messages": {
          ".read": true,
          ".write": true,
          "$msgId": {
            ".validate": "newData.hasChildren(['text', 'ts'])"
          }
        }
      }
    }
  }
}
```

---

## 🚀 Déploiement sur GitHub Pages

### Méthode 1 — Interface GitHub (la plus simple)

1. Créez un nouveau dépôt sur [github.com](https://github.com) (public)
2. Uploadez tous les fichiers du projet
3. Allez dans **Settings** → **Pages**
4. Source : `Deploy from a branch` → branche `main`, dossier `/ (root)`
5. Cliquez **Save**
6. Votre URL sera : `https://votre-pseudo.github.io/nom-du-repo/`

### Méthode 2 — Git en ligne de commande

```bash
# Cloner ou créer le dépôt
git init
git add .
git commit -m "🎬 WatchParty PWA initial"

# Pousser sur GitHub
git remote add origin https://github.com/VOUS/watchparty-pwa.git
git branch -M main
git push -u origin main

# Activer GitHub Pages dans Settings → Pages
```

### Important : mettre à jour manifest.json

Si votre URL GitHub Pages est `https://pseudo.github.io/watchparty/`, mettez :
```json
{
  "start_url": "/watchparty/",
  "scope": "/watchparty/"
}
```

---

## 🧪 Tester en local

### Option A — Python (recommandé)
```bash
cd watchparty-pwa
python3 -m http.server 8080
# Ouvrez : http://localhost:8080
```

### Option B — Node.js
```bash
npx serve .
# ou
npx http-server . -p 8080
```

### Option C — VS Code
Installez l'extension **Live Server** → clic droit sur `index.html` → "Open with Live Server"

> ⚠️ Ne pas ouvrir `index.html` directement dans le navigateur (file://) — le Service Worker ne fonctionnera pas.

---

## 📱 Tester en mode PWA

### Chrome Desktop
1. Ouvrir l'app sur `localhost:8080`
2. Cliquer sur l'icône 📲 dans la barre d'adresse
3. Ou aller dans Menu → "Installer WatchParty"

### Chrome Android / iOS Safari
1. Naviguer vers l'URL
2. Android : Menu → "Ajouter à l'écran d'accueil"
3. iOS Safari : Bouton Partager → "Sur l'écran d'accueil"

---

## 🎬 Utilisation

### Créer une salle
1. Cliquer sur **"Créer une salle"**
2. Entrer votre pseudo
3. Nommer la salle (optionnel)
4. Choisir une source vidéo :
   - **URL** : lien direct `.mp4` ou `.m3u8`
   - **YouTube** : lien complet `youtube.com/watch?v=...`
   - **Fichier** : glisser-déposer un MP4 local
   - **TV** : sélectionner depuis la bibliothèque
5. Cliquer **"Créer la salle"**
6. Partager le code à 6 lettres avec vos amis

### Rejoindre une salle
1. Cliquer sur **"Rejoindre avec un code"**
2. Entrer votre pseudo
3. Entrer le code de la salle (ou utiliser le lien direct)
4. Cliquer **"Rejoindre"**

### Dans la salle
- **Play/Pause** : synchronisé pour tous en temps réel
- **Seek** : avancer/reculer est partagé
- **+ Média** : changer la vidéo en cours
- **Réactions** : ❤️ 😂 🔥 etc. — apparaissent à l'écran de tout le monde
- **Chat** : messages + emojis en temps réel
- **🔗 Inviter** : copie le lien d'invitation

---

## 📺 Chaînes TV

Les flux TV utilisent le protocole **HLS (m3u8)** via HLS.js.

**Chaînes disponibles** : TF1, France 2, France 3, France 4, France 5, M6, Arte, BFM TV, CNews, France Info, CNN, BBC News, Al Jazeera, Euronews, L'Équipe, TV5 Monde...

> ⚠️ Les flux TV publics peuvent être temporairement indisponibles ou géo-bloqués. La catégorie **"Démo"** contient des flux toujours actifs pour tester.

### Ajouter vos propres chaînes

Dans `tv-channels.js`, ajoutez à l'array `TV_CHANNELS` :

```javascript
{
  name: "Ma Chaîne",
  logo: "📡",
  category: "Personnalisée",
  directUrl: "https://example.com/stream.m3u8",
  fallbackUrl: null
}
```

---

## 🔧 Architecture technique

```
Firebase Realtime Database
└── rooms/
    └── {CODE}/
        ├── name          "Ma salle"
        ├── creator       "Alice"
        ├── media/
        │   ├── type      "hls" | "direct" | "youtube" | "local"
        │   └── url       "https://..."
        ├── state/
        │   ├── playing   true/false
        │   ├── currentTime  42.5
        │   └── updatedBy "Alice"
        ├── viewers/
        │   └── {pseudo}  { joinedAt, pseudo }
        ├── messages/
        │   └── {id}      { type, author, text, ts }
        └── reactions/
            └── {id}      { emoji, user, ts }
```

---

## 🐛 Problèmes courants

| Problème | Solution |
|----------|----------|
| Firebase non configuré | Remplacez `firebaseConfig` dans `index.html` |
| Flux TV ne charge pas | Essayez les flux "Démo" d'abord |
| YouTube bloqué | Assurez-vous que le domaine est autorisé |
| Sync décalée | Vérifiez la connexion internet des participants |
| PWA non installable | Servez via HTTPS (GitHub Pages ✅) |

---

## 🛡️ Sécurité

En production, sécurisez vos règles Firebase :
```json
{
  "rules": {
    "rooms": {
      "$roomCode": {
        ".read": "auth != null || true",
        ".write": "auth != null || true"
      }
    }
  }
}
```
Et envisagez d'ajouter une authentification anonyme Firebase.

---

## 📄 Licence

MIT — Libre d'utilisation, de modification et de distribution.

---

Fait avec ❤️ pour regarder ensemble
