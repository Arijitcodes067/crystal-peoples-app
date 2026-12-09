'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/client';
import { DIMENSIONS } from '@/lib/scores';
import { monthLabel, recentMonths } from '@/lib/months';
import { ScorePicker } from './Score';

const EMPTY = { output_quality: 0, attendance: 0, teamwork: 0 };

export default function ReviewForm({ employee, month, onMonthChange, existing, onSaved }) {
  const [scores, setScores] = useState(EMPTY);
  const [comment, setComment] = useState('');
  const [check, setCheck] = useState(null); // AI coach result
  const [checkedKey, setCheckedKey] = useState(''); // what the result was computed for
  const [checking, setChecking] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);

  // Load the existing review (if any) whenever the employee or month changes.
  useEffect(() => {
    setScores(existing ? { output_quality: existing.output_quality, attendance: existing.attendance, teamwork: existing.teamwork } : EMPTY);
    setComment(existing?.comment || '');
    setCheck(null);
    setCheckedKey('');
  }, [employee.id, month, existing?.id, existing?.updated_at]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => setMessage(null), [employee.id, month]);

  const key = JSON.stringify([scores, comment.trim()]);
  const complete = DIMENSIONS.every((d) => scores[d.key] >= 1) && comment.trim().length >= 10;
  const checkIsCurrent = check && checkedKey === key;
  const firstName = employee.full_name.split(' ')[0];

  async function runCheck() {
    setChecking(true);
    setMessage(null);
    try {
      const result = await api('/api/ai/check', {
        method: 'POST',
        body: { employeeId: employee.id, month, scores, comment },
      });
      setCheck(result);
      setCheckedKey(key);
      return result;
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
      return null;
    } finally {
      setChecking(false);
    }
  }

  async function save() {
    setSaving(true);
    setMessage(null);
    try {
      const { review } = await api('/api/reviews', {
        method: 'POST',
        body: { employeeId: employee.id, month, scores, comment },
      });
      setMessage({ type: 'ok', text: `Review for ${monthLabel(month)} saved.` });
      onSaved(review);
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    } finally {
      setSaving(false);
    }
  }

  // Submitting runs the coach first. If it raises concerns, the manager sees them
  // and can fix the review or submit anyway. A failed check never blocks saving.
  async function submit(e) {
    e.preventDefault();
    if (!complete) {
      setMessage({ type: 'error', text: 'Score all three areas and write a comment of at least a sentence.' });
      return;
    }
    if (checkIsCurrent && check.verdict !== 'ready') return save(); // "Submit anyway"
    const result = checkIsCurrent ? check : await runCheck();
    if (!result || result.verdict === 'ready') return save();
    setMessage({ type: 'warn', text: 'The AI coach found something worth a look. Review the notes, then edit or submit anyway.' });
  }

  function useSuggestion() {
    setComment(check.suggested_comment);
    setMessage({ type: 'info', text: 'Suggestion applied. Fill in any [bracketed] details before submitting.' });
  }

  const placeholders = (comment.match(/\[[^\]]+\]/g) || []).length;

  return (
    <form className="card review-form" onSubmit={submit}>
      <div className="form-head">
        <h3>{existing ? 'Update review' : 'New review'} for {firstName}</h3>
        <select value={month} onChange={(e) => onMonthChange(e.target.value)} aria-label="Review month">
          {recentMonths(6).map((m) => (
            <option key={m} value={m}>{monthLabel(m)}</option>
          ))}
        </select>
      </div>

      <div className="pickers">
        {DIMENSIONS.map((d) => (
          <ScorePicker key={d.key} dimension={d} value={scores[d.key]} onChange={(v) => setScores((s) => ({ ...s, [d.key]: v }))} />
        ))}
      </div>

      <label className="field">
        <span>Comment</span>
        <textarea
          rows={5}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder={`What did ${firstName} do well this month, what should change, and what does good look like next month? Specific examples help most.`}
        />
      </label>
      {placeholders > 0 && <p className="warn-text small">{placeholders} [bracketed] placeholder{placeholders > 1 ? 's' : ''} still to fill in.</p>}

      {check && (
        <div className={`coach ${checkIsCurrent ? '' : 'stale'}`}>
          <div className="coach-head">
            <span className="ai-badge">AI</span>
            <strong>{check.verdict === 'ready' ? 'Looks good' : 'Worth a second look'}</strong>
            {!checkIsCurrent && <span className="muted small">· review changed since this check</span>}
          </div>
          {check.summary && <p>{check.summary}</p>}

          {check.consistency_flags?.length > 0 && (
            <div>
              <h5>Scores vs. comment</h5>
              <ul className="flags">
                {check.consistency_flags.map((f, i) => (
                  <li key={i}><strong>{f.dimension}:</strong> {f.issue}</li>
                ))}
              </ul>
            </div>
          )}

          {check.specificity_issues?.length > 0 && (
            <div>
              <h5>Specificity: <span className={`spec spec-${check.specificity}`}>{check.specificity}</span></h5>
              <ul className="flags">
                {check.specificity_issues.map((s, i) => <li key={i}>{s}</li>)}
              </ul>
            </div>
          )}

          {check.suggested_comment && check.suggested_comment.trim() !== comment.trim() && (
            <div className="suggestion">
              <h5>Suggested rewrite</h5>
              <p>{check.suggested_comment}</p>
              <button type="button" className="btn btn-secondary btn-sm" onClick={useSuggestion}>Use this wording</button>
            </div>
          )}
          {check.notice && <p className="muted tiny">{check.notice}</p>}
        </div>
      )}

      {message && <p className={`msg msg-${message.type}`}>{message.text}</p>}

      <div className="form-actions">
        <button type="button" className="btn btn-secondary" onClick={runCheck} disabled={checking || saving || comment.trim().length < 3}>
          {checking ? 'Checking…' : 'Check with AI'}
        </button>
        <button className="btn btn-primary" disabled={checking || saving}>
          {saving ? 'Saving…' : checking ? 'Checking…' : checkIsCurrent && check.verdict !== 'ready' ? 'Submit anyway' : existing ? 'Update review' : 'Submit review'}
        </button>
      </div>
    </form>
  );
}
