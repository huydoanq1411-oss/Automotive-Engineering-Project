"""Huấn luyện dự báo va chạm ngoại tuyến trên dataset mật độ (density-v1) và đo độ bền theo mật độ.

Hai giai đoạn (mỗi giai đoạn chạy được độc lập, tiện cho máy yếu):
  python tools/train_density_ml.py prepare   # đọc trajectories.jsonl -> cache đặc trưng .npz
  python tools/train_density_ml.py train     # chạy các thí nghiệm, ghi docs/reports/density-ml.json (+ hình)
Quy ước nhãn/đặc trưng/baseline TTC dùng lại từ tools/train_collision_ml.py (không sửa file đó).
"""
import argparse, csv, json, hashlib, platform, sys, time
from datetime import datetime, timezone
from pathlib import Path

import numpy as np
import sklearn
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import f1_score

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(Path(__file__).resolve().parent))
from train_collision_ml import ttc_score, metrics, sha, split_for  # noqa: E402

DENSITIES = ['sparse', 'medium', 'dense', 'very_dense']
SCENARIOS = ['lead_brake', 'cutin', 'weave', 'passby', 'blind', 'squeeze', 'oncoming_edge']
SPLITS = ['train', 'validation', 'test']
HORIZON, STEP = 1.0, 0.2
CACHE = ROOT / '.local-artifacts/density_features.npz'


def feature_names(k):
    return ['ego_vx', 'ego_vy'] + [f'object_{i}_{n}' for i in range(k) for n in
            ['present', 'dx', 'dy', 'dvx', 'dvy', 'width', 'length', 'ax', 'ay']]


def features(frame, previous, k):
    """Cùng công thức với train_collision_ml.features nhưng số vật thể gần nhất k tuỳ chọn."""
    ego = next(a for a in frame['actors'] if a['actor_id'] == 'ego')
    others = sorted((a for a in frame['actors'] if a['actor_id'] != 'ego'),
                    key=lambda a: (a['x_m'] - ego['x_m']) ** 2 + (a['y_m'] - ego['y_m']) ** 2)
    old = {a['actor_id']: a for a in previous['actors']} if previous else {}
    dt = frame['t_s'] - previous['t_s'] if previous else 0
    values = [ego['vx_mps'], ego['vy_mps']]
    for a in others[:k]:
        p = old.get(a['actor_id'], a)
        values.extend([1, a['x_m'] - ego['x_m'], a['y_m'] - ego['y_m'], a['vx_mps'] - ego['vx_mps'], a['vy_mps'] - ego['vy_mps'],
                       a['width_m'], a['length_m'],
                       (a['vx_mps'] - p['vx_mps']) / dt if dt else 0, (a['vy_mps'] - p['vy_mps']) / dt if dt else 0])
    values.extend([0] * (2 + 9 * k - len(values)))
    return values


def prepare(directory, ks=(3, 8)):
    manifest = json.loads((directory / 'manifest.json').read_text(encoding='utf8'))
    for name in ['episodes.csv', 'trajectories.jsonl']:
        if sha(directory / name) != manifest['files'][name]:
            raise ValueError(f'Dataset hash mismatch: {name}')
    with open(directory / 'episodes.csv', encoding='utf8', newline='') as f:
        meta = {r['episode_id']: r for r in csv.DictReader(f)}
    cols = {k: [] for k in ('y', 'ttc', 'seed', 'density', 'scenario', 'split', 'episode', 'remaining', 't')}
    xs = {k: [] for k in ks}
    episodes = {}
    excluded = 0

    def consume(frames):
        nonlocal excluded
        row = meta[frames[0]['episode_id']]
        seed = int(row['seed'])
        if row['split'] != split_for(seed) or any(fr['split'] != row['split'] for fr in frames):
            raise ValueError('Seed split mismatch')
        if row['mode'] != 'off':
            return
        eidx = episodes.setdefault(row['episode_id'], len(episodes))
        end, crashed, next_time = frames[-1]['t_s'], frames[-1]['collision'], 0.0
        for i, fr in enumerate(frames):
            if fr['collision'] or fr['t_s'] + 1e-8 < next_time:
                continue
            next_time = fr['t_s'] + STEP
            remaining = end - fr['t_s']
            positive = crashed and remaining <= HORIZON + 1e-8
            if not positive and remaining < HORIZON - 1e-8:
                excluded += 1
                continue                                  # bị kiểm duyệt phải: không gán nhãn âm
            prev = frames[i - 1] if i else None
            for k in ks:
                xs[k].append(features(fr, prev, k))
            for key, val in (('y', int(positive)), ('ttc', ttc_score(fr, HORIZON)), ('seed', seed),
                             ('density', DENSITIES.index(row['density'])), ('scenario', SCENARIOS.index(row['scenario'])),
                             ('split', SPLITS.index(row['split'])), ('episode', eidx), ('remaining', remaining), ('t', fr['t_s'])):
                cols[key].append(val)

    current, frames, seen = None, [], set()
    with open(directory / 'trajectories.jsonl', encoding='utf8') as f:
        for line in f:
            fr = json.loads(line)
            if fr['episode_id'] != current:
                if frames:
                    consume(frames)
                if fr['episode_id'] in seen or fr['episode_id'] not in meta:
                    raise ValueError('Unknown or noncontiguous episode')
                seen.add(fr['episode_id'])
                current, frames = fr['episode_id'], []
            frames.append(fr)
        if frames:
            consume(frames)
    if seen != set(meta):
        raise ValueError('Missing episodes')
    CACHE.parent.mkdir(parents=True, exist_ok=True)
    np.savez_compressed(CACHE, excluded=excluded, manifest_sha=sha(directory / 'manifest.json'),
                        **{f'x{k}': np.array(v, dtype=np.float32) for k, v in xs.items()},
                        **{k: np.array(v) for k, v in cols.items()})
    print(f'Đã cache {len(cols["y"])} cửa sổ ({excluded} bị loại do kiểm duyệt phải) từ {len(episodes)} lượt -> {CACHE}')


def make_model(name):
    if name == 'logistic':
        return make_pipeline(StandardScaler(), LogisticRegression(C=10.0, max_iter=1500, class_weight='balanced', random_state=42))
    return RandomForestClassifier(n_estimators=100, max_depth=12, min_samples_leaf=8,
                                  class_weight='balanced_subsample', random_state=42, n_jobs=-1)


def best_threshold(y, scores):
    return float(max(np.linspace(.05, .95, 91), key=lambda t: f1_score(y, scores >= t, zero_division=0)))


def train(report_path, only=None):
    d = np.load(CACHE)
    y, seed, dens, scen, split, ttc = (d[k] for k in ('y', 'seed', 'density', 'scenario', 'split', 'ttc'))
    experiments = {
        'pooled': dict(train=[0, 1, 2, 3], test=[0, 1, 2, 3],
                       note='Huấn luyện trên cả 4 mức mật độ (seed train); ngưỡng chọn trên validation của cả 4 mức.'),
        'sparse_only': dict(train=[0], test=[0, 1, 2, 3],
                            note='Huấn luyện chỉ trên mật độ thưa (tương đương dữ liệu v1); kiểm tra khi mật độ tăng (ngoài phân phối).'),
        'sparse_medium': dict(train=[0, 1], test=[2, 3],
                              note='Huấn luyện trên thưa+vừa; kiểm tra trên dày và rất dày (ngoài phân phối).'),
    }
    results = []
    for exp_name, exp in experiments.items():
        if only and exp_name != only:
            continue
        tr = np.isin(dens, exp['train']) & (split == 0)
        va = np.isin(dens, exp['train']) & (split == 1)
        te = np.isin(dens, exp['test']) & (split == 2)
        for k in (3, 8):
            x = d[f'x{k}']
            scores = {'ttc': ttc.astype(float)}
            thresholds = {'ttc': .5}
            t0 = time.time()
            importance = None
            for name in ('logistic', 'forest'):
                model = make_model(name).fit(x[tr], y[tr])
                scores[name] = model.predict_proba(x)[:, 1]
                thresholds[name] = best_threshold(y[va], scores[name][va])
                if name == 'forest':
                    importance = sorted(({'feature': f, 'value': float(v)} for f, v in zip(feature_names(k), model.feature_importances_)),
                                        key=lambda a: -a['value'])[:10]
            print(f'{exp_name} k={k}: train={int(tr.sum())} (pos {int(y[tr].sum())}), val={int(va.sum())}, test={int(te.sum())}, {time.time()-t0:.0f}s', flush=True)
            for name, sc in scores.items():
                rows = []
                for level in ['all'] + list(range(4)):
                    for sname in ['all'] + list(range(len(SCENARIOS))):
                        g = te.copy()
                        if level != 'all':
                            g &= dens == level
                        if sname != 'all':
                            g &= scen == sname
                        if not g.any() or (sname != 'all' and level == 'all' and False):
                            continue
                        if sname != 'all' and level == 'all':
                            pass
                        rows.append(dict(density='all' if level == 'all' else DENSITIES[level],
                                         scenario='all' if sname == 'all' else SCENARIOS[sname],
                                         **metrics(y[g], sc[g], thresholds[name])))
                results.append(dict(experiment=exp_name, k_objects=k, model=name, threshold=thresholds[name],
                                    train_samples=int(tr.sum()), train_positives=int(y[tr].sum()),
                                    test_samples=int(te.sum()), test_positives=int(y[te].sum()), rows=rows,
                                    importance=importance if name == 'forest' else None))
    out = {}
    if report_path.exists() and only:
        out = json.loads(report_path.read_text(encoding='utf8'))
    old = [r for r in out.get('results', []) if not (only and r['experiment'] == only)]
    out.update(schema_version=1, created_at=datetime.now(timezone.utc).isoformat(), horizon_s=HORIZON, sample_interval_s=STEP,
               mode='off', densities=DENSITIES, scenarios=SCENARIOS, experiments=experiments, excluded_censored=int(d['excluded']),
               hyperparameters=dict(logistic=dict(C=10.0), forest=dict(n_estimators=100, max_depth=12, min_samples_leaf=8),
                                    note='Cố định theo kết quả GridSearch của tools/train_collision_ml.py (best depth 12 / leaf 8 / C 10); không dò lại trên dataset này.'),
               thresholds_rule='Chọn trên validation của các mức mật độ dùng để huấn luyện; test không dùng để chọn.',
               source_sha256=sha(Path(__file__)), python=platform.python_version(), sklearn=sklearn.__version__,
               manifest_sha256=str(d['manifest_sha']), results=old + results)
    report_path.parent.mkdir(parents=True, exist_ok=True)
    report_path.write_text(json.dumps(out, ensure_ascii=False, indent=2, allow_nan=False) + '\n', encoding='utf8')
    print('Đã ghi', report_path)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('stage', choices=['prepare', 'train'])
    ap.add_argument('--dataset', type=Path, default=ROOT / 'datasets/density-v1')
    ap.add_argument('--report', type=Path, default=ROOT / 'docs/reports/density-ml.json')
    ap.add_argument('--only', choices=['pooled', 'sparse_only', 'sparse_medium'])
    args = ap.parse_args()
    prepare(args.dataset) if args.stage == 'prepare' else train(args.report, args.only)


if __name__ == '__main__':
    main()
