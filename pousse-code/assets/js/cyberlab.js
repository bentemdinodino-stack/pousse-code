(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const svg = $('net');
  if (!svg) return;
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const icons = { PC: '💻', SW: '🔀', R: '🌐' };
  let nodes = [], links = [], selected = [], mode = '', nextPc = 1, drag = null;
  let packetNumber = 0;

  function svgElement(tag, attributes, parent = svg) {
    const element = document.createElementNS(SVG_NS, tag);
    Object.entries(attributes).forEach(([key, value]) => element.setAttribute(key, String(value)));
    parent.append(element); return element;
  }
  function message(text) { $('msg').textContent = text; }
  function draw() {
    svg.replaceChildren();
    links.forEach(([a, b]) => svgElement('line', { x1: a.x, y1: a.y, x2: b.x, y2: b.y, stroke: '#38bdf8', 'stroke-width': 3, 'stroke-linecap': 'round' }));
    nodes.forEach((node, index) => {
      const group = svgElement('g', { 'data-index': index, role: 'group', 'aria-label': `${node.name} ${node.ip || ''}` });
      svgElement('circle', { cx: node.x, cy: node.y, r: 29, fill: selected.includes(node) ? '#d7ff54' : '#1d2b4b', stroke: selected.includes(node) ? '#fff' : '#496080', 'stroke-width': 2 }, group);
      const icon = svgElement('text', { x: node.x, y: node.y + 9, 'text-anchor': 'middle', 'font-size': 25 }, group); icon.textContent = icons[node.type];
      const label = svgElement('text', { x: node.x, y: node.y + 49, 'text-anchor': 'middle', 'font-size': 12, fill: '#fff' }, group); label.textContent = node.name;
      if (node.ip) { const ip = svgElement('text', { x: node.x, y: node.y + 64, 'text-anchor': 'middle', 'font-size': 10, fill: '#a9c9ed' }, group); ip.textContent = node.ip; }
    });
  }
  function addNode(type, x, y) {
    if (nodes.length >= 12) { message('Limite atteinte : 12 appareils maximum dans cette simulation.'); return; }
    const number = nodes.filter(node => node.type === type).length + 1;
    const node = { type, name: `${type}${number}`, ip: type === 'PC' ? `192.168.1.${nextPc++}` : '', x: x ?? 90 + Math.random() * 620, y: y ?? 65 + Math.random() * 205 };
    nodes.push(node); draw(); message(`${node.name} ajouté au réseau.`);
  }
  function findPath(start, end) {
    const queue = [[start]], visited = new Set([start]);
    while (queue.length) {
      const path = queue.shift(), last = path[path.length - 1];
      if (last === end) return path;
      links.forEach(([a, b]) => {
        const next = a === last ? b : b === last ? a : null;
        if (next && !visited.has(next)) { visited.add(next); queue.push([...path, next]); }
      });
    }
    return null;
  }
  function addPacket(source, destination, protocol, info) {
    packetNumber++;
    const row = $('pk').insertRow();
    [packetNumber, source, destination, protocol, info].forEach(value => { row.insertCell().textContent = value; });
    filterPackets(); $('packetCount').textContent = `${packetNumber} paquet${packetNumber > 1 ? 's' : ''}`;
  }
  function filterPackets() {
    const filter = $('flt').value.trim().toLowerCase();
    [...$('pk').rows].forEach(row => { row.hidden = !row.textContent.toLowerCase().includes(filter); });
  }
  const subnet = node => node.ip.split('.').slice(0, 3).join('.');
  function validIPv4(value) { return /^(25[0-5]|2[0-4]\d|1?\d?\d)(\.(25[0-5]|2[0-4]\d|1?\d?\d)){3}$/.test(value); }
  function ping(source, destination) {
    if (!source?.ip || !destination?.ip) return 'Le ping doit être lancé entre deux PC.';
    addPacket(source.ip, 'Réseau local', 'ARP', `Recherche de ${destination.ip}`);
    const path = findPath(source, destination);
    const hasRouter = path?.some(node => node.type === 'R');
    if (!path || (subnet(source) !== subnet(destination) && !hasRouter)) {
      addPacket(source.ip, destination.ip, 'ICMP', 'Destination inaccessible');
      return `❌ ${destination.ip} injoignable : vérifiez le câblage et le routage.`;
    }
    addPacket(destination.ip, source.ip, 'ARP', 'Réponse ARP');
    addPacket(source.ip, destination.ip, 'ICMP', 'Echo request');
    addPacket(destination.ip, source.ip, 'ICMP', 'Echo reply');
    animatePacket(path);
    return `✅ Réponse de ${destination.ip} — ${path.length - 1} liaison(s).`;
  }
  function animatePacket(path) {
    const marker = svgElement('circle', { r: 8, fill: '#d7ff54', stroke: '#fff', 'stroke-width': 2 });
    const points = [...path, ...path.slice(0, -1).reverse()];
    let startTime;
    const step = time => {
      startTime ??= time;
      const progress = (time - startTime) / 420;
      const segment = Math.floor(progress);
      if (segment >= points.length - 1) { marker.remove(); return; }
      const fraction = progress - segment, a = points[segment], b = points[segment + 1];
      marker.setAttribute('cx', a.x + (b.x - a.x) * fraction);
      marker.setAttribute('cy', a.y + (b.y - a.y) * fraction);
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  function svgPoint(event) {
    const matrix = svg.getScreenCTM();
    if (!matrix) return { x: 400, y: 170 };
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    return { x: Math.max(35, Math.min(765, point.x)), y: Math.max(35, Math.min(290, point.y)) };
  }
  svg.addEventListener('pointerdown', event => {
    const group = event.target.closest('g[data-index]'); if (!group) return;
    const node = nodes[Number(group.dataset.index)];
    if (mode === 'link' || mode === 'ping') {
      if (mode === 'ping' && node.type !== 'PC') { message('Sélectionnez un PC comme source ou destination.'); return; }
      if (selected.includes(node)) return;
      selected.push(node); draw();
      if (selected.length === 2) {
        const [a, b] = selected; selected = [];
        if (mode === 'link') {
          if (links.some(([x, y]) => (x === a && y === b) || (x === b && y === a))) message('Ces deux appareils sont déjà reliés.');
          else { links.push([a, b]); message(`${a.name} est maintenant relié à ${b.name}.`); }
          draw();
        } else { draw(); message(ping(a, b)); }
        mode = '';
      } else message('Sélectionnez le deuxième appareil.');
      return;
    }
    drag = node; svg.setPointerCapture?.(event.pointerId);
  });
  svg.addEventListener('pointermove', event => {
    if (!drag) return;
    const point = svgPoint(event); drag.x = point.x; drag.y = point.y; draw();
  });
  const stopDrag = () => { drag = null; };
  svg.addEventListener('pointerup', stopDrag); svg.addEventListener('pointercancel', stopDrag);
  svg.addEventListener('dblclick', event => {
    const point = svgPoint(event);
    const node = nodes.find(item => item.type === 'PC' && Math.hypot(item.x - point.x, item.y - point.y) < 35);
    if (!node) return;
    const value = window.prompt(`Nouvelle adresse IPv4 pour ${node.name}`, node.ip);
    if (value === null) return;
    const ip = value.trim();
    if (!validIPv4(ip)) { message('Adresse IP invalide. Exemple attendu : 192.168.1.10'); return; }
    if (nodes.some(item => item !== node && item.ip === ip)) { message('Cette adresse IP est déjà utilisée.'); return; }
    node.ip = ip; draw(); message(`Adresse de ${node.name} modifiée : ${ip}.`);
  });

  document.querySelectorAll('[data-add]').forEach(button => button.addEventListener('click', () => addNode(button.dataset.add)));
  $('linkNodes').addEventListener('click', () => { mode = 'link'; selected = []; draw(); message('Cliquez sur deux appareils pour les relier.'); });
  $('pingNodes').addEventListener('click', () => { mode = 'ping'; selected = []; draw(); message('Cliquez sur le PC source, puis sur le PC de destination.'); });
  $('resetNetwork').addEventListener('click', () => {
    nodes = []; links = []; selected = []; mode = ''; nextPc = 1; packetNumber = 0; $('pk').replaceChildren(); $('packetCount').textContent = '0 paquet'; draw();
    addNode('PC', 130, 90); addNode('SW', 400, 170); addNode('PC', 670, 90); links = [[nodes[0], nodes[1]], [nodes[1], nodes[2]]]; draw(); message('Réseau réinitialisé.');
  });
  $('flt').addEventListener('input', filterPackets);

  // Terminal fictif : commandes limitées à un système de fichiers en mémoire.
  const virtualFiles = new Map([
    ['notes.txt', 'Bienvenue dans le laboratoire Pousse Code.'],
    ['auth.log', 'INFO eleve connexion locale\nFAILED root 10.0.0.9\nFAILED admin 10.0.0.9']
  ]);
  const commands = {
    help: () => 'Commandes : help, ls, pwd, cat F, touch F, rm F, echo TEXTE > F, grep MOT F, whoami, hostname, ifconfig, ip, ping IP, clear',
    ls: () => [...virtualFiles.keys()].join('   ') || '(dossier vide)',
    pwd: () => '/home/eleve',
    cat: args => virtualFiles.get(args[0]) ?? 'Fichier introuvable',
    touch: args => { if (!args[0]) return 'Précisez un nom de fichier.'; if (!virtualFiles.has(args[0])) virtualFiles.set(args[0], ''); return ''; },
    rm: args => args[0] && virtualFiles.delete(args[0]) ? '' : 'Fichier introuvable',
    echo: args => { const index = args.indexOf('>'); if (index < 0) return args.join(' '); const filename = args[index + 1] || 'sortie.txt'; virtualFiles.set(filename, args.slice(0, index).join(' ')); return ''; },
    grep: args => { const content = virtualFiles.get(args[1]); return content === undefined ? 'Fichier introuvable' : content.split('\n').filter(line => line.includes(args[0] || '')).join('\n'); },
    whoami: () => 'eleve', hostname: () => 'pousse-code-lab',
    ifconfig: () => `eth0  inet ${nodes.find(node => node.type === 'PC')?.ip || 'non configurée'}`,
    ip: () => nodes.filter(node => node.ip).map(node => `${node.name}: ${node.ip}`).join('\n') || 'Aucun PC configuré',
    ping: args => { const target = nodes.find(node => node.ip === args[0]); return target ? ping(nodes.find(node => node.type === 'PC'), target) : 'Hôte inconnu dans cette simulation'; }
  };
  $('cmd').addEventListener('keydown', event => {
    if (event.key !== 'Enter') return;
    const line = event.currentTarget.value.trim(); event.currentTarget.value = '';
    if (!line) return;
    if (line === 'clear') { $('out').textContent = ''; return; }
    const parts = line.match(/"[^\"]*"|'[^']*'|\S+/g) || [];
    const command = parts.shift(); const args = parts.map(part => part.replace(/^['"]|['"]$/g, ''));
    const result = Object.hasOwn(commands, command) ? commands[command](args) : `Commande inconnue : ${command}. Tapez help.`;
    $('out').textContent += `\n$ ${line}\n${result}`;
    $('out').scrollTop = $('out').scrollHeight;
  });

  // Encodage Unicode compatible, SHA-256 via Web Crypto et chiffrement César de démonstration.
  let toolRun = 0;
  $('txt').addEventListener('input', async event => {
    const runId = ++toolRun;
    const value = event.currentTarget.value;
    if (!value) { $('tools').textContent = 'Les résultats apparaîtront ici.'; return; }
    const bytes = new TextEncoder().encode(value);
    let base64 = 'Indisponible';
    try { let binary = ''; bytes.forEach(byte => { binary += String.fromCharCode(byte); }); base64 = btoa(binary); } catch (_) { /* Navigateur ancien. */ }
    let hash = 'Indisponible dans ce contexte';
    try {
      if (window.crypto?.subtle) {
        const digest = await crypto.subtle.digest('SHA-256', bytes);
        hash = [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, '0')).join('');
      }
    } catch (_) { /* Le site reste fonctionnel sans Web Crypto. */ }
    const score = [value.length >= 12, /[a-z]/.test(value) && /[A-Z]/.test(value), /\d/.test(value), /[^\w]/u.test(value)].filter(Boolean).length;
    const caesar = value.replace(/[a-z]/gi, char => { const base = char <= 'Z' ? 65 : 97; return String.fromCharCode((char.charCodeAt(0) - base + 3) % 26 + base); });
    if (runId !== toolRun) return;
    $('tools').textContent = `Base64 (UTF-8) : ${base64}\nSHA-256 : ${hash}\nCésar (+3) : ${caesar}\nIndicateurs de complexité : ${score}/4`;
  });

  // Réseau de démonstration initial.
  addNode('PC', 130, 90); addNode('SW', 400, 170); addNode('PC', 670, 90);
  links = [[nodes[0], nodes[1]], [nodes[1], nodes[2]]]; draw();
})();
