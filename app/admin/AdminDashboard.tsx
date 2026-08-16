"use client";

import { useCallback, useEffect, useState } from "react";

type Submission = { id: number; name: string; official_url: string; submitter_name: string; submitter_email: string; relationship: string; primary_task: string; notes: string; status: string; created_at: string; reviewed_at: string | null; reviewed_by_email: string | null };
type Props = { user: { name: string; email: string }; categories: string[]; signOutPath: string };
type Filter = "pending" | "approved" | "rejected" | "all";

export default function AdminDashboard({ user, categories, signOutPath }: Props) {
  const [filter, setFilter] = useState<Filter>("pending");
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    setLoading(true); setMessage("");
    try {
      const response = await fetch(`/api/admin/submissions?status=${filter}`, { cache: "no-store" });
      const data = await response.json() as { submissions?: Submission[]; error?: string };
      if (!response.ok) throw new Error(data.error || "Could not load submissions.");
      setSubmissions(data.submissions || []);
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not load submissions."); }
    setLoading(false);
  }, [filter]);

  useEffect(() => { void load(); }, [load]);

  async function review(id: number, action: "update" | "approve" | "reject", form: HTMLFormElement) {
    const button = form.querySelector<HTMLButtonElement>(`button[value="${action}"]`);
    if (button) button.disabled = true;
    setMessage("");
    try {
      const payload = { ...Object.fromEntries(new FormData(form).entries()), action };
      const response = await fetch(`/api/admin/submissions/${id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify(payload) });
      const data = await response.json() as { error?: string; status?: string };
      if (!response.ok) throw new Error(data.error || "Review action failed.");
      setMessage(action === "approve" ? "Resource approved and published." : action === "reject" ? "Submission rejected." : "Changes saved.");
      await load();
    } catch (error) { setMessage(error instanceof Error ? error.message : "Review action failed."); }
    if (button) button.disabled = false;
  }

  return <main className="admin-page">
    <header className="admin-header"><a className="brand" href="/"><span className="brand-mark" aria-hidden="true"><i /></span><span>ProToolsDirectory</span></a><div><span>{user.name}</span><small>{user.email}</small></div><a href={signOutPath}>Sign out</a></header>
    <div className="admin-shell">
      <aside className="admin-sidebar"><p className="eyebrow">Administration</p><h1>Review queue</h1><nav>{(["pending", "approved", "rejected", "all"] as Filter[]).map((item) => <button className={filter === item ? "active" : ""} onClick={() => setFilter(item)} key={item}><span>{item}</span><b>→</b></button>)}</nav><a href="/submit">View public form ↗</a></aside>
      <section className="review-queue"><div className="queue-heading"><div><p className="eyebrow">{filter} submissions</p><h2>{loading ? "Loading…" : `${submissions.length} entries`}</h2></div><button onClick={() => void load()}>Refresh</button></div>
        {message && <p className="admin-message" role="status">{message}</p>}
        {!loading && submissions.length === 0 && <div className="queue-empty"><strong>No {filter === "all" ? "" : filter} submissions.</strong><span>New entries will appear here automatically.</span></div>}
        <div className="submission-list">{submissions.map((item) => <form className="review-card" key={item.id} onSubmit={(event) => event.preventDefault()}>
          <div className="review-card-head"><span>#{item.id}</span><div><strong>{item.submitter_name}</strong><small>{item.submitter_email} · {item.relationship}</small></div><time>{new Date(item.created_at).toLocaleDateString()}</time><span className={`submission-status ${item.status}`}>{item.status}</span></div>
          <div className="review-fields"><label><span>Resource name</span><input name="name" defaultValue={item.name} /></label><label><span>Official URL</span><input name="officialUrl" type="url" defaultValue={item.official_url} /></label><label className="wide"><span>Primary task</span><input name="primaryTask" defaultValue={item.primary_task} /></label><label><span>Resource type</span><select name="resourceType" defaultValue="web_utility"><option value="web_utility">Web utility</option><option value="interactive">Interactive</option><option value="reference_site">Reference site</option><option value="developer_resource">Developer resource</option></select></label><label><span>Category</span><select name="category" defaultValue={categories[0]}>{categories.map((category) => <option key={category}>{category}</option>)}</select></label><label><span>Verification</span><select name="verificationStatus" defaultValue="partially_verified"><option value="partially_verified">Partially verified</option><option value="verified">Verified</option></select></label><label className="wide"><span>Review notes / summary source</span><textarea name="notes" rows={4} defaultValue={item.notes} /></label></div>
          {item.status === "pending" ? <div className="review-actions"><button value="update" onClick={(event) => void review(item.id, "update", event.currentTarget.form!)}>Save changes</button><button className="reject-action" value="reject" onClick={(event) => void review(item.id, "reject", event.currentTarget.form!)}>Reject</button><button className="approve-action" value="approve" onClick={(event) => void review(item.id, "approve", event.currentTarget.form!)}>Approve & publish</button></div> : <div className="reviewed-by">Reviewed {item.reviewed_at ? new Date(item.reviewed_at).toLocaleString() : ""}{item.reviewed_by_email ? ` by ${item.reviewed_by_email}` : ""}</div>}
        </form>)}</div>
      </section>
    </div>
  </main>;
}
