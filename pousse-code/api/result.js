'use strict';

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Méthode non autorisée.' });
  }

  const token = String(req.query.token || '');
  if (!/^[a-f0-9-]{20,80}$/i.test(token)) return res.status(400).json({ error: 'Identifiant d’exécution invalide.' });

  const baseUrl = (process.env.JUDGE0_API_URL || 'https://ce.judge0.com').replace(/\/$/, '');
  const headers = {};
  if (process.env.JUDGE0_AUTH_TOKEN) headers['X-Auth-Token'] = process.env.JUDGE0_AUTH_TOKEN;

  try {
    const upstream = await fetch(`${baseUrl}/submissions/${encodeURIComponent(token)}?base64_encoded=false&fields=stdout,stderr,compile_output,message,status,time,memory`, { headers });
    const data = await upstream.json().catch(() => ({}));
    if (!upstream.ok) return res.status(upstream.status).json({ error: data.error || 'Impossible de récupérer le résultat.' });
    return res.status(200).json({
      stdout: data.stdout || '',
      stderr: data.stderr || '',
      compile_output: data.compile_output || '',
      message: data.message || '',
      status: data.status || { id: 1, description: 'En attente' },
      time: data.time || null,
      memory: data.memory || null
    });
  } catch (_) {
    return res.status(502).json({ error: 'Le service de compilation est momentanément inaccessible.' });
  }
};
