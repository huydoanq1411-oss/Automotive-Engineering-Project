"""Archive and verify obsolete project files before removing them. Run from project root."""
from pathlib import Path
import hashlib
import json
import shutil
import zipfile

ROOT = Path(__file__).resolve().parent.parent
TARGETS = '''app.js
index-adas-backup.html
Mo-phong-giao-thong
.taste-skill
.playwright-cli
__pycache__
results.csv
results_1000.csv
sweep.csv
sweep_summary.csv
collision.png
false_alarm.png
tradeoff.png
summary.md
docs/results_1000
docs/img
docs/STATISTICS.md
docs/STATISTICS_CHECK.md
docs/UI_NOTES.md
docs/CITY_DESIGN.md
PRODUCT.md
plot_results.py
plot_tradeoff.py
check_statistics.py
stats_utils.py
requirements.txt
export_csv.js
sweep.js'''.splitlines()

def main():
    targets = [ROOT / name for name in TARGETS if (ROOT / name).exists()]
    files = []
    for target in targets:
        target.resolve().relative_to(ROOT)
        candidates = target.rglob('*') if target.is_dir() else [target]
        for file in candidates:
            if file.is_file():
                file.resolve().relative_to(ROOT)
                files.append(file)
    archive = ROOT / 'backups' / 'cleanup-backup-2026-10-21.zip'
    archive.parent.mkdir(parents=True, exist_ok=True)
    if archive.exists():
        raise SystemExit('Backup already exists; refusing to overwrite.')
    manifest = {p.relative_to(ROOT).as_posix(): hashlib.sha256(p.read_bytes()).hexdigest() for p in files}
    with zipfile.ZipFile(archive, 'x', zipfile.ZIP_DEFLATED) as output:
        for file in files:
            output.write(file, file.relative_to(ROOT).as_posix())
        output.writestr('cleanup-manifest.json', json.dumps(manifest, indent=2))
    with zipfile.ZipFile(archive) as saved:
        assert saved.testzip() is None
        for name, digest in manifest.items():
            assert hashlib.sha256(saved.read(name)).hexdigest() == digest, name
    print(f'Backup verified: {archive.name}; {len(files)} files', flush=True)
    if '--remove' not in __import__('sys').argv:
        print('Archive only. Original files are intact.')
        return
    for target in targets:
        if target.is_dir():
            shutil.rmtree(target)
        else:
            target.unlink()
        print('Removed:', target.relative_to(ROOT))

if __name__ == '__main__':
    main()
