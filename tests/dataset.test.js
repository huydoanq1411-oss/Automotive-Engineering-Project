const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const { generate } = require('../tools/export_dataset');
const { runHeadless } = require('../src/adas/sim');
test('dataset: replay, hash, split isolation, terminal frames and overwrite protection', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'adas-dataset-'));
  try {
    const out = path.join(root, 'first'), second = path.join(root, 'second');
    const manifest = generate(out, 10, 60);
    const repeated = generate(second, 10, 60);
    assert.equal(manifest.episodes, 210);
    assert.deepEqual(manifest.files, repeated.files);
    for (const [file, digest] of Object.entries(manifest.files)) {
      assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(out, file))).digest('hex'), digest);
    }
    const rows = fs.readFileSync(path.join(out, 'episodes.csv'), 'utf8').trim().split('\n').slice(1).map(line => line.split(','));
    const splits = new Map();
    for (const row of rows) {
      if (splits.has(row[3])) assert.equal(splits.get(row[3]), row[4]);
      splits.set(row[3], row[4]);
      const replay = runHeadless(row[1], row[2], Number(row[3]));
      assert.equal(Number(row[6]), Number(replay.collisions > 0));
      assert.equal(Number(row[5]), replay.t);
    }
    assert.deepEqual(new Set(splits.values()), new Set(['train', 'validation', 'test']));
    const frames = fs.readFileSync(path.join(out, 'trajectories.jsonl'), 'utf8').trim().split('\n').map(JSON.parse);
    assert.equal(frames.length, manifest.frames);
    const terminal = new Map();
    for (const frame of frames) { assert.equal(frame.actors[0].actor_id, 'ego'); terminal.set(frame.episode_id, frame); }
    for (const row of rows) { assert.equal(terminal.get(row[0]).t_s, Number(row[5])); assert.equal(terminal.get(row[0]).collision, row[6] === '1'); }
    assert.throws(() => generate(out, 1));
    assert.throws(() => generate(path.join(root, 'bad'), 0));
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});
