import { Router } from 'express';

const router = Router();
const cache = new Map();
const TTL = 10 * 60 * 1000;

router.get('/:username/repos', async (req, res, next) => {
  try {
    const { username } = req.params;
    const hit = cache.get(username);
    if (hit && hit.expires > Date.now()) return res.json({ cached: true, repos: hit.data });

    const r = await fetch(
      `https://api.github.com/users/${encodeURIComponent(username)}/repos?sort=updated&per_page=8`,
      { headers: { 'User-Agent': 'devconnect-app' } }
    );
    if (r.status === 404) return res.status(404).json({ message: 'GitHub user not found' });
    if (!r.ok) return res.status(502).json({ message: 'GitHub API error' });

    const repos = (await r.json()).map((x) => ({
      id: x.id, name: x.name, description: x.description,
      url: x.html_url, stars: x.stargazers_count, language: x.language,
    }));
    cache.set(username, { data: repos, expires: Date.now() + TTL });
    res.json({ cached: false, repos });
  } catch (e) { next(e); }
});

export default router;