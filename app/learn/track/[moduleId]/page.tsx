import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ALL_MODULE, COURSE, MODULES, getModule, moduleUnits } from "@/lib/curriculum";
import CourseRoadmap, { type RoadmapUnit } from "@/components/course-roadmap";
import CourseArt, { hasCourseArt } from "@/components/course-art";
import UnitArt, { hasUnitArt } from "@/components/unit-art";

// One page per course. A static segment ("track") sits above the lesson
// player's [lessonId], so /learn/track/sql and /learn/u1-l1 don't collide.
export function generateStaticParams() {
  return MODULES.map((m) => ({ moduleId: m.id }));
}

export async function generateMetadata({ params: paramsIn }: { params: Promise<{ moduleId: string }> }): Promise<Metadata> {
  const params = await paramsIn;
  const mod = MODULES.find((m) => m.id === params.moduleId);
  return {
    title: mod ? `${mod.name} — DataDraft` : "Course — DataDraft",
    description: mod?.blurb,
  };
}

export default async function TrackPage({ params: paramsIn }: { params: Promise<{ moduleId: string }> }) {
  const params = await paramsIn;
  if (!MODULES.some((m) => m.id === params.moduleId)) notFound();
  const mod = getModule(params.moduleId);
  // Each lesson cut to what the path draws, so the page doesn't ship the
  // exercises of every lesson in the course.
  const units: RoadmapUnit[] = moduleUnits(mod.id).map((u) => ({
    ...u,
    lessons: u.lessons.map((l) => ({ id: l.id, title: l.title })),
  }));
  const isAll = mod.id === ALL_MODULE;
  // Drawn here and passed down, so the roadmap ships no art kit.
  const unitArt = Object.fromEntries(
    units.filter((u) => hasUnitArt(u.id)).map((u) => [u.id, <UnitArt key={u.id} id={u.id} className="h-full w-full" />]),
  );
  const courseArt = hasCourseArt(mod.id) ? <CourseArt id={mod.id} className="h-full w-full" /> : null;
  return (
    <CourseRoadmap
      moduleId={mod.id}
      units={units}
      title={isAll ? COURSE.title : mod.name}
      blurb={isAll ? COURSE.tagline : mod.blurb}
      unitArt={unitArt}
      courseArt={courseArt}
    />
  );
}
