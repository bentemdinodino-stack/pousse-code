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
    JavaScript: `const nom = "Monde";\nconsole.log("Bonjour " + nom);\nfor (let i = 1; i <= 3; i++) console.log("Étape " + i);`,
    Python: `nom = input("Ton nom : ")\nprint(f"Bonjour {nom} !")`,
    C: `#include <stdio.h>\n\nint main(void) {\n    char nom[80];\n    printf("Ton nom : ");\n    scanf("%79s", nom);\n    printf("Bonjour %s !\\n", nom);\n    return 0;\n}`,
    'C++': `#include <iostream>\n#include <string>\nusing namespace std;\n\nint main() {\n    string nom;\n    cout << "Ton nom : ";\n    cin >> nom;\n    cout << "Bonjour " << nom << " !" << endl;\n    return 0;\n}`,
    Java: `import java.util.Scanner;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner clavier = new Scanner(System.in);\n        System.out.print("Ton nom : ");\n        String nom = clavier.nextLine();\n        System.out.println("Bonjour " + nom + " !");\n    }\n}`,
    PHP: `<?php\n$nom = trim(fgets(STDIN));\necho "Bonjour $nom !\\n";\n?>`,
    Bash: `read -p "Ton nom : " nom\necho "Bonjour $nom !"`,
    SQL: `CREATE TABLE utilisateurs (\n  id INTEGER PRIMARY KEY,\n  nom VARCHAR(80),\n  role VARCHAR(30)\n);\n\nSELECT * FROM utilisateurs;`,
    PowerShell: `Get-Date\nGet-Process | Sort-Object CPU -Descending | Select-Object -First 5`,
    Assembleur: `section .data\n    msg db "Bonjour le monde !", 10\n    len equ $ - msg\nsection .text\n    global _start\n_start:\n    mov eax, 4\n    mov ebx, 1\n    mov ecx, msg\n    mov edx, len\n    int 0x80\n    mov eax, 1\n    xor ebx, ebx\n    int 0x80`,
    'C#': `using System;\n\nclass Program {\n    static void Main() {\n        Console.Write("Ton nom : ");\n        string nom = Console.ReadLine();\n        Console.WriteLine($"Bonjour {nom} !");\n    }\n}`,
    Go: `package main\nimport "fmt"\nfunc main() {\n    var nom string\n    fmt.Print("Ton nom : ")\n    fmt.Scan(&nom)\n    fmt.Println("Bonjour", nom, "!")\n}`,
    Ruby: `print "Ton nom : "\nnom = gets.chomp\nputs "Bonjour #{nom} !"`,
    Rust: `use std::io;\nfn main() {\n    let mut nom = String::new();\n    println!("Ton nom : ");\n    io::stdin().read_line(&mut nom).expect("Lecture impossible");\n    println!("Bonjour {} !", nom.trim());\n}`,
    TypeScript: `const nom: string = "Monde";\nconsole.log(` + '`Bonjour ${nom} !`' + `);`,
    Fortran: `program bonjour\n  print *, "Bonjour le monde !"\nend program bonjour`,
    Pascal: `program Bonjour;\nbegin\n  writeln('Bonjour le monde !');\nend.`
  };
  const initialSamples = { ...samples };
  const supported = new Set(['JavaScript', 'Python', 'C', 'C++', 'Java', 'PHP', 'Bash', 'Assembleur', 'C#', 'Go', 'Ruby', 'Rust', 'TypeScript', 'Fortran', 'Pascal']);
  let language = 'HTML/CSS';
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
  } catch (_) {}

  const stdinWrap = document.createElement('div');
  stdinWrap.className = 'stdin-wrap';
  stdinWrap.innerHTML = '<label for="programInput">ENTRÉE DU PROGRAMME (stdin) — facultatif</label><textarea id="programInput" rows="2" placeholder="Saisis ici les données demandées par scanf, cin, input(), Scanner, etc."></textarea>';
  const editorGrid = document.querySelector('.editor-grid');
  if (editorGrid) editorGrid.parentNode.insertBefore(stdinWrap, editorGrid);
  const programInput = document.getElementById('programInput');

  const setSaveState = message => { const el = document.getElementById('saveState'); if (el) el.textContent = message; };
  const updateLineCount = () => {
    const count = editor.value.split('\n').length;
    const el = document.getElementById('lineCount');
    if (el) el.textContent = `${count} ligne${count > 1 ? 's' : ''}`;
  };
  const escapeHTML = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
  const showOutput = value => {
    preview.srcdoc = `<!doctype html><html lang="fr"><meta charset="utf-8"><body style="margin:0;padding:18px;background:#10182d;color:#d7e2f2;font:13px/1.6 ui-monospace,monospace;white-space:pre-wrap;overflow-wrap:anywhere"><pre style="white-space:pre-wrap">${escapeHTML(value)}</pre></body></html>`;
  };
  const clearOutput = () => { preview.srcdoc = '<!doctype html><html><body style="font:14px system-ui;color:#8a94a6;padding:20px">Sortie effacée.</body></html>'; };
  const save = () => {
    samples[language] = editor.value;
    try { localStorage.setItem('pousse-code-editor', JSON.stringify({ language, samples })); setSaveState('Enregistré localement'); }
    catch (_) { setSaveState('Session en cours'); }
  };
  const hint = name => {
    const messages = {
      'HTML/CSS': 'HTML et CSS : aperçu dans le navigateur.',
      SQL: 'SQL : exemple consultable. Un moteur SQL sera nécessaire pour exécuter les requêtes.',
      PowerShell: 'PowerShell : exemple consultable. Ce langage n’est pas proposé par le moteur actuel.'
    };
    document.getElementById('editorHint').textContent = messages[name] || `${name} : compilation et exécution via Judge0.`;
    stdinWrap.hidden = name === 'HTML/CSS' || name === 'SQL' || name === 'PowerShell';
  };
  const pickLanguage = name => {
    samples[language] = editor.value;
    language = name;
    editor.value = samples[name];
    languageBar.querySelectorAll('button[data-language]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.language === name)));
    hint(name); updateLineCount(); save();
    if (name === 'HTML/CSS') run();
    else showOutput(`Langage sélectionné : ${name}\nClique sur « Exécuter » pour lancer le programme.`);
  };

  async function run() {
    const token = ++runToken;
    const source = editor.value;
    samples[language] = source;
    save();
    if (language === 'HTML/CSS') { preview.srcdoc = source; return; }
    if (!supported.has(language)) {
      showOutput(`${language} n’est pas encore pris en charge par le moteur de compilation configuré.\n\nChoisis C, C++, C#, Java, JavaScript, Python, PHP, Bash, Go, Ruby, Rust, TypeScript, Fortran, Pascal ou Assembleur.`);
      return;
    }
    showOutput('Envoi du programme au compilateur…');
    try {
      const submitted = await fetch('/api/execute', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ language, source, stdin: programInput.value })
      });
      const job = await submitted.json();
      if (!submitted.ok) throw new Error(job.error || 'Échec de l’envoi au compilateur.');
      if (token !== runToken) return;
      showOutput('Compilation et exécution en cours…');
      let result = null;
      for (let attempt = 0; attempt < 24; attempt++) {
        await new Promise(resolve => setTimeout(resolve, 850));
        const response = await fetch(`/api/result?token=${encodeURIComponent(job.token)}`, { cache: 'no-store' });
        result = await response.json();
        if (!response.ok) throw new Error(result.error || 'Impossible de lire le résultat.');
        if (token !== runToken) return;
        if (result.status && result.status.id > 2) break;
      }
      if (!result || !result.status || result.status.id <= 2) throw new Error('Le compilateur met trop de temps à répondre. Réessaie.');
      const parts = [`ÉTAT : ${result.status.description || 'Terminé'}`];
      if (result.stdout) parts.push(`SORTIE :\n${result.stdout}`);
      if (result.compile_output) parts.push(`ERREUR DE COMPILATION :\n${result.compile_output}`);
      if (result.stderr) parts.push(`ERREUR / STDERR :\n${result.stderr}`);
      if (result.message) parts.push(`MESSAGE :\n${result.message}`);
      if (!result.stdout && !result.compile_output && !result.stderr && !result.message) parts.push('Programme terminé sans afficher de sortie.');
      if (result.time) parts.push(`Temps : ${result.time} s`);
      if (result.memory) parts.push(`Mémoire : ${result.memory} Ko`);
      showOutput(parts.join('\n\n'));
    } catch (error) {
      if (token === runToken) showOutput(`ERREUR\n\n${error.message || String(error)}\n\nVérifie que le serveur local ou le déploiement Vercel exécute bien les fonctions API.`);
    }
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
