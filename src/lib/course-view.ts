// Build-time view of the course for pages: lesson titles, links, reading time.
import { getCollection } from 'astro:content';
import { COURSE, LESSONS } from '../data/course';
import { OBJECTIVE_BY_ID } from './blueprint';

export type LessonView = {
  id: string;
  title: string;
  number: number;
  module: string;
  moduleId: string;
  moduleNumber: number;
  blurb: string;
  href: string;
  minutes: number;
};

/** Reading time from the lesson body, ignoring code blocks (skimmed, not read). */
function minutesOf(body = ''): number {
  const prose = body.replace(/```[\s\S]*?```/g, ' ').replace(/^---[\s\S]*?---/, ' ');
  const words = prose.split(/\s+/).filter(Boolean).length;
  return Math.max(5, Math.round(words / 220));
}

export async function courseView(base: string): Promise<LessonView[]> {
  const entries = await getCollection('objectives');
  const body = new Map(entries.map((e) => [e.data.id, e.body]));
  return LESSONS.map((l) => ({
    id: l.id,
    title: OBJECTIVE_BY_ID.get(l.id)?.name ?? l.id,
    number: l.number,
    module: l.module.title,
    moduleId: l.module.id,
    moduleNumber: l.moduleNumber,
    blurb: l.blurb,
    href: `${base}objective/${l.id}/`,
    minutes: minutesOf(body.get(l.id)),
  }));
}

export { COURSE };
