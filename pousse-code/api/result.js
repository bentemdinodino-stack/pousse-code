
'use strict';

function decodeBase64(value) {
  if (!value || typeof value !== 'string') return '';
  return Buffer.from(value, 'base64').toString('utf8');
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({
      error: 'Méthode non autorisée.'
    });
  }

  const token = String(req.query.token || '');

  if (!/^[a-f0-9-]{20,80}$/i.test(token)) {
    return res.status(400).json({
      error: 'Identifiant d’exécution invalide.'
    });
  }

  const baseUrl = (
    process.env.JUDGE0_API_URL || 'https://ce.judge0.com'
  ).replace(/\/$/, '');

  const headers = {};

  if (process.env.JUDGE0_AUTH_TOKEN) {
    headers['X-Auth-Token'] = process.env.JUDGE0_AUTH_TOKEN;
  }

  try {
    const upstream = await fetch(
      `${baseUrl}/submissions/${encodeURIComponent(token)}?base64_encoded=true&fields=stdout,stderr,compile_output,message,status,time,memory`,
      { headers }
    );

    const data = await upstream.json().catch(() => ({}));

    if (!upstream.ok) {
      return res.status(upstream.status).json({
        error: data.error || 'Impossible de récupérer le résultat.'
      });
    }

    return res.status(200).json({
      stdout: decodeBase64(data.stdout),
      stderr: decodeBase64(data.stderr),
      compile_output: decodeBase64(data.compile_output),
      message: decodeBase64(data.message),
      status: data.status || {
        id: 1,
        description: 'En attente'
      },
      time: data.time || null,
      memory: data.memory || null
    });

  } catch (error) {
    return res.status(502).json({
      error: 'Le service de compilation est momentanément inaccessible.'
    });
  }
};
