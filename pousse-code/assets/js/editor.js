(() => {
  'use strict';
  const editor = document.getElementById('code');
  const preview = document.getElementById('view');
  const languageBar = document.getElementById('langs');
  if (!editor || !preview || !languageBar) return;

  const starterHTML = `<body style="font-family:system-ui,sans-serif;text-align:center;background:#d7ff54;padding:70px 20px;color:#10182d">
  <h1>Mon premier site 🚀</h1>
  <p>Modifiez ce texte et observez le résultat !</p>
  <button onclick="document.querySelector('p').textContent='Bravo, votre bouton fonctionne !'">Cliquez ici</button>
</body>`;
  const samples = {
    'HTML/CSS': starterHTML,
    JavaScript: `const nom = "Monde";\nconsole.log("Bonjour " + nom);\nfor (let i = 1; i <= 3; i++) {\n  console.log("Étape " + i);\n}`,
    Python: `nom = "Monde"\nprint(f"Bonjour {nom}")\nfor i in range(1, 4):\n    print(i)`,
    C: `#include <stdio.h>\n\nint main(void) {\n    printf("Bonjour le monde !\\n");\n    return 0;\n}`,
    'C++': `#include <iostream>\nusing namespace std;\n\nint main() {\n    cout << "Bonjour le monde !" << endl;\n    return 0;\n}`,
    Java: `public class Main {\n    public static void main(String[] args) {\n        System.out.println("Bonjour le monde !");\n    }\n}`,
    PHP: `<?php\n$nom = "Monde";\necho "Bonjour $nom !";\n?>`,
    Bash: `#!/bin/bash\necho "Bonjour"\necho "Utilisateur : $(whoami)"`,
    SQL: `CREATE TABLE utilisateurs (\n  id INTEGER PRIMARY KEY,\n  nom VARCHAR(80),\n  role VARCHAR(30)\n);\n\nSELECT * FROM utilisateurs;`,
    PowerShell: `Get-Date\nGet-Process | Sort-Object CPU -Descending | Select-Object -First 5`,
    Assembleur: `section .text\nglobal _start\n_start:\n    mov eax, 1\n    xor ebx, ebx\n    int 0x80`
  };
  const initialSamples = { ...samples };
  let language = 'HTML/CSS';
  let pyodidePromise = null;
  let runToken = 0;

  try {
    const saved = localStorage.getItem('pousse-code-editor');
    if (saved) {
      const data = JSON.parse(saved);
      if (data && typeof data === 'object' && typeof data.language === 'string' && samples[data.language] !== undefined) {
        Object.keys(samples).forEach(key => { if (typeof data.samples?.[key] === 'string') samples[key] = data.samples[key]; });
        language = data.language;
      }
    }
  } catch (_) { /* Stockage indisponible : l'éditeur reste utilisable. */ }

  const setSaveState = message => { document.getElementById('saveState').textContent = message; };
  const updateLineCount = () => {
    const count = editor.value.split('\n').length;
    document.getElementById('lineCount').textContent = `${count} ligne${count > 1 ? 's' : ''}`;
  };
  const escapeHTML = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
  const showOutput = value => {
    preview.srcdoc = `<!doctype html><html lang="fr"><meta charset="utf-8"><body style="margin:0;padding:18px;background:#fff;color:#10182d;font:13px/1.6 ui-monospace,monospace;white-space:pre-wrap;overflow-wrap:anywhere"><pre style="white-space:pre-wrap">${escapeHTML(value)}</pre></body></html>`;
  };
  const clearOutput = () => { preview.srcdoc = '<!doctype html><html><body style="font:14px system-ui;color:#8a94a6;padding:20px">Sortie effacée.</body></html>'; };
  const save = () => {
    samples[language] = editor.value;
    try { localStorage.setItem('pousse-code-editor', JSON.stringify({ language, samples })); setSaveState('Enregistré localement'); }
    catch (_) { setSaveState('Session en cours'); }
  };
  const pickLanguage = name => {
    samples[language] = editor.value;
    language = name;
    editor.value = samples[name];
    languageBar.querySelectorAll('button[data-language]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.language === name)));
    document.getElementById('editorHint').textContent = name === 'HTML/CSS' ? 'HTML et CSS : aperçu dans le navigateur.' : name === 'JavaScript' ? 'JavaScript : sortie console simulée dans le panneau de droite.' : name === 'Python' ? 'Python : exécution locale dans le navigateur via Pyodide.' : 'Exemple consultable et modifiable ; compilation serveur non configurée.';
    updateLineCount(); save(); run();
  };

  async function run() {
    const token = ++runToken;
    const source = editor.value;
    samples[language] = source;
    save();
    if (language === 'HTML/CSS') { preview.srcdoc = source; return; }
    if (language === 'JavaScript') {
      const safeSource = JSON.stringify(source).replace(/</g, '\\u003c');
      preview.srcdoc = `<!doctype html><html><meta charset="utf-8"><body style="margin:0;padding:16px;background:#10182d;color:#a7f3c0;font:13px/1.7 ui-monospace,monospace"><strong style="color:#fff">Console JavaScript</strong><pre id="console" style="white-space:pre-wrap;overflow-wrap:anywhere"></pre><script>const output=document.getElementById('console');const write=(...args)=>output.textContent+=args.map(x=>{try{return typeof x==='object'?JSON.stringify(x):String(x)}catch(_){return String(x)}}).join(' ')+'\\n';console.log=write;console.error=(...a)=>write('Erreur :',...a);console.warn=(...a)=>write('Attention :',...a);try{(new Function(${safeSource}))()}catch(error){write(error.name+': '+error.message)}<\/script></body></html>`;
      return;
    }
    if (language === 'Python') {
      showOutput('Initialisation de Python… Le premier chargement peut prendre quelques secondes.');
      try {
        if (!pyodidePromise) {
          pyodidePromise = new Promise((resolve, reject) => {
            if (window.loadPyodide) { resolve(window.loadPyodide()); return; }
            const script = document.createElement('script');
            script.src = 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/pyodide.js';
            script.onload = () => window.loadPyodide().then(resolve, reject);
            script.onerror = () => reject(new Error('Impossible de charger Python. Vérifiez votre connexion Internet.'));
            document.head.append(script);
          });
        }
        const runtime = await pyodidePromise;
        if (token !== runToken) return;
        let output = '';
        runtime.setStdout({ batched: text => { output += `${text}\n`; } });
        runtime.setStderr({ batched: text => { output += `Erreur : ${text}\n`; } });
        await runtime.runPythonAsync(source);
        if (token === runToken) showOutput(output || 'Exécution terminée (aucune sortie).');
      } catch (error) { if (token === runToken) showOutput(error.message || String(error)); }
      return;
    }
    showOutput(`${language}\n\nVotre code est conservé dans l’éditeur. Pour exécuter ce langage, il faut connecter un compilateur ou un environnement serveur sécurisé.\n\nAucun code n’a été envoyé à un serveur.`);
  }

  Object.keys(samples).forEach(name => {
    const button = document.createElement('button'); button.type = 'button'; button.dataset.language = name;
    button.textContent = name; button.setAttribute('aria-pressed', 'false'); button.addEventListener('click', () => pickLanguage(name)); languageBar.append(button);
  });
  document.getElementById('runCode').addEventListener('click', run);
  document.getElementById('resetCode').addEventListener('click', () => { samples[language] = initialSamples[language]; editor.value = initialSamples[language]; updateLineCount(); save(); run(); window.showToast?.('Exemple réinitialisé.'); });
  document.getElementById('copyCode').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(editor.value); window.showToast?.('Code copié.'); }
    catch (_) { editor.select(); const ok = document.execCommand('copy'); window.showToast?.(ok ? 'Code copié.' : 'Copie impossible dans ce navigateur.'); }
  });
  document.getElementById('clearOutput').addEventListener('click', clearOutput);
  editor.addEventListener('input', () => { samples[language] = editor.value; updateLineCount(); save(); if (language === 'HTML/CSS') run(); });
  editor.addEventListener('keydown', event => {
    if (event.key === 'Tab') { event.preventDefault(); const start = editor.selectionStart; const end = editor.selectionEnd; editor.setRangeText('  ', start, end, 'end'); editor.dispatchEvent(new Event('input')); }
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') { event.preventDefault(); run(); }
  });
  editor.value = samples[language];
  pickLanguage(language);
})();
