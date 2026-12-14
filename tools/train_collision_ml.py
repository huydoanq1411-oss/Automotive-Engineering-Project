"""Train on synthetic off-policy trajectories; publish a static, auditable report."""
import argparse
import csv
import hashlib
import json
import pickle
import platform
from pathlib import Path
from datetime import datetime, timezone

import numpy as np
import sklearn
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.model_selection import GridSearchCV, GroupKFold
from sklearn.metrics import (average_precision_score, precision_score, recall_score,
                            f1_score, confusion_matrix, precision_recall_curve)

ROOT = Path(__file__).resolve().parents[1]
FEATURES = ['ego_vx', 'ego_vy'] + [f'object_{i}_{k}' for i in range(3) for k in
    ['present', 'dx', 'dy', 'dvx', 'dvy', 'width', 'length', 'ax', 'ay']]


def sha(path):
    h = hashlib.sha256()
    with open(path, 'rb') as f:
        for block in iter(lambda: f.read(1024 * 1024), b''):
            h.update(block)
    return h.hexdigest()


def split_for(seed):
    return 'train' if seed % 10 < 7 else 'validation' if seed % 10 < 9 else 'test'


def features(frame, previous=None):
    ego = next(a for a in frame['actors'] if a['actor_id'] == 'ego')
    others = sorted((a for a in frame['actors'] if a['actor_id'] != 'ego'),
                    key=lambda a: (a['x_m']-ego['x_m'])**2 + (a['y_m']-ego['y_m'])**2)
    old = {a['actor_id']: a for a in previous['actors']} if previous else {}
    dt = frame['t_s'] - previous['t_s'] if previous else 0
    values = [ego['vx_mps'], ego['vy_mps']]
    for a in others[:3]:
        p = old.get(a['actor_id'], a)
        values.extend([1, a['x_m']-ego['x_m'], a['y_m']-ego['y_m'],
                       a['vx_mps']-ego['vx_mps'], a['vy_mps']-ego['vy_mps'],
                       a['width_m'], a['length_m'],
                       (a['vx_mps']-p['vx_mps'])/dt if dt else 0,
                       (a['vy_mps']-p['vy_mps'])/dt if dt else 0])
    values.extend([0] * (len(FEATURES)-len(values)))
    return values


def ttc_score(frame, horizon=1.0):
    """Constant-velocity swept AABB overlap in [0,H], no future state."""
    ego = next(a for a in frame['actors'] if a['actor_id'] == 'ego')
    for a in frame['actors']:
        if a['actor_id'] == 'ego':
            continue
        lo, hi = 0., horizon
        for axis, size in [('x', 'width_m'), ('y', 'length_m')]:
            d = a[f'{axis}_m'] - ego[f'{axis}_m']
            v = a[f'v{axis}_mps'] - ego[f'v{axis}_mps']
            r = (a[size] + ego[size]) / 2
            if abs(v) < 1e-10:
                if abs(d) > r:
                    hi = -1
            else:
                enter, leave = sorted(((-r-d)/v, (r-d)/v))
                lo, hi = max(lo, enter), min(hi, leave)
        if lo <= hi:
            return 1.
    return 0.


def episode_samples(frames, horizon=1.):
    end = frames[-1]['t_s']
    crashed = frames[-1]['collision']
    next_time = 0.
    for i, f in enumerate(frames):
        if f['collision'] or f['t_s'] + 1e-8 < next_time:
            continue
        next_time = f['t_s'] + .2
        remaining = end - f['t_s']
        positive = crashed and remaining <= horizon + 1e-8
        if not positive and remaining < horizon - 1e-8:
            yield None  # Right-censored, cannot label as negative.
            continue
        yield (features(f, frames[i-1] if i else None), int(positive),
               ttc_score(f, horizon), f['t_s'], remaining)


def load_data(directory):
    manifest = json.loads((directory/'manifest.json').read_text(encoding='utf8'))
    for name in ['episodes.csv', 'trajectories.jsonl']:
        if sha(directory/name) != manifest['files'][name]:
            raise ValueError(f'Dataset hash mismatch: {name}')
    with open(directory/'episodes.csv', encoding='utf8', newline='') as f:
        meta = {r['episode_id']: r for r in csv.DictReader(f)}
    samples, excluded, seen = [], 0, set()

    def consume(frames):
        nonlocal excluded
        row = meta[frames[0]['episode_id']]
        expected = split_for(int(row['seed']))
        if row['split'] != expected or any(f['split'] != expected for f in frames):
            raise ValueError('Seed split mismatch')
        if row['mode'] != 'off':
            return
        for sample in episode_samples(frames):
            if sample is None:
                excluded += 1
            else:
                x, y, ttc, t, remaining = sample
                samples.append(dict(x=x, y=y, ttc=ttc, t=t, remaining=remaining,
                                    episode=row['episode_id'], scenario=row['scenario'],
                                    split=expected, seed=int(row['seed'])))

    current, frames = None, []
    with open(directory/'trajectories.jsonl', encoding='utf8') as f:
        for line in f:
            frame = json.loads(line)
            eid = frame['episode_id']
            if eid != current:
                if frames:
                    consume(frames)
                if eid in seen or eid not in meta:
                    raise ValueError('Unknown or noncontiguous episode')
                seen.add(eid)
                current, frames = eid, []
            if frames and frame['t_s'] <= frames[-1]['t_s']:
                raise ValueError('Non-increasing timestamps')
            frames.append(frame)
        if frames:
            consume(frames)
    if seen != set(meta):
        raise ValueError('Missing episodes')
    return samples, excluded, manifest


def metrics(y, scores, threshold):
    pred = scores >= threshold
    tn, fp, fn, tp = confusion_matrix(y, pred, labels=[0, 1]).ravel()
    return dict(n=len(y), positives=int(sum(y)), precision=float(precision_score(y, pred, zero_division=0)),
                recall=float(recall_score(y, pred, zero_division=0)),
                f1=float(f1_score(y, pred, zero_division=0)),
                ap=float(average_precision_score(y, scores)) if sum(y) else None,
                tn=int(tn), fp=int(fp), fn=int(fn), tp=int(tp))


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--dataset', type=Path, action='append', help='Có thể lặp lại để train từ nhiều Dataset')
    parser.add_argument('--report', type=Path, default=ROOT/'assets/ml/report.json')
    args = parser.parse_args()
    directories = args.dataset or [ROOT/'datasets/v1', ROOT/'datasets/city-v6']
    def report_path(directory):
        resolved = directory.resolve()
        try:
            return resolved.relative_to(ROOT.resolve()).as_posix()
        except ValueError:
            return resolved.as_posix()
    loaded = [load_data(directory) for directory in directories]
    samples = [sample for group, _, _ in loaded for sample in group]
    excluded = sum(count for _, count, _ in loaded)
    manifests = [manifest for _, _, manifest in loaded]
    x = np.array([s['x'] for s in samples])
    y = np.array([s['y'] for s in samples])
    masks = {split: np.array([s['split'] == split for s in samples]) for split in ['train','validation','test']}
    for split, mask in masks.items():
        if len(set(y[mask])) != 2:
            raise ValueError(f'{split} needs both classes')
    model_searches = {
        'logistic': (
            make_pipeline(StandardScaler(), LogisticRegression(max_iter=1500, class_weight='balanced', random_state=42)),
            {'logisticregression__C': [0.1, 1.0, 10.0]},
        ),
        'forest': (
            RandomForestClassifier(n_estimators=120, class_weight='balanced_subsample', random_state=42, n_jobs=-1),
            [
                {'max_depth': [8], 'min_samples_leaf': [4]},
                {'max_depth': [12], 'min_samples_leaf': [8]},
                {'max_depth': [16], 'min_samples_leaf': [12]},
            ],
        ),
    }
    groups = np.array([sample['seed'] for sample in samples])
    train_groups = groups[masks['train']]
    if len(np.unique(train_groups)) < 3:
        raise ValueError('Training split needs at least 3 distinct seeds for grouped cross-validation')
    cv = GroupKFold(n_splits=3)
    models, tuning = {}, {}
    report = dict(schema_version=1, created_at=datetime.now(timezone.utc).isoformat(),
                  horizon_s=1, sample_interval_s=.2, mode='off', excluded_censored=excluded,
                  features=FEATURES,
                  dataset_hashes={manifest['dataset']:manifest['files'] for manifest in manifests},
                  datasets=[dict(name=manifest['dataset'],version=manifest['version'],path=report_path(directory))
                            for directory,manifest in zip(directories,manifests)],
                  source_sha256=sha(Path(__file__)), python=platform.python_version(),
                  sklearn=sklearn.__version__, models=[], splits={}, traces=[],
                  tuning=dict(method='GridSearchCV', scoring='f1', cv='GroupKFold(3)', group='seed'))
    for split, mask in masks.items():
        report['splits'][split] = dict(samples=int(sum(mask)), positives=int(sum(y[mask])),
                                      episodes=len({s['episode'] for s in samples if s['split']==split}),
                                      seeds=sorted({s['seed'] for s in samples if s['split']==split}))
    scores_by_model = {'ttc': np.array([s['ttc'] for s in samples])}
    for name, (estimator, parameter_grid) in model_searches.items():
        print(f'Training {name} on {sum(masks["train"])} windows...', flush=True)
        search = GridSearchCV(estimator, parameter_grid, scoring='f1', cv=cv, n_jobs=1, refit=True)
        search.fit(x[masks['train']], y[masks['train']], groups=train_groups)
        models[name] = search.best_estimator_
        tuning[name] = dict(best_params=search.best_params_, best_cv_f1=float(search.best_score_))
        print(f'  best grouped-CV F1={search.best_score_:.3f}; params={search.best_params_}', flush=True)
        model = models[name]
        scores_by_model[name] = model.predict_proba(x)[:, 1]
    thresholds = {}
    for name, scores in scores_by_model.items():
        val = masks['validation']
        # Select F1 threshold on validation only; test is untouched.
        candidates = np.linspace(.05, .95, 91) if name != 'ttc' else [.5]
        threshold = float(max(candidates, key=lambda t: f1_score(y[val], scores[val]>=t, zero_division=0)))
        thresholds[name] = threshold
        rows = []
        for split, mask in masks.items():
            for scenario in ['all'] + sorted({s['scenario'] for s in samples}):
                group = mask & np.array([scenario=='all' or s['scenario']==scenario for s in samples])
                if not group.any():
                    continue
                rows.append(dict(split=split, scenario=scenario, **metrics(y[group], scores[group], threshold)))
        p, r, _ = precision_recall_curve(y[masks['test']], scores[masks['test']])
        indices = np.unique(np.linspace(0, len(p)-1, min(150, len(p))).astype(int))
        item = dict(id=name, threshold=threshold, rows=rows, tuning=tuning.get(name),
                    pr=[dict(precision=float(p[i]), recall=float(r[i])) for i in indices])
        if name == 'forest':
            item['importance'] = sorted([dict(feature=f, value=float(v)) for f,v in
                                       zip(FEATURES, models[name].feature_importances_)], key=lambda a:-a['value'])
        report['models'].append(item)
    # Episode-level timing on the sampled windows, including missed events explicitly.
    test_episodes = sorted({s['episode'] for s in samples if s['split']=='test'})
    for name, scores in scores_by_model.items():
        leads, missed, false_alarms, safe = [], 0, 0, 0
        for eid in test_episodes:
            ids = [i for i,s in enumerate(samples) if s['episode']==eid]
            collision = any(samples[i]['y'] for i in ids)
            if collision:
                alarms = [samples[i]['remaining'] for i in ids if samples[i]['y'] and scores[i]>=thresholds[name]]
                if alarms: leads.append(max(alarms))
                else: missed += 1
            else:
                safe += 1
                false_alarms += int(any(scores[i]>=thresholds[name] for i in ids))
        next(m for m in report['models'] if m['id']==name)['events'] = dict(
            detected=len(leads), missed=missed, mean_lead_s=float(np.mean(leads)) if leads else None,
            safe_episodes=safe, false_alarm_episodes=false_alarms)
    for scenario in sorted({s['scenario'] for s in samples}):
        eid = next(s['episode'] for s in samples if s['scenario']==scenario and s['split']=='test')
        report['traces'].append(dict(episode=eid, scenario=scenario, points=[dict(
            t=s['t'], label=s['y'], **{k:float(v[i]) for k,v in scores_by_model.items()})
            for i,s in enumerate(samples) if s['episode']==eid]))
    artifact = ROOT/'.local-artifacts/ml/models.pkl'
    artifact.parent.mkdir(parents=True, exist_ok=True)
    with open(artifact, 'wb') as f:
        pickle.dump(dict(models=models, features=FEATURES, thresholds=thresholds), f)
    report['model_sha256'] = sha(artifact)
    args.report.parent.mkdir(parents=True, exist_ok=True)
    args.report.write_text(json.dumps(report, ensure_ascii=False, indent=2, allow_nan=False)+'\n', encoding='utf8')
    print('Training complete. Report JSON and local model artifact saved.', flush=True)


if __name__ == '__main__':
    main()
