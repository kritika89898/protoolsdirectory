"use client";

import { useMemo, useState } from "react";
import resourceData from "@/data/resources.json";
import { guideDuration, guideTitle } from "@/data/guides";

const featuredCategories = ["All", "Productivity and Utilities", "Design and Creative", "Education and Study", "Developer Resources", "Games and Interactive"];

export default function GuidesPage() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const matches = useMemo(() => {
    const term = query.trim().toLowerCase();
    return resourceData.filter((resource) => (category === "All" || resource.categories.includes(category)) && (!term || [resource.name, resource.primaryTask, resource.summary, ...resource.tasks, ...resource.features].join(" ").toLowerCase().includes(term)));
  }, [query, category]);

  return <main className="guides-page">
    <header className="site-header"><a className="brand" href="/"><span className="brand-mark" aria-hidden="true"><i /></span><span>ProToolsDirectory</span></a><nav aria-label="Main navigation"><a href="/">Discover</a><a href="/#categories">Categories</a><a className="active" href="/guides">Guides</a><a href="/prompts">Prompts</a></nav><div className="header-actions"><a className="outline-button" href="/submit">Submit a tool</a></div></header>
    <section className="guides-hero"><p className="eyebrow">100 practical quick-start guides</p><h1>From useful link<br />to useful result.</h1><p>Learn a focused workflow for every resource in the directory. Each guide uses verified catalog facts and clearly marks what still needs confirmation.</p><label className="prompt-search"><span aria-hidden="true">⌕</span><span className="sr-only">Search guides</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="What would you like to learn?" /></label></section>
    <section className="guides-library"><div className="filter-bar">{featuredCategories.map((item) => <button className={category === item ? "active" : ""} onClick={() => setCategory(item)} key={item}>{item}</button>)}</div><div className="library-heading"><h2>{category === "All" ? "All guides" : category}</h2><span>{matches.length} guides</span></div>{matches.length ? <div className="guide-grid">{matches.map((resource, index) => <a className="guide-card" href={`/guides/${resource.slug}`} key={resource.id}><div className="guide-number">{String(index + 1).padStart(2, "0")}</div><div className="guide-card-meta"><span>{resource.categories[0] || "Useful website"}</span><small>{guideDuration(resource)}</small></div><h3>{guideTitle(resource)}</h3><p>{resource.summary}</p><div><span>{resource.features.length || resource.tasks.length} useful checkpoints</span><b>Read guide →</b></div></a>)}</div> : <div className="queue-empty"><strong>No guide matches that search.</strong><span>Try a broader task or another category.</span></div>}</section>
    <section className="guide-principles"><p className="eyebrow">How these guides are written</p><div><h2>Useful without guessing.</h2><p>We use confirmed tasks, features, access requirements, and official links. Unknown pricing, login, or installation details remain clearly marked for confirmation.</p></div></section>
    <footer><a className="brand" href="/"><span className="brand-mark small" aria-hidden="true"><i /></span><span>ProToolsDirectory</span></a><p>Useful tools, chosen for real work.</p><span>© 2026 ProToolsDirectory</span></footer>
  </main>;
}
