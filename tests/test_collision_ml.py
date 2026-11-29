import copy
import json
import importlib.util
from pathlib import Path
import unittest

spec = importlib.util.spec_from_file_location('collision_ml', Path(__file__).resolve().parents[1]/'tools/train_collision_ml.py')
ml = importlib.util.module_from_spec(spec)
spec.loader.exec_module(ml)


def frame(t, collision=False):
    return dict(t_s=t, collision=collision, actors=[
        dict(actor_id='ego', x_m=0, y_m=0, vx_mps=0, vy_mps=10, width_m=2, length_m=4),
        dict(actor_id='other', x_m=0, y_m=10, vx_mps=0, vy_mps=0, width_m=2, length_m=4)])


class CollisionMLTests(unittest.TestCase):
    def test_censoring_and_collision_boundary(self):
        safe = list(ml.episode_samples([frame(0), frame(.5), frame(1)]))
        self.assertEqual(safe[0][1], 0)
        self.assertEqual(safe[1:], [None, None])
        collision = list(ml.episode_samples([frame(0), frame(.5), frame(1, True)]))
        self.assertEqual([s[1] for s in collision], [1, 1])

    def test_features_ignore_labels_and_controller_outputs(self):
        f = frame(0)
        changed = copy.deepcopy(f)
        changed.update(collision=True, fcw=True, aeb_level=2, ttc_s=.01, scenario='cutin')
        self.assertEqual(ml.features(f), ml.features(changed))
        self.assertEqual(len(ml.features(f)), len(ml.FEATURES))

    def test_ttc_lateral_clearance(self):
        f = frame(0)
        self.assertEqual(ml.ttc_score(f), 1)
        f['actors'][1]['x_m'] = 10
        self.assertEqual(ml.ttc_score(f), 0)

    def test_seeds_are_disjoint(self):
        splits = {s:{i for i in range(1,201) if ml.split_for(i)==s} for s in ['train','validation','test']}
        self.assertEqual([len(splits[s]) for s in splits], [140,40,20])
        self.assertFalse(splits['train'] & splits['test'])

    def test_published_report_reconciles_and_matches_training_source(self):
        root = Path(__file__).resolve().parents[1]
        report = json.loads((root/'assets/ml/report.json').read_text(encoding='utf8'))
        self.assertEqual(report['source_sha256'], ml.sha(root/'tools/train_collision_ml.py'))
        split_seeds = [set(v['seeds']) for v in report['splits'].values()]
        for i, seeds in enumerate(split_seeds):
            for other in split_seeds[i+1:]:
                self.assertFalse(seeds & other)
        for model in report['models']:
            for row in model['rows']:
                self.assertEqual(row['n'], row['tn']+row['fp']+row['fn']+row['tp'])
                self.assertEqual(row['positives'], row['fn']+row['tp'])
            for split in report['splits']:
                rows = [r for r in model['rows'] if r['split']==split]
                total = next(r for r in rows if r['scenario']=='all')
                self.assertEqual(total['n'], sum(r['n'] for r in rows if r['scenario']!='all'))


if __name__ == '__main__':
    unittest.main()
