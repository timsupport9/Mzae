import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AppShell, DataTable, Modal, StatCard, type NavItem } from '../components/ui';
import { BarChart, ProgressRing } from '../components/Charts';
import { api, downloadTextFile, formatCurrency, formatDate } from '../services/api';
import { useApp } from '../context/AppContext';
import { CoursePlayerModal } from '../components/CoursePlayerModal';
import { ConsultationModal } from '../components/ConsultationModal';
import { CONSULTATION_DOMAINS } from '../types';

const LEARNER_NAV: NavItem[] = [
  { id: 'overview', label: 'Overview', group: 'Learning' },
  { id: 'eschool', label: 'E-School Catalog', group: 'Learning' },
  { id: 'mylearning', label: 'My Learning', group: 'Learning' },
  { id: 'studySupport', label: 'Study Hub & Support', group: 'Learning' },
  { id: 'paths', label: 'Learning Paths & Bundles', group: 'Learning' },
  { id: 'wishlist', label: 'Wishlist', group: 'Learning' },
  { id: 'certificates', label: 'Certificates', group: 'Credentials' },
  { id: 'badges', label: 'Achievements & XP', group: 'Credentials' },
  { id: 'events', label: 'Live Events', group: 'Credentials' },
  { id: 'experts', label: 'Find Experts', group: 'Advisory' },
  { id: 'consultations', label: 'My Consultations', group: 'Advisory' },
  { id: 'shortlist', label: 'Shortlisted Experts', group: 'Advisory' },
  { id: 'packages', label: 'Session Packages', group: 'Advisory' },
  { id: 'wallet', label: 'Wallet & Billing', group: 'Account' },
  { id: 'transactions', label: 'Transactions', group: 'Account' },
  { id: 'refunds', label: 'Refund Requests', group: 'Account' },
  { id: 'tickets', label: 'Support & Claims', group: 'Account' },
  { id: 'profile', label: 'Profile & Privacy', group: 'Account' },
];

export function LearnerDashboard() {
  const { user, activeTab, setActiveTab, notify, refreshUser, currency } = useApp();
  const [courses, setCourses] = useState<any[]>([]);
  const [enrollments, setEnrollments] = useState<any[]>([]);
  const [wishlist, setWishlist] = useState<any[]>([]);
  const [paths, setPaths] = useState<any[]>([]);
  const [bundles, setBundles] = useState<any[]>([]);
  const [certificates, setCertificates] = useState<any[]>([]);
  const [badges, setBadges] = useState<any[]>([]);
  const [xp, setXp] = useState<any>({ xp: 0, current_streak: 0, longest_streak: 0, level: 1 });
  const [events, setEvents] = useState<any[]>([]);
  const [experts, setExperts] = useState<any[]>([]);
  const [consultations, setConsultations] = useState<any[]>([]);
  const [shortlist, setShortlist] = useState<any[]>([]);
  const [packages, setPackages] = useState<any[]>([]);
  const [wallet, setWallet] = useState<any>({ balance: 0, ledger: [] });
  const [transactions, setTransactions] = useState<any[]>([]);
  const [refunds, setRefunds] = useState<any[]>([]);
  const [tickets, setTickets] = useState<any[]>([]);

  // Comprehensive Learning & Support state
  const [studyPlan, setStudyPlan] = useState<any>({
    weekly_hours_goal: 5,
    preferred_days: ['Mon', 'Wed', 'Sat'],
    daily_minutes: 30,
    learning_style: 'Mixed video + quizzes',
    reminder_time: '18:30',
    streak_freeze_available: 1,
    focus_minutes_logged: 0,
  });
  const [accommodations, setAccommodations] = useState<any>({
    dyslexia_font: false,
    extended_time_pct: 0,
    captions_required: true,
    high_contrast: false,
    study_reminders: true,
  });
  const [studyGroups, setStudyGroups] = useState<any[]>([]);
  const [supportRequests, setSupportRequests] = useState<any[]>([]);

  // Focus Pomodoro timer
  const [focusDurationMin, setFocusDurationMin] = useState(25);
  const [timerSec, setTimerSec] = useState(25 * 60);
  const [timerRunning, setTimerRunning] = useState(false);

  // Filters
  const [courseSearch, setCourseSearch] = useState('');
  const [courseLevel, setCourseLevel] = useState('all');
  const [couponCode, setCouponCode] = useState('');
  const [expertSearch, setExpertSearch] = useState('');
  const [expertDomain, setExpertDomain] = useState('all');
  const [expertLang, setExpertLang] = useState('all');
  const [onlyInstant, setOnlyInstant] = useState(false);

  // Modals & Booking context
  const [playingCourseId, setPlayingCourseId] = useState<number | null>(null);
  const [activeConsult, setActiveConsult] = useState<any | null>(null);
  const [bookingExpert, setBookingExpert] = useState<any | null>(null);
  const [expertSlots, setExpertSlots] = useState<any[]>([]);
  const [expertTiers, setExpertTiers] = useState<any[]>([]);
  const [matchOpen, setMatchOpen] = useState(false);
  const [matchResult, setMatchResult] = useState<any[]>([]);

  const loadAll = useCallback(async () => {
    const safe = <T,>(p: string) => api<T>(p).catch(() => null);
    const [co, en, wl, pt, bn, ct, bd, x, ev, ex, cs, sh, pk, wa, tx, rf, tk, sp, acc, sg, sr] = await Promise.all([
      safe<{ courses: any[] }>('/eschool/courses'),
      safe<{ enrollments: any[] }>('/user/enrollments'),
      safe<{ items: any[] }>('/user/wishlist'),
      safe<{ paths: any[] }>('/user/learning-paths'),
      safe<{ bundles: any[] }>('/user/bundles'),
      safe<{ certificates: any[] }>('/user/certificates'),
      safe<{ badges: any[] }>('/user/badges'),
      safe<any>('/user/xp'),
      safe<{ events: any[] }>('/common/events'),
      safe<{ experts: any[] }>('/user/experts'),
      safe<{ consultations: any[] }>('/common/consultations'),
      safe<{ shortlist: any[] }>('/user/shortlist'),
      safe<{ packages: any[] }>('/user/packages'),
      safe<any>('/user/wallet'),
      safe<{ transactions: any[] }>('/user/transactions'),
      safe<{ refunds: any[] }>('/user/refunds'),
      safe<{ tickets: any[] }>('/user/tickets'),
      safe<{ plan: any }>('/user/study-plan'),
      safe<{ accommodations: any }>('/user/accommodations'),
      safe<{ groups: any[] }>('/learning-support/study-groups'),
      safe<{ requests: any[] }>('/learning-support/requests'),
    ]);
    if (co) setCourses((co.courses || []).filter((c) => c.status === 'published'));
    if (en) setEnrollments(en.enrollments || []);
    if (wl) setWishlist(wl.items || []);
    if (pt) setPaths(pt.paths || []);
    if (bn) setBundles(bn.bundles || []);
    if (ct) setCertificates(ct.certificates || []);
    if (bd) setBadges(bd.badges || []);
    if (x) setXp(x);
    if (ev) setEvents(ev.events || []);
    if (ex) setExperts(ex.experts || []);
    if (cs) setConsultations((cs.consultations || []).filter((c) => c.user_id === user?.id));
    if (sh) setShortlist(sh.shortlist || []);
    if (pk) setPackages(pk.packages || []);
    if (wa) setWallet(wa);
    if (tx) setTransactions(tx.transactions || []);
    if (rf) setRefunds(rf.refunds || []);
    if (tk) setTickets(tk.tickets || []);
    if (sp?.plan) setStudyPlan(sp.plan);
    if (acc?.accommodations) setAccommodations(acc.accommodations);
    if (sg) setStudyGroups(sg.groups || []);
    if (sr) setSupportRequests(sr.requests || []);
  }, [user?.id]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  // Focus timer countdown
  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setTimerSec((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          api('/user/study-plan/log-focus', { method: 'POST', body: { minutes: focusDurationMin } })
            .then(() => {
              notify(`Focus block completed (+${focusDurationMin} mins logged)`, 'success');
              loadAll();
            })
            .catch(() => {});
          return focusDurationMin * 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning, focusDurationMin, loadAll, notify]);

  // Load slots & tiers when opening booking modal
  useEffect(() => {
    if (!bookingExpert) {
      setExpertSlots([]);
      setExpertTiers([]);
      return;
    }
    Promise.all([
      api<{ slots: any[] }>(`/experts/${bookingExpert.id}/slots`).catch(() => ({ slots: [] })),
      api<{ tiers: any[] }>(`/experts/${bookingExpert.id}/tiers`).catch(() => ({ tiers: [] })),
    ]).then(([sl, tr]) => {
      setExpertSlots((sl.slots || []).filter((s) => s.status !== 'booked'));
      setExpertTiers(tr.tiers || []);
    });
  }, [bookingExpert]);

  const filteredCourses = useMemo(() => {
    const q = courseSearch.trim().toLowerCase();
    return courses.filter((c) => {
      const okQ = !q || c.title.toLowerCase().includes(q) || (c.category || '').toLowerCase().includes(q);
      const okL = courseLevel === 'all' || (c.level || '').toLowerCase() === courseLevel.toLowerCase();
      return okQ && okL;
    });
  }, [courses, courseSearch, courseLevel]);

  const availableLanguages = useMemo(() => {
    const set = new Set<string>();
    experts.forEach((e) => (e.languages || ['English']).forEach((l: string) => set.add(l)));
    return ['all', ...Array.from(set)];
  }, [experts]);

  const filteredExperts = useMemo(() => {
    const q = expertSearch.trim().toLowerCase();
    return experts.filter((e) => {
      const domainOk = expertDomain === 'all' || (e.domain_category || '').toLowerCase() === expertDomain.toLowerCase();
      const langOk = expertLang === 'all' || (e.languages || ['English']).some((l: string) => l.toLowerCase() === expertLang.toLowerCase());
      const instOk = !onlyInstant || Boolean(e.instant_available);
      const hay = `${e.name} ${e.specialization || ''} ${e.domain_category || ''} ${(e.subfields || []).join(' ')} ${(e.decision_frameworks || []).join(' ')} ${e.bio || ''}`.toLowerCase();
      const qOk = !q || hay.includes(q);
      return domainOk && langOk && instOk && qOk;
    });
  }, [experts, expertSearch, expertDomain, expertLang, onlyInstant]);

  const enrolledSet = useMemo(() => new Set(enrollments.map((e) => e.course_id)), [enrollments]);
  const wishSet = useMemo(() => new Set(wishlist.map((w) => w.course_id)), [wishlist]);
  const shortlistSet = useMemo(() => new Set(shortlist.map((s) => s.expert_id || s.id)), [shortlist]);

  const formatClock = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <AppShell title="Learner Workspace" navItems={LEARNER_NAV}>
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard label="Experience Points" value={`${xp.xp || 0} XP`} meta={`Level ${xp.level || 1} · ${xp.current_streak || 0}-day streak`} />
            <StatCard label="Study Focus Logged" value={`${studyPlan.focus_minutes_logged || 0} min`} meta={`Goal: ${studyPlan.weekly_hours_goal || 5} hrs/week`} />
            <StatCard label="Wallet Balance" value={formatCurrency(wallet.balance)} meta={`${packages.length} session package(s)`} />
            <StatCard label="Advisory Sessions" value={consultations.length} meta={`${certificates.length} earned certificates`} />
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold">Continue Learning</h2>
                <button type="button" onClick={() => setActiveTab('studySupport')} className="text-xs font-semibold text-[#0f4c81] dark:text-sky-400">
                  Open Study Hub
                </button>
              </div>
              {enrollments.length === 0 ? (
                <p className="text-sm text-slate-500">Enroll in a course from the E-School Catalog to begin.</p>
              ) : (
                enrollments.map((e) => (
                  <div key={e.id} className="flex items-center justify-between gap-4 p-3 rounded-lg border border-slate-200 dark:border-slate-800">
                    <div className="flex items-center gap-3 min-w-0">
                      <ProgressRing value={e.progress || 0} size={48} />
                      <div className="min-w-0">
                        <div className="font-semibold text-sm truncate">{e.title}</div>
                        <div className="text-xs text-slate-500">{e.enrollment_type || 'self_paced'} · {e.progress || 0}% complete</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPlayingCourseId(e.course_id)}
                      className="px-3 py-1.5 rounded-lg bg-[#0f4c81] text-white text-xs font-semibold shrink-0"
                    >
                      Resume
                    </button>
                  </div>
                ))
              )}
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold">Course Progress Overview</h2>
                <button type="button" onClick={() => setActiveTab('experts')} className="text-xs font-semibold text-teal-600 dark:text-teal-400">
                  Book Decision Advisory
                </button>
              </div>
              <BarChart data={enrollments.map((e) => ({ label: e.title, value: Number(e.progress || 0) }))} valueSuffix="%" />
            </div>
          </div>
        </div>
      )}

      {activeTab === 'eschool' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-bold">E-School Catalog</h2>
            <div className="flex flex-wrap gap-2">
              <input
                value={courseSearch}
                onChange={(e) => setCourseSearch(e.target.value)}
                placeholder="Search courses or topics..."
                className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
              />
              <select
                value={courseLevel}
                onChange={(e) => setCourseLevel(e.target.value)}
                className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
              >
                <option value="all">All Levels</option>
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
              <input
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value)}
                placeholder="Promo code (optional)"
                className="w-40 px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono uppercase"
              />
            </div>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredCourses.map((c) => {
              const enrolled = enrolledSet.has(c.id);
              const wished = wishSet.has(c.id);
              return (
                <div key={c.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-teal-600 dark:text-teal-400">
                      {c.category} · {c.level || 'Intermediate'}
                    </div>
                    <h3 className="font-bold text-base">{c.title}</h3>
                    <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">{c.description}</p>
                    <div className="text-xs text-slate-500 pt-1">
                      By {c.expert_name} · {c.average_rating || 4.8} ★ · <span className="font-semibold tabular-nums">{formatCurrency(c.price)}</span>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {enrolled ? (
                      <button type="button" onClick={() => setPlayingCourseId(c.id)} className="flex-1 py-2 rounded-lg bg-teal-600 text-white text-xs font-semibold">
                        Open Player
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              const res = await api<{ paid: number; discount: number }>('/eschool/enroll', {
                                method: 'POST',
                                body: { course_id: c.id, coupon_code: couponCode || undefined },
                              });
                              notify(`Enrolled (${formatCurrency(res.paid)} paid)`, 'success');
                              loadAll();
                            } catch (err: any) {
                              notify(err.message || 'Enrollment failed', 'error');
                            }
                          }}
                          className="flex-1 py-2 rounded-lg bg-[#0f4c81] text-white text-xs font-semibold"
                        >
                          Enroll
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await api(`/eschool/courses/${c.id}/start-trial`, { method: 'POST' });
                            notify('Free trial unlocked', 'success');
                            loadAll();
                          }}
                          className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold"
                        >
                          Trial
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={async () => {
                        await api('/user/wishlist/toggle', { method: 'POST', body: { course_id: c.id } });
                        loadAll();
                      }}
                      className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs"
                    >
                      {wished ? 'Saved' : 'Save'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {activeTab === 'mylearning' && (
        <div className="space-y-4">
          <h2 className="text-xl font-bold">My Enrolled Courses</h2>
          <div className="grid md:grid-cols-2 gap-4">
            {enrollments.map((e) => (
              <div key={e.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <ProgressRing value={e.progress || 0} />
                  <div>
                    <h3 className="font-bold text-sm">{e.title}</h3>
                    <div className="text-xs text-slate-500 mt-0.5">{e.progress || 0}% complete · Enrolled {formatDate(e.enrolled_at)}</div>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button type="button" onClick={() => setPlayingCourseId(e.course_id)} className="px-3.5 py-2 rounded-lg bg-[#0f4c81] text-white text-xs font-semibold">
                    Resume Course
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await api(`/user/enrollments/${e.id}/refund`, { method: 'POST', body: { reason: 'Requested via My Learning' } });
                      notify('Refund request submitted', 'success');
                      loadAll();
                    }}
                    className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs"
                  >
                    Refund
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'studySupport' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold">Comprehensive Study Hub & Learner Support</h2>
              <p className="text-xs text-slate-500">Manage study pacing, focus sprints, learning accommodations, peer circles, and live tutor assistance.</p>
            </div>
            <div className="text-xs font-semibold text-slate-500 tabular-nums">
              {studyPlan.focus_minutes_logged || 0} focus mins logged · {studyPlan.streak_freeze_available ?? 1} streak freeze(s)
            </div>
          </div>

          <div className="grid lg:grid-cols-3 gap-6">
            {/* Focus Pomodoro Timer */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-base">Focus Study Timer</h3>
                <select
                  value={focusDurationMin}
                  onChange={(e) => {
                    const mins = Number(e.target.value);
                    setTimerRunning(false);
                    setFocusDurationMin(mins);
                    setTimerSec(mins * 60);
                  }}
                  className="px-2.5 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  <option value={25}>25m Deep Study</option>
                  <option value={15}>15m Sprint</option>
                  <option value={45}>45m Deep Lab</option>
                </select>
              </div>
              <div className="py-5 text-center rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                <div className="text-4xl font-extrabold font-mono tabular-nums text-[#0f4c81] dark:text-sky-400">
                  {formatClock(timerSec)}
                </div>
                <div className="text-xs text-slate-500 mt-1">{timerRunning ? 'Focus session active' : 'Ready to start sprint'}</div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setTimerRunning((r) => !r)}
                  className="flex-1 py-2 rounded-lg bg-[#0f4c81] text-white text-xs font-semibold"
                >
                  {timerRunning ? 'Pause' : 'Start Focus'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTimerRunning(false);
                    setTimerSec(focusDurationMin * 60);
                  }}
                  className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold"
                >
                  Reset
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const res = await api<{ plan: any; xp: any }>('/user/study-plan/log-focus', {
                      method: 'POST',
                      body: { minutes: focusDurationMin },
                    });
                    setStudyPlan(res.plan);
                    if (res.xp) setXp((prev: any) => ({ ...prev, ...res.xp }));
                    setTimerRunning(false);
                    setTimerSec(focusDurationMin * 60);
                    notify(`Logged ${focusDurationMin}m focus session (+XP awarded)`, 'success');
                  }}
                  className="px-3 py-2 rounded-lg bg-teal-600 text-white text-xs font-semibold"
                >
                  Log Complete
                </button>
              </div>
            </div>

            {/* Study Plan Goal Editor */}
            <form
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3"
              onSubmit={async (e) => {
                e.preventDefault();
                const res = await api<{ plan: any }>('/user/study-plan', { method: 'PUT', body: studyPlan });
                setStudyPlan(res.plan);
                notify('Weekly study plan saved', 'success');
              }}
            >
              <h3 className="font-bold text-base">Personalized Study Cadence</h3>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-semibold text-slate-500">Weekly Goal (Hours)</label>
                  <input
                    type="number"
                    min={1}
                    max={40}
                    value={studyPlan.weekly_hours_goal || 5}
                    onChange={(e) => setStudyPlan({ ...studyPlan, weekly_hours_goal: Number(e.target.value) })}
                    className="w-full mt-1 px-2.5 py-1.5 text-sm rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-slate-500">Daily Target (Mins)</label>
                  <input
                    type="number"
                    min={10}
                    max={240}
                    value={studyPlan.daily_minutes || 30}
                    onChange={(e) => setStudyPlan({ ...studyPlan, daily_minutes: Number(e.target.value) })}
                    className="w-full mt-1 px-2.5 py-1.5 text-sm rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
              </div>
              <div>
                <label className="text-[11px] font-semibold text-slate-500">Preferred Study Days</label>
                <div className="flex flex-wrap gap-1.5 mt-1">
                  {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => {
                    const active = (studyPlan.preferred_days || []).includes(d);
                    return (
                      <button
                        key={d}
                        type="button"
                        onClick={() => {
                          const days = new Set(studyPlan.preferred_days || []);
                          if (days.has(d)) days.delete(d);
                          else days.add(d);
                          setStudyPlan({ ...studyPlan, preferred_days: Array.from(days) });
                        }}
                        className={`px-2 py-1 rounded text-xs font-semibold border ${
                          active
                            ? 'bg-[#0f4c81] text-white border-[#0f4c81]'
                            : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {d}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-semibold text-slate-500">Learning Modality</label>
                  <input
                    value={studyPlan.learning_style || ''}
                    onChange={(e) => setStudyPlan({ ...studyPlan, learning_style: e.target.value })}
                    className="w-full mt-1 px-2.5 py-1.5 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-slate-500">Reminder Time</label>
                  <input
                    type="time"
                    value={studyPlan.reminder_time || '18:30'}
                    onChange={(e) => setStudyPlan({ ...studyPlan, reminder_time: e.target.value })}
                    className="w-full mt-1 px-2.5 py-1.5 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
              </div>
              <button type="submit" className="w-full py-2 rounded-lg bg-[#0f4c81] text-white text-xs font-semibold">
                Save Study Plan
              </button>
            </form>

            {/* Accessibility & Learning Accommodations */}
            <form
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3"
              onSubmit={async (e) => {
                e.preventDefault();
                const res = await api<{ accommodations: any }>('/user/accommodations', { method: 'PUT', body: accommodations });
                setAccommodations(res.accommodations);
                await refreshUser();
                notify('Learning accommodations updated across E-School & Quizzes', 'success');
              }}
            >
              <h3 className="font-bold text-base">Accessibility & Accommodations</h3>
              <label className="flex items-center justify-between text-xs p-2 rounded-lg border border-slate-200 dark:border-slate-800">
                <span>Readable / Dyslexia-Friendly Spacing</span>
                <input
                  type="checkbox"
                  checked={Boolean(accommodations.dyslexia_font)}
                  onChange={(e) => setAccommodations({ ...accommodations, dyslexia_font: e.target.checked })}
                />
              </label>
              <label className="flex items-center justify-between text-xs p-2 rounded-lg border border-slate-200 dark:border-slate-800">
                <span>Always Show Transcripts & Captions</span>
                <input
                  type="checkbox"
                  checked={accommodations.captions_required !== false}
                  onChange={(e) => setAccommodations({ ...accommodations, captions_required: e.target.checked })}
                />
              </label>
              <label className="flex items-center justify-between text-xs p-2 rounded-lg border border-slate-200 dark:border-slate-800">
                <span>High-Contrast Reader Surface</span>
                <input
                  type="checkbox"
                  checked={Boolean(accommodations.high_contrast)}
                  onChange={(e) => setAccommodations({ ...accommodations, high_contrast: e.target.checked })}
                />
              </label>
              <div>
                <label className="text-[11px] font-semibold text-slate-500">Extended Quiz Time Allowance</label>
                <select
                  value={accommodations.extended_time_pct || 0}
                  onChange={(e) => setAccommodations({ ...accommodations, extended_time_pct: Number(e.target.value) })}
                  className="w-full mt-1 px-2.5 py-1.5 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  <option value={0}>Standard Timing (0%)</option>
                  <option value={25}>+25% Extended Time</option>
                  <option value={50}>+50% Extended Time</option>
                  <option value={100}>2x Extended Time</option>
                </select>
              </div>
              <button type="submit" className="w-full py-2 rounded-lg bg-[#0f4c81] text-white text-xs font-semibold">
                Save Accommodations
              </button>
            </form>
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            {/* Peer Study Circles */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
              <h3 className="font-bold text-base">Peer Study Circles & Reading Cohorts</h3>
              <div className="space-y-2.5">
                {studyGroups.map((g) => (
                  <div key={g.id} className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-semibold text-sm truncate">{g.name}</div>
                      <div className="text-xs text-slate-500 truncate">
                        {g.course_title} · {g.member_count || 1} members · Next: {formatDate(g.next_meetup)}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await api(`/learning-support/study-groups/${g.id}/toggle`, { method: 'POST' });
                        notify(g.joined ? 'Left study circle' : 'Joined study circle', 'success');
                        loadAll();
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold shrink-0 ${
                        g.joined ? 'border border-slate-300 dark:border-slate-700' : 'bg-teal-600 text-white'
                      }`}
                    >
                      {g.joined ? 'Joined' : 'Join Circle'}
                    </button>
                  </div>
                ))}
              </div>
              <form
                className="pt-3 border-t border-slate-200 dark:border-slate-800 grid sm:grid-cols-3 gap-2"
                onSubmit={async (e) => {
                  e.preventDefault();
                  const fd = new FormData(e.currentTarget);
                  await api('/learning-support/study-groups', {
                    method: 'POST',
                    body: { name: fd.get('name'), course_id: Number(fd.get('course_id')) },
                  });
                  e.currentTarget.reset();
                  notify('Study circle created', 'success');
                  loadAll();
                }}
              >
                <input
                  name="name"
                  required
                  placeholder="New study circle name..."
                  className="px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
                <select name="course_id" className="px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950">
                  {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
                </select>
                <button type="submit" className="px-3 py-2 rounded-lg bg-[#0f4c81] text-white text-xs font-semibold">
                  + Start Circle
                </button>
              </form>
            </div>

            {/* Live TA / Tutor Office Hours & Homework Support Desk */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
              <h3 className="font-bold text-base">Tutor & TA Office Hours Support Desk</h3>
              <form
                className="space-y-2.5"
                onSubmit={async (e) => {
                  e.preventDefault();
                  const fd = new FormData(e.currentTarget);
                  await api('/learning-support/requests', {
                    method: 'POST',
                    body: {
                      category: fd.get('category'),
                      course_title: fd.get('course_title'),
                      preferred_format: fd.get('preferred_format'),
                      topic: fd.get('topic'),
                    },
                  });
                  e.currentTarget.reset();
                  notify('Learning support request sent to mentors', 'success');
                  loadAll();
                }}
              >
                <div className="grid sm:grid-cols-3 gap-2">
                  <select name="category" className="px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950">
                    <option value="Concept Tutoring">Concept Tutoring</option>
                    <option value="Assignment Review">Assignment Review</option>
                    <option value="Exam Readiness">Exam Readiness</option>
                    <option value="Study Strategy">Study Strategy</option>
                    <option value="Accessibility Support">Accessibility Support</option>
                  </select>
                  <select name="course_title" className="px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950">
                    <option value="General Study Support">General Study Support</option>
                    {courses.map((c) => <option key={c.id} value={c.title}>{c.title}</option>)}
                  </select>
                  <select name="preferred_format" className="px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950">
                    <option value="15m TA Office Hours">15m TA Office Hours</option>
                    <option value="30m Deep Tutoring">30m Deep Tutoring</option>
                    <option value="Async Written Walkthrough">Async Written Walkthrough</option>
                  </select>
                </div>
                <div className="flex gap-2">
                  <input
                    name="topic"
                    required
                    placeholder="What concept, lab blocker, or study goal do you need help with?"
                    className="flex-1 px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                  <button type="submit" className="px-4 py-2 rounded-lg bg-teal-600 text-white text-xs font-semibold shrink-0">
                    Request Support
                  </button>
                </div>
              </form>

              <div className="space-y-2 max-h-64 overflow-y-auto pt-2 border-t border-slate-200 dark:border-slate-800">
                {supportRequests.map((r) => (
                  <div key={r.id} className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 text-xs space-y-1">
                    <div className="flex items-center justify-between font-semibold">
                      <span>{r.category} · {r.preferred_format}</span>
                      <span className="uppercase text-[10px] text-teal-600 dark:text-teal-400">{r.status}</span>
                    </div>
                    <div className="text-slate-700 dark:text-slate-200">{r.topic}</div>
                    <div className="text-[11px] text-slate-500">
                      {r.course_title} · Mentor: {r.assigned_mentor || 'Pending'}
                    </div>
                    {r.response_note && (
                      <div className="mt-1 p-2 rounded bg-teal-50 dark:bg-teal-950/30 text-teal-800 dark:text-teal-200">
                        Mentor Note: {r.response_note}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'paths' && (
        <div className="space-y-6">
          <div className="space-y-3">
            <h2 className="text-xl font-bold">Structured Learning Paths</h2>
            <div className="grid md:grid-cols-2 gap-4">
              {paths.map((p) => (
                <div key={p.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2">
                  <h3 className="font-bold">{p.title}</h3>
                  <p className="text-xs text-slate-500">{p.description}</p>
                  <div className="text-xs font-mono text-teal-600">{(p.course_ids || []).length} courses · Est. {p.estimated_hours || 18} hrs</div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <h2 className="text-xl font-bold">Value Course Bundles</h2>
            <div className="grid md:grid-cols-2 gap-4">
              {bundles.map((b) => (
                <div key={b.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex items-center justify-between gap-4">
                  <div>
                    <h3 className="font-bold">{b.title}</h3>
                    <div className="text-xs text-slate-500">{(b.course_ids || []).length} courses · Bundle price {formatCurrency(b.price)}</div>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await api(`/eschool/bundles/${b.id}/purchase`, { method: 'POST' });
                        notify('Bundle purchased & courses unlocked', 'success');
                        loadAll();
                      } catch (err: any) {
                        notify(err.message || 'Purchase failed', 'error');
                      }
                    }}
                    className="px-4 py-2 rounded-lg bg-[#0f4c81] text-white text-xs font-semibold"
                  >
                    Buy Bundle
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'wishlist' && (
        <div className="space-y-4">
          <h2 className="text-xl font-bold">Saved Courses Wishlist</h2>
          <div className="grid md:grid-cols-2 gap-4">
            {courses.filter((c) => wishSet.has(c.id)).map((c) => (
              <div key={c.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex justify-between items-center">
                <div>
                  <div className="font-bold text-sm">{c.title}</div>
                  <div className="text-xs text-slate-500">{formatCurrency(c.price)}</div>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await api('/user/wishlist/toggle', { method: 'POST', body: { course_id: c.id } });
                    loadAll();
                  }}
                  className="text-xs text-red-600 font-semibold"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'certificates' && (
        <div className="space-y-4">
          <h2 className="text-xl font-bold">Verified E-School Certificates</h2>
          <div className="grid md:grid-cols-2 gap-4">
            {certificates.map((c) => (
              <div key={c.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2">
                <div className="text-xs font-mono text-teal-600">{c.serial}</div>
                <h3 className="font-bold">{c.course_title}</h3>
                <div className="text-xs text-slate-500">Issued {formatDate(c.issued_at)} · Grade: {c.grade || 'Distinction'}</div>
                <div className="flex gap-2 pt-2">
                  <a href={`#/verify/${c.serial}`} className="px-3 py-1.5 rounded-lg bg-[#0f4c81] text-white text-xs font-semibold">
                    Verify Public Record
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'badges' && (
        <div className="space-y-4">
          <h2 className="text-xl font-bold">Achievements & XP Progression</h2>
          <div className="grid sm:grid-cols-3 gap-4">
            <StatCard label="Current XP" value={xp.xp || 0} />
            <StatCard label="Current Streak" value={`${xp.current_streak || 0} days`} />
            <StatCard label="Longest Streak" value={`${xp.longest_streak || 0} days`} />
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {badges.map((b) => (
              <div key={b.id || b.badge_code} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
                <div className="font-bold text-sm">{b.badge_name || b.name || b.badge_code}</div>
                <div className="text-xs text-slate-500 mt-1">{b.description || `Awarded ${formatDate(b.awarded_at)}`}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'events' && (
        <div className="space-y-4">
          <h2 className="text-xl font-bold">Upcoming Live Workshops</h2>
          <div className="grid md:grid-cols-2 gap-4">
            {events.map((ev) => (
              <div key={ev.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex items-center justify-between gap-4">
                <div>
                  <h3 className="font-bold text-sm">{ev.title}</h3>
                  <div className="text-xs text-slate-500 mt-0.5">{ev.host_name || ev.category} · {formatDate(ev.event_date || ev.date)} · {ev.registered_count || 0} attending</div>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await api(`/common/events/${ev.id}/register`, { method: 'POST' });
                    notify('Registered for workshop', 'success');
                    loadAll();
                  }}
                  className="px-3.5 py-2 rounded-lg bg-[#0f4c81] text-white text-xs font-semibold"
                >
                  RSVP
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'experts' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold">All-Domain Life, Career & Decision Advisory</h2>
              <p className="text-xs text-slate-500">Connect with vetted domain specialists across career, finance, health, legal, psychology, business, education, and real estate decisions.</p>
            </div>
            <button type="button" onClick={() => setMatchOpen(true)} className="px-4 py-2 rounded-lg bg-teal-600 text-white text-xs font-semibold">
              Decision Match Wizard
            </button>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 flex flex-wrap items-center gap-2">
            <select
              value={expertDomain}
              onChange={(e) => setExpertDomain(e.target.value)}
              className="px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 font-semibold"
            >
              <option value="all">All Life & Career Domains ({experts.length})</option>
              {CONSULTATION_DOMAINS.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
            <input
              value={expertSearch}
              onChange={(e) => setExpertSearch(e.target.value)}
              placeholder="Search skills, frameworks, life or career dilemma..."
              className="flex-1 min-w-52 px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
            <select
              value={expertLang}
              onChange={(e) => setExpertLang(e.target.value)}
              className="px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
            >
              {availableLanguages.map((l) => (
                <option key={l} value={l}>{l === 'all' ? 'All Languages' : l}</option>
              ))}
            </select>
            <label className="flex items-center gap-1.5 text-xs font-medium px-2">
              <input type="checkbox" checked={onlyInstant} onChange={(e) => setOnlyInstant(e.target.checked)} />
              Instant Online Only
            </label>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredExperts.map((ex) => {
              const shorted = shortlistSet.has(ex.id);
              return (
                <div key={ex.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      {ex.domain_category || 'Multi-Domain Advisory'} · {(ex.languages || ['English']).join(', ')}
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-bold text-base">{ex.name}</h3>
                      <span className="text-xs font-mono tabular-nums font-semibold shrink-0">{formatCurrency(ex.hourly_rate)}/hr</span>
                    </div>
                    <div className="text-xs font-semibold text-teal-600 dark:text-teal-400">{ex.specialization}</div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">{ex.bio}</p>
                    {(ex.decision_frameworks || []).length > 0 && (
                      <div className="text-[11px] text-slate-500 pt-1">
                        Frameworks: {(ex.decision_frameworks || []).slice(0, 2).join(' · ')}
                      </div>
                    )}
                    <div className="text-[11px] text-slate-500">
                      {ex.average_rating || 4.9} ★ · {ex.response_time_minutes || 15}m response · {ex.instant_available ? 'Instant Online' : 'Scheduled'}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => setBookingExpert(ex)} className="flex-1 py-2 rounded-lg bg-[#0f4c81] text-white text-xs font-semibold">
                      Book Decision Lab
                    </button>
                    {ex.instant_available && (
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            const res = await api<{ consultation: any }>('/consultations/instant', {
                              method: 'POST',
                              body: {
                                expert_id: ex.id,
                                domain_category: ex.domain_category,
                                topic: `Instant Advisory with ${ex.name}`,
                              },
                            });
                            notify('Instant session connected!', 'success');
                            await loadAll();
                            setActiveConsult(res.consultation);
                          } catch (err: any) {
                            notify(err.message || 'Instant connect failed', 'error');
                          }
                        }}
                        className="px-3 py-2 rounded-lg bg-teal-600 text-white text-xs font-semibold"
                      >
                        Instant
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={async () => {
                        await api('/user/shortlist/toggle', { method: 'POST', body: { expert_id: ex.id } });
                        loadAll();
                      }}
                      className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs"
                    >
                      {shorted ? 'Saved' : 'Save'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {activeTab === 'consultations' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold">My Consultations & Decision Workspaces</h2>
            <button type="button" onClick={() => setActiveTab('experts')} className="px-3.5 py-2 rounded-lg bg-[#0f4c81] text-white text-xs font-semibold">
              + New Advisory Session
            </button>
          </div>
          <DataTable
            rows={consultations}
            searchKeys={['title', 'expert_name', 'domain_category', 'status']}
            columns={[
              { key: 'title', label: 'Session Topic' },
              { key: 'domain_category', label: 'Domain', render: (c) => c.domain_category || 'Decision Advisory' },
              { key: 'expert_name', label: 'Advisor', render: (c) => c.expert_name || 'Pending' },
              { key: 'price', label: 'Escrow', align: 'right', render: (c) => (c.payment_status === 'package_credit' ? 'Credit Used' : formatCurrency(c.price)) },
              { key: 'status', label: 'Status' },
              {
                key: 'actions',
                label: 'Workspace',
                align: 'right',
                render: (c) => (
                  <button type="button" onClick={() => setActiveConsult(c)} className="px-3 py-1 rounded bg-[#0f4c81] text-white text-xs font-semibold">
                    Open Workspace
                  </button>
                ),
              },
            ]}
          />
        </div>
      )}

      {activeTab === 'shortlist' && (
        <div className="space-y-4">
          <h2 className="text-xl font-bold">Shortlisted Experts</h2>
          <div className="grid md:grid-cols-2 gap-4">
            {shortlist.map((s) => (
              <div key={s.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex justify-between items-center">
                <div>
                  <div className="font-bold text-sm">{s.name}</div>
                  <div className="text-xs text-slate-500">{s.domain_category || s.specialization} · {formatCurrency(s.hourly_rate)}/hr</div>
                </div>
                <button type="button" onClick={() => setBookingExpert(s)} className="px-3 py-1.5 rounded-lg bg-[#0f4c81] text-white text-xs font-semibold">
                  Book
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'packages' && (
        <div className="space-y-4">
          <h2 className="text-xl font-bold">Purchased Consultation Packages</h2>
          <DataTable
            rows={packages}
            columns={[
              { key: 'package_name', label: 'Package' },
              { key: 'expert_name', label: 'Expert' },
              { key: 'sessions_remaining', label: 'Remaining Credits', align: 'right', render: (p) => `${p.sessions_remaining ?? 0} / ${p.sessions_total ?? p.sessions_remaining ?? 0}` },
              { key: 'expires_at', label: 'Expires', render: (p) => formatDate(p.expires_at) },
            ]}
          />
        </div>
      )}

      {activeTab === 'wallet' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-xs uppercase font-semibold text-slate-500">Available Wallet Credit</div>
              <div className="text-3xl font-extrabold tabular-nums mt-1">{formatCurrency(wallet.balance)}</div>
            </div>
            <form
              className="flex gap-2"
              onSubmit={async (e) => {
                e.preventDefault();
                const fd = new FormData(e.currentTarget);
                await api('/user/wallet/topup', {
                  method: 'POST',
                  body: { amount: Number(fd.get('amount')), provider: fd.get('provider') },
                });
                notify('Wallet credited!', 'success');
                loadAll();
              }}
            >
              <input name="amount" type="number" min={10} defaultValue={100} title={`Base credit units (${formatCurrency(100)} default)`} className="w-28 px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
              <select name="provider" className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950">
                <option value="stripe">Card / Stripe</option>
                <option value="mpesa">M-Pesa</option>
              </select>
              <button type="submit" className="px-4 py-2 rounded-lg bg-[#0f4c81] text-white text-xs font-semibold">Top Up</button>
            </form>
          </div>
          <DataTable
            rows={wallet.ledger || []}
            columns={[
              { key: 'reason', label: 'Entry' },
              { key: 'amount', label: 'Amount', align: 'right', render: (l) => formatCurrency(l.amount) },
              { key: 'created_at', label: 'Date', render: (l) => formatDate(l.created_at) },
            ]}
          />
        </div>
      )}

      {activeTab === 'transactions' && (
        <DataTable
          rows={transactions}
          searchKeys={['reference', 'description']}
          columns={[
            { key: 'reference', label: 'Reference' },
            { key: 'description', label: 'Description' },
            { key: 'provider', label: 'Method' },
            { key: 'amount', label: 'Amount', align: 'right', render: (t) => formatCurrency(t.amount) },
            { key: 'status', label: 'Status' },
          ]}
        />
      )}

      {activeTab === 'refunds' && (
        <DataTable
          rows={refunds}
          columns={[
            { key: 'course_title', label: 'Course' },
            { key: 'reason', label: 'Reason' },
            { key: 'amount', label: 'Amount', align: 'right', render: (r) => formatCurrency(r.amount) },
            { key: 'status', label: 'Status' },
          ]}
        />
      )}

      {activeTab === 'tickets' && (
        <div className="space-y-5">
          <form
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3 max-w-xl"
            onSubmit={async (e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              await api('/user/tickets', {
                method: 'POST',
                body: { subject: fd.get('subject'), description: fd.get('description'), priority: fd.get('priority') },
              });
              e.currentTarget.reset();
              notify('Support ticket opened', 'success');
              loadAll();
            }}
          >
            <h3 className="font-bold text-sm">Open Support Ticket</h3>
            <input name="subject" required placeholder="Subject" className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
            <textarea name="description" required rows={2} placeholder="Describe how we can help..." className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
            <select name="priority" className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950">
              <option value="normal">Normal Priority</option>
              <option value="high">High Priority</option>
            </select>
            <button type="submit" className="px-4 py-2 rounded-lg bg-[#0f4c81] text-white text-xs font-semibold">Submit Ticket</button>
          </form>
          <DataTable
            rows={tickets}
            columns={[
              { key: 'reference', label: 'Ref' },
              { key: 'subject', label: 'Subject' },
              { key: 'priority', label: 'Priority' },
              { key: 'status', label: 'Status' },
            ]}
          />
        </div>
      )}

      {activeTab === 'profile' && (
        <div className="max-w-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
          <h2 className="text-lg font-bold">Profile & GDPR Privacy</h2>
          <form
            className="space-y-3"
            onSubmit={async (e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              await api('/user/profile', {
                method: 'PUT',
                body: { name: fd.get('name'), phone: fd.get('phone'), timezone: fd.get('timezone') },
              });
              notify('Profile saved', 'success');
              refreshUser();
            }}
          >
            <input name="name" defaultValue={user?.name} className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
            <input name="phone" defaultValue={user?.phone || ''} placeholder="Phone" className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
            <input name="timezone" defaultValue={user?.timezone || 'UTC'} placeholder="Timezone" className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
            <button type="submit" className="px-4 py-2 rounded-lg bg-[#0f4c81] text-white text-xs font-semibold">Update Profile</button>
          </form>
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={async () => {
                const payload = await api<any>('/user/gdpr-export');
                downloadTextFile('experthub-gdpr-export.json', JSON.stringify(payload, null, 2), 'application/json');
                notify('Personal GDPR export downloaded', 'success');
              }}
              className="px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold"
            >
              Export GDPR Personal Data (JSON)
            </button>
          </div>
        </div>
      )}

      {/* Comprehensive Book Expert & Pre-Session Decision Intake Modal */}
      <Modal open={!!bookingExpert} title={`Book Decision Advisory · ${bookingExpert?.name || ''}`} onClose={() => setBookingExpert(null)} maxWidth="max-w-3xl">
        {bookingExpert && (
          <form
            className="space-y-4"
            onSubmit={async (e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              const rawOpts = String(fd.get('options') || '')
                .split(',')
                .map((x) => x.trim())
                .filter(Boolean);
              const pkgId = fd.get('use_package_id') ? Number(fd.get('use_package_id')) : undefined;
              const slotId = fd.get('slot_id') ? Number(fd.get('slot_id')) : undefined;
              const participantsRaw = String(fd.get('participants') || '')
                .split(',')
                .map((x) => x.trim())
                .filter(Boolean);
              try {
                const res = await api<{ consultation: any }>('/consultations/book', {
                  method: 'POST',
                  body: {
                    expert_id: bookingExpert.id,
                    slot_id: slotId,
                    title: fd.get('title'),
                    description: fd.get('desired_outcome'),
                    domain_category: fd.get('domain_category'),
                    consultation_type: fd.get('consultation_type'),
                    duration_minutes: Number(fd.get('duration')),
                    use_package_id: pkgId,
                    participants: participantsRaw,
                    intake_brief: {
                      decision_question: fd.get('decision_question'),
                      urgency: fd.get('urgency'),
                      options: rawOpts,
                      constraints: fd.get('constraints'),
                      desired_outcome: fd.get('desired_outcome'),
                    },
                  },
                });
                notify('Decision advisory booked with structured workspace ready', 'success');
                setBookingExpert(null);
                await loadAll();
                if (res?.consultation) setActiveConsult(res.consultation);
              } catch (err: any) {
                notify(err.message || 'Booking failed', 'error');
              }
            }}
          >
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs flex flex-wrap justify-between gap-2">
              <div>
                <strong>{bookingExpert.name}</strong> · {bookingExpert.specialization}
              </div>
              <div className="font-mono font-semibold">{formatCurrency(bookingExpert.hourly_rate || 120)}/hr</div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-semibold text-slate-500">Session Title</label>
                <input
                  name="title"
                  required
                  placeholder="e.g. Executive Job Offer vs Startup Equity Trade-Off"
                  className="w-full mt-1 px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-slate-500">Decision Domain</label>
                <select
                  name="domain_category"
                  defaultValue={bookingExpert.domain_category || CONSULTATION_DOMAINS[0]}
                  className="w-full mt-1 px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  {CONSULTATION_DOMAINS.map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
            </div>

            <div className="grid sm:grid-cols-3 gap-3">
              <div>
                <label className="text-[11px] font-semibold text-slate-500">Session Tier / Duration</label>
                <select name="duration" defaultValue="30" className="w-full mt-1 px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950">
                  <option value="15">15m Quick Triage ({formatCurrency(Math.round((bookingExpert.hourly_rate || 100) / 4))})</option>
                  <option value="30">30m Diagnostic ({formatCurrency(Math.round((bookingExpert.hourly_rate || 100) / 2))})</option>
                  <option value="60">60m Deep Decision Lab ({formatCurrency(bookingExpert.hourly_rate || 100)})</option>
                  {expertTiers.map((t) => (
                    <option key={t.id} value={t.duration_minutes}>{t.name} ({t.duration_minutes}m · {formatCurrency(t.price)})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[11px] font-semibold text-slate-500">Format</label>
                <select name="consultation_type" className="w-full mt-1 px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950">
                  <option value="video">Live Video + Matrix Room</option>
                  <option value="audio">Audio Advisory Call</option>
                  <option value="async_written">Async Written Decision Memo</option>
                </select>
              </div>
              <div>
                <label className="text-[11px] font-semibold text-slate-500">Open Time Slot</label>
                <select name="slot_id" className="w-full mt-1 px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950">
                  <option value="">Flexible (Next Available)</option>
                  {expertSlots.map((s) => (
                    <option key={s.id} value={s.id}>{formatDate(s.start_time)} ({s.duration_minutes}m)</option>
                  ))}
                </select>
              </div>
            </div>

            {packages.some((p) => p.expert_id === bookingExpert.id && (p.sessions_remaining || 0) > 0) && (
              <div className="p-3 rounded-lg bg-teal-50 dark:bg-teal-950/30 border border-teal-200 dark:border-teal-900">
                <label className="text-xs font-semibold text-teal-800 dark:text-teal-200 block mb-1">
                  Redeem Pre-Purchased Package Credit
                </label>
                <select name="use_package_id" className="w-full px-3 py-1.5 text-xs rounded border border-teal-300 dark:border-teal-800 bg-white dark:bg-slate-950">
                  <option value="">Pay via Escrow Wallet</option>
                  {packages
                    .filter((p) => p.expert_id === bookingExpert.id && (p.sessions_remaining || 0) > 0)
                    .map((p) => (
                      <option key={p.id} value={p.id}>{p.package_name} ({p.sessions_remaining} credits left)</option>
                    ))}
                </select>
              </div>
            )}

            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-500">Pre-Session Decision Intake Brief (Seeds Decision Matrix)</div>
              <div className="grid sm:grid-cols-2 gap-3">
                <input
                  name="decision_question"
                  required
                  placeholder="Core decision question you want answered..."
                  className="px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
                <select name="urgency" className="px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950">
                  <option value="Immediate (24-48h)">Urgency: Immediate (24–48h)</option>
                  <option value="This Week">Urgency: This Week</option>
                  <option value="Strategic (1-3 Months)">Urgency: Strategic (1–3 Months)</option>
                </select>
              </div>
              <input
                name="options"
                placeholder="Options being compared (comma-separated, e.g. Accept Offer, Negotiate Equity, Stay)"
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <div className="grid sm:grid-cols-2 gap-3">
                <input
                  name="constraints"
                  placeholder="Key constraints (budget, timeline, location, family)..."
                  className="px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
                <input
                  name="participants"
                  placeholder="Collaborator emails (optional, comma-separated)"
                  className="px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <textarea
                name="desired_outcome"
                rows={2}
                placeholder="Desired outcome & context..."
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>

            <button type="submit" className="w-full py-2.5 rounded-lg bg-[#0f4c81] text-white text-xs font-semibold">
              Confirm Decision Advisory & Open Workspace
            </button>
          </form>
        )}
      </Modal>

      {/* Multi-Domain Smart Decision Match Modal */}
      <Modal open={matchOpen} title="Multi-Domain Decision Match Wizard" onClose={() => setMatchOpen(false)} maxWidth="max-w-2xl">
        <form
          className="space-y-3"
          onSubmit={async (e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            const res = await api<{ matches: any[] }>('/consultations/match', {
              method: 'POST',
              body: {
                domain: fd.get('domain'),
                problemText: fd.get('topic'),
                language: fd.get('language') || undefined,
                max_rate: Number(fd.get('max_rate')),
              },
            });
            setMatchResult(res.matches || []);
          }}
        >
          <div className="grid sm:grid-cols-2 gap-3">
            <select name="domain" className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950">
              <option value="all">Any Life, Career, or Business Domain</option>
              {CONSULTATION_DOMAINS.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
            <input name="max_rate" type="number" defaultValue={220} placeholder={`Max hourly rate (${currency})`} className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
          </div>
          <div className="grid sm:grid-cols-3 gap-3">
            <input
              name="topic"
              required
              placeholder="Describe your dilemma (e.g. relocation, equity offer, tax structure, burnout, IP contract)"
              className="sm:col-span-2 px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
            <input
              name="language"
              placeholder="Language (e.g. English, Spanish)"
              className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
          <button type="submit" className="px-4 py-2 rounded-lg bg-teal-600 text-white text-xs font-semibold">
            Find Best-Fit Decision Advisors
          </button>
        </form>
        {matchResult.length > 0 && (
          <div className="mt-4 space-y-2 max-h-72 overflow-y-auto">
            {matchResult.map((m) => (
              <div key={m.id} className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 flex flex-wrap justify-between items-center gap-3 text-sm">
                <div>
                  <div className="text-[11px] font-semibold uppercase text-slate-500">{m.domain_category || 'Specialist'}</div>
                  <strong>{m.name}</strong> · <span className="text-xs text-slate-500">{m.specialization}</span>
                  <div className="text-xs text-slate-500">{formatCurrency(m.hourly_rate)}/hr · {m.average_rating || 4.9} ★</div>
                </div>
                <div className="flex gap-2">
                  {m.instant_available && (
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await api<{ consultation: any }>('/consultations/instant', {
                          method: 'POST',
                          body: { expert_id: m.id, domain_category: m.domain_category, topic: `Instant Match: ${m.specialization}` },
                        });
                        setMatchOpen(false);
                        await loadAll();
                        setActiveConsult(res.consultation);
                      }}
                      className="px-3 py-1.5 rounded bg-teal-600 text-white text-xs font-semibold"
                    >
                      Instant
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setMatchOpen(false);
                      setBookingExpert(m);
                    }}
                    className="px-3 py-1.5 rounded bg-[#0f4c81] text-white text-xs font-semibold"
                  >
                    Book Lab
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Modal>

      <CoursePlayerModal courseId={playingCourseId} onClose={() => setPlayingCourseId(null)} onProgressUpdated={loadAll} />
      <ConsultationModal consultation={activeConsult} onClose={() => setActiveConsult(null)} onUpdated={loadAll} />
    </AppShell>
  );
}
