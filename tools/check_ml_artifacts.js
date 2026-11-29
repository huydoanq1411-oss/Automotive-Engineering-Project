'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const reportPath = path.join(root, 'assets/ml/report.json');
const trainerPath = path.join(root, 'tools/train_collision_ml.py');
const modelPath = path.join(root, '.local-artifacts/ml/models.pkl');
const defaultDatasetPaths = {
  'vn-adas-synthetic': path.join(root, 'datasets/v1'),
  'vn-city-adas-synthetic': path.join(root, 'datasets/city-v5'),
};

async function sha256(filePath) {
  const hash = crypto.createHash('sha256');
  for await (const chunk of fs.createReadStream(filePath)) hash.update(chunk);
  return hash.digest('hex');
}

async function main() {
  const failures = [];
  const check = (label, valid, detail = '') => {
    console.log(`${valid ? 'PASS' : 'FAIL'} ${label}${detail ? `: ${detail}` : ''}`);
    if (!valid) failures.push(label);
  };

  let report;
  try {
    report = JSON.parse(await fs.promises.readFile(reportPath, 'utf8'));
    check('published report is readable', true);
  } catch (error) {
    check('published report is readable', false, error.message);
    process.exitCode = 1;
    return;
  }

  const sourceHash = await sha256(trainerPath);
  check('trainer source hash', sourceHash === report.source_sha256);

  for (const dataset of report.datasets || []) {
    const directory = defaultDatasetPaths[dataset.name] || (path.isAbsolute(dataset.path)
      ? dataset.path
      : path.resolve(root, dataset.path));
    try {
      const manifest = JSON.parse(await fs.promises.readFile(path.join(directory, 'manifest.json'), 'utf8'));
      let matches = manifest.dataset === dataset.name;
      for (const filename of ['episodes.csv', 'trajectories.jsonl']) {
        const actual = await sha256(path.join(directory, filename));
        matches = matches && actual === manifest.files[filename]
          && actual === report.dataset_hashes?.[dataset.name]?.[filename];
      }
      check(`dataset hashes ${dataset.name}`, matches);
    } catch (error) {
      check(`dataset hashes ${dataset.name}`, false, error.message);
    }
  }

  try {
    const modelHash = await sha256(modelPath);
    check('model artifact hash', modelHash === report.model_sha256);
  } catch (error) {
    check('model artifact hash', false, error.message);
  }

  if (failures.length) {
    console.error(`Stale or missing ML artifacts: ${failures.join(', ')}. Run npm run ml:train to rebuild.`);
    process.exitCode = 1;
    return;
  }
  console.log('ML report page is ready. This check verifies provenance, not live prediction performance or drift.');
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
