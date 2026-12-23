// Lutrik App Centre "Recent courses" (openspec/specs/app-centre): what the desktop renderer reports after a session.
// The title uses the pack's language names in the person's UI language, the same way Home shows the course.
import type { Course, PackMeta, Person } from './types';

export interface RecentCourseReport {
  personId: string;
  courseId: string;
  title: string;
  detail?: string;
}

export function recentCourseReport(person: Person, course: Course, metas: PackMeta[]): RecentCourseReport | null {
  const m = metas.find((x) => x.id === course.pack);
  if (!m) return null;
  const ui = person.ui;
  const title = `${m.sourceName[ui] ?? m.source} → ${m.targetName[ui] ?? m.target} · ${course.level}`;
  return { personId: person.id, courseId: course.id, title, ...(person.name.trim() ? { detail: person.name.trim() } : {}) };
}

/** Which person and course to switch to for an "open course" request; null = ignore it (unknown ids). */
export function courseToOpen(
  req: { personId: string; courseId: string },
  persons: Person[],
  coursesOf: (personId: string) => Course[],
): { personId: string; courseId: string } | null {
  if (!persons.some((p) => p.id === req.personId)) return null;
  return coursesOf(req.personId).some((c) => c.id === req.courseId) ? { personId: req.personId, courseId: req.courseId } : null;
}
