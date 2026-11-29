"""Prepare a local, allowlisted ADAS reproduction ZIP. Does not authorize distribution."""
from pathlib import Path
import hashlib
import json
import sys
import zipfile

ROOT = Path(__file__).resolve().parents[1]

def digest(file):
    h = hashlib.sha256()
    with file.open('rb') as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b''):
            h.update(chunk)
    return h.hexdigest()


def prepare(out):
    out = out.resolve()
    out.relative_to(ROOT)
    if out.exists():
        raise ValueError('Output folder exists; choose a new path')
    selected = ['src/adas/sim.js', 'datasets/README.md']
    selected += ['datasets/v1/' + name for name in ['manifest.json', 'episodes.csv', 'trajectories.jsonl']]
    selected += ['tools/' + name for name in ['export_dataset.js', 'regression_test.js', 'audit_dataset.py', 'assess_dataset_quality.js', 'benchmark_trajectory.js', 'benchmark_dataset_scale.js', 'compare_methods.js', 'validate_holdout.js', 'read_dataset_example.js', 'run_reproduction.js']]
    selected += ['tools/dataset/reader.js', 'tools/dataset/trajectory.js', 'tools/methods/ttc-reference.js']
    selected += ['tests/' + name + '.test.js' for name in ['sim', 'method-comparison', 'dataset', 'dataset-quality', 'dataset-scale', 'trajectory', 'reproduction']]
    selected += ['tests/test_dataset_audit.py']
    selected += [p.relative_to(ROOT).as_posix() for p in (ROOT / 'docs').rglob('*') if p.is_file() and p.suffix in {'.md', '.json'}]
    selected = sorted(set(selected))
    contents = {}
    for name in selected:
        file = (ROOT / name).resolve()
        file.relative_to(ROOT)
        if not file.is_file():
            raise ValueError('Missing allowlisted file: ' + name)
        contents[name] = digest(file)
    rights = json.loads((ROOT / 'docs/release/rights-decision.json').read_text(encoding='utf-8-sig'))
    inventory = dict(scope='Local preparation of ADAS/dataset reproduction subset, not the web application',
                     rights_status=rights['rights_status'], private_review_permission=rights['private_review_permission'],
                     public_release_authorized=rights['public_release_authorized'], files=contents,
                     notes='Hash inventory does not grant rights or confirm reviewer identity.')
    guide = ('# Prepared ADAS reproduction subset\n\n'
             '**CC BY 4.0 selected; rights/transfer permission unverified. Do not treat this package as an open-source or dataset license.**\n\n'
             'Read docs/REPRODUCIBILITY.md and docs/release/rights-decision.json first. '
             'When authorized, use Node.js >=22 and run `node tools/run_reproduction.js` from this directory. '
             'No npm install, GPU or browser needed. Python 3 is optional for the separate auditor.\n\n'
             'This package omits the city web app and assets. The human reviewer must complete '
             'docs/release/REPRODUCTION_RECORD.md; automatic machine pass is not independent confirmation.\n')
    generated = {'REVIEW_README.md': guide.encode('utf-8')}
    for name, data in generated.items():
        inventory['files'][name] = hashlib.sha256(data).hexdigest()
    inventory_bytes = (json.dumps(inventory, ensure_ascii=False, indent=2) + '\n').encode('utf-8')
    generated['review-inventory.json'] = inventory_bytes
    out.mkdir(parents=True)
    archive = out / 'adas-reproduction.zip'
    with zipfile.ZipFile(archive, 'x', zipfile.ZIP_DEFLATED, compresslevel=1, allowZip64=True) as zipout:
        for name in selected:
            zipout.write(ROOT / name, name)
        for name, data in generated.items():
            zipout.writestr(name, data)
    with zipfile.ZipFile(archive) as saved:
        for name, expected in inventory['files'].items():
            h = hashlib.sha256()
            with saved.open(name) as stream:
                for chunk in iter(lambda: stream.read(1024 * 1024), b''):
                    h.update(chunk)
            if h.hexdigest() != expected:
                raise ValueError('ZIP integrity failure: ' + name)
        if hashlib.sha256(saved.read('review-inventory.json')).digest() != hashlib.sha256(inventory_bytes).digest():
            raise ValueError('Inventory changed in ZIP')
    sha = digest(archive)
    (out / 'adas-reproduction.zip.sha256').write_text(sha + '  adas-reproduction.zip\n', encoding='utf-8')
    receipt = dict(archive=archive.name, archive_sha256=sha, archive_bytes=archive.stat().st_size,
                   inventory_sha256=hashlib.sha256(inventory_bytes).hexdigest(), inventory_files=len(inventory['files']),
                   zip_integrity='passed', rights_status=rights['rights_status'], sent_to=None,
                   external_reproduction_status='not_performed', transfer_authorized=rights['private_review_permission'])
    (out / 'preparation-receipt.json').write_text(json.dumps(receipt, indent=2) + '\n', encoding='utf-8')
    print(json.dumps(receipt, indent=2))

if __name__ == '__main__':
    prepare(Path(sys.argv[1] if len(sys.argv) > 1 else ROOT / '.local-artifacts/review-package'))
