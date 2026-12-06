import React, { useCallback, useEffect, useState } from 'react';
import { AppShell, DataTable, Modal, StatCard, type NavItem } from '../components/ui';
import { BarChart, LineChart } from '../components/Charts';
import { api, downloadTextFile, formatCurrency, formatDate } from '../services/api';
import { useApp } from '../context/AppContext';
import { ConsultationModal } from '../components/ConsultationModal';
import { CONSULTATION_DOMAINS, EH_CONFIG } from '../types';

const EXPERT_NAV: NavItem[] = [
  { id: 'overview', label: 'Overview', group: 'Practice' },
  { id: 'consultations', label: 'Consultations', group: 'Practice' },
  { id: 'slots', label: 'Slots & Calendar', group: 'Scheduling' },
  { id: 'availability', label: 'Weekly Availability', group: 'Scheduling' },
  { id: 'tiers', label: 'Pricing Tiers', group: 'Scheduling' },
  { id: 'courses', label: 'My Courses', group: 'E-School Studio' },
  { id: 'courseBuilder', label: 'Course Builder', group: 'E-School Studio' },
  { id: 'learnerSupport', label: 'Learner Support & Grading', group: 'E-School Studio' },
  { id: 'courseAnalytics', label: 'Course Analytics', group: 'E-School Studio' },
  { id: 'questions', label: 'Public Q&A', group: 'Community' },
  { id: 'portfolio', label: 'Portfolio Showcase', group: 'Community' },
  { id: 'reviews', label: 'Client Reviews', group: 'Community' },
  { id: 'earnings', label: 'Earnings & Payouts', group: 'Revenue' },
  { id: 'consultAnalytics', label: 'Advisory Metrics', group: 'Revenue' },
  { id: 'profile', label: 'Expert Profile', group: 'Settings' },
];

export function ExpertDashboard() {
  const { user, activeTab, setActiveTab, notify, refreshUser, currency } = useApp();
  const [consultations, setConsultations] = useState<any[]>([]);
  const [courses, setCourses] = useState<any[]>([]);
  const [selectedCourseIds, setSelectedCourseIds] = useState<number[]>([]);
  const [editingCourseId, setEditingCourseId] = useState<number | null>(null);
  const [curriculum, setCurriculum] = useState<{ course: any; modules: any[] } | null>(null);
  const [slots, setSlots] = useState<any[]>([]);
  const [tiers, setTiers] = useState<any[]>([]);
  const [availability, setAvailability] = useState<any[]>([]);
  const [timeOff, setTimeOff] = useState<any[]>([]);
  const [portfolio, setPortfolio] = useState<any[]>([]);
  const [questions, setQuestions] = useState<any[]>([]);
  const [reviews, setReviews] = useState<any[]>([]);
  const [earnings, setEarnings] = useState<any>(null);
  const [withdrawals, setWithdrawals] = useState<any[]>([]);
  const [courseAnalytics, setCourseAnalytics] = useState<any>(null);
  const [consultAnalytics, setConsultAnalytics] = useState<any>(null);
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [supportRequests, setSupportRequests] = useState<any[]>([]);

  const [activeConsult, setActiveConsult] = useState<any | null>(null);
  const [newCourseOpen, setNewCourseOpen] = useState(false);
  const [newModuleOpen, setNewModuleOpen] = useState(false);
  const [newLessonModuleId, setNewLessonModuleId] = useState<number | null>(null);
  const [publicPreviewOpen, setPublicPreviewOpen] = useState(false);

  const loadCurriculum = useCallback(async (cid: number) => {
    setEditingCourseId(cid);
    const data = await api<{ course: any; modules: any[] }>(`/eschool/courses/${cid}/curriculum`).catch(() => null);
    if (data) setCurriculum(data);
  }, []);

  const loadAll = useCallback(async () => {
    if (!user) return;
    const safe = <T,>(p: string) => api<T>(p).catch(() => null);
    const [c, co, sl, tr, av, to, pf, qa, rv, ea, wd, ca, csa, sub, sup] = await Promise.all([
      safe<{ consultations: any[] }>('/common/consultations'),
      safe<{ courses: any[] }>('/eschool/courses'),
      safe<{ slots: any[] }>('/experts/me/slots'),
      safe<{ tiers: any[] }>('/experts/me/tiers'),
      safe<{ availability: any[] }>('/expert/availability'),
      safe<{ timeOff: any[] }>('/expert/time-off'),
      safe<{ items: any[] }>('/expert/portfolio'),
      safe<{ questions: any[] }>('/expert/questions'),
      safe<{ reviews: any[] }>('/expert/reviews'),
      safe<any>('/expert/earnings'),
      safe<{ payouts: any[] }>('/expert/withdrawals'),
      safe<any>('/expert/course-analytics'),
      safe<any>('/expert/consultation-analytics'),
      safe<{ submissions: any[] }>('/expert/assignments'),
      safe<{ requests: any[] }>('/learning-support/requests'),
    ]);
    if (c) setConsultations((c.consultations || []).filter((x) => x.expert_id === user.id));
    if (co) {
      const mine = (co.courses || []).filter((x) => x.expert_id === user.id);
      setCourses(mine);
      if (!editingCourseId && mine[0]) loadCurriculum(mine[0].id);
    }
    if (sl) setSlots(sl.slots || []);
    if (tr) setTiers(tr.tiers || []);
    if (av) setAvailability(av.availability || []);
    if (to) setTimeOff(to.timeOff || []);
    if (pf) setPortfolio(pf.items || []);
    if (qa) setQuestions(qa.questions || []);
    if (rv) setReviews(rv.reviews || []);
    if (ea) setEarnings(ea);
    if (wd) setWithdrawals(wd.payouts || []);
    if (ca) setCourseAnalytics(ca);
    if (csa) setConsultAnalytics(csa);
    if (sub) setSubmissions(sub.submissions || []);
    if (sup) setSupportRequests(sup.requests || []);
  }, [user, editingCourseId, loadCurriculum]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleBulkPublish = async () => {
    if (!selectedCourseIds.length) return notify('Select courses to publish', 'error');
    await Promise.all(selectedCourseIds.map((id) => api(`/expert/courses/${id}`, { method: 'PUT', body: { status: 'published' } })));
    setSelectedCourseIds([]);
    notify('Selected courses published', 'success');
    loadAll();
  };

  return (
    <AppShell title="Expert Studio" navItems={EXPERT_NAV}>
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard label="Available Balance" value={formatCurrency(earnings?.summary?.available_balance || 0)} meta={`Total earned: ${formatCurrency(earnings?.summary?.total_earned || user?.total_earnings || 0)}`} />
            <StatCard label="Active Consultations" value={consultations.length} meta={`${consultations.filter((c) => c.status === 'completed').length} completed`} />
            <StatCard label="Authored Courses" value={courses.length} meta={`${courseAnalytics?.totalEnrollments || 0} total enrollments`} />
            <StatCard label="Pending Learner Support" value={submissions.filter((s) => s.status !== 'graded').length + supportRequests.filter((r) => r.status === 'open').length} meta={`${user?.average_rating || 4.9} ★ avg rating`} />
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
              <h2 className="text-base font-bold">Course Enrollment Velocity</h2>
              <LineChart data={courseAnalytics?.enrollmentTrend || []} />
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
              <h2 className="text-base font-bold">Peak Consultation Hours</h2>
              <BarChart data={(consultAnalytics?.peak_hours || []).map((h: any) => ({ label: `${h.hr}:00`, value: h.c }))} />
            </div>
          </div>
        </div>
      )}

      {activeTab === 'consultations' && (
        <div className="space-y-4">
          <h2 className="text-xl font-bold">Client Consultations & Decision Workspaces</h2>
          <DataTable
            rows={consultations}
            searchKeys={['title', 'client_name', 'domain_category', 'status']}
            columns={[
              {
                key: 'title',
                label: 'Session & Intake Brief',
                render: (c) => (
                  <div>
                    <div className="font-semibold text-sm">{c.title}</div>
                    <div className="text-[11px] text-slate-500">
                      {c.domain_category || 'Advisory'}{c.intake_brief?.decision_question ? ` · Brief: ${c.intake_brief.decision_question}` : ''}
                    </div>
                  </div>
                ),
              },
              { key: 'client_name', label: 'Client' },
              { key: 'duration_minutes', label: 'Mins', align: 'right' },
              { key: 'price', label: 'Fee', align: 'right', render: (c) => (c.payment_status === 'package_credit' ? 'Pkg Credit' : formatCurrency(c.price)) },
              { key: 'status', label: 'Status' },
              {
                key: 'actions',
                label: 'Workspace',
                align: 'right',
                render: (c) => (
                  <div className="flex justify-end gap-1.5">
                    {c.status === 'pending_expert_confirmation' && (
                      <button
                        type="button"
                        onClick={async () => {
                          await api(`/consultations/${c.id}/confirm`, { method: 'PUT' });
                          notify('Consultation confirmed', 'success');
                          loadAll();
                        }}
                        className="px-2.5 py-1 rounded bg-teal-600 text-white text-xs font-semibold"
                      >
                        Confirm
                      </button>
                    )}
                    <button type="button" onClick={() => setActiveConsult(c)} className="px-3 py-1 rounded bg-[#0f4c81] text-white text-xs font-semibold">
                      Open Workspace
                    </button>
                  </div>
                ),
              },
            ]}
          />
        </div>
      )}

      {activeTab === 'slots' && (
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <h2 className="text-base font-bold">Generate Open Booking Slots</h2>
            <form
              className="space-y-3"
              onSubmit={async (e) => {
                e.preventDefault();
                const fd = new FormData(e.currentTarget);
                await api('/experts/me/slots', {
                  method: 'POST',
                  body: { start_time: `${fd.get('date')}T${fd.get('time')}:00Z`, duration_minutes: Number(fd.get('duration')) },
                });
                notify('Booking slot published', 'success');
                loadAll();
              }}
            >
              <input name="date" type="date" required className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
              <input name="time" type="time" defaultValue="14:00" required className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
              <select name="duration" className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950">
                <option value="30">30 minutes</option>
                <option value="60">60 minutes</option>
                <option value="90">90 minutes</option>
              </select>
              <button type="submit" className="px-4 py-2 rounded-lg bg-[#0f4c81] text-white text-xs font-semibold">Add Open Slot</button>
            </form>
            <div className="space-y-2 pt-2">
              {slots.map((s) => (
                <div key={s.id} className="flex items-center justify-between text-xs p-2.5 rounded-lg border border-slate-200 dark:border-slate-800">
                  <span className="font-mono">{formatDate(s.start_time)} · {s.duration_minutes}m · {s.status === 'booked' ? 'Booked' : 'Open'}</span>
                  <button
                    type="button"
                    onClick={async () => {
                      await api(`/experts/me/slots/${s.id}`, { method: 'DELETE' });
                      loadAll();
                    }}
                    className="text-red-600 font-semibold"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <h2 className="text-base font-bold">Block Time Off</h2>
            <form
              className="space-y-3"
              onSubmit={async (e) => {
                e.preventDefault();
                const fd = new FormData(e.currentTarget);
                await api('/experts/me/block-time', {
                  method: 'POST',
                  body: { start_date: fd.get('start_date'), end_date: fd.get('end_date'), reason: fd.get('reason') },
                });
                notify('Time off blocked', 'success');
                loadAll();
              }}
            >
              <input name="start_date" type="date" required className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
              <input name="end_date" type="date" required className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
              <input name="reason" placeholder="Conference / Leave reason" className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
              <button type="submit" className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold">Block Dates</button>
            </form>
            <div className="space-y-1.5 text-xs text-slate-500">
              {timeOff.map((t) => (
                <div key={t.id} className="p-2 rounded border border-slate-200 dark:border-slate-800">{t.start_date} → {t.end_date}: {t.reason}</div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'availability' && (
        <div className="max-w-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
          <h2 className="text-lg font-bold">Weekly Schedule Preferences</h2>
          <form
            className="space-y-3"
            onSubmit={async (e) => {
              e.preventDefault();
              await api('/expert/availability', { method: 'PUT', body: { availability } });
              notify('Weekly availability saved', 'success');
            }}
          >
            {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'].map((day) => {
              const found = availability.find((a) => a.day === day) || { day, enabled: true, hours: '09:00 - 17:00' };
              return (
                <div key={day} className="flex items-center justify-between gap-3 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 text-sm">
                  <label className="flex items-center gap-2 font-medium">
                    <input
                      type="checkbox"
                      checked={found.enabled !== false && found.active !== false}
                      onChange={(e) => {
                        const next = availability.filter((a) => a.day !== day);
                        next.push({ ...found, enabled: e.target.checked, active: e.target.checked });
                        setAvailability(next);
                      }}
                    />
                    {day}
                  </label>
                  <input
                    value={found.hours || (found.start ? `${found.start} - ${found.end}` : '09:00 - 17:00')}
                    onChange={(e) => {
                      const next = availability.filter((a) => a.day !== day);
                      next.push({ ...found, hours: e.target.value });
                      setAvailability(next);
                    }}
                    className="w-40 px-2.5 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                  />
                </div>
              );
            })}
            <button type="submit" className="px-4 py-2 rounded-lg bg-[#0f4c81] text-white text-xs font-semibold">Save Availability</button>
          </form>
        </div>
      )}

      {activeTab === 'tiers' && (
        <div className="max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
          <h2 className="text-lg font-bold">Advisory Session Pricing Tiers</h2>
          <div className="space-y-3">
            {(tiers.length ? tiers : [{ id: 1, name: '30m Rapid Architecture Triage', duration_minutes: 30, price: 75 }, { id: 2, name: '60m Deep Decision Review', duration_minutes: 60, price: 140 }]).map((t, idx) => (
              <div key={t.id || idx} className="grid sm:grid-cols-3 gap-2 p-3 rounded-lg border border-slate-200 dark:border-slate-800">
                <input
                  value={t.name}
                  onChange={(e) => {
                    const copy = [...tiers];
                    copy[idx] = { ...t, name: e.target.value };
                    setTiers(copy);
                  }}
                  className="px-2.5 py-1.5 text-sm rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
                <input
                  type="number"
                  value={t.duration_minutes}
                  onChange={(e) => {
                    const copy = [...tiers];
                    copy[idx] = { ...t, duration_minutes: Number(e.target.value) };
                    setTiers(copy);
                  }}
                  className="px-2.5 py-1.5 text-sm rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
                <input
                  type="number"
                  value={t.price}
                  onChange={(e) => {
                    const copy = [...tiers];
                    copy[idx] = { ...t, price: Number(e.target.value) };
                    setTiers(copy);
                  }}
                  className="px-2.5 py-1.5 text-sm rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={async () => {
              await api('/experts/me/tiers', { method: 'PUT', body: { tiers } });
              notify('Pricing tiers updated', 'success');
            }}
            className="px-4 py-2 rounded-lg bg-[#0f4c81] text-white text-xs font-semibold"
          >
            Save Pricing Tiers
          </button>
        </div>
      )}

      {activeTab === 'courses' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-bold">My Authored Courses</h2>
            <div className="flex gap-2">
              <button type="button" onClick={handleBulkPublish} className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold">
                Bulk Publish ({selectedCourseIds.length})
              </button>
              <button type="button" onClick={() => setNewCourseOpen(true)} className="px-4 py-2 rounded-lg bg-[#0f4c81] text-white text-xs font-semibold">
                + New Course
              </button>
            </div>
          </div>
          <DataTable
            rows={courses}
            searchKeys={['title', 'category', 'status']}
            columns={[
              {
                key: 'sel',
                label: 'Sel',
                render: (c) => (
                  <input
                    type="checkbox"
                    checked={selectedCourseIds.includes(c.id)}
                    onChange={(e) => setSelectedCourseIds((prev) => (e.target.checked ? [...prev, c.id] : prev.filter((x) => x !== c.id)))}
                  />
                ),
              },
              { key: 'title', label: 'Course Title' },
              { key: 'category', label: 'Category' },
              { key: 'status', label: 'Status' },
              { key: 'price', label: 'Price', align: 'right', render: (c) => formatCurrency(c.price) },
              { key: 'enrolled_count', label: 'Enrolled', align: 'right' },
              {
                key: 'actions',
                label: 'Studio',
                align: 'right',
                render: (c) => (
                  <button
                    type="button"
                    onClick={async () => {
                      await loadCurriculum(c.id);
                      setActiveTab('courseBuilder');
                    }}
                    className="px-3 py-1 rounded bg-[#0f4c81] text-white text-xs font-semibold"
                  >
                    Open Builder
                  </button>
                ),
              },
            ]}
          />
        </div>
      )}

      {activeTab === 'courseBuilder' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <select
                value={editingCourseId || ''}
                onChange={(e) => loadCurriculum(Number(e.target.value))}
                className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-semibold"
              >
                {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
              </select>
              {curriculum?.course && (
                <select
                  value={curriculum.course.status || 'draft'}
                  onChange={async (e) => {
                    await api(`/expert/courses/${curriculum.course.id}`, { method: 'PUT', body: { status: e.target.value } });
                    notify(`Course status: ${e.target.value}`, 'success');
                    loadCurriculum(curriculum.course.id);
                    loadAll();
                  }}
                  className="px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-semibold"
                >
                  <option value="draft">Draft</option>
                  <option value="published">Published</option>
                  <option value="archived">Archived</option>
                </select>
              )}
            </div>
            <button type="button" onClick={() => setNewModuleOpen(true)} className="px-4 py-2 rounded-lg bg-[#0f4c81] text-white text-xs font-semibold">
              + Add Module
            </button>
          </div>

          <div className="space-y-3">
            {(curriculum?.modules || []).map((m) => (
              <div key={m.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-bold text-sm">{m.title}</h3>
                    {m.description && <p className="text-xs text-slate-500">{m.description}</p>}
                  </div>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => setNewLessonModuleId(m.id)} className="px-2.5 py-1 rounded bg-teal-600 text-white text-xs font-semibold">
                      + Lesson
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await api(`/expert/courses/${curriculum!.course.id}/modules/${m.id}`, { method: 'DELETE' });
                        loadCurriculum(curriculum!.course.id);
                      }}
                      className="px-2.5 py-1 rounded border border-red-300 text-red-600 text-xs"
                    >
                      Remove
                    </button>
                  </div>
                </div>
                <div className="divide-y divide-slate-100 dark:divide-slate-800 border-t border-slate-100 dark:border-slate-800">
                  {(m.lessons || []).map((l: any) => (
                    <div key={l.id} className="py-2 flex items-center justify-between text-xs">
                      <span>{l.title} · <span className="text-slate-500 uppercase">{l.lesson_type || 'video'}</span></span>
                      <button
                        type="button"
                        onClick={async () => {
                          await api(`/expert/courses/${curriculum!.course.id}/lessons/${l.id}`, { method: 'DELETE' });
                          loadCurriculum(curriculum!.course.id);
                        }}
                        className="text-red-500"
                      >
                        Delete
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'learnerSupport' && (
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="space-y-3">
            <h2 className="text-lg font-bold">Student Assignment Submissions & Rubric Grading</h2>
            {submissions.length === 0 ? (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 text-xs text-slate-500">
                No assignment submissions yet for your authored courses.
              </div>
            ) : (
              submissions.map((s) => (
                <div key={s.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <strong>{s.user_name} · {s.lesson_title}</strong>
                    <span className="font-mono text-teal-600">{s.status === 'graded' ? `Graded (${s.score}%)` : 'Pending Grade'}</span>
                  </div>
                  <p className="text-xs text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-950 p-2.5 rounded border border-slate-200 dark:border-slate-800">
                    {s.submission_text}
                  </p>
                  <form
                    className="grid sm:grid-cols-4 gap-2"
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const fd = new FormData(e.currentTarget);
                      await api(`/expert/assignments/${s.id}/grade`, {
                        method: 'PUT',
                        body: { score: Number(fd.get('score')), feedback: fd.get('feedback') },
                      });
                      notify('Assignment graded & feedback sent', 'success');
                      loadAll();
                    }}
                  >
                    <input
                      name="score"
                      type="number"
                      min={0}
                      max={100}
                      defaultValue={s.score ?? 92}
                      placeholder="Score"
                      className="px-2.5 py-1.5 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                    <input
                      name="feedback"
                      defaultValue={s.feedback || ''}
                      placeholder="Rubric feedback for learner..."
                      className="sm:col-span-2 px-2.5 py-1.5 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                    <button type="submit" className="px-3 py-1.5 rounded bg-[#0f4c81] text-white text-xs font-semibold">
                      Save Grade
                    </button>
                  </form>
                </div>
              ))
            )}
          </div>

          <div className="space-y-3">
            <h2 className="text-lg font-bold">Learner Office Hours & Support Requests</h2>
            {supportRequests.length === 0 ? (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 text-xs text-slate-500">
                No open learner support requests right now.
              </div>
            ) : (
              supportRequests.map((r) => (
                <div key={r.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <strong>{r.user_name} · {r.category}</strong>
                    <span className="uppercase text-[10px] font-semibold text-teal-600">{r.status}</span>
                  </div>
                  <div className="text-xs text-slate-700 dark:text-slate-200">{r.topic}</div>
                  <div className="text-[11px] text-slate-500">{r.course_title} · Format: {r.preferred_format}</div>
                  <form
                    className="grid sm:grid-cols-4 gap-2"
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const fd = new FormData(e.currentTarget);
                      await api(`/learning-support/requests/${r.id}`, {
                        method: 'PUT',
                        body: { status: fd.get('status'), response_note: fd.get('response_note') },
                      });
                      notify('Support response published to learner', 'success');
                      loadAll();
                    }}
                  >
                    <select name="status" defaultValue={r.status || 'scheduled'} className="px-2 py-1.5 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950">
                      <option value="open">Open</option>
                      <option value="scheduled">Scheduled</option>
                      <option value="resolved">Resolved</option>
                    </select>
                    <input
                      name="response_note"
                      defaultValue={r.response_note || ''}
                      placeholder="Reply, office-hour link, or study guidance..."
                      className="sm:col-span-2 px-2.5 py-1.5 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                    <button type="submit" className="px-3 py-1.5 rounded bg-teal-600 text-white text-xs font-semibold">
                      Respond
                    </button>
                  </form>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {activeTab === 'courseAnalytics' && (
        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold">Course Performance Analytics</h2>
            <button
              type="button"
              onClick={() => {
                const lines = ['id,title,enrolled,completion_pct,revenue', ...(courseAnalytics?.courses || []).map((c: any) => `${c.id},"${c.title}",${c.enrolled},${c.completion_pct},${c.revenue}`)];
                downloadTextFile('expert-course-analytics.csv', lines.join('\n'));
                notify('Course analytics CSV downloaded', 'success');
              }}
              className="px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold"
            >
              Export Course CSV
            </button>
          </div>
          <DataTable
            rows={courseAnalytics?.courses || []}
            columns={[
              { key: 'title', label: 'Course' },
              { key: 'enrolled', label: 'Enrolled', align: 'right' },
              { key: 'completion_pct', label: 'Completion', align: 'right', render: (c) => `${c.completion_pct}%` },
              { key: 'avg_rating', label: 'Rating', align: 'right', render: (c) => `${c.avg_rating} ★` },
              { key: 'revenue', label: 'Revenue', align: 'right', render: (c) => formatCurrency(c.revenue) },
            ]}
          />
        </div>
      )}

      {activeTab === 'questions' && (
        <div className="space-y-3">
          <h2 className="text-xl font-bold">Learner Q&A Inbox</h2>
          {questions.map((q) => (
            <div key={q.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-2">
              <div className="text-sm font-bold">{q.question}</div>
              <form
                className="flex gap-2"
                onSubmit={async (e) => {
                  e.preventDefault();
                  const fd = new FormData(e.currentTarget);
                  await api(`/expert/questions/${q.id}/answer`, { method: 'PUT', body: { answer: fd.get('answer') } });
                  notify('Answer published', 'success');
                  loadAll();
                }}
              >
                <input name="answer" defaultValue={q.answer || ''} placeholder="Write your expert answer..." className="flex-1 px-3 py-1.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
                <button type="submit" className="px-3.5 py-1.5 rounded-lg bg-[#0f4c81] text-white text-xs font-semibold">Publish Answer</button>
              </form>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'portfolio' && (
        <div className="space-y-4">
          <h2 className="text-xl font-bold">Portfolio Case Studies</h2>
          <form
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 grid sm:grid-cols-3 gap-3"
            onSubmit={async (e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              await api('/expert/portfolio', { method: 'POST', body: { title: fd.get('title'), outcome: fd.get('outcome') } });
              e.currentTarget.reset();
              notify('Case study added', 'success');
              loadAll();
            }}
          >
            <input name="title" required placeholder="Case study title" className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
            <input name="outcome" required placeholder="Measured business outcome" className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
            <button type="submit" className="px-4 py-2 rounded-lg bg-[#0f4c81] text-white text-xs font-semibold">+ Add Portfolio Item</button>
          </form>
          <div className="grid md:grid-cols-2 gap-4">
            {portfolio.map((p) => (
              <div key={p.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex justify-between items-start">
                <div>
                  <h4 className="font-bold text-sm">{p.title}</h4>
                  <p className="text-xs text-slate-500 mt-1">{p.outcome || p.description}</p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await api(`/expert/portfolio/${p.id}`, { method: 'DELETE' });
                    loadAll();
                  }}
                  className="text-xs text-red-600"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'reviews' && (
        <div className="space-y-3">
          <h2 className="text-xl font-bold">Client Reviews & Replies</h2>
          {reviews.map((r) => (
            <div key={r.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-2">
              <div className="flex justify-between text-xs text-slate-500">
                <strong>{r.author_name}</strong>
                <span>{r.rating} ★</span>
              </div>
              <p className="text-sm">{r.comment}</p>
              <form
                className="flex gap-2"
                onSubmit={async (e) => {
                  e.preventDefault();
                  const fd = new FormData(e.currentTarget);
                  await api(`/expert/reviews/${r.id}/reply`, { method: 'POST', body: { reply: fd.get('reply') } });
                  notify('Reply posted', 'success');
                  loadAll();
                }}
              >
                <input name="reply" defaultValue={r.reply || ''} placeholder="Reply to client review..." className="flex-1 px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
                <button type="submit" className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold">Reply</button>
              </form>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'earnings' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <h2 className="text-lg font-bold">Request Payout Withdrawal</h2>
            <form
              className="flex flex-wrap gap-3"
              onSubmit={async (e) => {
                e.preventDefault();
                const fd = new FormData(e.currentTarget);
                try {
                  await api('/expert/withdrawals', {
                    method: 'POST',
                    body: { amount: Number(fd.get('amount')), method: fd.get('method') },
                  });
                  notify('Withdrawal submitted', 'success');
                  loadAll();
                } catch (err: any) {
                  notify(err.message || 'Withdrawal failed', 'error');
                }
              }}
            >
              <input name="amount" type="number" min={50} defaultValue={100} required className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
              <select name="method" className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950">
                <option value="bank_transfer">Bank Wire (ACH/SWIFT)</option>
                <option value="stripe">Stripe Express</option>
                <option value="mpesa">M-Pesa Mobile</option>
              </select>
              <button type="submit" className="px-4 py-2 rounded-lg bg-[#0f4c81] text-white text-xs font-semibold">Request Withdrawal</button>
            </form>
            <div className="text-xs text-slate-500 dark:text-slate-400">Display currency: <strong>{currency}</strong> · Minimum payout threshold: <strong>{formatCurrency(50)}</strong></div>
          </div>
          <DataTable
            rows={withdrawals}
            columns={[
              { key: 'id', label: 'ID' },
              { key: 'method', label: 'Method' },
              { key: 'amount', label: 'Amount', align: 'right', render: (w) => formatCurrency(w.amount) },
              { key: 'status', label: 'Status' },
              { key: 'created_at', label: 'Date', render: (w) => formatDate(w.created_at) },
            ]}
          />
        </div>
      )}

      {activeTab === 'consultAnalytics' && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="Completed Sessions" value={consultAnalytics?.stats?.completed_sessions || 0} />
          <StatCard label="Unique Clients" value={consultAnalytics?.stats?.unique_clients || 0} />
          <StatCard label="Avg Duration" value={`${Math.round(consultAnalytics?.stats?.avg_duration || 30)} min`} />
          <StatCard label="Cancellations" value={consultAnalytics?.stats?.cancelled || 0} />
        </div>
      )}

      {activeTab === 'profile' && (
        <div className="max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold">Multi-Domain Public Advisor Profile</h2>
            <button type="button" onClick={() => setPublicPreviewOpen(true)} className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold">
              Preview Public Card
            </button>
          </div>
          <form
            className="space-y-3"
            onSubmit={async (e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              const splitCsv = (v: FormDataEntryValue | null) =>
                String(v || '')
                  .split(',')
                  .map((s) => s.trim())
                  .filter(Boolean);
              await api('/expert/profile', {
                method: 'PUT',
                body: {
                  domain_category: fd.get('domain_category'),
                  specialization: fd.get('specialization'),
                  hourly_rate: Number(fd.get('hourly_rate')),
                  bio: fd.get('bio'),
                  subfields: splitCsv(fd.get('subfields')),
                  decision_frameworks: splitCsv(fd.get('decision_frameworks')),
                  credentials: splitCsv(fd.get('credentials')),
                  languages: splitCsv(fd.get('languages')),
                  instant_available: fd.get('instant_available') === 'on',
                },
              });
              notify('Expert profile updated across marketplace', 'success');
              refreshUser();
            }}
          >
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-semibold text-slate-500">Primary Advisory Domain</label>
                <select
                  name="domain_category"
                  defaultValue={user?.domain_category || CONSULTATION_DOMAINS[5]}
                  className="w-full mt-1 px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  {CONSULTATION_DOMAINS.map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
              <div>
                <label className="text-[11px] font-semibold text-slate-500">Hourly Rate ($)</label>
                <input
                  name="hourly_rate"
                  type="number"
                  defaultValue={user?.hourly_rate || 120}
                  className="w-full mt-1 px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-500">Specialization Headline</label>
              <input name="specialization" defaultValue={user?.specialization || ''} placeholder="Specialization" className="w-full mt-1 px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-semibold text-slate-500">Subfields (comma-separated)</label>
                <input name="subfields" defaultValue={(user?.subfields || []).join(', ')} className="w-full mt-1 px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-slate-500">Decision Frameworks (comma-separated)</label>
                <input name="decision_frameworks" defaultValue={(user?.decision_frameworks || []).join(', ')} className="w-full mt-1 px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
              </div>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-semibold text-slate-500">Verified Credentials</label>
                <input name="credentials" defaultValue={(user?.credentials || []).join(', ')} className="w-full mt-1 px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-slate-500">Languages</label>
                <input name="languages" defaultValue={(user?.languages || ['English']).join(', ')} className="w-full mt-1 px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
              </div>
            </div>
            <textarea name="bio" rows={3} defaultValue={user?.bio || ''} className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
            <label className="flex items-center gap-2 text-xs font-medium">
              <input name="instant_available" type="checkbox" defaultChecked={Boolean(user?.instant_available)} />
              Available for Instant Live Decision Consultations
            </label>
            <button type="submit" className="px-4 py-2 rounded-lg bg-[#0f4c81] text-white text-xs font-semibold">Save Profile</button>
          </form>
        </div>
      )}

      {/* New Course Modal */}
      <Modal open={newCourseOpen} title="Create E-School Course" onClose={() => setNewCourseOpen(false)}>
        <form
          className="space-y-3"
          onSubmit={async (e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            await api('/expert/courses', {
              method: 'POST',
              body: {
                title: fd.get('title'),
                category: fd.get('category'),
                level: fd.get('level'),
                price: Number(fd.get('price')),
                course_type: fd.get('course_type'),
                description: fd.get('description'),
              },
            });
            notify('Course draft created', 'success');
            setNewCourseOpen(false);
            loadAll();
          }}
        >
          <input name="title" required placeholder="Course title" className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
          <select name="category" className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950">
            {EH_CONFIG.CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <div className="grid grid-cols-3 gap-2">
            <select name="level" className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950">
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>
            <select name="course_type" className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950">
              <option value="self_paced">Self-Paced</option>
              <option value="cohort">Live Cohort</option>
            </select>
            <input name="price" type="number" defaultValue={149} required className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
          </div>
          <textarea name="description" rows={3} placeholder="Course summary..." className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
          <button type="submit" className="px-4 py-2 rounded-lg bg-[#0f4c81] text-white text-xs font-semibold">Create Course</button>
        </form>
      </Modal>

      {/* Add Module Modal */}
      <Modal open={newModuleOpen} title="Add Module" onClose={() => setNewModuleOpen(false)}>
        <form
          className="space-y-3"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!curriculum?.course) return;
            const fd = new FormData(e.currentTarget);
            await api(`/expert/courses/${curriculum.course.id}/modules`, {
              method: 'POST',
              body: { title: fd.get('title'), description: fd.get('description') },
            });
            notify('Module added', 'success');
            setNewModuleOpen(false);
            loadCurriculum(curriculum.course.id);
          }}
        >
          <input name="title" required placeholder="Module title" className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
          <textarea name="description" rows={2} placeholder="Learning objectives" className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
          <button type="submit" className="px-4 py-2 rounded-lg bg-[#0f4c81] text-white text-xs font-semibold">Save Module</button>
        </form>
      </Modal>

      {/* Add Lesson Modal */}
      <Modal open={!!newLessonModuleId} title="Add Lesson to Module" onClose={() => setNewLessonModuleId(null)}>
        <form
          className="space-y-3"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!curriculum?.course || !newLessonModuleId) return;
            const fd = new FormData(e.currentTarget);
            await api(`/expert/courses/${curriculum.course.id}/lessons`, {
              method: 'POST',
              body: {
                module_id: newLessonModuleId,
                title: fd.get('title'),
                lesson_type: fd.get('lesson_type'),
                duration_minutes: Number(fd.get('duration_minutes')),
                content: fd.get('content'),
              },
            });
            notify('Lesson added', 'success');
            setNewLessonModuleId(null);
            loadCurriculum(curriculum.course.id);
          }}
        >
          <input name="title" required placeholder="Lesson title" className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
          <div className="grid grid-cols-2 gap-2">
            <select name="lesson_type" className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950">
              <option value="video">Video</option>
              <option value="reading">Reading</option>
              <option value="quiz">Interactive Quiz</option>
              <option value="assignment">Assignment</option>
            </select>
            <input name="duration_minutes" type="number" defaultValue={15} className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
          </div>
          <textarea name="content" rows={3} placeholder="Lesson transcript or prompt..." className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
          <button type="submit" className="px-4 py-2 rounded-lg bg-[#0f4c81] text-white text-xs font-semibold">Add Lesson</button>
        </form>
      </Modal>

      <Modal open={publicPreviewOpen} title="Public Advisor Card Preview" onClose={() => setPublicPreviewOpen(false)}>
        <div className="flex items-start gap-4">
          <img
            src={user?.avatar || '/src/assets/images/expert_portrait_one_1796570631672.jpg'}
            alt={user?.name || 'Expert portrait'}
            referrerPolicy="no-referrer"
            className="w-20 h-20 rounded-xl object-cover bg-slate-200 dark:bg-slate-800"
          />
          <div className="space-y-1 text-sm">
            <div className="text-[11px] font-semibold uppercase text-slate-500">{user?.domain_category || 'Multi-Domain Advisory'}</div>
            <h3 className="font-bold text-base">{user?.name}</h3>
            <div className="text-xs text-teal-600 font-semibold">{user?.specialization}</div>
            <p className="text-xs text-slate-600 dark:text-slate-300">{user?.bio}</p>
            {(user?.decision_frameworks || []).length > 0 && (
              <div className="text-[11px] text-slate-500">Frameworks: {(user?.decision_frameworks || []).join(' · ')}</div>
            )}
            <div className="text-xs font-mono pt-1">{formatCurrency(user?.hourly_rate || 120)}/hr · {user?.average_rating || 4.9} ★</div>
          </div>
        </div>
      </Modal>

      <ConsultationModal consultation={activeConsult} onClose={() => setActiveConsult(null)} onUpdated={loadAll} />
    </AppShell>
  );
}
