import React, { useEffect, useMemo, useState } from 'react';
import { Calendar, CheckSquare, ClipboardList, Download, Paperclip, Plus, Scale, Send, Star, Trash2 } from 'lucide-react';
import { api, downloadTextFile, formatCurrency, formatDate } from '../services/api';
import { useApp } from '../context/AppContext';
import { CONSULTATION_DOMAINS } from '../types';
import { Modal } from './ui';

export function ConsultationModal({
  consultation,
  onClose,
  onUpdated,
}: {
  consultation: any | null;
  onClose: () => void;
  onUpdated?: () => void;
}) {
  const { user, notify } = useApp();
  const [tab, setTab] = useState<'room' | 'intake' | 'matrix' | 'actions'>('room');
  const [liveConsult, setLiveConsult] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [actionItems, setActionItems] = useState<any[]>([]);
  const [matrix, setMatrix] = useState<{
    decision_question: string;
    criteria: Array<{ name: string; weight: number }>;
    options: Array<{ name: string; scores: number[] }>;
  }>({
    decision_question: 'Evaluate Options & Choose Best Path',
    criteria: [
      { name: 'Long-Term Upside', weight: 40 },
      { name: 'Risk & Reversibility', weight: 30 },
      { name: 'Financial / Time Fit', weight: 30 },
    ],
    options: [
      { name: 'Option A', scores: [7, 7, 7] },
      { name: 'Option B', scores: [6, 8, 6] },
    ],
  });

  const [msgText, setMsgText] = useState('');
  const [sharedNotes, setSharedNotes] = useState('');
  const [summaryNotes, setSummaryNotes] = useState('');

  // Intake fields
  const [domainCat, setDomainCat] = useState('Career & Leadership');
  const [decisionQuestion, setDecisionQuestion] = useState('');
  const [urgency, setUrgency] = useState('medium');
  const [constraints, setConstraints] = useState('');
  const [desiredOutcome, setDesiredOutcome] = useState('');

  // Action item creation
  const [newActionTitle, setNewActionTitle] = useState('');
  const [newActionOwner, setNewActionOwner] = useState('Client');
  const [newActionDue, setNewActionDue] = useState('');
  const [newOptionName, setNewOptionName] = useState('');

  // Reschedule / Dispute / Tip / Multi-axis Rating
  const [expertSlots, setExpertSlots] = useState<any[]>([]);
  const [rescheduleSlotId, setRescheduleSlotId] = useState('');
  const [tipAmount, setTipAmount] = useState('25');
  const [ratings, setRatings] = useState({ overall: 5, clarity: 5, actionability: 5, empathy: 5 });
  const [reviewText, setReviewText] = useState('');
  const [disputeReason, setDisputeReason] = useState('');
  const [showDispute, setShowDispute] = useState(false);

  const loadWorkspace = async (cid: number) => {
    const ws = await api<any>(`/consultations/${cid}/workspace`).catch(() => null);
    if (!ws) return;
    const c = ws.consultation;
    setLiveConsult(c);
    setMessages(ws.messages || []);
    setActionItems(ws.action_items || []);
    setSharedNotes(c.shared_notes || '');
    setSummaryNotes(c.ai_summary || '');
    setDomainCat(c.intake_brief?.domain || c.domain_category || 'Career & Leadership');
    setDecisionQuestion(c.intake_brief?.decision_question || c.title || '');
    setUrgency(c.intake_brief?.urgency || 'medium');
    setConstraints(c.intake_brief?.constraints || '');
    setDesiredOutcome(c.intake_brief?.desired_outcome || '');
    if (ws.matrix) setMatrix(ws.matrix);
    if (c.expert_id) {
      const sl = await api<{ slots: any[] }>(`/experts/${c.expert_id}/slots`).catch(() => ({ slots: [] }));
      setExpertSlots((sl.slots || []).filter((s) => s.status === 'available'));
    }
  };

  useEffect(() => {
    if (!consultation) return;
    setTab('room');
    setShowDispute(false);
    loadWorkspace(consultation.id);
  }, [consultation?.id]);

  const matrixTotals = useMemo(() => {
    const totalWeight = matrix.criteria.reduce((s, c) => s + Number(c.weight || 0), 0) || 1;
    return matrix.options.map((opt) => {
      const weighted = matrix.criteria.reduce((s, crit, idx) => {
        const sc = Number(opt.scores?.[idx] ?? 5);
        return s + (sc * Number(crit.weight || 0)) / totalWeight;
      }, 0);
      return { name: opt.name, score: Number(weighted.toFixed(2)) };
    });
  }, [matrix]);

  const current = liveConsult || consultation;
  if (!current) return null;
  const isExpert = user?.role === 'expert';

  const runAction = async (path: string, method: 'POST' | 'PUT', body?: any, successMsg?: string) => {
    try {
      await api(path, { method, body });
      notify(successMsg || 'Updated consultation', 'success');
      await loadWorkspace(current.id);
      onUpdated?.();
    } catch (e: any) {
      notify(e.message || 'Operation failed', 'error');
    }
  };

  const exportDecisionDossier = () => {
    const sorted = [...matrixTotals].sort((a, b) => b.score - a.score);
    const lines = [
      `# ExpertHub Consultation Dossier — #${current.id}: ${current.title}`,
      `Domain: ${domainCat} | Client: ${current.client_name} | Advisor: ${current.expert_name || 'Pending'}`,
      `Status: ${current.status} | Scheduled: ${formatDate(current.scheduled_at)}`,
      '',
      '## Decision Intake Brief',
      `- Decision Question: ${decisionQuestion}`,
      `- Urgency: ${urgency}`,
      `- Constraints: ${constraints || 'None noted'}`,
      `- Desired Outcome: ${desiredOutcome || 'Clear recommendation & plan'}`,
      '',
      '## Weighted Decision Matrix Scores (out of 10)',
      ...sorted.map((o, idx) => `${idx + 1}. **${o.name}** — Weighted Score: ${o.score}`),
      '',
      '## Collaborative Notes & Synthesis',
      sharedNotes || 'No shared notes recorded.',
      summaryNotes ? `\nExecutive Summary:\n${summaryNotes}` : '',
      '',
      '## Action Plan',
      ...actionItems.map((a) => `- [${a.completed ? 'x' : ' '}] ${a.title} (Owner: ${a.owner}, Due: ${a.due_date})`),
      '',
      '## Session Transcript Highlights',
      ...messages.map((m) => `- **${m.sender_name}**: ${m.message}`),
    ];
    downloadTextFile(`consultation-dossier-${current.id}.md`, lines.join('\n'), 'text/markdown;charset=utf-8');
    notify('Consultation decision dossier downloaded', 'success');
  };

  return (
    <Modal open={!!consultation} title={`Decision Consultation #${current.id} · ${current.title}`} onClose={onClose} maxWidth="max-w-4xl">
      <div className="space-y-4">
        {/* Session Overview Header */}
        <div className="grid sm:grid-cols-5 gap-3 text-xs border border-slate-200 dark:border-slate-800 rounded-xl p-3 bg-slate-50 dark:bg-slate-950">
          <div><span className="text-slate-500">Domain</span><div className="font-semibold mt-0.5 truncate">{domainCat}</div></div>
          <div><span className="text-slate-500">Status</span><div className="font-semibold mt-0.5">{current.status}</div></div>
          <div><span className="text-slate-500">Client</span><div className="font-semibold mt-0.5">{current.client_name}</div></div>
          <div><span className="text-slate-500">Advisor</span><div className="font-semibold mt-0.5">{current.expert_name || 'Pending'}</div></div>
          <div><span className="text-slate-500">Escrow</span><div className="font-semibold tabular-nums mt-0.5">{current.payment_status === 'package_credit' ? 'Package Credit' : formatCurrency(current.price)}</div></div>
        </div>

        {/* Lifecycle & Export Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-2">
            {isExpert && current.status === 'pending_expert_confirmation' && (
              <button type="button" onClick={() => runAction(`/consultations/${current.id}/confirm`, 'PUT', {}, 'Session confirmed')} className="px-3 py-1.5 rounded-lg bg-[#0f4c81] text-white text-xs font-semibold">
                Confirm Booking
              </button>
            )}
            {isExpert && current.status === 'confirmed' && (
              <button type="button" onClick={() => runAction(`/consultations/${current.id}/start`, 'POST', {}, 'Session started')} className="px-3 py-1.5 rounded-lg bg-teal-600 text-white text-xs font-semibold">
                Start Live Session
              </button>
            )}
            {isExpert && (current.status === 'in_session' || current.status === 'confirmed') && (
              <button type="button" onClick={() => runAction(`/consultations/${current.id}/complete`, 'POST', { shared_notes: sharedNotes }, 'Session completed & escrow released')} className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold">
                Complete & Release Escrow
              </button>
            )}
            {current.status === 'completed' && (
              <button type="button" onClick={() => runAction(`/consultations/${current.id}/followup`, 'POST', { focus: 'Outcome & milestone calibration' }, 'Follow-up check-in scheduled')} className="px-3 py-1.5 rounded-lg bg-[#0f4c81] text-white text-xs font-semibold inline-flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" /> Schedule Follow-Up
              </button>
            )}
            {current.status !== 'completed' && current.status !== 'cancelled' && (
              <button type="button" onClick={() => runAction(`/consultations/${current.id}/cancel`, 'PUT', { reason: 'Schedule conflict' }, 'Cancelled & refunded')} className="px-3 py-1.5 rounded-lg border border-red-300 text-red-600 text-xs font-semibold">
                Cancel
              </button>
            )}
            {!isExpert && (
              <button type="button" onClick={() => setShowDispute((v) => !v)} className="px-3 py-1.5 rounded-lg border border-amber-300 text-amber-700 dark:text-amber-400 text-xs font-semibold">
                Dispute
              </button>
            )}
          </div>
          <button type="button" onClick={exportDecisionDossier} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold">
            <Download className="w-3.5 h-3.5" /> Export Dossier (.md)
          </button>
        </div>

        {/* Workspace Sub-Navigation */}
        <div className="flex flex-wrap gap-1.5 border-b border-slate-200 dark:border-slate-800 pb-2">
          {[
            { id: 'room', label: `Live Room & Notes (${messages.length})` },
            { id: 'intake', label: 'Decision Intake Brief' },
            { id: 'matrix', label: `Decision Matrix (${matrix.options.length} opts)` },
            { id: 'actions', label: `Action Plan (${actionItems.length})` },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as any)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                tab === t.id
                  ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {showDispute && (
          <div className="border border-amber-200 dark:border-amber-800 rounded-xl p-3 space-y-2">
            <div className="text-xs font-semibold">Raise Consultation Escrow Dispute</div>
            <div className="flex gap-2">
              <input value={disputeReason} onChange={(e) => setDisputeReason(e.target.value)} placeholder="Describe issue for admin arbitration..." className="flex-1 px-3 py-1.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
              <button
                type="button"
                onClick={async () => {
                  if (!disputeReason.trim()) return;
                  await runAction(`/consultations/${current.id}/dispute`, 'POST', { reason: disputeReason }, 'Dispute filed');
                  setDisputeReason('');
                  setShowDispute(false);
                }}
                className="px-3 py-1.5 rounded-lg bg-amber-600 text-white text-xs font-semibold"
              >
                Submit Dispute
              </button>
            </div>
          </div>
        )}

        {tab === 'room' && (
          <div className="grid lg:grid-cols-12 gap-4">
            <div className="lg:col-span-7 border border-slate-200 dark:border-slate-800 rounded-xl p-3 space-y-3">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">Consultation Thread</div>
              <div className="space-y-2 max-h-56 overflow-y-auto">
                {messages.length === 0 ? (
                  <p className="text-xs text-slate-500">No messages yet. Share context or questions before the session.</p>
                ) : (
                  messages.map((m) => (
                    <div key={m.id} className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm">
                      <div className="text-[11px] font-semibold text-slate-500">{m.sender_name}</div>
                      <div>{m.message}</div>
                    </div>
                  ))
                )}
              </div>
              <form
                className="flex gap-2"
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!msgText.trim()) return;
                  const res = await api<{ message: any }>(`/common/consultations/${current.id}/messages`, {
                    method: 'POST',
                    body: { message: msgText },
                  });
                  setMessages((prev) => [...prev, res.message]);
                  setMsgText('');
                }}
              >
                <input value={msgText} onChange={(e) => setMsgText(e.target.value)} placeholder="Write message..." className="flex-1 px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
                <label className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs cursor-pointer flex items-center">
                  <Paperclip className="w-3.5 h-3.5" />
                  <input
                    type="file"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const fd = new FormData();
                      fd.append('file', file);
                      const res = await api<{ message: any }>(`/common/consultations/${current.id}/attachments`, { method: 'POST', body: fd });
                      setMessages((prev) => [...prev, res.message]);
                      notify('Attachment uploaded', 'success');
                    }}
                  />
                </label>
                <button type="submit" className="px-3.5 py-2 rounded-lg bg-[#0f4c81] text-white text-xs font-semibold flex items-center gap-1">
                  <Send className="w-3.5 h-3.5" /> Send
                </button>
              </form>
            </div>

            <div className="lg:col-span-5 border border-slate-200 dark:border-slate-800 rounded-xl p-3 space-y-2.5">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">Shared Collaborative Notes</div>
              <textarea
                rows={6}
                value={sharedNotes}
                onChange={(e) => setSharedNotes(e.target.value)}
                placeholder="Shared key trade-offs, insights, and agreements..."
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <textarea
                rows={3}
                value={summaryNotes}
                onChange={(e) => setSummaryNotes(e.target.value)}
                placeholder="Executive Decision Summary..."
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <button
                type="button"
                onClick={() => runAction(`/consultations/${current.id}/notes`, 'PUT', { shared_notes: sharedNotes, ai_summary: summaryNotes }, 'Notes saved')}
                className="w-full py-2 rounded-lg bg-teal-600 text-white text-xs font-semibold"
              >
                Save Shared Notes & Summary
              </button>

              {expertSlots.length > 0 && current.status !== 'completed' && current.status !== 'cancelled' && (
                <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-1.5">
                  <div className="text-[11px] font-semibold text-slate-500">Reschedule to Open Slot</div>
                  <div className="flex gap-1.5">
                    <select value={rescheduleSlotId} onChange={(e) => setRescheduleSlotId(e.target.value)} className="flex-1 px-2 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950">
                      <option value="">Choose slot...</option>
                      {expertSlots.map((s) => <option key={s.id} value={s.id}>{formatDate(s.start_time)} ({s.duration_minutes}m)</option>)}
                    </select>
                    <button
                      type="button"
                      disabled={!rescheduleSlotId}
                      onClick={() => runAction(`/consultations/${current.id}/reschedule`, 'PUT', { new_slot_id: Number(rescheduleSlotId) }, 'Session rescheduled')}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold disabled:opacity-40"
                    >
                      Move
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'intake' && (
          <form
            className="border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3"
            onSubmit={async (e) => {
              e.preventDefault();
              await runAction(
                `/consultations/${current.id}/intake`,
                'PUT',
                { domain: domainCat, decision_question: decisionQuestion, urgency, constraints, desired_outcome: desiredOutcome },
                'Decision brief updated'
              );
            }}
          >
            <div className="flex items-center gap-2 text-sm font-bold"><ClipboardList className="w-4 h-4 text-teal-600" /> Structured Decision & Consultation Intake</div>
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-slate-500">Expertise Domain</label>
                <select value={domainCat} onChange={(e) => setDomainCat(e.target.value)} className="mt-1 w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950">
                  {CONSULTATION_DOMAINS.map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-500">Decision Urgency</label>
                <select value={urgency} onChange={(e) => setUrgency(e.target.value)} className="mt-1 w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950">
                  <option value="low">Exploratory (30+ days)</option>
                  <option value="medium">Important (1–3 weeks)</option>
                  <option value="high">Time-Critical (&lt; 72 hours)</option>
                </select>
              </div>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-500">Core Decision or Life/Career Dilemma</label>
              <input value={decisionQuestion} onChange={(e) => setDecisionQuestion(e.target.value)} className="mt-1 w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <textarea rows={3} value={constraints} onChange={(e) => setConstraints(e.target.value)} placeholder="Key constraints (budget, family, timeline, risk tolerance)..." className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
              <textarea rows={3} value={desiredOutcome} onChange={(e) => setDesiredOutcome(e.target.value)} placeholder="Desired decision clarity by session end..." className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
            </div>
            <button type="submit" className="px-4 py-2 rounded-lg bg-[#0f4c81] text-white text-xs font-semibold">Save Decision Brief</button>
          </form>
        )}

        {tab === 'matrix' && (
          <div className="border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-bold"><Scale className="w-4 h-4 text-[#0f4c81]" /> Collaborative Weighted Decision Matrix</div>
              <button
                type="button"
                onClick={() => runAction(`/consultations/${current.id}/decision-matrix`, 'PUT', matrix, 'Decision matrix saved')}
                className="px-3.5 py-1.5 rounded-lg bg-[#0f4c81] text-white text-xs font-semibold"
              >
                Save Matrix
              </button>
            </div>
            <input
              value={matrix.decision_question}
              onChange={(e) => setMatrix({ ...matrix, decision_question: e.target.value })}
              className="w-full px-3 py-2 text-sm font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                    <th className="py-2 pr-3">Option</th>
                    {matrix.criteria.map((c, cIdx) => (
                      <th key={cIdx} className="py-2 px-2">
                        <div>{c.name}</div>
                        <div className="font-mono text-[10px] text-teal-600">Wt: {c.weight}%</div>
                      </th>
                    ))}
                    <th className="py-2 pl-3 text-right">Weighted Score</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {matrix.options.map((opt, oIdx) => (
                    <tr key={oIdx}>
                      <td className="py-2 pr-3 font-semibold">{opt.name}</td>
                      {matrix.criteria.map((_c, cIdx) => (
                        <td key={cIdx} className="py-2 px-2">
                          <input
                            type="number"
                            min={1}
                            max={10}
                            value={opt.scores?.[cIdx] ?? 5}
                            onChange={(e) => {
                              const nextOpts = [...matrix.options];
                              const nextScores = [...(nextOpts[oIdx].scores || [])];
                              nextScores[cIdx] = Math.max(1, Math.min(10, Number(e.target.value)));
                              nextOpts[oIdx] = { ...nextOpts[oIdx], scores: nextScores };
                              setMatrix({ ...matrix, options: nextOpts });
                            }}
                            className="w-16 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums"
                          />
                        </td>
                      ))}
                      <td className="py-2 pl-3 text-right font-mono font-bold tabular-nums text-sm">
                        {matrixTotals[oIdx]?.score} / 10
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex gap-2">
              <input value={newOptionName} onChange={(e) => setNewOptionName(e.target.value)} placeholder="Add another option to compare..." className="flex-1 px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
              <button
                type="button"
                onClick={() => {
                  if (!newOptionName.trim()) return;
                  setMatrix({
                    ...matrix,
                    options: [...matrix.options, { name: newOptionName.trim(), scores: matrix.criteria.map(() => 6) }],
                  });
                  setNewOptionName('');
                }}
                className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Add Option
              </button>
            </div>
          </div>
        )}

        {tab === 'actions' && (
          <div className="border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-4">
            <div className="flex items-center gap-2 text-sm font-bold"><CheckSquare className="w-4 h-4 text-teal-600" /> Post-Consultation Action Plan</div>
            <form
              className="grid sm:grid-cols-4 gap-2"
              onSubmit={async (e) => {
                e.preventDefault();
                if (!newActionTitle.trim()) return;
                const res = await api<{ item: any }>(`/consultations/${current.id}/action-items`, {
                  method: 'POST',
                  body: { title: newActionTitle, owner: newActionOwner, due_date: newActionDue || undefined },
                });
                setActionItems((prev) => [...prev, res.item]);
                setNewActionTitle('');
                notify('Action step added', 'success');
              }}
            >
              <input value={newActionTitle} onChange={(e) => setNewActionTitle(e.target.value)} placeholder="Next milestone or decision task..." className="sm:col-span-2 px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
              <input value={newActionOwner} onChange={(e) => setNewActionOwner(e.target.value)} placeholder="Owner" className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
              <div className="flex gap-1.5">
                <input type="date" value={newActionDue} onChange={(e) => setNewActionDue(e.target.value)} className="flex-1 px-2 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
                <button type="submit" className="px-3 py-1.5 rounded-lg bg-[#0f4c81] text-white text-xs font-semibold">Add</button>
              </div>
            </form>
            <div className="space-y-2">
              {actionItems.map((item) => (
                <div key={item.id} className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 text-xs">
                  <label className="flex items-center gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(item.completed)}
                      onChange={async (e) => {
                        await api(`/consultations/${current.id}/action-items/${item.id}`, { method: 'PUT', body: { completed: e.target.checked } });
                        setActionItems((prev) => prev.map((x) => (x.id === item.id ? { ...x, completed: e.target.checked } : x)));
                      }}
                    />
                    <span className={item.completed ? 'line-through text-slate-400' : 'font-semibold'}>{item.title}</span>
                  </label>
                  <div className="flex items-center gap-3 text-slate-500">
                    <span>{item.owner} · {item.due_date}</span>
                    <button
                      type="button"
                      onClick={async () => {
                        await api(`/consultations/${current.id}/action-items/${item.id}`, { method: 'DELETE' });
                        setActionItems((prev) => prev.filter((x) => x.id !== item.id));
                      }}
                      className="text-red-500"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tip & Multi-Axis Review on Completed Sessions */}
        {!isExpert && current.status === 'completed' && (
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="border border-slate-200 dark:border-slate-800 rounded-xl p-3 space-y-2">
              <div className="text-xs font-bold">Send Appreciation Tip</div>
              <div className="flex gap-2">
                <input type="number" min={5} value={tipAmount} onChange={(e) => setTipAmount(e.target.value)} className="w-24 px-2.5 py-1.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
                <button type="button" onClick={() => runAction(`/consultations/${current.id}/tip`, 'POST', { amount: Number(tipAmount) }, 'Tip sent to expert')} className="px-3 py-1.5 rounded-lg bg-teal-600 text-white text-xs font-semibold">
                  Send Tip
                </button>
              </div>
            </div>
            <div className="border border-slate-200 dark:border-slate-800 rounded-xl p-3 space-y-2">
              <div className="text-xs font-bold flex items-center gap-1"><Star className="w-3.5 h-3.5 text-amber-500" /> Multi-Axis Evaluation</div>
              <div className="grid grid-cols-3 gap-1.5 text-[11px]">
                {(['overall', 'clarity', 'actionability'] as const).map((axis) => (
                  <label key={axis} className="space-y-0.5">
                    <span className="capitalize text-slate-500">{axis}</span>
                    <select value={ratings[axis]} onChange={(e) => setRatings({ ...ratings, [axis]: Number(e.target.value) })} className="w-full px-1.5 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950">
                      {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} ★</option>)}
                    </select>
                  </label>
                ))}
              </div>
              <div className="flex gap-2">
                <input value={reviewText} onChange={(e) => setReviewText(e.target.value)} placeholder="Share consultation outcome..." className="flex-1 px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
                <button type="button" onClick={() => runAction(`/consultations/${current.id}/review`, 'POST', { rating: ratings.overall, clarity_rating: ratings.clarity, actionability_rating: ratings.actionability, comment: reviewText }, 'Evaluation published')} className="px-3 py-1.5 rounded-lg bg-[#0f4c81] text-white text-xs font-semibold">
                  Submit
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
