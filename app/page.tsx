"use client";

import { FormEvent, useMemo, useState } from "react";
import resourceData from "@/data/resources.json";

type Resource = (typeof resourceData)[number];

const examples = ["Create an image", "Plan a trip", "Learn a subject"];
const categoryIcons = ["✦", "□", "◫", "⌁", "◎", "▷", "◇", "</>"];

function labelType(resource: Resource) {
  if (resource.isAi) return "AI";
  if (resource.type === "interactive") return "Interactive";
  if (resource.type === "developer_resource") return "Developer";
  if (resource.type === "reference_site") return "Reference";
  return "Website";
}

function scoreResource(resource: Resource, term: string) {
  const tokens = term.split(/\s+/).filter(Boolean);
  const name = resource.name.toLowerCase();
  const task = resource.primaryTask.toLowerCase();
  const haystack = [resource.name, resource.primaryTask, resource.summary, ...resource.categories, ...resource.tasks, ...resource.features].join(" ").toLowerCase();
  return tokens.reduce((score, token) => {
    if (name.includes(token)) return score + 8;
    if (task.includes(token)) return score + 5;
    if (haystack.includes(token)) return score + 2;
    return score;
  }, 0);
}

export default function Home() {
  const [query, setQuery] = useState("");
  const [activeQuery, setActiveQuery] = useState("");
  const [notice, setNotice] = useState<"signin" | "submit" | null>(null);

  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    resourceData.forEach((resource) => resource.categories.forEach((category) => counts.set(category, (counts.get(category) || 0) + 1)));
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([name, count], index) => ({ name, count, icon: categoryIcons[index] }));
  }, []);

  const matches = useMemo(() => {
    const term = activeQuery.trim().toLowerCase();
    if (!term) return resourceData.slice(0, 6);
    return resourceData
      .map((resource) => ({ resource, score: scoreResource(resource, term) }))
      .filter(({ score }) => score > 0)
      .sort((a, b) => b.score - a.score || a.resource.name.localeCompare(b.resource.name))
      .slice(0, 10)
      .map(({ resource }) => resource);
  }, [activeQuery]);

  function runSearch(value: string) {
    setQuery(value);
    setActiveQuery(value);
    requestAnimationFrame(() => document.getElementById("results")?.scrollIntoView({ behavior: "smooth", block: "center" }));
  }

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    runSearch(query);
  }

  return (
    <main>
      <header className="site-header">
        <a className="brand" href="#top" aria-label="ProToolsDirectory home"><span className="brand-mark" aria-hidden="true"><i /></span><span>ProToolsDirectory</span></a>
        <nav aria-label="Main navigation"><a href="#discover">Discover</a><a href="#categories">Categories</a><a href="#guides">Guides</a><a href="/prompts">Prompts</a></nav>
        <div className="header-actions"><button className="text-button" onClick={() => setNotice("signin")}>Sign in</button><button className="outline-button" onClick={() => setNotice("submit")}>Submit a tool</button></div>
      </header>

      <section className="hero" id="top">
        <div className="hero-glow" aria-hidden="true" />
        <p className="eyebrow">100 verified tools and useful websites</p>
        <h1>Find the right tool for any task</h1>
        <p className="hero-copy">Describe what you need to do. Search practical websites, interactive experiences, developer resources, and selected AI tools.</p>
        <form className="search-shell" onSubmit={submitSearch} role="search">
          <span className="command-icon" aria-hidden="true">&gt;_</span><label className="sr-only" htmlFor="task-search">Describe your task</label>
          <input id="task-search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="What do you want to accomplish?" autoComplete="off" />
          <button type="submit">Find tools</button>
        </form>
        <div className="examples" aria-label="Example searches">{examples.map((example) => <button key={example} onClick={() => runSearch(example)}>{example} <span aria-hidden="true">→</span></button>)}</div>
      </section>

      <section className="results-panel" id="results" aria-live="polite">
        <div className="results-title"><span>Recommended for your task</span><small>{activeQuery ? `${matches.length} best matches` : "Featured from 100 resources"}</small></div>
        <div className="task-summary"><span className="summary-icon" aria-hidden="true">▤</span><div><p>{activeQuery || "Explore useful tools for real work"}</p><small>Results include tasks, features, and verified categories.</small></div></div>
        <div className="resource-list">
          {matches.length > 0 ? matches.map((resource) => {
            const type = labelType(resource);
            return <a className="resource-row" href={resource.url} target="_blank" rel="noreferrer" key={resource.id}>
              <span className="resource-icon" aria-hidden="true">{resource.name.slice(0, 2)}</span>
              <span className="resource-copy"><strong>{resource.name}</strong><small>{resource.primaryTask}</small></span>
              <span className={`type-badge ${type.toLowerCase()}`}>{type}</span>
              <span className={resource.verificationStatus === "verified" ? "verified" : "review"} aria-label={resource.verificationStatus}>{resource.verificationStatus === "verified" ? "✓" : "~"}</span>
              <span className="row-arrow" aria-hidden="true">→</span>
            </a>;
          }) : <div className="empty-state"><strong>No close match yet.</strong><span>Try a broader task such as “image”, “travel”, or “study”.</span></div>}
        </div>
      </section>

      <section className="directory-section" id="discover">
        <div className="section-heading"><div><p className="eyebrow">Browse real categories</p><h2>Explore the directory</h2></div><div><a href="#guides">Browse guides <span aria-hidden="true">→</span></a><a href="/prompts">Explore 50 prompts <span aria-hidden="true">→</span></a></div></div>
        <div className="category-grid" id="categories">{categories.map((category) => <button key={category.name} onClick={() => runSearch(category.name)}><span className="category-icon" aria-hidden="true">{category.icon}</span><span><strong>{category.name}</strong><small>{category.count} resources</small></span><span className="row-arrow" aria-hidden="true">→</span></button>)}</div>
      </section>

      <section className="knowledge-grid" aria-label="Learning resources">
        <article id="guides"><p className="eyebrow">Practical guides</p><h2>Use every tool with confidence.</h2><p>Short walkthroughs focused on the task, the setup, and the result are the next content layer.</p><button onClick={() => runSearch("Education and Study")}>Explore learning tools →</button></article>
        <article id="prompts"><p className="eyebrow">50 original templates</p><h2>Start with a stronger instruction.</h2><p>Professional prompts for writing, research, coding, planning, presentations, and more.</p><a className="text-link" href="/prompts">Open the prompt library →</a></article>
      </section>

      <footer><a className="brand" href="#top"><span className="brand-mark small" aria-hidden="true"><i /></span><span>ProToolsDirectory</span></a><p>Useful tools, chosen for real work.</p><span>© 2026 ProToolsDirectory</span></footer>

      {notice && <div className="modal-backdrop" role="presentation" onMouseDown={() => setNotice(null)}><section className="notice-modal" role="dialog" aria-modal="true" aria-labelledby="notice-title" onMouseDown={(event) => event.stopPropagation()}><button className="modal-close" aria-label="Close" onClick={() => setNotice(null)}>×</button><p className="eyebrow">Launching soon</p><h2 id="notice-title">{notice === "submit" ? "Verified submissions are next." : "Owner access is on the way."}</h2><p>{notice === "submit" ? "We’re preparing a review flow for tool owners and authorized contributors." : "Sign-in will open when owner profiles and submission reviews are ready."}</p><button className="modal-action" onClick={() => setNotice(null)}>Got it</button></section></div>}
    </main>
  );
}
