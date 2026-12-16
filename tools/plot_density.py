"""Vẽ hình cho thí nghiệm mật độ từ docs/reports/density-results.json và density-ml.json."""
import json
from pathlib import Path
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'docs/reports'
LEVELS = ['sparse', 'medium', 'dense', 'very_dense']
LABELS = ['Thưa', 'Vừa', 'Dày', 'Rất dày']
COLORS = {'off': '#888888', 'base': '#d98c1f', 'vn': '#1f6fb2', 'ttc': '#2a9d57', 'logistic': '#b0b0b0', 'forest': '#c0392b'}

def adas_figure():
    r = json.loads((OUT / 'density-results.json').read_text(encoding='utf8'))
    plt.rcParams.update({'font.size': 9})
    fig, ax = plt.subplots(1, 2, figsize=(7.2, 3.1), dpi=220)
    for mode in ['off', 'base', 'vn']:
        rows = [next(s for s in r['summary'] if s['density'] == d and s['mode'] == mode) for d in LEVELS]
        ax[0].errorbar(LABELS, [s['collision_rate'] * 100 for s in rows],
                       yerr=[[(s['collision_rate'] - s['ci95'][0]) * 100 for s in rows], [(s['ci95'][1] - s['collision_rate']) * 100 for s in rows]],
                       marker='o', capsize=3, label=mode, color=COLORS[mode])
        if mode != 'off':
            ax[1].plot(LABELS, [s['passby_aeb_s'] for s in rows], marker='o', label=mode, color=COLORS[mode])
    ax[0].set_title('Tỷ lệ va chạm (7 kịch bản, CI 95%)'); ax[0].set_ylabel('%')
    ax[1].set_title('AEB trung bình ở passby'); ax[1].set_ylabel('giây / lượt')
    for a in ax:
        a.set_xlabel('Mật độ giao thông nền'); a.grid(alpha=.3); a.legend(fontsize=8)
    fig.tight_layout(); fig.savefig(OUT / 'density_adas.png'); plt.close(fig)

def ml_figure():
    r = json.loads((OUT / 'density-ml.json').read_text(encoding='utf8'))
    plt.rcParams.update({'font.size': 9})
    names = {'pooled': 'A. Huấn luyện trên cả 4 mức', 'sparse_only': 'B. Huấn luyện chỉ trên mức thưa', 'sparse_medium': 'C. Huấn luyện trên thưa + vừa'}
    fig, axes = plt.subplots(2, 2, figsize=(7.2, 6.0), dpi=220)
    ax = axes.ravel()
    for a, exp in zip(ax[:3], names):
        for model, k, style in [('ttc', 3, '-'), ('logistic', 3, '-'), ('forest', 3, '-'), ('forest', 8, '--')]:
            res = next(x for x in r['results'] if x['experiment'] == exp and x['k_objects'] == k and x['model'] == model)
            pts = [(l, next(q for q in res['rows'] if q['density'] == d and q['scenario'] == 'all')['f1']) for l, d in zip(LABELS, LEVELS)
                   if any(q['density'] == d and q['scenario'] == 'all' for q in res['rows'])]
            label = 'TTC' if model == 'ttc' else f"{'Logistic' if model == 'logistic' else 'Random Forest'} (k={k})"
            a.plot([p[0] for p in pts], [p[1] for p in pts], style, marker='o', label=label, color=COLORS[model])
        a.set_title(names[exp], fontsize=9); a.set_xlabel('Mật độ trên tập test'); a.set_ylabel('F1 (dự báo 1 s)'); a.grid(alpha=.3); a.set_ylim(0, 1)
    h, l = ax[0].get_legend_handles_labels()
    ax[3].axis('off'); ax[3].legend(h, l, loc='center', fontsize=9, frameon=False)
    fig.tight_layout(); fig.savefig(OUT / 'density_ml.png'); plt.close(fig)

if __name__ == '__main__':
    adas_figure(); ml_figure(); print('Đã vẽ density_adas.png, density_ml.png')
