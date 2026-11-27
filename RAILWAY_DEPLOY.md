# 🚀 Déploiement Railway — Bot WhatsApp

## Prérequis
- Compte GitHub
- Compte Railway (gratuit : railway.app)

---

## 1. Push sur GitHub
```bash
cd /c/Users/hakim/bot-whatsapp
git init
git add .
git commit -m "Bot WhatsApp ready for Railway"
# Crée un repo sur GitHub puis :
git remote add origin https://github.com/TON_USER/TON_REPO.git
git push -u origin main
```

---

## 2. Créer le projet Railway
1. Va sur **railway.app** → "New Project" → "Deploy from GitHub repo"
2. Sélectionne ton repo
3. Railway détecte le `Dockerfile` automatiquement

---

## 3. Configurer les variables d'environnement
Dans Railway : **Settings > Variables > "Add from .env"**
Colle le contenu de `.env.example` et **remplace les valeurs** :

```env
# --- Obligatoire ---
OPENAI_API_KEY=sk-TA_CLE_OPENAI_ICI
ADMIN_NUMBERS=336XXXXXXXXX@s.whatsapp.net

# --- Optionnel ---
OPENWEATHER_API_KEY=ta_cle_openweather
TINYURL_API_ENABLED=true
```

> ⚠️ **SESSION_DIR** et **PORT** sont déjà gérés par Railway/Dockerfile.

---

## 4. Ajouter le volume persistant (CRITIQUE)
Dans Railway : **Settings > Volumes**
- Clique "Add Volume"
- Mount Path : `/app/session_auth`
- (Optionnel) 2e volume : `/app/bot_data`

> Sans volume, la session WhatsApp est perdue à chaque redémarrage !

---

## 5. Déployer
- Railway build + deploy auto
- Va dans **Logs** → tu verras le **QR Code** s'afficher
- Scanne avec WhatsApp → **Bot connecté !**

---

## 6. Accéder au Dashboard
- Railway te donne une URL : `https://ton-bot.up.railway.app`
- Dashboard : `https://ton-bot.up.railway.app` (page d'accueil)
- API Stats : `https://ton-bot.up.railway.app/api/stats`
- Healthcheck : `https://ton-bot.up.railway.app/health`

---

## Commandes utiles
```bash
# Voir les logs en temps réel
railway logs

# Ouvrir le shell du container
railway shell

# Redéployer
railway up

# Variables d'env
railway variables
```

---

## Dépannage

| Problème | Solution |
|----------|----------|
| QR code ne s'affiche pas | Vérifie les logs Railway, attends 30s |
| Bot se déconnecte | Volume `/app/session_auth` manquant ou plein |
| Dashboard inaccessible | Port 3000 exposé ? Healthcheck `/health` OK ? |
| yt-dlp error | Vérifie que `ffmpeg` est installé (inclus dans Dockerfile) |
| DB verrouillée | Un seul process doit écrire sur SQLite (pas de scaling horizontal) |

---

## Structure des volumes Railway
```
/app/session_auth/     ← Session Baileys (auth_info, creds)
  └── bot.db           ← Base SQLite (libsql)
/app/bot_data/         ← Fichiers temporaires (audio, video, images)
```

---

## Mise à jour
```bash
git add .
git commit -m "Update"
git push
# Railway redéploie auto
```

---

## Coûts
- **Plan gratuit** : 500h/mois (~20 jours non-stop)
- **Plan Hobby 5$/mois** : illimité, custom domains, team collab
- Volume persistant : ~0.10$/mois/GB

---

## Support
- Logs Railway : onglet "Deployments" > clique sur le build > "View Logs"
- Dashboard bot : `https://ton-app.up.railway.app`
- Healthcheck : `https://ton-app.up.railway.app/health`