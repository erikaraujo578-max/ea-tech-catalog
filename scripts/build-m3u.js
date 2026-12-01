'use strict';
// Builds independent IPTV/VOD playlists from the published EA Reader catalog v3.
// Does not modify catalog JSON, catalog-index.json, manifest.json or APK contracts.
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..'));
const INDEX = path.join(ROOT, 'catalog-index.json');
const OUT = path.join(ROOT, 'playlists');
const safe = value => String(value == null ? '' : value).replace(/[\r\n\t]/g, ' ').replace(/\s+/g, ' ').trim();
const attr = value => safe(value).replace(/&/g, '&amp;').replace(/"/g, '&quot;');
const slug = value => safe(value).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 72) || 'anime';
function atomicWrite(file, text) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = file + '.tmp-' + process.pid;
  fs.writeFileSync(tmp, text, 'utf8');
  fs.renameSync(tmp, file);
}
function audioOf(player, episode, anime) {
  const raw = safe(player.audio || player.audio_type || episode.audio || anime.audio).toLowerCase();
  if (/dub|dubl/.test(raw)) return 'dublado';
  if (/leg|sub|legend/.test(raw)) return 'legendado';
  return 'outro';
}
function qualityOf(player) {
  const q = safe(player.quality || (Array.isArray(player.qualities) && player.qualities[player.qualities.length - 1]) || '');
  return q || 'Qualidade não informada';
}
function main() {
  const index = JSON.parse(fs.readFileSync(INDEX, 'utf8'));
  if (index.schema_version !== 3 || !Array.isArray(index.items)) throw new Error('Catálogo v3 inválido; M3U não foi gerada.');
  const lists = new Map();
  const addList = name => { if (!lists.has(name)) lists.set(name, []); return lists.get(name); };
  const seen = new Map();
  const stats = { anime: 0, episodes: 0, entries: 0, dublado: 0, legendado: 0, invalid: 0, duplicate: 0 };
  for (const item of index.items) {
    if (!item || item.type !== 'anime' || typeof item.catalog_path !== 'string' || !item.catalog_path.startsWith('catalog/anime/')) continue;
    const file = path.resolve(ROOT, item.catalog_path);
    if (!file.startsWith(path.resolve(ROOT, 'catalog/anime') + path.sep)) throw new Error('Caminho de anime fora do catálogo: ' + item.catalog_path);
    let anime;
    try { anime = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { continue; }
    if (!anime || anime.type !== 'anime' || !Array.isArray(anime.episodes)) continue;
    stats.anime++;
    for (const episode of anime.episodes) {
      stats.episodes++;
      for (const player of Array.isArray(episode.players) ? episode.players : []) {
        const url = safe(player && player.url);
        const type = safe(player && player.type).toLowerCase();
        if (!url || !/^https?:\/\//i.test(url) || !['hls', 'mp4'].includes(type)) { stats.invalid++; continue; }
        const audio = audioOf(player, episode, anime);
        const quality = qualityOf(player);
        const key = url;
        if (!seen.has(key)) seen.set(key, new Set());
        const bucket = seen.get(key);
        const bucketKey = slug(anime.slug || item.slug) + '|' + safe(episode.id || episode.number) + '|' + audio;
        if (bucket.has(bucketKey)) { stats.duplicate++; continue; }
        bucket.add(bucketKey);
        const season = Math.max(1, Number(episode.season) || 1);
        const number = Math.max(0, Number(episode.number) || 0);
        const epCode = 'S' + String(season).padStart(2, '0') + 'E' + String(number).padStart(2, '0');
        const title = safe(anime.title) + ' - ' + epCode + ' - ' + safe(episode.title || ('Episódio ' + number));
        const logo = safe(episode.thumbnail || anime.cover || item.cover);
        const group = audio === 'dublado' ? 'EA Reader - Dublado' : audio === 'legendado' ? 'EA Reader - Legendado' : 'EA Reader - Outros';
        const id = slug(anime.slug || item.slug) + '-' + epCode.toLowerCase() + '-' + audio;
        const entry = '#EXTINF:-1 tvg-id="' + attr(id) + '" tvg-name="' + attr(title) + '" tvg-logo="' + attr(logo) + '" group-title="' + attr(group) + '",' + title + ' [' + quality + ']\n' + url;
        addList('EA-Reader-Animes.m3u').push(entry);
        addList(audio === 'dublado' ? 'Dublados.m3u' : audio === 'legendado' ? 'Legendados.m3u' : 'Outros-Idiomas.m3u').push(entry);
        const q = quality.match(/(360|480|720|1080|1440|2160)p/i);
        if (q) addList('Qualidade-' + q[1] + 'p.m3u').push(entry);
        const perAnime = 'Por-Anime/' + slug(anime.title) + '.m3u';
        addList(perAnime).push(entry);
        stats.entries++;
        if (audio === 'dublado') stats.dublado++;
        else if (audio === 'legendado') stats.legendado++;
      }
    }
  }
  if (!stats.entries) throw new Error('Nenhum stream direto válido; playlists anteriores foram preservadas.');
  const generated = [];
  for (const [name, entries] of lists) {
    if (!entries.length) continue;
    const file = path.join(OUT, name);
    const body = '#EXTM3U\n' + entries.join('\n') + '\n';
    atomicWrite(file, body);
    generated.push({ file: path.relative(ROOT, file).split(path.sep).join('/'), entries: entries.length, bytes: Buffer.byteLength(body) });
  }
  const keep = new Set(generated.map(x => path.resolve(ROOT, x.file)));
  if (fs.existsSync(OUT)) {
    for (const name of fs.readdirSync(OUT, { withFileTypes: true })) {
      const p = path.join(OUT, name.name);
      if (name.isDirectory()) continue;
      if (name.name.endsWith('.m3u') && !keep.has(path.resolve(p))) fs.rmSync(p, { force: true });
    }
  }
  const report = { schema_version: 1, generated_at: new Date().toISOString(), source_schema: index.schema_version, stats, playlists: generated };
  atomicWrite(path.join(OUT, 'manifest.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify(report));
}
main();
