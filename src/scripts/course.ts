// Course progress on any page: ticks finished lessons in outlines, fills
// progress bars and the "continue" card, and wires "Mark lesson complete".
// Lesson order comes from a JSON blob the page embeds (#course-data), so this
// script stays small and the outline itself is plain static HTML.
import { Store } from '../lib/store';
import { subscribe } from '../lib/store/storage';

type L = { id: string; title: string; number: number; module: string; blurb: string; href: string };

function lessons(): L[] {
  try {
    return JSON.parse(document.getElementById('course-data')?.textContent || '[]') as L[];
  } catch {
    return [];
  }
}

function render() {
  const done = Store.get('lessons') ?? {};
  document.querySelectorAll<HTMLElement>('[data-lesson]').forEach((el) => {
    el.toggleAttribute('data-done', !!done[el.dataset.lesson!]);
  });

  const list = lessons();
  const total = list.length || Number(document.body.dataset.lessonTotal || 25);
  const count = list.length ? list.filter((l) => done[l.id]).length : Object.keys(done).length;
  document.querySelectorAll<HTMLElement>('[data-course-count]').forEach((el) => {
    el.textContent = `${count} of ${total} lessons done`;
  });
  document.querySelectorAll<HTMLElement>('[data-course-bar]').forEach((el) => {
    el.style.width = `${Math.round((count / Math.max(1, total)) * 100)}%`;
  });

  // Module counters: "2 of 3 done"
  document.querySelectorAll<HTMLElement>('[data-module-lessons]').forEach((el) => {
    const ids = (el.dataset.moduleLessons ?? '').split(',').filter(Boolean);
    const n = ids.filter((id) => done[id]).length;
    el.textContent = n === ids.length && n > 0 ? 'Done' : `${n} of ${ids.length} done`;
    el.toggleAttribute('data-complete', n === ids.length && n > 0);
  });

  // Continue card: the first lesson not yet done.
  const next = list.find((l) => !done[l.id]);
  const card = document.querySelector<HTMLElement>('[data-continue]');
  if (card && list.length) {
    const set = (sel: string, v: string) => {
      const el = card.querySelector<HTMLElement>(sel);
      if (el) el.textContent = v;
    };
    if (next) {
      set('[data-c-step]', `Lesson ${next.number} of ${total} · ${next.module}`);
      set('[data-c-title]', next.title);
      set('[data-c-blurb]', next.blurb);
      set('[data-c-go]', count ? 'Continue' : 'Start the first lesson');
      card.querySelectorAll<HTMLAnchorElement>('a[data-c-link]').forEach((a) => (a.href = next.href));
    } else {
      set('[data-c-step]', 'Course complete');
      set('[data-c-title]', 'You have finished every lesson');
      set('[data-c-blurb]', 'Keep practising and take a full mock exam under time.');
      set('[data-c-go]', 'Take a mock exam');
      const base = document.body.dataset.base ?? '/';
      card.querySelectorAll<HTMLAnchorElement>('a[data-c-link]').forEach((a) => (a.href = `${base}exam/`));
    }
  }

  // "Mark lesson complete" buttons
  document.querySelectorAll<HTMLButtonElement>('[data-complete-lesson]').forEach((b) => {
    const isDone = !!done[b.dataset.completeLesson!];
    b.setAttribute('aria-pressed', String(isDone));
    b.textContent = isDone ? 'Completed ✓' : 'Mark lesson complete';
  });
}

document.addEventListener('click', (e) => {
  const b = (e.target as Element).closest<HTMLButtonElement>('[data-complete-lesson]');
  if (!b) return;
  const id = b.dataset.completeLesson!;
  const cur = { ...(Store.get('lessons') ?? {}) };
  if (cur[id]) delete cur[id];
  else cur[id] = Date.now();
  Store.set('lessons', cur);
  render();
});

render();
subscribe(render);
