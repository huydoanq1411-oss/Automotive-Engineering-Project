const fs = require('node:fs');
const path = require('node:path');
const readline = require('node:readline');
const crypto = require('node:crypto');
async function sha256(file) {
  const hash = crypto.createHash('sha256');
  for await (const chunk of fs.createReadStream(file)) hash.update(chunk);
  return hash.digest('hex');
}
async function verifyDataset(dir) {
  const manifest = JSON.parse(await fs.promises.readFile(path.join(dir, 'manifest.json'), 'utf8'));
  for (const name of ['episodes.csv', 'trajectories.jsonl']) {
    if (!manifest.files[name] || await sha256(path.join(dir, name)) !== manifest.files[name]) throw new Error(`Dataset hash mismatch: ${name}`);
  }
  return manifest;
}
async function readMetadata(dir) {
  const text = await fs.promises.readFile(path.join(dir, 'episodes.csv'), 'utf8');
  // Exporter v1 uses unquoted scalar values; reject unsupported CSV rather than misparse it.
  if (text.includes('"')) throw new Error('Quoted CSV is not supported by the v1 reader');
  const [header, ...lines] = text.trim().split(/\r?\n/), columns = header.replace(/^\uFEFF/, '').split(',');
  for (const key of ['episode_id','scenario','mode','seed','split']) if (!columns.includes(key)) throw new Error(`Missing column: ${key}`);
  const rows = new Map();
  for (const line of lines) {
    const cells = line.split(',');
    if (cells.length !== columns.length) throw new Error('Invalid CSV row');
    const row = Object.fromEntries(columns.map((key, i) => [key, cells[i]]));
    row.seed = Number(row.seed);
    if (!Number.isSafeInteger(row.seed) || rows.has(row.episode_id)) throw new Error('Invalid or duplicate episode');
    const split = row.seed % 10 < 7 ? 'train' : row.seed % 10 < 9 ? 'validation' : 'test';
    if (row.split !== split) throw new Error(`Seed split mismatch: ${row.episode_id}`);
    rows.set(row.episode_id, row);
  }
  return rows;
}
async function* readEpisodes(dir) {
  const metadata = await readMetadata(dir), seen = new Set();
  const stream = fs.createReadStream(path.join(dir, 'trajectories.jsonl'), { encoding:'utf8' });
  const lines = readline.createInterface({ input:stream, crlfDelay:Infinity });
  let current;
  try {
    for await (const line of lines) {
      if (!line.trim()) continue;
      const frame = JSON.parse(line);
      if (!current || current.metadata.episode_id !== frame.episode_id) {
        if (current) yield current;
        if (!metadata.has(frame.episode_id) || seen.has(frame.episode_id)) throw new Error('Unknown or noncontiguous episode');
        seen.add(frame.episode_id); current = {metadata:metadata.get(frame.episode_id), frames:[]};
      }
      if (frame.split !== current.metadata.split || !Number.isFinite(frame.t_s) || (current.frames.length && frame.t_s <= current.frames.at(-1).t_s)) throw new Error('Invalid frame split/time');
      const ids = new Set();
      for (const actor of frame.actors) {
        if (ids.has(actor.actor_id) || !['x_m','y_m','vx_mps','vy_mps'].every(k => Number.isFinite(actor[k]))) throw new Error('Invalid actor');
        ids.add(actor.actor_id);
      }
      current.frames.push(frame);
    }
    if (current) yield current;
    if (seen.size !== metadata.size) throw new Error('Missing trajectory episodes');
  } finally { lines.close(); stream.destroy(); }
}
module.exports = { sha256, verifyDataset, readMetadata, readEpisodes };
