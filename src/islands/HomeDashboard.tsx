// Home: the practice side of the plan. Your exam date and format, one-tap
// practice, reviews that are due, a running mock exam, and a plain readiness
// line once there is enough data. Weights follow the exam format you sit.
import { useMemo } from 'react';
import { EXAM, EXAM_V11, activeVersion } from '../lib/blueprint';
import { readiness } from '../lib/analytics/mastery';
import { due } from '../lib/store/srs';
import { useHydrated, useStore } from '../lib/store/react';

type Props = { base?: string; poolSizes: Record<string, number>; bankSize: number };

const DAY = 86400000;
/** Whole calendar days from today to a YYYY-MM-DD date, in local time. */
const daysUntil = (iso: string) => {
  const t = new Date();
  return Math.round((Date.parse(iso + 'T00:00:00') - new Date(t.getFullYear(), t.getMonth(), t.getDate()).getTime()) / DAY);
};
const longDate = (iso: string) =>
  new Date(iso + 'T00:00:00').toLocaleDateString(undefined, { weekday: 'short', month: 'long', day: 'numeric' });

export default function HomeDashboard({ base = '/', poolSizes, bankSize }: Props) {
  const hydrated = useHydrated();
  const attempts = useStore('attempts');
  const srs = useStore('srs');
  const active = useStore('exam:active');
  const prefs = useStore('prefs');
  const version = activeVersion(prefs);
  const r = useMemo(() => readiness(attempts, poolSizes, Date.now(), version), [attempts, poolSizes, version]);
  const dueCount = useMemo(() => (hydrated ? due(srs, Date.now()).length : 0), [srs, hydrated]);

  if (!hydrated) return <div className="today" aria-busy="true" style={{ minHeight: 160 }} />;

  const items = version === 'v1.1' ? EXAM_V11.items : EXAM.items;
  const format = version === 'v1.1' ? 'new format' : 'current format';
  const left = prefs.examDate ? daysUntil(prefs.examDate) : null;

  return (
    <section className="today" aria-label="Practice">
      {active && !active.submittedAt && (
        <a className="notice notice-accent" href={`${base}exam/`}>
          <span>
            <b>You have a mock exam in progress.</b> {Object.keys(active.answers).length} of {active.items.length} answered, and the timer is still running.
          </span>
          <span className="notice-go" aria-hidden="true">›</span>
        </a>
      )}

      <div className="today-exam">
        {prefs.examDate ? (
          <p>
            <b>Your exam:</b> {longDate(prefs.examDate)}
            {left !== null && left >= 0 && <> ({left === 0 ? 'today' : left === 1 ? 'tomorrow' : `in ${left} days`})</>}. You sit the {format}:{' '}
            {items} questions in 2 hours.
          </p>
        ) : (
          <p>
            <b>When is your exam?</b> <a href={`${base}settings/`}>Add the date</a> so practice follows the right format and reviews come back
            in time.
          </p>
        )}
      </div>

      <div className="today-actions">
        <a className="action" href={`${base}practice/?mode=weighted&n=10`}>
          <span className="action-t">Practise 10 questions</span>
          <span className="action-s">A mix that matches the exam</span>
        </a>
        <a className="action" href={`${base}practice/?mode=due`}>
          <span className="action-t">{dueCount ? `Review ${dueCount} due` : 'Reviews'}</span>
          <span className="action-s">{dueCount ? 'Questions you missed, back on schedule' : 'Nothing due right now'}</span>
        </a>
        <a className="action" href={`${base}exam/`}>
          <span className="action-t">Mock exam</span>
          <span className="action-s">{items} questions, timed</span>
        </a>
      </div>

      <p className="today-note faint">
        {r.sufficient
          ? `Estimated score from your practice: about ${r.scaledEstimate} (pass is ${EXAM.cut}).`
          : `Answer about ${Math.max(0, 60 - attempts.length)} more questions to see an estimated score.`}{' '}
        {bankSize} original practice questions in total.
      </p>
    </section>
  );
}
