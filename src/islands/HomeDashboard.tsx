// Home cockpit: exam countdown and version, readiness ring, one-tap actions,
// next-up objectives and recent stats. Everything derives from the local
// attempt log; weights follow the guide version the user is studying for.
import { useMemo } from 'react';
import { OBJECTIVE_BY_ID, EXAM, EXAM_V11, V11_EFFECTIVE, activeVersion } from '../lib/blueprint';
import { readiness, nextUp } from '../lib/analytics/mastery';
import { due } from '../lib/store/srs';
import { useHydrated, useStore } from '../lib/store/react';

type Props = { base?: string; poolSizes: Record<string, number>; bankSize: number };

const DAY = 86400000;
/** Whole calendar days from today to a YYYY-MM-DD date, in local time. */
const daysUntil = (iso: string) => {
  const t = new Date();
  return Math.round((Date.parse(iso + 'T00:00:00') - new Date(t.getFullYear(), t.getMonth(), t.getDate()).getTime()) / DAY);
};

function Ring({ value, label }: { value: number | null; label: string }) {
  const r = 38;
  const c = 2 * Math.PI * r;
  const pct = value === null ? 0 : Math.max(0, Math.min(1, (value - 100) / 900));
  const pass = value !== null && value >= EXAM.cut;
  return (
    <div className="ring" data-pass={value === null ? undefined : String(pass)}>
      <svg viewBox="0 0 96 96" role="img" aria-label={value === null ? 'Readiness not yet estimated' : `Readiness estimate ${value} of 1000`}>
        <circle cx="48" cy="48" r={r} className="ring-track" />
        {value !== null && (
          <>
            <circle cx="48" cy="48" r={r} className="ring-fill" strokeDasharray={`${c * pct} ${c}`} transform="rotate(-90 48 48)" />
            <line x1="48" y1="5" x2="48" y2="15" className="ring-cut" transform={`rotate(${((EXAM.cut - 100) / 900) * 360} 48 48)`} />
          </>
        )}
      </svg>
      <div className="ring-c">
        <span className="ring-v num">{value ?? '—'}</span>
        <span className="ring-l">{label}</span>
      </div>
    </div>
  );
}

export default function HomeDashboard({ base = '/', poolSizes, bankSize }: Props) {
  const hydrated = useHydrated();
  const attempts = useStore('attempts');
  const srs = useStore('srs');
  const active = useStore('exam:active');
  const history = useStore('exam:history');
  const prefs = useStore('prefs');
  const version = activeVersion(prefs);

  const r = useMemo(() => readiness(attempts, poolSizes, Date.now(), version), [attempts, poolSizes, version]);
  const dueIds = useMemo(() => (hydrated ? due(srs, Date.now()) : []), [srs, hydrated]);
  const dueByObj = useMemo(() => {
    const m: Record<string, number> = {};
    for (const a of attempts) if (dueIds.includes(a.q)) m[a.o] = 1;
    return m;
  }, [attempts, dueIds]);
  const up = useMemo(() => nextUp(r.objectives, dueByObj, 3), [r, dueByObj]);
  const daysLeft = prefs.examDate ? daysUntil(prefs.examDate) : null;
  const toV11 = daysUntil(V11_EFFECTIVE);
  const last = history[history.length - 1];
  const accuracy = attempts.length ? Math.round((attempts.reduce((s, a) => s + a.ok, 0) / attempts.length) * 100) : null;
  const items = version === 'v1.1' ? EXAM_V11.items : EXAM.items;
  const pace = version === 'v1.1' ? '1.71' : '2.26';

  if (!hydrated) return <div className="cockpit" aria-busy="true" style={{ minHeight: 180 }} />;

  return (
    <div className="stack">
      {active && !active.submittedAt && (
        <a className="resume-bar" href={`${base}exam/`}>
          <span className="pulse" aria-hidden="true" />
          <span>
            <b>Exam in progress</b> · {Object.keys(active.answers).length}/{active.items.length} answered. The timer kept running.
          </span>
          <span className="resume-go">Resume</span>
        </a>
      )}

      <section className="cockpit" aria-label="Your exam">
        <div className="cockpit-main">
          <div className="cockpit-chips">
            <span className="chip chip-accent">Studying for {version}</span>
            <span className="chip">{items} items · 120 min · {pace} min each</span>
          </div>
          {daysLeft !== null ? (
            <p className="countdown">
              <span className="num">{Math.max(0, daysLeft)}</span> {daysLeft === 1 ? 'day' : 'days'} to your exam
            </p>
          ) : (
            <p className="countdown countdown-sm">
              {toV11 > 0 ? (
                <>
                  v1.1 starts in <span className="num">{toV11}</span> {toV11 === 1 ? 'day' : 'days'}
                </>
              ) : (
                'Exam Guide v1.1 is live'
              )}
            </p>
          )}
          <p className="cockpit-sub">
            {daysLeft === null ? (
              <>
                <a href={`${base}settings/`}>Set your exam date</a> to pick the right version and tighten reviews.
              </>
            ) : version === 'v1.0' ? (
              'Your appointment is before Dec 7, so you sit v1.0. D2 Applications and Integration is a third of it.'
            ) : (
              'From Dec 7: D2 20%, D1 17%, D6 15%. Eval and Claude Code rise to 18% combined.'
            )}
          </p>
        </div>
        <Ring value={r.sufficient ? r.scaledEstimate : null} label={r.sufficient ? 'readiness' : 'needs data'} />
      </section>
      {!r.sufficient && <p className="faint cockpit-note">{r.reason}. Practice across objectives to unlock the readiness estimate.</p>}

      <nav className="tiles" aria-label="Start studying">
        <a className="tile tile-primary" href={`${base}practice/?mode=weighted&n=10`}>
          <span className="tile-k">Quick 10</span>
          <span className="tile-s">Exam-weighted for {version}</span>
        </a>
        <a className="tile" href={`${base}practice/?mode=due`}>
          <span className="tile-k num">{dueIds.length}</span>
          <span className="tile-s">Due reviews</span>
        </a>
        <a className="tile" href={`${base}exam/`}>
          <span className="tile-k">Mock exam</span>
          <span className="tile-s">{items} items, timed</span>
        </a>
        <a className="tile" href={`${base}practice/?mode=weak`}>
          <span className="tile-k">Weak spots</span>
          <span className="tile-s">Lowest mastery, heaviest first</span>
        </a>
      </nav>

      <div className="split">
        <div className="panel">
          <div className="panel-head"><h3>Next up</h3><span className="faint">weight × weakness</span></div>
          {attempts.length === 0 ? (
            <p className="muted" style={{ margin: 0 }}>
              {version === 'v1.1' ? (
                <>
                  Start with the <a href={`${base}exam-update/`}>Dec 7 exam update</a>, then{' '}
                  <a href={`${base}objective/debugging-and-error-handling/`}>Debugging and Error Handling</a>: Domain 4 grows from 2.6% to 10%.
                </>
              ) : (
                <>
                  Start with <a href={`${base}objective/claude-application-design/`}>Claude Application Design</a>: at 8.6% it is the heaviest
                  objective on v1.0.
                </>
              )}
            </p>
          ) : (
            <ol className="next-list">
              {up.map((o) => (
                <li key={o.objective}>
                  <a href={`${base}objective/${o.objective}/`}>{OBJECTIVE_BY_ID.get(o.objective)?.name}</a>
                  <span className="faint num">
                    {o.weight}% · mastery {Math.round(o.mastery * 100)}%{o.attempts ? ` · ${o.attempts} answers` : ' · untested'}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </div>
        <div className="panel">
          <div className="panel-head"><h3>Your numbers</h3></div>
          <div className="mini-stats">
            <div><span className="num">{accuracy ?? '—'}{accuracy !== null && <small>%</small>}</span><span>accuracy</span></div>
            <div><span className="num">{attempts.length}</span><span>answers</span></div>
            <div><span className="num">{last ? last.scaledEstimate : '—'}</span><span>last mock</span></div>
          </div>
          <p className="faint" style={{ fontSize: 13, margin: '12px 0 0' }}>
            {bankSize} original items. Misses come back at 1, 2, 4, 8 and 16 days. Pass mark {EXAM.cut}.
          </p>
        </div>
      </div>
    </div>
  );
}
