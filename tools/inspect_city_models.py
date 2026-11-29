import json
import struct
from pathlib import Path

root = Path(__file__).resolve().parents[1]
catalog = json.loads((root / 'assets' / 'city-assets.json').read_text(encoding='utf-8'))
for name, entry in catalog['models'].items():
    raw = (root / 'assets' / 'models' / entry['file']).read_bytes()
    length = struct.unpack_from('<I', raw, 12)[0]
    data = json.loads(raw[20:20+length])
    print(name, 'nodes:', str(data.get('nodes', [])[:2])[:260], 'images:', data.get('images'),
          'bounds:', [(a.get('min'), a.get('max')) for a in data.get('accessors', [])
                      if a.get('type') == 'VEC3' and 'min' in a][:2])
