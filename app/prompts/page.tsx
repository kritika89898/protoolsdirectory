"use client";

import { useMemo, useState } from "react";
import { promptCategories, prompts } from "@/data/prompts";

export default function PromptsPage() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [copied, setCopied] = useState<number | null>(null);

  const matches = useMemo(() => {
    const term = query.trim().toLowerCase();
    return prompts.filter((prompt) => {
      const categoryMatch = category === "All" || prompt.category === category;
      const queryMatch = !term || [prompt.title, prompt.description, prompt.prompt, prompt.category, ...prompt.tools].join(" ").toLowerCase().includes(term);
      return categoryMatch && queryMatch;
    });
  }, [query, category]);

  async function copyPrompt(id: number, prompt: string) {
    await navigator.clipboard.writeText(prompt);
    setCopied(id);
    window.setTimeout(() => setCopied((current) => current === id ? null : current), 1600);
  }

  return (
    <main className="prompts-page">
      <header className="site-header">
        <a className="brand" href="/" aria-label="ProToolsDirectory home"><span className="brand-mark" aria-hidden="true"><i /></span><span>ProToolsDirectory</span></a>
        <nav aria-label="Main navigation"><a href="/">Discover</a><a href="/#categories">Categories</a><a href="/#guides">Guides</a><a className="active" href="/prompts">Prompts</a></nav>
        <div className="header-actions"><a className="outline-button" href="/">Find a tool</a></div>
      </header>

      <section className="prompt-hero">
        <p className="eyebrow">50 original prompt templates</p>
        <h1>Better instructions.<br />Better first results.</h1>
        <p>Copy a structured starting point, replace the bracketed details, and refine it for your real task.</p>
        <label className="prompt-search"><span aria-hidden="true">⌕</span><span className="sr-only">Search prompts</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search writing, coding, research, planning…" /></label>
      </section>

      <section className="prompt-library">
        <div className="filter-bar" aria-label="Prompt categories">
          {["All", ...promptCategories].map((item) => <button className={category === item ? "active" : ""} key={item} onClick={() => setCategory(item)}>{item}</button>)}
        </div>
        <div className="library-heading"><h2>{category === "All" ? "All prompts" : category}</h2><span>{matches.length} templates</span></div>
        {matches.length > 0 ? <div className="prompt-grid">{matches.map((item) => <article className="prompt-card" key={item.id}>
          <div className="prompt-meta"><span>{item.category}</span><small>{item.tools.slice(0, 3).join(" · ")}</small></div>
          <h3>{item.title}</h3><p>{item.description}</p>
          <pre>{item.prompt}</pre>
          <button onClick={() => copyPrompt(item.id, item.prompt)}>{copied === item.id ? "Copied ✓" : "Copy prompt"}</button>
        </article>)}</div> : <div className="empty-state prompt-empty"><strong>No prompt matches that search.</strong><span>Try a broader term or choose another category.</span></div>}
      </section>

      <section className="prompt-method">
        <p className="eyebrow">A reliable prompt pattern</p><h2>Context → task → constraints → output</h2>
        <p>These templates are original starting points built around clear instructions, relevant context, explicit limits, and a requested response format.</p>
      </section>
      <footer><a className="brand" href="/"><span className="brand-mark small" aria-hidden="true"><i /></span><span>ProToolsDirectory</span></a><p>Useful tools, chosen for real work.</p><span>© 2026 ProToolsDirectory</span></footer>
    </main>
  );
}
