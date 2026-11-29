"""Independent artifact audit: stdlib only, does not import/execute sim.js."""
import csv
import hashlib
import json
import math
import sys
from pathlib import Path


def sha256(file):
    h = hashlib.sha256()
    with file.open('rb') as stream:
        for block in iter(lambda: stream.read(1024 * 1024), b''):
            h.update(block)
    return h.hexdigest()


def audit(root):
    manifest = json.loads((root / 'manifest.json').read_text(encoding='utf-8-sig'))
    for name, expected in manifest['files'].items():
        if name not in ('episodes.csv', 'trajectories.jsonl'):
            raise ValueError('Unexpected manifest filename')
        assert sha256(root / name) == expected, f'Hash mismatch: {name}'
    with (root / 'episodes.csv').open(encoding='utf-8-sig', newline='') as stream:
        data = list(csv.DictReader(stream))
    episodes = {r['episode_id']: r for r in data}
    assert len(episodes) == len(data) == manifest['episodes']
    seed_splits, last, actor_ids, first, seen_pairs = {}, {}, {}, set(), set()
    for row in data:
        seed = int(row['seed'])
        expected = 'train' if seed % 10 < 7 else 'validation' if seed % 10 < 9 else 'test'
        assert row['split'] == expected
        assert seed_splits.setdefault(seed, expected) == expected
        assert row['scenario'] in manifest['scenarios'] and row['mode'] in manifest['modes']
        assert manifest['seeds']['first'] <= seed <= manifest['seeds']['last']
        key = (row['scenario'], seed, row['mode'])
        assert key not in seen_pairs
        seen_pairs.add(key)
        assert row['episode_id'] == f"{row['scenario']}-{seed}-{row['mode']}"
        assert row['collision'] in ('0', '1')
    expected_count = (manifest['seeds']['last'] - manifest['seeds']['first'] + 1) * len(manifest['scenarios']) * len(manifest['modes'])
    assert len(seen_pairs) == expected_count
    frames = collisions = 0
    with (root / 'trajectories.jsonl').open(encoding='utf-8-sig') as stream:
        for line in stream:
            frame = json.loads(line)
            eid = frame['episode_id']; row = episodes[eid]; t = frame['t_s']
            assert math.isfinite(t) and t >= 0 and frame['split'] == row['split']
            if eid in last:
                assert last[eid]['t_s'] < t and not last[eid]['collision']
            else:
                assert t == 0
                first.add(eid)
            actors = frame['actors']; ids = [a['actor_id'] for a in actors]
            assert ids[0] == 'ego' and len(set(ids)) == len(ids)
            assert actor_ids.setdefault(eid, ids) == ids
            for a in actors:
                for k in ('x_m', 'y_m', 'vx_mps', 'vy_mps', 'acceleration_longitudinal_mps2', 'width_m', 'length_m'):
                    assert math.isfinite(a[k])
                assert a['width_m'] > 0 and a['length_m'] > 0
            ego = actors[0]
            # Separate geometric computation on recorded ground truth only.
            intersects = any(abs(ego['x_m'] - o['x_m']) < (ego['width_m'] + o['width_m']) / 2
                             and abs(ego['y_m'] - o['y_m']) < (ego['length_m'] + o['length_m']) / 2 for o in actors[1:])
            assert isinstance(frame['collision'], bool)
            assert frame['collision'] == intersects, f'Geometry mismatch {eid} at {t}'
            assert frame['aeb_level'] in (0, 1, 2)
            assert isinstance(frame['fcw'], bool)
            assert len(frame['bsw']) == 2 and all(isinstance(b, bool) for b in frame['bsw'])
            assert frame['ttc_s'] is None or (math.isfinite(frame['ttc_s']) and frame['ttc_s'] >= 0)
            last[eid] = frame; frames += 1
    assert frames == manifest['frames'] and first == set(episodes)
    for eid, row in episodes.items():
        assert math.isclose(last[eid]['t_s'], float(row['duration_s']), abs_tol=1e-9)
        assert last[eid]['collision'] == (row['collision'] == '1')
        assert 0 <= float(row['fcw_s']) <= float(row['duration_s']) + 1e-8
        assert 0 <= float(row['aeb_s']) <= float(row['duration_s']) + 1e-8
        collisions += int(row['collision'])
    return dict(status='passed', episodes=len(episodes), frames=frames, collision_episodes=collisions,
                manifest_sha256=sha256(root / 'manifest.json'), auditor_sha256=sha256(Path(__file__)),
                implementation='Python stdlib, no sim.js imports',
                limits='Checks sampled frames and artifact consistency only; cannot detect between-frame tunnelling or validate real-world physics. Not third-party review.')


if __name__ == '__main__':
    result = audit(Path(sys.argv[1] if len(sys.argv) > 1 else 'datasets/v1'))
    text = json.dumps(result, ensure_ascii=False, indent=2) + '\n'
    if len(sys.argv) > 2:
        with Path(sys.argv[2]).open('x', encoding='utf-8') as stream:
            stream.write(text)
    print(text)
