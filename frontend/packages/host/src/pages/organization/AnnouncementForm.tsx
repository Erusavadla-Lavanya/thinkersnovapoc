import { useState } from 'react';

const TAGS = ['General', 'Performance', 'Policy', 'Event'];
const EMPTY = { title: '', text: '', tag: 'General' };

export default function AnnouncementForm({ everyone, onPublish }: { everyone: boolean; onPublish: (item: typeof EMPTY) => Promise<boolean> }) {
  const [draft, setDraft] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    await onPublish(draft);
    setBusy(false);
  };
  return (
    <form onSubmit={submit} className="mb-4 grid gap-2.5 rounded-[12px] border border-[var(--border)] bg-slate-50 p-3.5 md:grid-cols-[1fr_2fr_150px_auto]">
      <input required minLength={3} maxLength={100} aria-label="Title" placeholder="Title" className="hrms-input !py-2" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
      <input required minLength={3} maxLength={500} aria-label="Text" placeholder="What should employees know?" className="hrms-input !py-2" value={draft.text} onChange={(e) => setDraft({ ...draft, text: e.target.value })} />
      <select aria-label="Type" className="hrms-input !py-2" value={draft.tag} onChange={(e) => setDraft({ ...draft, tag: e.target.value })}>{TAGS.map((tag) => <option key={tag}>{tag}</option>)}</select>
      <button type="submit" disabled={busy} className="hrms-btn-primary !py-2">{busy ? 'Publishing…' : 'Publish'}</button>
      <p className="text-[11px] text-slate-400 md:col-span-4">{everyone ? 'Every employee of every active company will see this.' : 'Every employee of your company will see this.'}</p>
    </form>
  );
}
