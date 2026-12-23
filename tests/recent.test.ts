// SDK migration (spec app-centre): what the desktop renderer reports and opens for "Recent courses".
import { describe, expect, it } from 'vitest';
import { courseToOpen, recentCourseReport } from '../src/core/recent';
import { PACK_METAS } from '../src/packs';
import type { Course, Person } from '../src/core/types';

const kaja: Person = { id: 'p1', name: 'Kaja', color: '#000', ui: 'cs' };
const csSl: Course = { id: 'c1', person: 'p1', pack: 'cs-sl', level: 'A1', newPerDay: 10, minutes: 15, weeklyGoal: 5, created: 0 };

describe('recent courses in the renderer', () => {
  it('titles the course in the person’s UI language, like Home', () => {
    const r = recentCourseReport(kaja, csSl, PACK_METAS)!;
    const m = PACK_METAS.find((x) => x.id === 'cs-sl')!;
    expect(r).toEqual({ personId: 'p1', courseId: 'c1', title: `${m.sourceName.cs} → ${m.targetName.cs} · A1`, detail: 'Kaja' });
    expect(recentCourseReport(kaja, { ...csSl, pack: 'xx-yy' }, PACK_METAS)).toBeNull();
  });
  it('opens only known persons and courses', () => {
    const coursesOf = (id: string) => (id === 'p1' ? [csSl] : []);
    expect(courseToOpen({ personId: 'p1', courseId: 'c1' }, [kaja], coursesOf)).toEqual({ personId: 'p1', courseId: 'c1' });
    expect(courseToOpen({ personId: 'p1', courseId: 'gone' }, [kaja], coursesOf)).toBeNull();
    expect(courseToOpen({ personId: 'p9', courseId: 'c1' }, [kaja], coursesOf)).toBeNull();
  });
});
