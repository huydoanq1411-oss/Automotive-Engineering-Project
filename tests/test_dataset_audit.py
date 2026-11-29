import hashlib
import json
from pathlib import Path
import sys
import tempfile
import unittest
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'tools'))
from audit_dataset import audit


class DatasetAuditTests(unittest.TestCase):
    def fixture(self, root):
        (root / 'episodes.csv').write_text('episode_id,scenario,mode,seed,split,duration_s,collision,fcw_s,aeb_s\ncase-1-off,case,off,1,train,1,1,0,0\n', encoding='utf-8')
        def actor(name, y):
            return dict(actor_id=name, type='car', x_m=0, y_m=y, vx_mps=0, vy_mps=0,
                        acceleration_longitudinal_mps2=0, width_m=1, length_m=1)
        frames = [dict(episode_id='case-1-off', split='train', t_s=t, collision=collision,
                       fcw=False, aeb_level=0, bsw=[False, False], ttc_s=None,
                       actors=[actor('ego', 0), actor('other-0', y)])
                  for t, collision, y in [(0, False, 3), (1, True, 0.5)]]
        (root / 'trajectories.jsonl').write_text(''.join(json.dumps(f) + '\n' for f in frames), encoding='utf-8')
        self.manifest(root)
        return frames

    def manifest(self, root):
        data = dict(episodes=1, frames=2, seeds=dict(first=1, last=1), scenarios=['case'], modes=['off'],
                    files={name: hashlib.sha256((root / name).read_bytes()).hexdigest()
                           for name in ['episodes.csv', 'trajectories.jsonl']})
        (root / 'manifest.json').write_text(json.dumps(data), encoding='utf-8')

    def test_valid_manually_constructed_artifact(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder); self.fixture(root)
            self.assertEqual(audit(root)['collision_episodes'], 1)

    def test_tampering_rejected_by_hash(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder); self.fixture(root)
            with (root / 'episodes.csv').open('a') as stream:
                stream.write('tampered')
            with self.assertRaisesRegex(AssertionError, 'Hash mismatch'):
                audit(root)

    def test_false_collision_rejected_even_with_recomputed_hash(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder); frames = self.fixture(root)
            frames[1]['actors'][1]['y_m'] = 3
            (root / 'trajectories.jsonl').write_text(''.join(json.dumps(f) + '\n' for f in frames), encoding='utf-8')
            self.manifest(root)
            with self.assertRaisesRegex(AssertionError, 'Geometry mismatch'):
                audit(root)


if __name__ == '__main__':
    unittest.main()
