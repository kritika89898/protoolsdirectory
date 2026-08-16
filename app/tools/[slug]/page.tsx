import type { Metadata } from "next";
import { notFound } from "next/navigation";
import resourceData from "@/data/resources.json";
import { getCatalogResourceBySlug } from "@/db/catalog";

type PageProps = { params: Promise<{ slug: string }> };

async function findResource(slug: string) {
  const staticResource = resourceData.find((resource) => resource.slug === slug);
  if (staticResource) return staticResource;
  try { return await getCatalogResourceBySlug(slug); } catch { return undefined; }
}

function requirement(value: boolean | null, yes: string, no: string) {
  if (value === null) return "Not confirmed";
  return value ? yes : no;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const resource = await findResource(slug);
  if (!resource) return { title: "Tool not found — ProToolsDirectory" };
  const title = `${resource.name} — ${resource.primaryTask}`;
  const description = resource.summary;
  return {
    title,
    description,
    openGraph: { title, description, type: "website", images: [] },
    twitter: { card: "summary", title, description, images: [] },
  };
}

export default async function ToolPage({ params }: PageProps) {
  const { slug } = await params;
  const resource = await findResource(slug);
  if (!resource) notFound();

  const type = resource.isAi ? "AI tool" : resource.type === "interactive" ? "Interactive website" : resource.type === "developer_resource" ? "Developer resource" : resource.type === "reference_site" ? "Reference website" : "Web utility";
  return <main className="detail-page">
    <header className="site-header">
      <a className="brand" href="/"><span className="brand-mark" aria-hidden="true"><i /></span><span>ProToolsDirectory</span></a>
      <nav aria-label="Main navigation"><a href="/">Discover</a><a href="/#categories">Categories</a><a href="/#guides">Guides</a><a href="/prompts">Prompts</a></nav>
      <div className="header-actions"><a className="outline-button" href="/submit">Submit a tool</a></div>
    </header>

    <section className="detail-hero">
      <a className="back-link" href="/">← Back to directory</a>
      <div className="detail-title-row"><span className="detail-monogram" aria-hidden="true">{resource.name.slice(0, 2)}</span><div><p className="eyebrow">{type}</p><h1>{resource.name}</h1></div></div>
      <p className="detail-task">{resource.primaryTask}</p>
      <p className="detail-summary">{resource.summary}</p>
      <div className="detail-actions"><a className="primary-link" href={resource.url} target="_blank" rel="noreferrer">Open official website ↗</a><span className={resource.verificationStatus === "verified" ? "status-pill verified-pill" : "status-pill review-pill"}>{resource.verificationStatus === "verified" ? "✓ Verified" : "~ Partially verified"}</span></div>
    </section>

    <section className="detail-content">
      <div className="detail-main">
        <article><p className="eyebrow">What it can do</p><h2>Key features</h2>{resource.features.length ? <ul>{resource.features.map((feature) => <li key={feature}>{feature}</li>)}</ul> : <p className="muted-copy">Detailed features are still being reviewed.</p>}</article>
        <article><p className="eyebrow">Good for</p><h2>Tasks to try</h2><div className="task-chip-list">{resource.tasks.slice(0, 8).map((task) => <span key={task}>{task}</span>)}</div></article>
      </div>
      <aside className="fact-panel"><h2>At a glance</h2><dl><div><dt>Website</dt><dd>{resource.domain}</dd></div><div><dt>Pricing</dt><dd>{resource.pricing === "unknown" ? "Not confirmed" : resource.pricing}</dd></div><div><dt>Login</dt><dd>{requirement(resource.loginRequired, "Required", "Not required")}</dd></div><div><dt>Installation</dt><dd>{requirement(resource.installationRequired, "Required", "Not required")}</dd></div><div><dt>Categories</dt><dd>{resource.categories.join(", ")}</dd></div></dl><p>Requirements are shown only when stated by the source or independently confirmed.</p></aside>
    </section>

    <section className="detail-cta"><p className="eyebrow">Know another useful website?</p><h2>Help us grow the verified directory.</h2><p>Owners and community members can suggest a resource. Every submission is reviewed before publication.</p><a className="primary-link" href="/submit">Submit a tool →</a></section>
    <footer><a className="brand" href="/"><span className="brand-mark small" aria-hidden="true"><i /></span><span>ProToolsDirectory</span></a><p>Useful tools, chosen for real work.</p><span>© 2026 ProToolsDirectory</span></footer>
  </main>;
}
