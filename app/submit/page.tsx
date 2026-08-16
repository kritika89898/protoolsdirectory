"use client";

import { FormEvent, useState } from "react";

type FormState = "idle" | "sending" | "success" | "error";

export default function SubmitPage() {
  const [state, setState] = useState<FormState>("idle");
  const [message, setMessage] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setState("sending");
    setMessage("");
    const form = event.currentTarget;
    const payload = Object.fromEntries(new FormData(form).entries());
    try {
      const response = await fetch("/api/submissions", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload) });
      const data = await response.json() as { error?: string };
      if (!response.ok) throw new Error(data.error || "Submission failed");
      form.reset();
      setState("success");
      setMessage("Thank you. Your website is now waiting for review.");
    } catch (error) {
      setState("error");
      setMessage(error instanceof Error ? error.message : "We could not save the submission.");
    }
  }

  return <main className="submit-page">
    <header className="site-header">
      <a className="brand" href="/"><span className="brand-mark" aria-hidden="true"><i /></span><span>ProToolsDirectory</span></a>
      <nav aria-label="Main navigation"><a href="/">Discover</a><a href="/#categories">Categories</a><a href="/#guides">Guides</a><a href="/prompts">Prompts</a></nav>
      <div className="header-actions"><a className="outline-button" href="/">Find a tool</a></div>
    </header>
    <section className="submit-layout">
      <div className="submit-intro"><p className="eyebrow">Community submissions</p><h1>Suggest a useful tool or website.</h1><p>Tell us what it does and your relationship to it. We verify every website before adding it to the public directory.</p><div className="review-steps"><div><span>01</span><strong>Submit</strong><small>Share the official URL and primary task.</small></div><div><span>02</span><strong>Review</strong><small>We check identity, safety, and usefulness.</small></div><div><span>03</span><strong>Publish</strong><small>Approved resources join the directory.</small></div></div></div>
      <form className="submission-form" onSubmit={submit}>
        <div className="form-heading"><h2>Resource details</h2><span>All fields marked * are required</span></div>
        <label><span>Website or tool name *</span><input name="name" required maxLength={100} placeholder="Example: Planet" /></label>
        <label><span>Official website URL *</span><input name="officialUrl" required type="url" maxLength={500} placeholder="https://example.com" /></label>
        <label><span>What task does it help with? *</span><input name="primaryTask" required maxLength={240} placeholder="Describe the main outcome in one sentence" /></label>
        <div className="form-row"><label><span>Your name *</span><input name="submitterName" required maxLength={100} /></label><label><span>Your email *</span><input name="submitterEmail" required type="email" maxLength={180} /></label></div>
        <label><span>Your relationship to this website *</span><select name="relationship" required defaultValue=""><option value="" disabled>Select one</option><option value="owner">Owner or team member</option><option value="authorized">Authorized representative</option><option value="community">Community recommendation</option></select></label>
        <label><span>Useful details</span><textarea name="notes" maxLength={2000} rows={5} placeholder="Features, login requirements, pricing information, or anything our reviewer should know." /></label>
        <label className="honeypot" aria-hidden="true"><span>Website</span><input name="website" tabIndex={-1} autoComplete="off" /></label>
        <p className="form-note">Submitting does not guarantee publication. Your email is used only for verification and review communication.</p>
        <button className="submit-button" disabled={state === "sending"}>{state === "sending" ? "Submitting…" : "Submit for review"}</button>
        {message && <p className={`form-message ${state}`} role="status">{message}</p>}
      </form>
    </section>
    <footer><a className="brand" href="/"><span className="brand-mark small" aria-hidden="true"><i /></span><span>ProToolsDirectory</span></a><p>Useful tools, chosen for real work.</p><span>© 2026 ProToolsDirectory</span></footer>
  </main>;
}
