"""Curate the city asset catalog; deletion requires --apply-cleanup.

Every removal is backed up inside .vision-cache, and paths are restricted to models/.
"""
import argparse
import hashlib
import json
from pathlib import Path
import re
import zipfile

ROOT = Path(__file__).resolve().parents[1]
MODELS = (ROOT / 'assets' / 'models').resolve()
REPORT = ROOT / 'docs' / 'model-cleanup-report.json'
CATALOG = ROOT / 'assets' / 'city-assets.json'


def checked(name):
    path = (MODELS / name).resolve()
    if path.parent != MODELS or path.suffix != '.glb':
        raise ValueError('Model path escaped the intended directory: ' + name)
    return path


def prepare():
    palette_path = MODELS / 'Textures' / 'city-palettes.json'
    palettes = json.loads(palette_path.read_text(encoding='utf-8'))
    backup = ROOT / '.vision-cache' / 'model-cleanup-backup.zip'
    backup.parent.mkdir(parents=True, exist_ok=True)
    if not backup.exists():
        with zipfile.ZipFile(backup, 'w', zipfile.ZIP_DEFLATED) as archive:
            for path in MODELS.rglob('*'):
                if path.is_file():
                    archive.write(path, Path('models') / path.relative_to(MODELS))
    with zipfile.ZipFile(backup) as archive:
        original_palettes = json.loads(archive.read('models/Textures/city-palettes.json'))
        original_palettes.update(palettes)
        palettes = original_palettes
    aliases = {'industrial-warehouse': 'building-h copy 2',
               'industrial-factory': 'building-a copy 2',
               'industrial-workshop': 'building-k copy'}
    for name, source in aliases.items():
        checked(name + '.glb').write_bytes(checked(source + '.glb').read_bytes())
        palettes[name] = palettes.get(source, palettes.get(name))
        if palettes[name] is None:
            raise ValueError('Recover palette metadata before preparing aliases: ' + source)
    vehicles = {
        'sedan-sports': [1.9, 4.2, 2.1], 'sedan': [1.9, 4.2, 2.1],
        'motorcycle': [.8, 1.9, .7], 'delivery': [1.9, 4.2, 2.1],
        'truck': [2.35, 6, 2.8], 'police': [1.9, 4.2, 2.1],
        'ambulance': [1.9, 4.2, 2.1], 'firetruck': [1.9, 4.2, 2.1],
        'taxi': [1.9, 4.2, 2.1], 'suv': [2, 4.6, 2.3],
        'van': [2, 4.8, 2.4], 'garbage-truck': [2.35, 6, 2.8],
        'hatchback-sports': [1.8, 4.1, 2.1], 'delivery-flat': [2.15, 5.4, 2.6],
    }
    roads = ['road-straight', 'road-crossroad-line', 'road-intersection-line', 'road-bend',
             'road-crossing', 'road-sign-warning', 'road-sign-stop', 'traffic-light', 'light-square']
    buildings = ['building-a', 'building-b', 'building-c', 'building-d', 'building-h', 'building-i', 'building-skyscraper-c',
                 'building-skyscraper-e',
                 'low-detail-building-wide-a', *aliases]
    props = ['construction-barrier', 'construction-cone', 'construction-fence', 'construction-light',
             'tractor-shovel', 'dumpster', 'shipping-container-a', 'solar-panel-flat', 'water-tower']
    rail = ['track-detailed', 'track-single', 'train-locomotive-a', 'train-carriage-box', 'train-tram-modern']
    names = list(dict.fromkeys([*vehicles, *roads, *buildings, *props, *rail]))
    data = {'version': 1, 'models': {},
            'vehicles': {name: dict(zip(['width', 'length', 'radius'], size)) for name, size in vehicles.items()},
            'fleet': ['sedan', 'motorcycle', 'taxi', 'suv', 'van', 'motorcycle', 'delivery',
                      'garbage-truck', 'hatchback-sports', 'truck', 'police', 'motorcycle',
                      'ambulance', 'delivery-flat', 'firetruck'],
            'districts': {
                'residential': {'label': 'Khu dân cư', 'buildings': ['building-a', 'building-b', 'building-c', 'building-d']},
                'business': {'label': 'Khu trung tâm', 'buildings': ['building-c', 'building-h', 'building-i', 'building-skyscraper-c', 'building-skyscraper-e']},
                'industrial': {'label': 'Khu công nghiệp', 'buildings': list(aliases)},
            }}
    for name in names:
        path = checked(name + '.glb')
        if not path.is_file():
            raise FileNotFoundError(path)
        palette = palettes.get(name, 'colormap.png')
        if not (MODELS / 'Textures' / palette).is_file():
            raise FileNotFoundError(palette)
        data['models'][name] = {'file': path.name, 'palette': palette,
                                'sha256': hashlib.sha256(path.read_bytes()).hexdigest()}
    CATALOG.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding='utf-8')
    palette_path.write_text(json.dumps({name: entry['palette'] for name, entry in data['models'].items()}, indent=2), encoding='utf-8')
    hashes = {entry['sha256'] for entry in data['models'].values()}
    removed = []
    for path in sorted(MODELS.glob('*.glb')):
        if path.stem in data['models']:
            continue
        digest = hashlib.sha256(path.read_bytes()).hexdigest()
        removed.append({'file': path.name, 'bytes': path.stat().st_size, 'sha256': digest,
                        'reason': 'identical-to-retained-model' if digest in hashes else 'unused-by-curated-city-and-legacy-scenes'})
    with zipfile.ZipFile(backup) as archive:
        original_count = len([name for name in archive.namelist() if name.endswith('.glb')])
    report = {'backup': str(backup.relative_to(ROOT)).replace('\\', '/'), 'applied': False, 'originalModelCount': original_count,
              'beforeCount': len(list(MODELS.glob('*.glb'))), 'retainedCount': len(names),
              'removedBytes': sum(item['bytes'] for item in removed), 'removed': removed,
              'renamedVariants': aliases}
    REPORT.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding='utf-8')
    print(json.dumps({k: v for k, v in report.items() if k != 'removed'}, ensure_ascii=True))


def cleanup():
    data = json.loads(CATALOG.read_text(encoding='utf-8'))
    report = json.loads(REPORT.read_text(encoding='utf-8'))
    backup = (ROOT / report['backup']).resolve()
    if not backup.is_file() or ROOT.resolve() not in backup.parents:
        raise ValueError('Verified local backup is required')
    for entry in data['models'].values():
        path = checked(entry['file'])
        if hashlib.sha256(path.read_bytes()).hexdigest() != entry['sha256']:
            raise ValueError('Selected model changed after review: ' + path.name)
    # Protect literal references in other runtime entry points as well as the catalog.
    referenced = {'sedan.glb', 'sedan-sports.glb', 'motorcycle.glb'}
    for path in [*(ROOT / 'src').rglob('*.js'), *ROOT.glob('*.html')]:
        if path.suffix not in {'.js', '.html'}:
            continue
        referenced.update(re.findall(r'models/([\w .-]+\.glb)', path.read_text(encoding='utf-8')))
    selected = {entry['file'] for entry in data['models'].values()}
    if referenced - selected:
        raise ValueError('Runtime references missing from catalog: ' + str(referenced - selected))
    with zipfile.ZipFile(backup) as archive:
        for item in report['removed']:
            path = checked(item['file'])
            if not path.exists():
                continue
            raw = path.read_bytes()
            if hashlib.sha256(raw).hexdigest() != item['sha256']:
                raise ValueError('Removal target changed: ' + path.name)
            archived = archive.read('models/' + path.name)
            if archived != raw:
                raise ValueError('Backup mismatch: ' + path.name)
        for item in report['removed']:
            path = checked(item['file'])
            if path.exists():
                path.unlink()
    report['applied'] = True
    REPORT.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding='utf-8')
    print('Removed', len(report['removed']), 'models; retained', len(selected), 'verified models.')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--apply-cleanup', action='store_true')
    args = parser.parse_args()
    cleanup() if args.apply_cleanup else prepare()
