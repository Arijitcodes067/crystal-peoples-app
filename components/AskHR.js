'use client';

import { useState } from 'react';
import { api } from '@/lib/client';

const EXAMPLES = [
  "Who hasn't been reviewed this month?",
  'Whose attendance has dropped over the last 3 months?',
  'Who are the top 3 performers last month?',
  'Who might need a support plan?',
];

export default function AskHR() {
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  async function ask(question = q) {
    if (!question.trim()) return;
    setQ(question);
    setBusy(true);
    setError('');
    try {
      setResult({ ...(await api('/api/ai/ask', { method: 'POST', body: { question } })), question });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card ask">
      <h3><span className="ai-badge">AI</span> Ask about your team</h3>
      <form
        className="ask-form"
        onSubmit={(e) => {
          e.preventDefault();
          ask();
        }}
      >
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ask in plain English…" maxLength={500} />
        <button className="btn btn-primary" disabled={busy || !q.trim()}>{busy ? 'Thinking…' : 'Ask'}</button>
      </form>
      <div className="chips">
        {EXAMPLES.map((ex) => (
          <button key={ex} className="chip" onClick={() => ask(ex)} disabled={busy}>{ex}</button>
        ))}
      </div>
      {error && <p className="error">{error}</p>}
      {result && (
        <div className="answer">
          <p className="muted small">{result.question}</p>
          <div className="answer-text">{result.answer}</div>
          <p className="muted tiny">Based on review data in Supabase.{result.source === 'rules' ? ' Rule-based answer.' : ' AI can make mistakes; check before acting.'}</p>
        </div>
      )}
    </section>
  );
}
