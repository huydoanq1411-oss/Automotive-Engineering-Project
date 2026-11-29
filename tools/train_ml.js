const {spawnSync} = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const local = path.join(root, '.venv', process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python');
const python = process.env.ML_PYTHON || (fs.existsSync(local) ? local : 'python');
const result = spawnSync(python, [path.join(__dirname, 'train_collision_ml.py'), ...process.argv.slice(2)], {cwd:root, stdio:'inherit'});
if (result.error) console.error(result.error.message);
process.exitCode = result.status ?? 1;
