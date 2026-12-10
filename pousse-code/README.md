# Pousse Code

Site statique en français pour apprendre et pratiquer le développement web et les bases des réseaux informatiques.

## Fonctionnalités

- Page d'accueil responsive et navigation mobile.
- Éditeur HTML/CSS avec aperçu dans un iframe isolé.
- Console JavaScript pédagogique.
- Exécution Python dans le navigateur avec Pyodide (connexion Internet requise au premier chargement).
- Exemples C, C++, Java, PHP, Bash, SQL, PowerShell et assembleur. Ces langages sont éditables, mais leur compilation n'est pas activée : aucun serveur de compilation n'est fourni.
- Sauvegarde locale du contenu de l'éditeur dans le navigateur.
- Simulateur réseau : ajout et déplacement de PC, switchs et routeurs, liens, modification d'adresses IPv4 et ping simulé.
- Analyseur de paquets et terminal Linux simulé avec système de fichiers en mémoire.
- Outils pédagogiques Base64, SHA-256, César et indicateurs de complexité.

## Lancer en local

Le site ne nécessite ni installation de dépendances ni compilation.

1. Ouvrir le dossier dans Visual Studio Code.
2. Lancer `index.html` avec l'extension Live Server, ou démarrer un serveur local depuis le dossier :

   ```bash
   python -m http.server 8000
   ```

3. Ouvrir `http://localhost:8000` dans le navigateur.

> Pour utiliser l'API Web Crypto de façon fiable, privilégiez `localhost` ou un hébergement HTTPS.

## Déploiement sur GitHub

1. Créer un dépôt GitHub vide nommé `pousse-code`.
2. Ouvrir un terminal dans ce dossier et exécuter :

   ```bash
   git init
   git add .
   git commit -m "Initialisation du site Pousse Code"
   git branch -M main
   git remote add origin https://github.com/VOTRE-PSEUDO/pousse-code.git
   git push -u origin main
   ```

3. Remplacer `VOTRE-PSEUDO` par le nom de votre compte GitHub.

## Hébergement sur Vercel

1. Se connecter à [Vercel](https://vercel.com/) avec GitHub.
2. Cliquer sur **Add New → Project** et importer le dépôt `pousse-code`.
3. Garder les paramètres de déploiement par défaut :
   - Framework Preset : **Other**
   - Build Command : laisser vide
   - Output Directory : `.`
   - Install Command : laisser vide
4. Cliquer sur **Deploy**.

Chaque `git push` sur la branche connectée déclenchera ensuite un nouveau déploiement automatique.

## Limites fonctionnelles à connaître

- Le terminal, les paquets réseau et les tests ping sont des simulations pédagogiques dans le navigateur. Ils n'interagissent pas avec le vrai système ni avec un réseau réel.
- Les langages nécessitant une compilation serveur (C, C++, Java, PHP, etc.) ne sont pas exécutés par ce site. Il faudra ajouter un service de compilation sécurisé si cette fonction devient nécessaire.
- Python est exécuté localement dans le navigateur par Pyodide et nécessite le chargement de sa bibliothèque depuis un CDN.
- Le site n'a actuellement ni compte utilisateur, ni base de données, ni sauvegarde cloud. Les exemples de code sont sauvegardés localement sur l'appareil.

## Compilation multi-langages (Judge0)

L'éditeur utilise les fonctions serveur Vercel `api/execute.js` et `api/result.js` pour envoyer les programmes à Judge0. La clé d'authentification éventuelle reste côté serveur.

Langages configurés avec Judge0 CE : C, C++, C#, Java, JavaScript, Python, PHP, Bash, Go, Ruby, Rust, TypeScript, Assembleur NASM, Fortran et Pascal. SQL, PowerShell et Kotlin ne sont pas activés par cette configuration CE.

Variables d'environnement facultatives dans Vercel :
- `JUDGE0_API_URL` : URL de l'instance Judge0 (par défaut `https://ce.judge0.com`).
- `JUDGE0_AUTH_TOKEN` : jeton `X-Auth-Token` si l'instance en exige un.

Ne place jamais une clé API dans le JavaScript du navigateur.

### Lancer localement avec les fonctions API

Le serveur Python `http.server` sert uniquement les fichiers statiques et ne peut pas exécuter les fonctions `api/`. Pour tester la compilation localement, utilise Vercel CLI :

```bash
npm install
npx vercel login
npx vercel link
npx vercel dev
```

Puis ouvre l'URL locale affichée par Vercel CLI. Au premier lancement, le projet doit être lié au projet Vercel correspondant.
