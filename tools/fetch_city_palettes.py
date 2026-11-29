"""Recover each Kenney pack's palette without replacing the user's GLB files."""
import hashlib
import io
import json
from pathlib import Path
import re
import urllib.request
import zipfile

ROOT = Path(__file__).resolve().parents[1]
output = ROOT / 'assets' / 'models' / 'Textures'
cache = ROOT / '.vision-cache' / 'city-asset-sources'
cache.mkdir(parents=True, exist_ok=True)
local_hashes = {}
for path in (ROOT / 'assets' / 'models').glob('*.glb'):
    local_hashes.setdefault(hashlib.sha256(path.read_bytes()).digest(), []).append(path.stem)
manifest = {}
sources = []
for pack in ['city-kit-roads', 'city-kit-commercial', 'city-kit-suburban', 'city-kit-industrial', 'train-kit', 'car-kit']:
    page_url = 'https://kenney.nl/assets/' + pack
    html = urllib.request.urlopen(page_url).read().decode()
    urls = re.findall(r'href=[\"\']([^\"\']+\.zip)[\"\']', html)
    if not urls:
        raise RuntimeError('No official archive link for ' + pack)
    archive_url = urls[0]
    if archive_url.startswith('/'):
        archive_url = 'https://kenney.nl' + archive_url
    cached_archive = cache / (pack + '.zip')
    if not cached_archive.exists():
        cached_archive.write_bytes(urllib.request.urlopen(archive_url).read())
    with zipfile.ZipFile(cached_archive) as archive:
        entries = archive.namelist()
        palette = next(name for name in entries if name.endswith('/Textures/colormap.png') and 'GLB' in name)
        palette_name = pack + '-colormap.png'
        (output / palette_name).write_bytes(archive.read(palette))
        license_entry = next(name for name in entries if name.lower().endswith('license.txt'))
        (output / (pack + '-license.txt')).write_bytes(archive.read(license_entry))
        matches = []
        for entry in entries:
            if not entry.endswith('.glb'):
                continue
            for name in local_hashes.get(hashlib.sha256(archive.read(entry)).digest(), []):
                manifest[name] = palette_name
                matches.append(name)
        sources.append({'pack': pack, 'page': page_url, 'archive': archive_url, 'palette': palette_name, 'matched': len(matches)})
        print(pack, 'exact local GLB matches:', len(matches), flush=True)
(output / 'city-palettes.json').write_text(json.dumps(manifest, indent=2), encoding='utf-8')
(output / 'city-palette-sources.json').write_text(json.dumps(sources, indent=2), encoding='utf-8')
