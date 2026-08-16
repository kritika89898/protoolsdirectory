import type { Metadata } from "next";
import { notFound } from "next/navigation";
import resourceData from "@/data/resources.json";
import { buildGuide, guideChecklist, guideDuration, guideTitle, type GuideResource } from "@/data/guides";
import { getCatalogResourceBySlug } from "@/db/catalog";

type PageProps = { params: Promise<{ slug: string }> };

async function findResource(slug: string): Promise<GuideResource | undefined> {
  const staticResource = resourceData.find((resource) => resource.slug === slug);
  if (staticResource) return staticResource;
  try { return await getCatalogResourceBySlug(slug); } catch { return undefined; }
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const resource = await findResource((await params).slug);
  if (!resource) return { title: "Guide not found — ProToolsDirectory" };
  const title = `${guideTitle(resource)} — ProToolsDirectory`;
  const description = `A practical ${guideDuration(resource)} guide to ${resource.primaryTask.toLowerCase()} with ${resource.name}.`;
  return { title, description, openGraph: { title, description, type: "article", images: [] }, twitter: { card: "summary", title, description, images: [] } };
}

export default async function GuidePage({ params }: PageProps) {
  const resource = await findResource((await params).slug);
  if (!resource) notFound();
  const steps = buildGuide(resource);
  const checklist = guideChecklist(resource);
  return <main className="guide-detail-page">
    <header className="site-header"><a className="brand" href="/"><span className="brand-mark" aria-hidden="true"><i /></span><span>ProToolsDirectory</span></a><nav aria-label="Main navigation"><a href="/">Discover</a><a href="/#categories">Categories</a><a className="active" href="/guides">Guides</a><a href="/prompts">Prompts</a></nav><div className="header-actions"><a className="outline-button" href={`/tools/${resource.slug}`}>Tool profile</a></div></header>
    <article className="guide-article"><header className="guide-article-head"><a className="back-link" href="/guides">← All guides</a><p className="eyebrow">{resource.categories[0] || "Practical guide"} · {guideDuration(resource)}</p><h1>{guideTitle(resource)}</h1><p>{resource.summary}</p><div><a className="primary-link" href={resource.url} target="_blank" rel="noreferrer">Open {resource.name} ↗</a><a className="quiet-link" href={`/tools/${resource.slug}`}>View verified profile →</a></div></header>
      <section className="guide-overview"><div><span>{steps.length}</span><p>Focused steps</p></div><div><span>{resource.features.length}</span><p>Confirmed features</p></div><div><span>{resource.loginRequired === null ? "?" : resource.loginRequired ? "Yes" : "No"}</span><p>Login required</p></div><div><span>{resource.pricing === "unknown" ? "?" : resource.pricing}</span><p>Pricing</p></div></section>
      <section className="guide-steps"><p className="eyebrow">Step-by-step workflow</p>{steps.map((step, index) => <section key={step.title}><span>{String(index + 1).padStart(2, "0")}</span><div><h2>{step.title}</h2><p>{step.detail}</p></div></section>)}</section>
      <section className="guide-checklist"><div><p className="eyebrow">Before you finish</p><h2>Quality checklist</h2></div><ul>{checklist.map((item) => <li key={item}><span>✓</span>{item}</li>)}</ul></section>
      <section className="guide-next"><p className="eyebrow">Try it now</p><h2>Start small, verify the result, then scale up.</h2><div><a className="primary-link" href={resource.url} target="_blank" rel="noreferrer">Open official website ↗</a><a className="quiet-link" href="/guides">Explore another guide →</a></div></section>
    </article>
    <footer><a className="brand" href="/"><span className="brand-mark small" aria-hidden="true"><i /></span><span>ProToolsDirectory</span></a><p>Useful tools, chosen for real work.</p><span>© 2026 ProToolsDirectory</span></footer>
  </main>;
}
