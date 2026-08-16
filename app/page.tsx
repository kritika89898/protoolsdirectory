"use client";

import { FormEvent, useMemo, useState } from "react";

type Resource = {
  name: string;
  description: string;
  type: "AI" | "Website" | "Interactive";
  category: "Create" | "Work" | "Learn" | "Build";
  url: string;
  glyph: string;
  keywords: string[];
};

const resources: Resource[] = [
  {
    name: "Napkin AI",
    description: "Turn ideas into clear visual diagrams",
    type: "AI",
    category: "Create",
    url: "https://www.napkin.ai/",
    glyph: "N",
    keywords: ["presentation", "diagram", "visual", "notes", "ideas"],
  },
  {
    name: "TinyWow",
    description: "Fast tools for files, PDFs, and images",
    type: "Website",
    category: "Work",
    url: "https://tinywow.com/",
    glyph: "T",
    keywords: ["pdf", "file", "image", "convert", "edit"],
  },
  {
    name: "Planet",
    description: "Build an interactive virtual world",
    type: "Interactive",
    category: "Create",
    url: "https://oskarstalberg.com/game/planet/",
    glyph: "P",
    keywords: ["planet", "world", "game", "interactive", "creative"],
  },
  {
    name: "Wolfram|Alpha",
    description: "Compute answers and explore structured knowledge",
    type: "Website",
    category: "Learn",
    url: "https://www.wolframalpha.com/",
    glyph: "W",
    keywords: ["research", "math", "calculate", "data", "learn"],
  },
  {
    name: "Photopea",
    description: "Edit images and design files in your browser",
    type: "Website",
    category: "Create",
    url: "https://www.photopea.com/",
    glyph: "Ph",
    keywords: ["image", "photo", "edit", "design", "psd"],
  },
  {
    name: "Gamma",
    description: "Create polished presentations from a prompt",
    type: "AI",
    category: "Work",
    url: "https://gamma.app/",
    glyph: "G",
    keywords: ["presentation", "slides", "deck", "notes", "work"],
  },
  {
    name: "Perplexity",
    description: "Research topics with cited web answers",
    type: "AI",
    category: "Learn",
    url: "https://www.perplexity.ai/",
    glyph: "Pe",
    keywords: ["research", "answer", "source", "topic", "learn"],
  },
  {
    name: "CodePen",
    description: "Prototype and share front-end code",
    type: "Website",
    category: "Build",
    url: "https://codepen.io/",
    glyph: "C",
    keywords: ["code", "website", "prototype", "frontend", "build"],
  },
];

const examples = ["Create a presentation", "Research a topic", "Edit a PDF"];
const categories = [
  { name: "Create", count: "Visual, writing & media", icon: "✦" },
  { name: "Work", count: "Files & productivity", icon: "□" },
  { name: "Learn", count: "Research & education", icon: "◫" },
  { name: "Build", count: "Code & development", icon: "</>" },
] as const;

export default function Home() {
  const [query, setQuery] = useState("");
  const [activeQuery, setActiveQuery] = useState("");
  const [notice, setNotice] = useState<"signin" | "submit" | null>(null);

  const matches = useMemo(() => {
    const term = activeQuery.trim().toLowerCase();
    if (!term) return resources.slice(0, 3);

    return resources
      .filter((resource) =>
        [
          resource.name,
          resource.description,
          resource.type,
          resource.category,
          ...resource.keywords,
        ]
          .join(" ")
          .toLowerCase()
          .includes(term),
      )
      .slice(0, 5);
  }, [activeQuery]);

  function runSearch(value: string) {
    setQuery(value);
    setActiveQuery(value);
    requestAnimationFrame(() => {
      document.getElementById("results")?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    });
  }

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    runSearch(query);
  }

  return (
    <main>
      <header className="site-header">
        <a className="brand" href="#top" aria-label="ProToolsDirectory home">
          <span className="brand-mark" aria-hidden="true"><i /></span>
          <span>ProToolsDirectory</span>
        </a>

        <nav aria-label="Main navigation">
          <a href="#discover">Discover</a>
          <a href="#categories">Categories</a>
          <a href="#guides">Guides</a>
          <a href="#prompts">Prompts</a>
        </nav>

        <div className="header-actions">
          <button className="text-button" onClick={() => setNotice("signin")}>Sign in</button>
          <button className="outline-button" onClick={() => setNotice("submit")}>Submit a tool</button>
        </div>
      </header>

      <section className="hero" id="top">
        <div className="hero-glow" aria-hidden="true" />
        <p className="eyebrow">AI tools + useful websites</p>
        <h1>Find the right tool for any task</h1>
        <p className="hero-copy">
          Describe what you need to do. Get a focused shortlist of verified
          tools, practical guides, and ready-to-use prompts.
        </p>

        <form className="search-shell" onSubmit={submitSearch} role="search">
          <span className="command-icon" aria-hidden="true">&gt;_</span>
          <label className="sr-only" htmlFor="task-search">Describe your task</label>
          <input
            id="task-search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="What do you want to accomplish?"
            autoComplete="off"
          />
          <button type="submit">Find tools</button>
        </form>

        <div className="examples" aria-label="Example searches">
          {examples.map((example) => (
            <button key={example} onClick={() => runSearch(example)}>
              {example} <span aria-hidden="true">→</span>
            </button>
          ))}
        </div>
      </section>

      <section className="results-panel" id="results" aria-live="polite">
        <div className="results-title">Recommended for your task</div>
        <div className="task-summary">
          <span className="summary-icon" aria-hidden="true">▤</span>
          <p>{activeQuery || "Build a presentation from notes"}</p>
        </div>
        <div className="resource-list">
          {matches.length > 0 ? (
            matches.map((resource) => (
              <a
                className="resource-row"
                href={resource.url}
                target="_blank"
                rel="noreferrer"
                key={resource.name}
              >
                <span className="resource-icon" aria-hidden="true">{resource.glyph}</span>
                <span className="resource-copy">
                  <strong>{resource.name}</strong>
                  <small>{resource.description}</small>
                </span>
                <span className={`type-badge ${resource.type.toLowerCase()}`}>{resource.type}</span>
                <span className="verified" aria-label="Verified resource">✓</span>
                <span className="row-arrow" aria-hidden="true">→</span>
              </a>
            ))
          ) : (
            <div className="empty-state">
              <strong>No close match yet.</strong>
              <span>Try a broader task such as “edit an image” or “research”.</span>
            </div>
          )}
        </div>
      </section>

      <section className="directory-section" id="discover">
        <div className="section-heading">
          <h2>Explore the directory</h2>
          <div>
            <a href="#guides">Browse guides <span aria-hidden="true">→</span></a>
            <a href="#prompts">Explore prompts <span aria-hidden="true">→</span></a>
          </div>
        </div>

        <div className="category-grid" id="categories">
          {categories.map((category) => (
            <button key={category.name} onClick={() => runSearch(category.name)}>
              <span className="category-icon" aria-hidden="true">{category.icon}</span>
              <span>
                <strong>{category.name}</strong>
                <small>{category.count}</small>
              </span>
              <span className="row-arrow" aria-hidden="true">→</span>
            </button>
          ))}
        </div>
      </section>

      <section className="knowledge-grid" aria-label="Learning resources">
        <article id="guides">
          <p className="eyebrow">Practical guides</p>
          <h2>Use every tool with confidence.</h2>
          <p>Short walkthroughs focused on the task, the setup, and the result.</p>
          <button onClick={() => runSearch("Learn")}>Explore learning tools →</button>
        </article>
        <article id="prompts">
          <p className="eyebrow">Prompt library</p>
          <h2>Start with a stronger instruction.</h2>
          <p>Professional prompt patterns you can copy, adapt, and improve.</p>
          <button onClick={() => runSearch("AI")}>Explore AI tools →</button>
        </article>
      </section>

      <footer>
        <a className="brand" href="#top">
          <span className="brand-mark small" aria-hidden="true"><i /></span>
          <span>ProToolsDirectory</span>
        </a>
        <p>Useful tools, chosen for real work.</p>
        <span>© 2026 ProToolsDirectory</span>
      </footer>

      {notice && (
        <div className="modal-backdrop" role="presentation" onMouseDown={() => setNotice(null)}>
          <section
            className="notice-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="notice-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <button className="modal-close" aria-label="Close" onClick={() => setNotice(null)}>×</button>
            <p className="eyebrow">Launching soon</p>
            <h2 id="notice-title">
              {notice === "submit" ? "Verified submissions are next." : "Owner access is on the way."}
            </h2>
            <p>
              {notice === "submit"
                ? "We’re preparing a review flow for tool owners and authorized contributors."
                : "Sign-in will open when owner profiles and submission reviews are ready."}
            </p>
            <button className="modal-action" onClick={() => setNotice(null)}>Got it</button>
          </section>
        </div>
      )}
    </main>
  );
}
