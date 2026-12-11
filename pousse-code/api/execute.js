
'use strict';

const LANGUAGE_IDS = {
  'C': 50,
  'C++': 54,
  'C#': 51,
  'Java': 62,
  'JavaScript': 63,
  'Python': 71,
  'PHP': 68,
  'Bash': 46,
  'Go': 60,
  'Ruby': 72,
  'Rust': 73,
  'TypeScript': 74,
  'Assembleur': 45,
  'Fortran': 59,
  'Pascal': 67
};

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Méthode non autorisée.' });
  }

  const { language, source, stdin = '' } = req.body || {};
  const languageId = LANGUAGE_IDS[language];

  if (!languageId) {
    return res.status(400).json({
      error: `Le langage « ${String(language || '')} » n'est pas disponible.`
    });
  }

  if (typeof source !== 'string' || !source.trim()) {
    return res.status(400).json({
      error: 'Écris du code avant de lancer l’exécution.'
    });
  }

  if (source.length > 50000) {
    return res.status(413).json({
      error: 'Le code dépasse la limite de 50 000 caractères.'
    });
  }

  if (typeof stdin !== 'string' || stdin.length > 10000) {
    return res.status(400).json({
      error: 'Les données d’entrée sont invalides ou trop longues.'
    });
  }

  const baseUrl = (
    process.env.JUDGE0_API_URL || 'https://ce.judge0.com'
  ).replace(/\/$/, '');

  const headers = {
    'Content-Type': 'application/json'
  };

  if (process.env.JUDGE0_AUTH_TOKEN) {
    headers['X-Auth-Token'] = process.env.JUDGE0_AUTH_TOKEN;
  }

  try {
    const upstream = await fetch(
      `${baseUrl}/submissions?base64_encoded=true&wait=false`,
      {
        method: 'POST',
        headers,
        body: JSON.stringify({
          source_code: Buffer.from(source, 'utf8').toString('base64'),
          language_id: languageId,
          stdin: Buffer.from(stdin, 'utf8').toString('base64'),
          cpu_time_limit: 2,
          cpu_extra_time: 1,
          wall_time_limit: 5,
          memory_limit: 128000,
          max_file_size: 1024,
          enable_network: false
        })
      }
    );

    const data = await upstream.json().catch(() => ({}));

    if (!upstream.ok || !data.token) {
      return res.status(
        upstream.status >= 400 && upstream.status < 600
          ? upstream.status
          : 502
      ).json({
        error: data.error || data.message ||
          'Le service de compilation a refusé la demande.'
      });
    }

    return res.status(202).json({
      token: data.token,
      message: 'Code envoyé au compilateur.'
    });

  } catch (error) {
    return res.status(502).json({
      error: 'Impossible de joindre le service de compilation. Réessaie dans un instant.'
    });
  }
};
