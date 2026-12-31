"""Independent replay of echo_noise and a finite-grid waveform comparison."""
import json
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
STARTS = 8*np.arange(16) + 1  # time in eighths of a sample
TOL = 1e-10


def spectrum():
    """Use integer reflections on archive rows, then the forward FFT convention."""
    data = json.loads((HERE.parent / 'sounds-to-matter.json').read_text(encoding='utf-8'))
    roots = np.array(data['e8_reproduction']['roots'])
    x = (2*roots).astype(np.int64)
    scale = 2
    for n in ([2, -3, -1, -2, -5, 1, 2, 4], [-2, -6, -3, 5, 3, -4, 2, -5]):
        s = np.dot(n, n)
        x = x @ (s*np.eye(8, dtype=np.int64) - 2*np.outer(n, n))
        scale *= s
    np.testing.assert_array_equal(x @ x.T, (roots @ roots.T)*scale**2)
    return (x[:, ::2] - 1j*x[:, 1::2])/scale


def channel(z, ticks):
    phases = np.exp((-2j*np.pi/128)*np.outer(ticks, [1, 2, 3, 4]))
    bins = np.zeros((240, len(ticks), 9), complex)
    bins[:, :, 1:5] = z[:, None, :]*phases*(16/np.sqrt(2))
    x = np.fft.irfft(bins)
    np.testing.assert_allclose((x*x).mean(axis=2), 2, rtol=0, atol=1e-12)
    return x + .95*np.roll(x, 8, axis=2)


def products(z, samples):
    """Replay three product lookups independently, using chord length for direction."""
    table = z[:, 1]**2 * z[:, 3].conj()
    fft = np.fft.rfft(samples)*np.sqrt(2)/16
    obs = (fft[:, :, 2]**2 * fft[:, :, 4].conj())[:, :, None]
    chord = 2*abs(np.sin(np.angle(obs/table)/2))
    chord[obs[:, :, 0] == 0] = 1

    def count(d):
        ties = (d <= d.min(2, keepdims=True)+TOL).sum(2) > 1
        hit = (d.argmin(2) == np.arange(240)[:, None]) & ~ties
        return dict(correct=int(hit.sum()), tied=int(ties.sum()), wrong=int((~hit & ~ties).sum()))

    return dict(fixed=count(abs(obs-8*table)), calibrated=count(abs(obs-1.95**3*table)),
                direction=count(chord))


def match(samples, bank, ticks, raw):
    """Report label counts and circular timing errors on correctly labelled cases."""
    templates = bank.reshape(-1, 16)
    energy = (templates**2).sum(1)
    totals = np.zeros(5, np.int64)
    batch = 32
    for first in range(0, 3840, batch):
        inputs = samples.reshape(-1, 16)[first:first+batch]
        rows = np.arange(first, first+len(inputs))
        scores = inputs @ templates.T
        if not raw:
            # Maximize minus squared residual, omitting the common input energy.
            scores *= 2
            scores -= energy
        scores = scores.reshape(len(rows), 240, len(ticks))
        per_label = scores.max(2)
        best = per_label.argmax(1)
        tie = (per_label >= per_label.max(1, keepdims=True)-TOL).sum(1) > 1
        correct = (best == rows//16) & ~tie
        chosen = scores[np.arange(len(rows)), best]
        time_tie = (chosen >= chosen.max(1, keepdims=True)-TOL).sum(1) > 1
        valid = correct & ~time_tie
        delta = abs(ticks[chosen.argmax(1)] - STARTS[rows % 16])
        errors = np.minimum(delta, 128-delta)[valid]
        totals += [correct.sum(), tie.sum(), (time_tie & correct).sum(),
                   (errors == 0).sum(), errors.sum()]
    return totals.tolist()


def run():
    z = spectrum()
    clean = channel(z, STARTS)
    if products(z, clean*0)['direction']['tied'] != 3840:
        raise ValueError('Silent direction check failed')
    cases = [clean]
    trials = []
    seeds = list(range(9101, 9106))
    for seed in seeds:
        noise = np.random.Generator(np.random.PCG64(seed)).normal(size=clean.shape)
        cases.append(clean + .05*noise)
        trials.append(dict(seed=seed, **products(z, cases[-1])))
    replay = dict(gain=.95, delay_samples=8, noise_sd=.05, starts=(STARTS/8).tolist(),
                  trials_per_seed=3840, control=products(z, clean), trials=trials)
    if replay != json.loads((HERE/'echo_noise.json').read_text(encoding='utf-8')):
        raise ValueError('Product comparison changed')
    report = dict(cases=['clean', *seeds], trials_per_case=3840,
                  columns=['correct', 'label_ties', 'time_ties_on_correct',
                           'correct_and_exact_time', 'sum_abs_error_ticks_on_correct_unique'])
    for key, ticks in [('raw', STARTS), ('matched', STARTS), ('integer', 8*np.arange(16)),
                       ('eighth', np.arange(128))]:
        bank = channel(z, ticks)
        report[key] = [match(s, bank, ticks, key == 'raw') for s in cases]
    # Independent binary test. How often is the half-cycle partner closer?
    other = np.roll(clean, 8, axis=2)
    distances = np.linalg.norm(clean-other, axis=2)
    odd_power = (abs(z[:, [0, 2]])**2).sum(1)
    np.testing.assert_allclose(distances**2, np.broadcast_to(.16*odd_power[:, None],
                               distances.shape), rtol=0, atol=1e-12)
    report['half_cycle_wins'] = [
        int(np.sum(((s-other)**2).sum(2) < ((s-clean)**2).sum(2))) for s in cases
    ]
    return report


if __name__ == '__main__':
    result = run()
    print(json.dumps(result))
    if result != json.loads((HERE/'echo_grid.json').read_text(encoding='utf-8')):
        raise SystemExit('Waveform comparison changed. Review the counts in echo_grid.json.')
