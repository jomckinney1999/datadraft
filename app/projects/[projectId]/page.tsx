import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ProjectGuide from "@/components/project-guide";
import { getProject, liveProjects } from "@/lib/projects";

export function generateStaticParams() {
  return liveProjects().map((p) => ({ projectId: p.id }));
}

export async function generateMetadata({ params: paramsIn }: { params: Promise<{ projectId: string }> }): Promise<Metadata> {
  const params = await paramsIn;
  const p = getProject(params.projectId);
  return {
    title: p ? `${p.title} — DataDraft` : "Project — DataDraft",
    description: p?.blurb,
  };
}

export default async function ProjectPage({ params: paramsIn }: { params: Promise<{ projectId: string }> }) {
  const params = await paramsIn;
  const project = getProject(params.projectId);
  if (!project) notFound();
  return <ProjectGuide project={project} />;
}
