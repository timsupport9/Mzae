import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AppShell, DataTable, Modal, StatCard, type NavItem } from '../components/ui';
import { BarChart, DonutChart, LineChart } from '../components/Charts';
import { api, convertFromBaseUsd, downloadTextFile, formatCurrency, formatDate, getCurrencyPrefix } from '../services/api';
import { useApp } from '../context/AppContext';
import { INSTITUTION_SECTORS, INSTITUTION_TRAINING_FIELDS, TRAINING_ACTIVITY_TYPES } from '../types';

const INST_NAV: NavItem[] = [
  { id: 'overview', label: 'Executive Overview', group: 'Command' },
  { id: 'directory', label: 'Institutions Registry', group: 'Command' },
  { id: 'analytics', label: 'Analytics Command', group: 'Command' },
  { id: 'performance', label: 'Performance & ROI', group: 'Command' },
  { id: 'activities', label: 'Training Activities', group: 'Academics & Fields' },
  { id: 'programmes', label: 'Programmes', group: 'Academics & Fields' },
  { id: 'learningPaths', label: 'Learning Paths', group: 'Academics & Fields' },
  { id: 'cohorts', label: 'Cohorts & Waitlists', group: 'Academics & Fields' },
  { id: 'sessions', label: 'Training Delivery', group: 'Academics & Fields' },
  { id: 'qualityControl', label: 'Quality Controls & CAPA', group: 'Operations & Quality' },
  { id: 'production', label: 'Production & Readiness', group: 'Operations & Quality' },
  { id: 'operations', label: 'Approvals & Org Units', group: 'Operations & Quality' },
  { id: 'compliance', label: 'Compliance Governance', group: 'Operations & Quality' },
  { id: 'assessments', label: 'Assessments & Grading', group: 'Evaluation & Talent' },
  { id: 'proctor', label: 'Proctored Exams', group: 'Evaluation & Talent' },
  { id: 'questionBank', label: 'Question Bank', group: 'Evaluation & Talent' },
  { id: 'projects', label: 'Capstone Projects', group: 'Evaluation & Talent' },
  { id: 'trainees', label: 'Trainees & Import', group: 'Evaluation & Talent' },
  { id: 'wellness', label: 'Wellness & Retention', group: 'Evaluation & Talent' },
  { id: 'certificates', label: 'Certificates Register', group: 'Evaluation & Talent' },
  { id: 'skills', label: 'Skills Matrix & Gaps', group: 'Evaluation & Talent' },
  { id: 'succession', label: '9-Box Succession Grid', group: 'Evaluation & Talent' },
  { id: 'marketplace', label: 'Instructor Marketplace', group: 'Resources & IT' },
  { id: 'budgets', label: 'Department Budgets', group: 'Resources & IT' },
  { id: 'campuses', label: 'Campuses & Branches', group: 'Resources & IT' },
  { id: 'reports', label: 'Reports & Builder', group: 'Resources & IT' },
  { id: 'announcements', label: 'Announcements', group: 'Resources & IT' },
  { id: 'integrations', label: 'API Keys & Webhooks', group: 'Resources & IT' },
  { id: 'sso', label: 'SSO & Security Policy', group: 'Resources & IT' },
  { id: 'branding', label: 'Custom Branding', group: 'Resources & IT' },
  { id: 'profile', label: 'Institution Profile', group: 'Resources & IT' },
];

const NINE_BOXES = [
  { code: 'star', label: 'Star / Top Talent', desc: 'High Perf · High Pot' },
  { code: 'high_pot', label: 'High Potential', desc: 'Med Perf · High Pot' },
  { code: 'enigma', label: 'Rough Diamond', desc: 'Low Perf · High Pot' },
  { code: 'current_star', label: 'High Performer', desc: 'High Perf · Med Pot' },
  { code: 'core', label: 'Core Contributor', desc: 'Med Perf · Med Pot' },
  { code: 'inconsistent', label: 'Emerging Talent', desc: 'Low Perf · Med Pot' },
  { code: 'trusted', label: 'Trusted Specialist', desc: 'High Perf · Low Pot' },
  { code: 'dilemma', label: 'Solid Performer', desc: 'Med Perf · Low Pot' },
  { code: 'risk', label: 'Action Required', desc: 'Low Perf · Low Pot' },
];

export function InstitutionDashboard() {
  const { activeTab, setActiveTab, notify, currency } = useApp();
  const [selectedInstId, setSelectedInstId] = useState<number>(0); // 0 = All Institutions
  const [directory, setDirectory] = useState<any[]>([]);
  const [sectorFilter, setSectorFilter] = useState('');
  const [fieldFilter, setFieldFilter] = useState('');

  const [institution, setInstitution] = useState<any>(null);
  const [stats, setStats] = useState<any>(null);
  const [analytics, setAnalytics] = useState<any>(null);
  const [programmes, setProgrammes] = useState<any[]>([]);
  const [learningPaths, setLearningPaths] = useState<any[]>([]);
  const [cohorts, setCohorts] = useState<any[]>([]);
  const [sessions, setSessions] = useState<any[]>([]);
  const [assessments, setAssessments] = useState<any[]>([]);
  const [proctorSessions, setProctorSessions] = useState<any[]>([]);
  const [questionBank, setQuestionBank] = useState<any[]>([]);
  const [projects, setProjects] = useState<any[]>([]);
  const [trainees, setTrainees] = useState<any[]>([]);
  const [wellnessScores, setWellnessScores] = useState<any[]>([]);
  const [wellnessAlerts, setWellnessAlerts] = useState<any[]>([]);
  const [certificates, setCertificates] = useState<any[]>([]);
  const [skills, setSkills] = useState<any[]>([]);
  const [skillsMatrix, setSkillsMatrix] = useState<any[]>([]);
  const [skillsGap, setSkillsGap] = useState<any[]>([]);
  const [complianceRules, setComplianceRules] = useState<any[]>([]);
  const [succession, setSuccession] = useState<{ trainees: any[]; assignments: any[] }>({ trainees: [], assignments: [] });
  const [marketplace, setMarketplace] = useState<any[]>([]);
  const [contracts, setContracts] = useState<any[]>([]);
  const [budgets, setBudgets] = useState<any[]>([]);
  const [campuses, setCampuses] = useState<any[]>([]);
  const [reportDefs, setReportDefs] = useState<any[]>([]);
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [apiKeys, setApiKeys] = useState<any[]>([]);
  const [webhooks, setWebhooks] = useState<any[]>([]);
  const [sso, setSso] = useState<any>({});
  const [approvals, setApprovals] = useState<any[]>([]);
  const [orgUnits, setOrgUnits] = useState<any[]>([]);
  const [team, setTeam] = useState<any[]>([]);
  const [branding, setBranding] = useState<any>({ primary_color: '#0f4c81', accent_color: '#0d9488' });

  // Multi-Sector Trainings, Performance, QC & Production state
  const [activities, setActivities] = useState<any[]>([]);
  const [perfData, setPerfData] = useState<{ summary: any; reviews: any[] }>({ summary: {}, reviews: [] });
  const [qcData, setQcData] = useState<{ summary: any; audits: any[] }>({ summary: {}, audits: [] });
  const [prodData, setProdData] = useState<{ sops: any[]; permits: any[]; gates: any[] }>({ sops: [], permits: [], gates: [] });

  const [dragTraineeId, setDragTraineeId] = useState<number | null>(null);
  const [selectedTrainee, setSelectedTrainee] = useState<any | null>(null);
  const [newProgOpen, setNewProgOpen] = useState(false);
  const [newRuleOpen, setNewRuleOpen] = useState(false);
  const [newOrgOpen, setNewOrgOpen] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);

  const [newInstOpen, setNewInstOpen] = useState(false);
  const [newActivityOpen, setNewActivityOpen] = useState(false);
  const [newPerfOpen, setNewPerfOpen] = useState(false);
  const [newAuditOpen, setNewAuditOpen] = useState(false);
  const [newSopOpen, setNewSopOpen] = useState(false);
  const [newPermitOpen, setNewPermitOpen] = useState(false);
  const [newGateOpen, setNewGateOpen] = useState(false);

  const loadAll = useCallback(async () => {
    const qInst = selectedInstId > 0 ? `?institution_id=${selectedInstId}` : '';
    const safe = <T,>(p: string) => api<T>(p).catch(() => null);
    const [
      me, dir, st, an, pr, lp, ch, ss, as, px, qb, pj, tr, wl, wa, ct, sk, sm, sg, cr, sc, mk, cn, bg, cp, rd, ann, ak, wh, ssoc, ap, ou, tm, br,
      act, perf, qc, prod,
    ] = await Promise.all([
      safe<{ institution: any }>('/institution/me'),
      safe<{ institutions: any[] }>('/institution/directory'),
      safe<{ stats: any }>('/institution/stats'),
      safe<any>('/institution/analytics'),
      safe<{ programmes: any[] }>(`/institution/programmes${qInst}`),
      safe<{ paths: any[] }>('/institution/learning-paths'),
      safe<{ cohorts: any[] }>('/institution/cohorts'),
      safe<{ sessions: any[] }>('/institution/sessions'),
      safe<{ assessments: any[] }>('/institution/assessments'),
      safe<{ sessions: any[] }>('/institution/exam-proctor-sessions'),
      safe<{ questions: any[] }>('/institution/question-bank'),
      safe<{ projects: any[] }>('/institution/projects'),
      safe<{ trainees: any[] }>('/institution/trainees'),
      safe<{ scores: any[] }>('/institution/wellness'),
      safe<{ alerts: any[] }>('/institution/wellness-alerts'),
      safe<{ certificates: any[] }>('/institution/certificates'),
      safe<{ skills: any[] }>('/institution/skills'),
      safe<{ matrix: any[] }>('/institution/skills/matrix'),
      safe<{ gaps: any[] }>('/institution/skills-gap'),
      safe<{ rules: any[] }>('/institution/compliance-rules'),
      safe<{ trainees: any[]; assignments: any[] }>('/institution/succession'),
      safe<{ instructors: any[] }>('/institution/instructor-marketplace'),
      safe<{ contracts: any[] }>('/institution/instructor-contracts'),
      safe<{ budgets: any[] }>('/institution/budgets'),
      safe<{ campuses: any[] }>('/institution/campuses'),
      safe<{ definitions: any[] }>('/institution/report-definitions'),
      safe<{ announcements: any[] }>('/institution/announcements'),
      safe<{ keys: any[] }>('/institution/api-keys'),
      safe<{ webhooks: any[] }>('/institution/webhooks'),
      safe<any>('/institution/sso'),
      safe<{ approvals: any[] }>('/institution/approvals'),
      safe<{ units: any[] }>('/institution/org-units'),
      safe<{ members: any[] }>('/institution/team'),
      safe<{ branding: any }>('/institution/branding'),
      safe<{ activities: any[] }>(`/institution/training-activities${qInst}`),
      safe<{ summary: any; reviews: any[] }>(`/institution/performance${qInst}`),
      safe<{ summary: any; audits: any[] }>(`/institution/quality-audits${qInst}`),
      safe<{ sops: any[]; permits: any[]; gates: any[] }>(`/institution/production/overview${qInst}`),
    ]);
    if (me) setInstitution(me.institution);
    if (dir) setDirectory(dir.institutions || []);
    if (st) setStats(st.stats);
    if (an) setAnalytics(an);
    if (pr) setProgrammes(pr.programmes || []);
    if (lp) setLearningPaths(lp.paths || []);
    if (ch) setCohorts(ch.cohorts || []);
    if (ss) setSessions(ss.sessions || []);
    if (as) setAssessments(as.assessments || []);
    if (px) setProctorSessions(px.sessions || []);
    if (qb) setQuestionBank(qb.questions || []);
    if (pj) setProjects(pj.projects || []);
    if (tr) setTrainees(tr.trainees || []);
    if (wl) setWellnessScores(wl.scores || []);
    if (wa) setWellnessAlerts(wa.alerts || []);
    if (ct) setCertificates(ct.certificates || []);
    if (sk) setSkills(sk.skills || []);
    if (sm) setSkillsMatrix(sm.matrix || []);
    if (sg) setSkillsGap(sg.gaps || []);
    if (cr) setComplianceRules(cr.rules || []);
    if (sc) setSuccession(sc);
    if (mk) setMarketplace(mk.instructors || []);
    if (cn) setContracts(cn.contracts || []);
    if (bg) setBudgets(bg.budgets || []);
    if (cp) setCampuses(cp.campuses || []);
    if (rd) setReportDefs(rd.definitions || []);
    if (ann) setAnnouncements(ann.announcements || []);
    if (ak) setApiKeys(ak.keys || []);
    if (wh) setWebhooks(wh.webhooks || []);
    if (ssoc) setSso(ssoc);
    if (ap) setApprovals(ap.approvals || []);
    if (ou) setOrgUnits(ou.units || []);
    if (tm) setTeam(tm.members || []);
    if (br?.branding) setBranding((prev: any) => ({ ...prev, ...br.branding }));
    if (act) setActivities(act.activities || []);
    if (perf) setPerfData({ summary: perf.summary || {}, reviews: perf.reviews || [] });
    if (qc) setQcData({ summary: qc.summary || {}, audits: qc.audits || [] });
    if (prod) setProdData({ sops: prod.sops || [], permits: prod.permits || [], gates: prod.gates || [] });
  }, [selectedInstId]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const activeInstObj = useMemo(
    () => (selectedInstId > 0 ? directory.find((i) => i.id === selectedInstId) : null),
    [directory, selectedInstId],
  );

  const filteredDirectory = useMemo(
    () =>
      directory.filter((i) => {
        if (sectorFilter && i.sector !== sectorFilter) return false;
        if (fieldFilter && i.training_field !== fieldFilter) return false;
        return true;
      }),
    [directory, sectorFilter, fieldFilter],
  );

  const filteredActivities = useMemo(
    () =>
      activities.filter((a) => {
        if (sectorFilter && a.sector !== sectorFilter) return false;
        if (fieldFilter && a.training_field !== fieldFilter) return false;
        return true;
      }),
    [activities, sectorFilter, fieldFilter],
  );

  const handleDropTrainee = async (boxCode: string) => {
    if (!dragTraineeId) return;
    await api('/institution/succession/assign', {
      method: 'POST',
      body: { trainee_id: dragTraineeId, box_code: boxCode },
    });
    notify(`Assigned trainee to ${boxCode}`, 'success');
    setDragTraineeId(null);
    loadAll();
  };

  const handleCsvUpload = async (file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    const res = await api<{ total: number; success: number; errors: any[] }>('/institution/trainees/import', {
      method: 'POST',
      body: fd,
    });
    notify(`Imported ${res.success} of ${res.total} trainees`, 'success');
    loadAll();
  };

  return (
    <AppShell title={activeInstObj?.name || 'All Institutions Network'} navItems={INST_NAV}>
      {/* Global Institution Context & Multi-Sector Switcher Bar */}
      <div className="mb-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 min-w-0">
          <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 whitespace-nowrap">
            Institution Scope:
          </label>
          <select
            value={selectedInstId}
            onChange={(e) => setSelectedInstId(Number(e.target.value))}
            className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-semibold text-slate-900 dark:text-white"
          >
            <option value={0}>All Sectors & Institutions ({directory.length})</option>
            {directory.map((inst) => (
              <option key={inst.id} value={inst.id}>
                {inst.name} · {inst.sector}
              </option>
            ))}
          </select>
          {activeInstObj ? (
            <span className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {activeInstObj.training_field} · {activeInstObj.accreditation || 'Accredited'}
            </span>
          ) : (
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {INSTITUTION_SECTORS.length} Institutional Sectors · {INSTITUTION_TRAINING_FIELDS.length} Life & Industry Fields
            </span>
          )}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setNewInstOpen(true)}
            className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold whitespace-nowrap shrink-0 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            + Register Institution
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('production')}
            className="px-3 py-1.5 rounded-lg bg-[#0f4c81] dark:bg-sky-500 text-white dark:text-slate-950 text-xs font-semibold whitespace-nowrap shrink-0"
          >
            Production Gates ({prodData.gates.filter((g) => g.gate_status === 'cleared').length}/{prodData.gates.length})
          </button>
        </div>
      </div>

      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              label="Institutions & Fields"
              value={directory.length}
              meta={`${programmes.length} programmes · ${activities.length} training activities`}
            />
            <StatCard
              label="Post-Training Lift"
              value={`+${perfData.summary.avgProductivityLiftPct || 24}%`}
              meta={`Avg ROI ${perfData.summary.avgTrainingRoiPct || 212}% · ${perfData.summary.avgTimeToCompetencyDays || 20}d ramp`}
            />
            <StatCard
              label="Quality Audit Score"
              value={`${qcData.summary.avgQualityScore || 94}%`}
              meta={`${qcData.summary.openCapas || 0} open CAPAs · ${qcData.summary.totalDefects || 0} defects`}
            />
            <StatCard
              label="Production Readiness"
              value={`${prodData.gates.filter((g) => g.gate_status === 'cleared').length}/${prodData.gates.length}`}
              meta={`${prodData.permits.filter((p) => p.status === 'authorized').length} active operator permits`}
            />
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold">Enrollment Growth</h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('activities')}
                  className="text-xs font-semibold text-[#0f4c81] dark:text-sky-400 hover:underline whitespace-nowrap shrink-0"
                >
                  View All Training Activities
                </button>
              </div>
              <LineChart data={analytics?.trends?.enrollment || []} />
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold">Cross-Field Programme Mix</h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('qualityControl')}
                  className="text-xs font-semibold text-teal-700 dark:text-teal-400 hover:underline whitespace-nowrap shrink-0"
                >
                  Open Quality Controls
                </button>
              </div>
              <DonutChart
                data={
                  programmes.length
                    ? programmes.slice(0, 5).map((p) => ({ label: String(p.category || 'General').split('&')[0].trim(), value: Number(p.enrolled_count || 10) }))
                    : analytics?.programmeMix || []
                }
              />
            </div>
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-sm">Active Quality Audits & CAPA Queue</h3>
                <button
                  type="button"
                  onClick={() => setActiveTab('qualityControl')}
                  className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 text-xs font-semibold whitespace-nowrap shrink-0"
                >
                  Manage QC
                </button>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                {qcData.audits.slice(0, 4).map((a) => (
                  <div key={a.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-semibold truncate">{a.standard}</div>
                      <div className="text-slate-500 truncate">{a.institution_name} · {a.scope}</div>
                    </div>
                    <div className="text-right shrink-0 font-mono tabular-nums">
                      <div className={a.capa_status === 'open' || a.capa_status === 'in_progress' ? 'text-amber-600 font-bold' : 'text-emerald-600 font-bold'}>
                        {a.score}% · {a.capa_status.replace('_', ' ')}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-sm">Production & Operational Go-Live Gates</h3>
                <button
                  type="button"
                  onClick={() => setActiveTab('production')}
                  className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 text-xs font-semibold whitespace-nowrap shrink-0"
                >
                  Open Production Ops
                </button>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                {prodData.gates.slice(0, 4).map((g) => (
                  <div key={g.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-semibold truncate">{g.line_or_service}</div>
                      <div className="text-slate-500 truncate">{g.institution_name} · Crew Trained {g.crew_trained_pct}%</div>
                    </div>
                    <span className={`font-mono text-[11px] font-semibold shrink-0 ${g.gate_status === 'cleared' ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
                      {g.gate_status === 'cleared' ? 'CLEARED' : 'HOLD (CAPA)'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'directory' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold">Multi-Sector Institutions Registry</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Supports Corporate Academies, Hospitals, Manufacturing Plants, Universities, K-12/Vocational, Government, Legal/Finance, and NGOs across every life field.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setNewInstOpen(true)}
              className="px-4 py-2 rounded-lg bg-[#0f4c81] text-white text-xs font-semibold whitespace-nowrap shrink-0"
            >
              + Register Institution
            </button>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <select
              value={sectorFilter}
              onChange={(e) => setSectorFilter(e.target.value)}
              className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium"
            >
              <option value="">All Institution Sectors</option>
              {INSTITUTION_SECTORS.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            <select
              value={fieldFilter}
              onChange={(e) => setFieldFilter(e.target.value)}
              className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium"
            >
              <option value="">All Life & Training Fields</option>
              {INSTITUTION_TRAINING_FIELDS.map((f) => (
                <option key={f} value={f}>{f}</option>
              ))}
            </select>
          </div>

          <DataTable
            rows={filteredDirectory}
            searchKeys={['name', 'sector', 'training_field', 'accreditation', 'ops_manager_name']}
            columns={[
              { key: 'name', label: 'Institution' },
              { key: 'sector', label: 'Sector' },
              { key: 'training_field', label: 'Life / Industry Field' },
              { key: 'accreditation', label: 'Accreditation', render: (i) => i.accreditation || 'Standard' },
              { key: 'programme_count', label: 'Programmes', align: 'right' },
              {
                key: 'focus',
                label: 'Workspace',
                align: 'right',
                render: (i) => (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedInstId(i.id);
                      notify(`Switched scope to ${i.name}`, 'info');
                    }}
                    className={`px-2.5 py-1 rounded text-xs font-semibold whitespace-nowrap shrink-0 ${
                      selectedInstId === i.id
                        ? 'bg-[#0f4c81] text-white'
                        : 'border border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {selectedInstId === i.id ? 'Active Scope' : 'Focus Scope'}
                  </button>
                ),
              },
            ]}
          />
        </div>
      )}

      {activeTab === 'activities' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold">Cross-Institution Training Activities</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Clinical rotations, manufacturing LOTO runs, crisis simulations, lab qualifications, apprenticeships, compliance audits, and community workshops.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setNewActivityOpen(true)}
              className="px-4 py-2 rounded-lg bg-[#0f4c81] text-white text-xs font-semibold whitespace-nowrap shrink-0"
            >
              + Schedule Training Activity
            </button>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <select
              value={sectorFilter}
              onChange={(e) => setSectorFilter(e.target.value)}
              className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium"
            >
              <option value="">All Sectors</option>
              {INSTITUTION_SECTORS.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            <select
              value={fieldFilter}
              onChange={(e) => setFieldFilter(e.target.value)}
              className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium"
            >
              <option value="">All Life & Industry Fields</option>
              {INSTITUTION_TRAINING_FIELDS.map((f) => (
                <option key={f} value={f}>{f}</option>
              ))}
            </select>
          </div>

          <DataTable
            rows={filteredActivities}
            searchKeys={['title', 'institution_name', 'activity_type', 'training_field', 'facilitator']}
            columns={[
              { key: 'title', label: 'Training Activity' },
              { key: 'institution_name', label: 'Institution' },
              { key: 'activity_type', label: 'Format' },
              { key: 'training_field', label: 'Field' },
              { key: 'participants_count', label: 'Crew', align: 'right' },
              { key: 'quality_score', label: 'QC Score', align: 'right', render: (a) => `${a.quality_score || 95}%` },
              { key: 'status', label: 'Status' },
              {
                key: 'advance',
                label: 'Action',
                align: 'right',
                render: (a) =>
                  a.status !== 'completed' ? (
                    <button
                      type="button"
                      onClick={async () => {
                        const next = a.status === 'scheduled' ? 'in_progress' : 'completed';
                        await api(`/institution/training-activities/${a.id}/status`, {
                          method: 'PUT',
                          body: { status: next, completion_pct: next === 'completed' ? 100 : 55 },
                        });
                        notify(`Activity marked ${next.replace('_', ' ')}`, 'success');
                        loadAll();
                      }}
                      className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 text-xs font-semibold whitespace-nowrap shrink-0"
                    >
                      {a.status === 'scheduled' ? 'Start Run' : 'Complete'}
                    </button>
                  ) : (
                    <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">Verified</span>
                  ),
              },
            ]}
          />
        </div>
      )}

      {activeTab === 'performance' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold">Workforce Performance & Training ROI</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Track pre/post training competency gain, on-the-job productivity lift, time-to-competency, and financial ROI across departments.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setNewPerfOpen(true)}
              className="px-4 py-2 rounded-lg bg-[#0f4c81] text-white text-xs font-semibold whitespace-nowrap shrink-0"
            >
              + Log Performance Appraisal
            </button>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard label="Avg Productivity Lift" value={`+${perfData.summary.avgProductivityLiftPct || 0}%`} meta="Post-training output" />
            <StatCard label="Measured Training ROI" value={`${perfData.summary.avgTrainingRoiPct || 0}%`} meta="Net operational return" />
            <StatCard label="Avg Time-to-Competency" value={`${perfData.summary.avgTimeToCompetencyDays || 0}d`} meta="Onboarding velocity" />
            <StatCard label="Post-Training Mastery" value={`${perfData.summary.avgPostTrainingScore || 0}%`} meta={`${perfData.summary.exceedingTargetCount || 0} exceeding KPI`} />
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <h3 className="text-sm font-bold mb-3">Productivity Lift by Personnel & Field (%)</h3>
            <BarChart
              data={perfData.reviews.map((r) => ({ label: r.trainee_name, value: Number(r.productivity_lift_pct || 0) }))}
              valuePrefix="+"
              valueSuffix="%"
            />
          </div>

          <DataTable
            rows={perfData.reviews}
            searchKeys={['trainee_name', 'institution_name', 'department', 'training_field']}
            columns={[
              { key: 'trainee_name', label: 'Personnel / Trainee' },
              { key: 'institution_name', label: 'Institution' },
              { key: 'department', label: 'Unit / Dept' },
              { key: 'pre_training_score', label: 'Pre', align: 'right', render: (r) => `${r.pre_training_score}%` },
              { key: 'post_training_score', label: 'Post', align: 'right', render: (r) => `${r.post_training_score}%` },
              { key: 'productivity_lift_pct', label: 'Output Lift', align: 'right', render: (r) => `+${r.productivity_lift_pct}%` },
              { key: 'roi_pct', label: 'ROI', align: 'right', render: (r) => `${r.roi_pct}%` },
              { key: 'status', label: 'Standing', render: (r) => String(r.status || '').replace('_', ' ') },
            ]}
          />
        </div>
      )}

      {activeTab === 'qualityControl' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold">Quality Controls (QC), Standards & CAPA</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Inspect ISO 21001, ISO 9001, OSHA, Joint Commission, and FEMA training conformance; log non-conformities and verify Corrective & Preventive Actions.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setNewAuditOpen(true)}
              className="px-4 py-2 rounded-lg bg-[#0f4c81] text-white text-xs font-semibold whitespace-nowrap shrink-0"
            >
              + Log QA Audit / CAPA
            </button>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard label="Avg Audit Quality Score" value={`${qcData.summary.avgQualityScore || 95}%`} />
            <StatCard label="Open CAPAs" value={qcData.summary.openCapas || 0} meta="Requires verification" />
            <StatCard label="Total Non-Conformities" value={qcData.summary.totalDefects || 0} />
            <StatCard label="Verified / Closed" value={qcData.summary.verifiedCount || 0} />
          </div>

          <DataTable
            rows={qcData.audits}
            searchKeys={['standard', 'scope', 'institution_name', 'inspector', 'capa_status']}
            columns={[
              { key: 'standard', label: 'QC Standard' },
              { key: 'institution_name', label: 'Institution' },
              { key: 'scope', label: 'Inspection Scope' },
              { key: 'score', label: 'Score', align: 'right', render: (a) => `${a.score}%` },
              { key: 'defects_found', label: 'Defects', align: 'right' },
              { key: 'severity', label: 'Severity' },
              { key: 'capa_status', label: 'CAPA State', render: (a) => String(a.capa_status || '').replace('_', ' ') },
              {
                key: 'actions',
                label: 'CAPA Control',
                align: 'right',
                render: (a) =>
                  a.capa_status !== 'closed' ? (
                    <button
                      type="button"
                      onClick={async () => {
                        const next = a.capa_status === 'open' ? 'in_progress' : a.capa_status === 'in_progress' ? 'verified' : 'closed';
                        await api(`/institution/quality-audits/${a.id}`, {
                          method: 'PUT',
                          body: { capa_status: next, score: next === 'verified' || next === 'closed' ? Math.max(94, Number(a.score || 90)) : a.score },
                        });
                        notify(`CAPA updated to ${next.replace('_', ' ')}`, 'success');
                        loadAll();
                      }}
                      className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 text-xs font-semibold whitespace-nowrap shrink-0"
                    >
                      {a.capa_status === 'open' ? 'Investigate' : a.capa_status === 'in_progress' ? 'Verify Fix' : 'Close CAPA'}
                    </button>
                  ) : (
                    <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">Closed</span>
                  ),
              },
            ]}
          />
        </div>
      )}

      {activeTab === 'production' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold">Production Operations, SOPs & Readiness Gates</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Enforce versioned SOP acknowledgments, equipment/facility operator permits, shift compliance thresholds, and Go-Live release gates.
              </p>
            </div>
            <div className="flex flex-wrap gap-2 shrink-0">
              <button type="button" onClick={() => setNewSopOpen(true)} className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold whitespace-nowrap shrink-0">
                + Publish SOP
              </button>
              <button type="button" onClick={() => setNewPermitOpen(true)} className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold whitespace-nowrap shrink-0">
                + Issue Operator Permit
              </button>
              <button type="button" onClick={() => setNewGateOpen(true)} className="px-3.5 py-1.5 rounded-lg bg-[#0f4c81] text-white text-xs font-semibold whitespace-nowrap shrink-0">
                + Add Production Gate
              </button>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-bold">Production Lines, Clinical Wards & Service Go-Live Gates</h3>
            <DataTable
              rows={prodData.gates}
              searchKeys={['line_or_service', 'institution_name', 'gate_status']}
              columns={[
                { key: 'line_or_service', label: 'Facility / Service Line' },
                { key: 'institution_name', label: 'Institution' },
                { key: 'shift_or_window', label: 'Shift / Window' },
                { key: 'crew_trained_pct', label: 'Crew Trained', align: 'right', render: (g) => `${g.crew_trained_pct}%` },
                { key: 'qc_score', label: 'QC Score', align: 'right', render: (g) => `${g.qc_score}%` },
                { key: 'open_incidents', label: 'Incidents', align: 'right' },
                { key: 'gate_status', label: 'Gate', render: (g) => (g.gate_status === 'cleared' ? 'Cleared' : 'Hold (CAPA)') },
                {
                  key: 'signoff',
                  label: 'Release Sign-Off',
                  align: 'right',
                  render: (g) => (
                    <button
                      type="button"
                      onClick={async () => {
                        const next = g.gate_status === 'cleared' ? 'hold_capa' : 'cleared';
                        await api(`/institution/production/gates/${g.id}`, {
                          method: 'PUT',
                          body: { gate_status: next },
                        });
                        notify(next === 'cleared' ? 'Production gate cleared' : 'Production gate placed on QA Hold', next === 'cleared' ? 'success' : 'info');
                        loadAll();
                      }}
                      className={`px-2.5 py-1 rounded text-xs font-semibold whitespace-nowrap shrink-0 ${
                        g.gate_status === 'cleared' ? 'border border-amber-300 text-amber-700 dark:text-amber-400' : 'bg-emerald-600 text-white'
                      }`}
                    >
                      {g.gate_status === 'cleared' ? 'Place QA Hold' : 'Clear Gate'}
                    </button>
                  ),
                },
              ]}
            />
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            <div className="space-y-3">
              <h3 className="text-sm font-bold">Operational SOPs & Safety Runbooks</h3>
              <DataTable
                rows={prodData.sops}
                columns={[
                  { key: 'code', label: 'Code' },
                  { key: 'title', label: 'Runbook / SOP' },
                  { key: 'version', label: 'Rev' },
                  { key: 'ack', label: 'Acknowledged', align: 'right', render: (s) => `${s.acknowledged_count}/${s.required_count}` },
                  {
                    key: 'act',
                    label: 'Ack',
                    align: 'right',
                    render: (s) => (
                      <button
                        type="button"
                        onClick={async () => {
                          await api(`/institution/production/sops/${s.id}/acknowledge`, { method: 'PUT' });
                          notify('SOP acknowledgment recorded', 'success');
                          loadAll();
                        }}
                        className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 text-xs font-semibold whitespace-nowrap shrink-0"
                      >
                        +1 Ack
                      </button>
                    ),
                  },
                ]}
              />
            </div>

            <div className="space-y-3">
              <h3 className="text-sm font-bold">Equipment, Lab & Production Operator Permits</h3>
              <DataTable
                rows={prodData.permits}
                columns={[
                  { key: 'permit_code', label: 'Permit' },
                  { key: 'trainee_name', label: 'Operator' },
                  { key: 'asset_name', label: 'Authorized Asset / System' },
                  { key: 'status', label: 'State' },
                  {
                    key: 'toggle',
                    label: 'Control',
                    align: 'right',
                    render: (p) => (
                      <button
                        type="button"
                        onClick={async () => {
                          const next = p.status === 'authorized' ? 'locked_out' : 'authorized';
                          await api(`/institution/production/permits/${p.id}`, {
                            method: 'PUT',
                            body: { status: next },
                          });
                          notify(`Permit ${p.permit_code} set to ${next}`, 'info');
                          loadAll();
                        }}
                        className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 text-xs font-semibold whitespace-nowrap shrink-0"
                      >
                        {p.status === 'authorized' ? 'Lockout' : 'Authorize'}
                      </button>
                    ),
                  },
                ]}
              />
            </div>
          </div>
        </div>
      )}

      {activeTab === 'analytics' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard label="Budget Utilisation" value={`${analytics?.overview?.budgetUtilisation || 69}%`} />
            <StatCard label="Avg Assessment Score" value={`${analytics?.overview?.avgScore || 86}%`} />
            <StatCard label="Certificates Issued" value={analytics?.overview?.certificatesIssued || certificates.length} />
            <StatCard label="At-Risk Trainees" value={analytics?.overview?.atRiskTrainees || wellnessAlerts.length} />
          </div>
          <div className="grid lg:grid-cols-2 gap-6">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
              <h3 className="text-sm font-bold mb-3">Completion Velocity</h3>
              <LineChart data={analytics?.trends?.completion || []} color="#0d9488" valueSuffix="%" />
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
              <h3 className="text-sm font-bold mb-3">Training Spend Trend ({currency})</h3>
              <BarChart
                data={(analytics?.trends?.revenue || []).map((pt: any) => ({ ...pt, value: convertFromBaseUsd(pt.value, currency) }))}
                valuePrefix={getCurrencyPrefix(currency)}
              />
            </div>
          </div>
          <DataTable
            rows={analytics?.cohortPerformance || []}
            columns={[
              { key: 'name', label: 'Cohort' },
              { key: 'programme_title', label: 'Programme' },
              { key: 'enrolled', label: 'Enrolled', align: 'right' },
              { key: 'avg_progress', label: 'Progress', align: 'right', render: (c) => `${c.avg_progress}%` },
              { key: 'avg_score', label: 'Score', align: 'right', render: (c) => `${c.avg_score}%` },
            ]}
          />
        </div>
      )}

      {activeTab === 'programmes' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-bold">Institutional Training Programmes</h2>
            <button type="button" onClick={() => setNewProgOpen(true)} className="px-4 py-2 rounded-lg bg-[#0f4c81] text-white text-xs font-semibold whitespace-nowrap shrink-0">
              + Create Programme
            </button>
          </div>
          <DataTable
            rows={programmes}
            searchKeys={['title', 'category', 'institution_name', 'accreditation_body', 'status']}
            columns={[
              { key: 'title', label: 'Programme' },
              { key: 'institution_name', label: 'Institution', render: (p) => p.institution_name || 'Acme Corp Academy' },
              { key: 'category', label: 'Training Field' },
              { key: 'accreditation_body', label: 'Accreditation', render: (p) => p.accreditation_body || 'Internal' },
              { key: 'enrolled_count', label: 'Enrolled', align: 'right' },
              { key: 'cost_per_seat', label: 'Seat Cost', align: 'right', render: (p) => formatCurrency(p.cost_per_seat || 450) },
              { key: 'status', label: 'Status' },
            ]}
          />
        </div>
      )}

      {activeTab === 'learningPaths' && (
        <div className="space-y-4">
          <h2 className="text-xl font-bold">Enterprise Learning Paths</h2>
          <div className="grid md:grid-cols-2 gap-4">
            {learningPaths.map((p) => (
              <div key={p.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2">
                <h3 className="font-bold">{p.title}</h3>
                <p className="text-xs text-slate-500">{p.description}</p>
                <div className="text-xs font-mono text-teal-600">{(p.steps || []).length} sequence steps</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'cohorts' && (
        <div className="space-y-4">
          <h2 className="text-xl font-bold">Active Cohorts</h2>
          <DataTable
            rows={cohorts}
            searchKeys={['name', 'programme_title', 'instructor_name']}
            columns={[
              { key: 'name', label: 'Cohort' },
              { key: 'programme_title', label: 'Programme' },
              { key: 'instructor_name', label: 'Lead Instructor' },
              { key: 'trainee_count', label: 'Trainees', align: 'right' },
              { key: 'status', label: 'Status' },
            ]}
          />
        </div>
      )}

      {activeTab === 'sessions' && (
        <div className="space-y-4">
          <h2 className="text-xl font-bold">Training Delivery Schedule</h2>
          <DataTable
            rows={sessions}
            searchKeys={['title', 'cohort_name', 'instructor_name']}
            columns={[
              { key: 'title', label: 'Session' },
              { key: 'cohort_name', label: 'Cohort' },
              { key: 'instructor_name', label: 'Instructor' },
              { key: 'scheduled_at', label: 'Scheduled', render: (s) => formatDate(s.scheduled_at) },
              {
                key: 'ics',
                label: 'Calendar',
                align: 'right',
                render: (s) => (
                  <a href={`/api/institution/sessions/${s.id}/ics`} className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 text-xs font-semibold whitespace-nowrap shrink-0">
                    .ICS Export
                  </a>
                ),
              },
            ]}
          />
        </div>
      )}

      {activeTab === 'assessments' && (
        <div className="space-y-4">
          <h2 className="text-xl font-bold">Assessments & Evaluations</h2>
          <DataTable
            rows={assessments}
            columns={[
              { key: 'title', label: 'Assessment' },
              { key: 'cohort_name', label: 'Cohort', render: (a) => a.cohort_name || a.programme_title || 'General' },
              { key: 'weight', label: 'Weight', align: 'right', render: (a) => `${a.weight || 30}%` },
              { key: 'pass_mark', label: 'Pass Threshold', align: 'right', render: (a) => `${a.pass_mark || a.pass_score || 70}%` },
            ]}
          />
        </div>
      )}

      {activeTab === 'proctor' && (
        <div className="space-y-4">
          <h2 className="text-xl font-bold">Proctored Exam Integrity Log</h2>
          <DataTable
            rows={proctorSessions}
            columns={[
              { key: 'trainee_name', label: 'Candidate' },
              { key: 'exam_title', label: 'Exam', render: (p) => p.exam_title || p.assessment_title },
              { key: 'integrity_score', label: 'Integrity', align: 'right', render: (p) => `${p.integrity_score || 96}%` },
              { key: 'status', label: 'Status' },
              {
                key: 'actions',
                label: 'Review',
                align: 'right',
                render: (p) =>
                  p.status !== 'invalidated' ? (
                    <button
                      type="button"
                      onClick={async () => {
                        await api(`/institution/exam-proctor-sessions/${p.id}/invalidate`, { method: 'PUT', body: { reason: 'Flag verified' } });
                        notify('Exam attempt invalidated', 'success');
                        loadAll();
                      }}
                      className="px-2.5 py-1 rounded border border-red-300 text-red-600 text-xs whitespace-nowrap shrink-0"
                    >
                      Invalidate
                    </button>
                  ) : (
                    'Invalidated'
                  ),
              },
            ]}
          />
        </div>
      )}

      {activeTab === 'questionBank' && (
        <div className="space-y-4">
          <h2 className="text-xl font-bold">Enterprise Question Bank</h2>
          <DataTable
            rows={questionBank}
            searchKeys={['question_text', 'prompt', 'category', 'difficulty']}
            columns={[
              { key: 'question_text', label: 'Question Prompt', render: (q) => q.question_text || q.prompt },
              { key: 'category', label: 'Domain' },
              { key: 'difficulty', label: 'Difficulty' },
            ]}
          />
        </div>
      )}

      {activeTab === 'projects' && (
        <div className="space-y-4">
          <h2 className="text-xl font-bold">Capstone Projects</h2>
          <DataTable
            rows={projects}
            columns={[
              { key: 'title', label: 'Capstone' },
              { key: 'category', label: 'Category' },
              { key: 'deadline', label: 'Deadline', render: (p) => formatDate(p.deadline || p.due_date) },
            ]}
          />
        </div>
      )}

      {activeTab === 'trainees' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-bold">Trainee Roster & Bulk CSV Import</h2>
            <div className="flex gap-2">
              <label className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0">
                Upload CSV Roster
                <input
                  type="file"
                  accept=".csv"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleCsvUpload(f);
                  }}
                />
              </label>
              <button type="button" onClick={() => setInviteOpen(true)} className="px-4 py-2 rounded-lg bg-[#0f4c81] text-white text-xs font-semibold whitespace-nowrap shrink-0">
                + Invite Trainee
              </button>
            </div>
          </div>
          <DataTable
            rows={trainees}
            searchKeys={['name', 'email', 'department', 'programme_title']}
            columns={[
              { key: 'name', label: 'Trainee' },
              { key: 'department', label: 'Department' },
              { key: 'programme_title', label: 'Programme', render: (t) => t.programme_title || 'Unassigned' },
              { key: 'progress', label: 'Progress', align: 'right', render: (t) => `${t.progress || 0}%` },
              {
                key: 'actions',
                label: 'Profile',
                align: 'right',
                render: (t) => (
                  <button
                    type="button"
                    onClick={async () => {
                      const d = await api<any>(`/institution/trainees/${t.id}`);
                      setSelectedTrainee(d);
                    }}
                    className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 text-xs whitespace-nowrap shrink-0"
                  >
                    Inspect
                  </button>
                ),
              },
            ]}
          />
        </div>
      )}

      {activeTab === 'wellness' && (
        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold">Trainee Wellness & Engagement Alerts</h2>
            <button
              type="button"
              onClick={async () => {
                await api('/institution/wellness/recompute', { method: 'POST' });
                notify('Wellness indices recomputed', 'success');
                loadAll();
              }}
              className="px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold whitespace-nowrap shrink-0"
            >
              Recompute Scores
            </button>
          </div>
          <div className="grid md:grid-cols-2 gap-4">
            {wellnessAlerts.map((a) => (
              <div key={a.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-2">
                <div className="font-bold text-sm">{a.trainee_name} · {a.severity || 'Medium Risk'}</div>
                <p className="text-xs text-slate-500">{a.reason}</p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      await api(`/institution/wellness-alerts/${a.id}/intervene`, { method: 'POST', body: { action: 'Advisor Check-in Scheduled' } });
                      notify('Intervention dispatched', 'success');
                      loadAll();
                    }}
                    className="px-3 py-1 rounded bg-[#0f4c81] text-white text-xs font-semibold"
                  >
                    Schedule Intervention
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await api(`/institution/wellness-alerts/${a.id}/dismiss`, { method: 'POST' });
                      loadAll();
                    }}
                    className="px-3 py-1 rounded border border-slate-200 dark:border-slate-700 text-xs"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            ))}
          </div>
          <DataTable
            rows={wellnessScores}
            columns={[
              { key: 'trainee_name', label: 'Trainee' },
              { key: 'engagement_score', label: 'Engagement', align: 'right' },
              { key: 'risk_level', label: 'Risk Level' },
            ]}
          />
        </div>
      )}

      {activeTab === 'certificates' && (
        <div className="space-y-4">
          <h2 className="text-xl font-bold">Enterprise Certification Register</h2>
          <DataTable
            rows={certificates}
            searchKeys={['serial', 'trainee_name', 'title']}
            columns={[
              { key: 'serial', label: 'Serial' },
              { key: 'trainee_name', label: 'Holder' },
              { key: 'title', label: 'Credential' },
              { key: 'revoked', label: 'Status', render: (c) => (c.revoked ? 'Revoked' : 'Valid') },
              {
                key: 'actions',
                label: 'Actions',
                align: 'right',
                render: (c) => (
                  <div className="flex justify-end gap-1.5">
                    <a href={`#/verify/${c.serial}`} className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 text-xs whitespace-nowrap shrink-0">
                      Verify
                    </a>
                    <button
                      type="button"
                      onClick={async () => {
                        await api(`/institution/certificates/${c.id}/renew`, { method: 'PUT' });
                        notify('Credential renewed (+1 year)', 'success');
                        loadAll();
                      }}
                      className="px-2 py-1 rounded bg-teal-600 text-white text-xs whitespace-nowrap shrink-0"
                    >
                      Renew
                    </button>
                  </div>
                ),
              },
            ]}
          />
        </div>
      )}

      {activeTab === 'skills' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold">Skills Matrix & Capability Gaps</h2>
            <button
              type="button"
              onClick={async () => {
                await api('/institution/skills-gap/recompute', { method: 'POST' });
                notify('Skills gap matrix recomputed', 'success');
                loadAll();
              }}
              className="px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold whitespace-nowrap shrink-0"
            >
              Recompute Gaps
            </button>
          </div>
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <h3 className="text-sm font-bold mb-3">Org-Wide Skill Gap Severity</h3>
            <BarChart data={skillsGap.map((g) => ({ label: g.skill_name || g.name, value: Number(g.gap_pct || g.gap || 0) }))} valueSuffix="%" />
          </div>
          <DataTable
            rows={skillsMatrix.length ? skillsMatrix : skills}
            columns={[
              { key: 'trainee_name', label: 'Trainee', render: (r) => r.trainee_name || r.name },
              { key: 'skill_name', label: 'Skill', render: (r) => r.skill_name || r.category },
              { key: 'level', label: 'Current Level', align: 'right', render: (r) => `${r.level || 3} / 5` },
              {
                key: 'cycle',
                label: 'Assess',
                align: 'right',
                render: (r) =>
                  r.trainee_id && r.skill_id ? (
                    <button
                      type="button"
                      onClick={async () => {
                        const nextLevel = ((Number(r.level || 1)) % 5) + 1;
                        await api('/institution/skills/assess', {
                          method: 'PUT',
                          body: { trainee_id: r.trainee_id, skill_id: r.skill_id, level: nextLevel },
                        });
                        loadAll();
                      }}
                      className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 text-xs"
                    >
                      Cycle Level
                    </button>
                  ) : (
                    'Catalog'
                  ),
              },
            ]}
          />
        </div>
      )}

      {activeTab === 'compliance' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-bold">Compliance Governance Rules</h2>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={async () => {
                  await api('/institution/compliance/run', { method: 'POST' });
                  notify('Automated compliance sweep completed', 'success');
                  loadAll();
                }}
                className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold whitespace-nowrap shrink-0"
              >
                Run Compliance Sweep
              </button>
              <button type="button" onClick={() => setNewRuleOpen(true)} className="px-4 py-2 rounded-lg bg-[#0f4c81] text-white text-xs font-semibold whitespace-nowrap shrink-0">
                + Create Rule
              </button>
            </div>
          </div>
          <DataTable
            rows={complianceRules}
            columns={[
              { key: 'name', label: 'Policy Rule', render: (r) => r.name || r.title },
              { key: 'target_department', label: 'Target Scope', render: (r) => r.target_department || r.scope || 'All' },
              { key: 'deadline_days', label: 'SLA Days', align: 'right', render: (r) => r.deadline_days || r.grace_days || r.recurrence_months || 30 },
            ]}
          />
        </div>
      )}

      {activeTab === 'succession' && (
        <div className="space-y-4">
          <div>
            <h2 className="text-xl font-bold">Interactive 9-Box Succession Grid</h2>
            <p className="text-xs text-slate-500 mt-1">Drag and drop trainee cards across performance and potential quadrants to persist talent placement.</p>
          </div>
          <div className="grid md:grid-cols-3 gap-3">
            {NINE_BOXES.map((box) => {
              const cards = (succession.assignments || []).filter((a) => (a.box_code || 'core') === box.code);
              return (
                <div
                  key={box.code}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => handleDropTrainee(box.code)}
                  className="bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 rounded-xl p-3.5 min-h-[130px] space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold">{box.label}</span>
                    <span className="text-[11px] text-slate-400">{box.desc}</span>
                  </div>
                  <div className="space-y-1.5">
                    {cards.map((c) => (
                      <div
                        key={c.trainee_id}
                        draggable
                        onDragStart={() => setDragTraineeId(c.trainee_id)}
                        className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-grab"
                      >
                        {c.trainee_name}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {activeTab === 'marketplace' && (
        <div className="space-y-5">
          <h2 className="text-xl font-bold">Visiting Instructor Marketplace & Active Contracts</h2>
          <DataTable
            rows={marketplace}
            searchKeys={['name', 'specialization', 'domain_category']}
            columns={[
              { key: 'name', label: 'Expert' },
              { key: 'domain_category', label: 'Field', render: (i) => i.domain_category || i.specialization },
              { key: 'specialization', label: 'Specialization' },
              { key: 'hourly_rate', label: 'Rate', align: 'right', render: (i) => formatCurrency(i.hourly_rate) },
              {
                key: 'hire',
                label: 'Contract',
                align: 'right',
                render: (i) => (
                  <button
                    type="button"
                    onClick={async () => {
                      await api('/institution/instructor-contracts', {
                        method: 'POST',
                        body: { instructor_id: i.id, programme_title: programmes[0]?.title || 'Corporate Track', rate: i.hourly_rate || 120 },
                      });
                      notify(`Contract issued to ${i.name}`, 'success');
                      loadAll();
                    }}
                    className="px-3 py-1 rounded bg-[#0f4c81] text-white text-xs font-semibold whitespace-nowrap shrink-0"
                  >
                    Engage Instructor
                  </button>
                ),
              },
            ]}
          />
          <DataTable
            rows={contracts}
            columns={[
              { key: 'instructor_name', label: 'Contracted Faculty' },
              { key: 'programme_title', label: 'Programme' },
              { key: 'rate', label: 'Rate', align: 'right', render: (c) => formatCurrency(c.rate) },
              { key: 'status', label: 'Status' },
            ]}
          />
        </div>
      )}

      {activeTab === 'budgets' && (
        <div className="space-y-4">
          <h2 className="text-xl font-bold">Departmental Training Budgets</h2>
          <DataTable
            rows={budgets}
            columns={[
              { key: 'department', label: 'Department' },
              { key: 'allocated', label: 'Allocated', align: 'right', render: (b) => formatCurrency(b.allocated) },
              { key: 'spent', label: 'Spent', align: 'right', render: (b) => formatCurrency(b.spent) },
              { key: 'period', label: 'Cycle', render: (b) => b.period || b.fiscal_year || 'Quarterly' },
            ]}
          />
        </div>
      )}

      {activeTab === 'campuses' && (
        <div className="space-y-4">
          <h2 className="text-xl font-bold">Campuses & Regional Branches</h2>
          <DataTable
            rows={campuses}
            columns={[
              { key: 'name', label: 'Campus' },
              { key: 'address', label: 'Location', render: (c) => c.address || c.location },
              { key: 'trainee_count', label: 'Trainees', align: 'right' },
              { key: 'programme_count', label: 'Programmes', align: 'right' },
            ]}
          />
        </div>
      )}

      {activeTab === 'reports' && (
        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold">Executive Reports & Custom Export</h2>
            <button
              type="button"
              onClick={async () => {
                const data = await api<any>('/institution/reports/programme-scorecard');
                const rows = ['title,enrolled,completion_pct', ...(data.rows || []).map((r: any) => `"${r.title}",${r.enrolled},${r.completion_pct}`)];
                downloadTextFile('institution-programme-scorecard.csv', rows.join('\n'));
                notify('Programme scorecard CSV exported', 'success');
              }}
              className="px-4 py-2 rounded-lg bg-[#0f4c81] text-white text-xs font-semibold whitespace-nowrap shrink-0"
            >
              Export Programme Scorecard CSV
            </button>
          </div>
          <DataTable
            rows={reportDefs}
            columns={[
              { key: 'name', label: 'Report Definition' },
              { key: 'dataset', label: 'Dataset' },
              {
                key: 'run',
                label: 'Run',
                align: 'right',
                render: (r) => (
                  <button
                    type="button"
                    onClick={async () => {
                      const out = await api<any>(`/institution/report-definitions/${r.id}/run`);
                      downloadTextFile(`report-${r.id}.json`, JSON.stringify(out, null, 2), 'application/json');
                      notify('Report executed & downloaded', 'success');
                    }}
                    className="px-3 py-1 rounded border border-slate-200 dark:border-slate-700 text-xs font-semibold whitespace-nowrap shrink-0"
                  >
                    Run & Download
                  </button>
                ),
              },
            ]}
          />
        </div>
      )}

      {activeTab === 'announcements' && (
        <div className="space-y-5">
          <form
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3 max-w-xl"
            onSubmit={async (e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              await api('/institution/announcements', {
                method: 'POST',
                body: { title: fd.get('title'), body: fd.get('body'), audience: 'all' },
              });
              e.currentTarget.reset();
              notify('Announcement published', 'success');
              loadAll();
            }}
          >
            <h3 className="font-bold text-sm">Post Academy Announcement</h3>
            <input name="title" required placeholder="Headline" className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
            <textarea name="body" required rows={2} placeholder="Message to cohorts and instructors..." className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
            <button type="submit" className="px-4 py-2 rounded-lg bg-[#0f4c81] text-white text-xs font-semibold">Publish</button>
          </form>
          <DataTable
            rows={announcements}
            columns={[
              { key: 'title', label: 'Headline' },
              { key: 'body', label: 'Message' },
              { key: 'created_at', label: 'Posted', render: (a) => formatDate(a.created_at) },
            ]}
          />
        </div>
      )}

      {activeTab === 'integrations' && (
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold">API Keys</h3>
              <button
                type="button"
                onClick={async () => {
                  const res = await api<{ plaintext_key?: string }>('/institution/api-keys', { method: 'POST', body: { name: 'HRIS Sync Key' } });
                  notify(`API key created: ${res.plaintext_key || 'Stored'}`, 'success');
                  loadAll();
                }}
                className="px-3 py-1.5 rounded-lg bg-[#0f4c81] text-white text-xs font-semibold"
              >
                + Issue Key
              </button>
            </div>
            {apiKeys.map((k) => (
              <div key={k.id} className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 flex justify-between items-center text-xs">
                <div>
                  <strong>{k.name}</strong>
                  <div className="font-mono text-slate-500">{k.prefix}•••• · {k.status}</div>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await api(`/institution/api-keys/${k.id}/revoke`, { method: 'PUT' });
                    loadAll();
                  }}
                  className="text-red-600 font-semibold"
                >
                  Revoke
                </button>
              </div>
            ))}
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <h3 className="font-bold">Event Webhooks</h3>
            {webhooks.map((w) => (
              <div key={w.id} className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 flex justify-between items-center text-xs">
                <div className="truncate pr-3">
                  <strong>{w.url}</strong>
                  <div className="text-slate-500">{(w.events || []).join(', ')}</div>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await api(`/institution/webhooks/${w.id}/test`, { method: 'POST' });
                    notify('Test webhook payload dispatched', 'success');
                  }}
                  className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 font-semibold shrink-0"
                >
                  Test Ping
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'sso' && (
        <div className="max-w-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
          <h2 className="text-lg font-bold">Enterprise SSO (SAML 2.0 / OIDC)</h2>
          <form
            className="space-y-3"
            onSubmit={async (e) => {
              e.preventDefault();
              await api('/institution/sso', { method: 'PUT', body: sso });
              notify('SSO configuration saved', 'success');
            }}
          >
            <input
              value={sso.entity_id || ''}
              onChange={(e) => setSso({ ...sso, entity_id: e.target.value })}
              placeholder="IdP Entity ID / Issuer URL"
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
            <input
              value={sso.sso_url || ''}
              onChange={(e) => setSso({ ...sso, sso_url: e.target.value })}
              placeholder="ACS / Login Redirect URL"
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
            <button type="submit" className="px-4 py-2 rounded-lg bg-[#0f4c81] text-white text-xs font-semibold">Save SSO Policy</button>
          </form>
        </div>
      )}

      {activeTab === 'operations' && (
        <div className="space-y-6">
          <div className="grid lg:grid-cols-2 gap-6">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-bold">Organizational Units</h3>
                <button type="button" onClick={() => setNewOrgOpen(true)} className="px-3 py-1.5 rounded-lg bg-[#0f4c81] text-white text-xs font-semibold">
                  + Add Org Unit
                </button>
              </div>
              <DataTable
                rows={orgUnits}
                columns={[
                  { key: 'name', label: 'Unit' },
                  { key: 'code', label: 'Cost Centre', render: (u) => u.code || u.cost_centre },
                ]}
              />
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
              <h3 className="font-bold">Approvals Queue</h3>
              {approvals.map((a) => (
                <div key={a.id} className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 flex justify-between items-center text-xs">
                  <div>
                    <strong>{a.requested_by_name || a.requester_name || a.title}</strong>
                    <div className="text-slate-500">{a.request_type || a.type} · {a.status}</div>
                  </div>
                  {a.status === 'pending' && (
                    <button
                      type="button"
                      onClick={async () => {
                        await api(`/institution/approvals/${a.id}`, { method: 'PUT', body: { status: 'approved' } });
                        notify('Approval granted', 'success');
                        loadAll();
                      }}
                      className="px-3 py-1 rounded bg-emerald-600 text-white font-semibold"
                    >
                      Approve
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <DataTable
            rows={team}
            columns={[
              { key: 'name', label: 'Team Member' },
              { key: 'email', label: 'Email' },
              { key: 'institution_role', label: 'Academy Role' },
            ]}
          />
        </div>
      )}

      {activeTab === 'branding' && (
        <div className="max-w-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
          <h2 className="text-lg font-bold">Academy White-Label Branding</h2>
          <div className="grid grid-cols-2 gap-4">
            <label className="text-xs font-semibold space-y-1">
              Primary Color
              <input
                type="color"
                value={branding.primary_color || '#0f4c81'}
                onChange={(e) => setBranding({ ...branding, primary_color: e.target.value })}
                className="block w-full h-10 rounded cursor-pointer"
              />
            </label>
            <label className="text-xs font-semibold space-y-1">
              Accent Color
              <input
                type="color"
                value={branding.accent_color || '#0d9488'}
                onChange={(e) => setBranding({ ...branding, accent_color: e.target.value })}
                className="block w-full h-10 rounded cursor-pointer"
              />
            </label>
          </div>
          <div className="p-4 rounded-xl text-white text-sm font-semibold" style={{ background: `linear-gradient(120deg, ${branding.primary_color}, ${branding.accent_color})` }}>
            Live Academy Portal Header Preview · {activeInstObj?.name || institution?.name || 'Enterprise Academy'}
          </div>
          <button
            type="button"
            onClick={async () => {
              await api('/institution/branding', { method: 'PUT', body: branding });
              notify('Branding saved', 'success');
            }}
            className="px-4 py-2 rounded-lg bg-[#0f4c81] text-white text-xs font-semibold"
          >
            Save Theme
          </button>
        </div>
      )}

      {activeTab === 'profile' && (
        <div className="max-w-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
          <h2 className="text-lg font-bold">Institution Profile</h2>
          <form
            className="space-y-3"
            onSubmit={async (e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              await api('/institution/profile', {
                method: 'PUT',
                body: { name: fd.get('name'), industry: fd.get('industry'), contact_email: fd.get('contact_email') },
              });
              notify('Institution profile saved', 'success');
              loadAll();
            }}
          >
            <input name="name" defaultValue={institution?.name || ''} className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
            <input name="industry" defaultValue={institution?.industry || ''} placeholder="Industry" className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
            <input name="contact_email" defaultValue={institution?.contact_email || ''} placeholder="Operations email" className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
            <button type="submit" className="px-4 py-2 rounded-lg bg-[#0f4c81] text-white text-xs font-semibold">Save Profile</button>
          </form>
        </div>
      )}

      {/* Modals */}
      <Modal open={newInstOpen} title="Register Training Institution" onClose={() => setNewInstOpen(false)}>
        <form
          className="space-y-3"
          onSubmit={async (e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            const res = await api<{ institution: any }>('/institution/directory', {
              method: 'POST',
              body: {
                name: fd.get('name'),
                sector: fd.get('sector'),
                training_field: fd.get('training_field'),
                accreditation: fd.get('accreditation'),
                contact_email: fd.get('contact_email'),
              },
            });
            notify('Institution registered & active', 'success');
            setNewInstOpen(false);
            if (res?.institution?.id) setSelectedInstId(res.institution.id);
            loadAll();
          }}
        >
          <input name="name" required placeholder="Institution Name (e.g. St. Jude Medical Simulation Center)" className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
          <select name="sector" className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950">
            {INSTITUTION_SECTORS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <select name="training_field" className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950">
            {INSTITUTION_TRAINING_FIELDS.map((f) => <option key={f} value={f}>{f}</option>)}
          </select>
          <input name="accreditation" placeholder="Accreditation / Standards (e.g. ISO 9001, Joint Commission)" className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
          <input name="contact_email" type="email" placeholder="Operations Contact Email" className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
          <button type="submit" className="px-4 py-2 rounded-lg bg-[#0f4c81] text-white text-xs font-semibold">Register Institution</button>
        </form>
      </Modal>

      <Modal open={newActivityOpen} title="Schedule Institutional Training Activity" onClose={() => setNewActivityOpen(false)}>
        <form
          className="space-y-3"
          onSubmit={async (e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            await api('/institution/training-activities', {
              method: 'POST',
              body: {
                institution_id: Number(fd.get('institution_id') || selectedInstId || 1),
                activity_type: fd.get('activity_type'),
                training_field: fd.get('training_field'),
                title: fd.get('title'),
                facilitator: fd.get('facilitator'),
                location: fd.get('location'),
                participants_count: Number(fd.get('participants_count') || 20),
              },
            });
            notify('Training activity scheduled', 'success');
            setNewActivityOpen(false);
            loadAll();
          }}
        >
          <select name="institution_id" defaultValue={selectedInstId || 1} className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950">
            {directory.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
          </select>
          <select name="activity_type" className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950">
            {TRAINING_ACTIVITY_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
          <select name="training_field" className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950">
            {INSTITUTION_TRAINING_FIELDS.map((f) => <option key={f} value={f}>{f}</option>)}
          </select>
          <input name="title" required placeholder="Activity Title (e.g. Emergency Triage Drill / Plant Line QA)" className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
          <div className="grid grid-cols-2 gap-3">
            <input name="facilitator" required placeholder="Lead Facilitator / Examiner" className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
            <input name="participants_count" type="number" defaultValue={24} placeholder="Crew Size" className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
          </div>
          <input name="location" placeholder="Facility / Ward / Plant / Online Room" className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
          <button type="submit" className="px-4 py-2 rounded-lg bg-[#0f4c81] text-white text-xs font-semibold">Schedule Activity</button>
        </form>
      </Modal>

      <Modal open={newPerfOpen} title="Log Training Performance Appraisal" onClose={() => setNewPerfOpen(false)}>
        <form
          className="space-y-3"
          onSubmit={async (e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            await api('/institution/performance/reviews', {
              method: 'POST',
              body: {
                institution_id: Number(fd.get('institution_id') || selectedInstId || 1),
                trainee_name: fd.get('trainee_name'),
                department: fd.get('department'),
                training_field: fd.get('training_field'),
                pre_training_score: Number(fd.get('pre_training_score')),
                post_training_score: Number(fd.get('post_training_score')),
                time_to_competency_days: Number(fd.get('time_to_competency_days')),
                notes: fd.get('notes'),
              },
            });
            notify('Performance appraisal recorded', 'success');
            setNewPerfOpen(false);
            loadAll();
          }}
        >
          <select name="institution_id" defaultValue={selectedInstId || 1} className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950">
            {directory.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
          </select>
          <input name="trainee_name" required placeholder="Personnel / Trainee Name" className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
          <input name="department" required placeholder="Department / Unit / Ward / Line" className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
          <select name="training_field" className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950">
            {INSTITUTION_TRAINING_FIELDS.map((f) => <option key={f} value={f}>{f}</option>)}
          </select>
          <div className="grid grid-cols-3 gap-2">
            <input name="pre_training_score" type="number" defaultValue={68} placeholder="Pre Score %" className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
            <input name="post_training_score" type="number" defaultValue={92} placeholder="Post Score %" className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
            <input name="time_to_competency_days" type="number" defaultValue={18} placeholder="Days" className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
          </div>
          <textarea name="notes" rows={2} placeholder="Measured production or operational outcome..." className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
          <button type="submit" className="px-4 py-2 rounded-lg bg-[#0f4c81] text-white text-xs font-semibold">Save Appraisal</button>
        </form>
      </Modal>

      <Modal open={newAuditOpen} title="Log Quality Control Audit / CAPA" onClose={() => setNewAuditOpen(false)}>
        <form
          className="space-y-3"
          onSubmit={async (e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            await api('/institution/quality-audits', {
              method: 'POST',
              body: {
                institution_id: Number(fd.get('institution_id') || selectedInstId || 1),
                standard: fd.get('standard'),
                scope: fd.get('scope'),
                score: Number(fd.get('score')),
                defects_found: Number(fd.get('defects_found')),
                severity: fd.get('severity'),
                root_cause: fd.get('root_cause'),
              },
            });
            notify('Quality audit logged', 'success');
            setNewAuditOpen(false);
            loadAll();
          }}
        >
          <select name="institution_id" defaultValue={selectedInstId || 1} className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950">
            {directory.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
          </select>
          <input name="standard" required placeholder="QC Standard (e.g. ISO 9001, OSHA, HIPAA, Joint Commission)" className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
          <input name="scope" required placeholder="Inspection Scope / Line / Curriculum" className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
          <div className="grid grid-cols-3 gap-2">
            <input name="score" type="number" defaultValue={94} placeholder="Score %" className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
            <input name="defects_found" type="number" defaultValue={0} placeholder="Defects" className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
            <select name="severity" className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950">
              <option value="minor">Minor</option>
              <option value="major">Major</option>
              <option value="critical">Critical</option>
            </select>
          </div>
          <textarea name="root_cause" rows={2} placeholder="Findings & Corrective Action Plan..." className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
          <button type="submit" className="px-4 py-2 rounded-lg bg-[#0f4c81] text-white text-xs font-semibold">Record Audit</button>
        </form>
      </Modal>

      <Modal open={newSopOpen} title="Publish Production SOP / Safety Runbook" onClose={() => setNewSopOpen(false)}>
        <form
          className="space-y-3"
          onSubmit={async (e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            await api('/institution/production/sops', {
              method: 'POST',
              body: {
                institution_id: Number(fd.get('institution_id') || selectedInstId || 1),
                code: fd.get('code'),
                title: fd.get('title'),
                version: fd.get('version'),
                required_count: Number(fd.get('required_count')),
              },
            });
            notify('SOP published to production floor', 'success');
            setNewSopOpen(false);
            loadAll();
          }}
        >
          <select name="institution_id" defaultValue={selectedInstId || 1} className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950">
            {directory.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
          </select>
          <div className="grid grid-cols-2 gap-2">
            <input name="code" required placeholder="SOP Code (e.g. SOP-OPS-301)" className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
            <input name="version" defaultValue="v1.0" placeholder="Version" className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
          </div>
          <input name="title" required placeholder="SOP / Runbook Title" className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
          <input name="required_count" type="number" defaultValue={25} placeholder="Required Crew Sign-offs" className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
          <button type="submit" className="px-4 py-2 rounded-lg bg-[#0f4c81] text-white text-xs font-semibold">Publish SOP</button>
        </form>
      </Modal>

      <Modal open={newPermitOpen} title="Issue Equipment / System Operator Permit" onClose={() => setNewPermitOpen(false)}>
        <form
          className="space-y-3"
          onSubmit={async (e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            await api('/institution/production/permits', {
              method: 'POST',
              body: {
                institution_id: Number(fd.get('institution_id') || selectedInstId || 1),
                trainee_name: fd.get('trainee_name'),
                asset_name: fd.get('asset_name'),
                safety_level: fd.get('safety_level'),
              },
            });
            notify('Operator permit issued', 'success');
            setNewPermitOpen(false);
            loadAll();
          }}
        >
          <select name="institution_id" defaultValue={selectedInstId || 1} className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950">
            {directory.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
          </select>
          <input name="trainee_name" required placeholder="Certified Operator Name" className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
          <input name="asset_name" required placeholder="Equipment / Clinical Device / Production System" className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
          <input name="safety_level" defaultValue="Tier 2 Certified" placeholder="Safety Clearance Level" className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
          <button type="submit" className="px-4 py-2 rounded-lg bg-[#0f4c81] text-white text-xs font-semibold">Issue Permit</button>
        </form>
      </Modal>

      <Modal open={newGateOpen} title="Add Production Go-Live Readiness Gate" onClose={() => setNewGateOpen(false)}>
        <form
          className="space-y-3"
          onSubmit={async (e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            await api('/institution/production/gates', {
              method: 'POST',
              body: {
                institution_id: Number(fd.get('institution_id') || selectedInstId || 1),
                line_or_service: fd.get('line_or_service'),
                shift_or_window: fd.get('shift_or_window'),
                crew_trained_pct: Number(fd.get('crew_trained_pct')),
                qc_score: Number(fd.get('qc_score')),
                open_incidents: Number(fd.get('open_incidents')),
              },
            });
            notify('Production gate created', 'success');
            setNewGateOpen(false);
            loadAll();
          }}
        >
          <select name="institution_id" defaultValue={selectedInstId || 1} className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950">
            {directory.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
          </select>
          <input name="line_or_service" required placeholder="Plant Line / Hospital Wing / Cloud Service" className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
          <input name="shift_or_window" defaultValue="Day Shift · Primary" placeholder="Shift / Deployment Window" className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
          <div className="grid grid-cols-3 gap-2">
            <input name="crew_trained_pct" type="number" defaultValue={98} placeholder="Crew %" className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
            <input name="qc_score" type="number" defaultValue={95} placeholder="QC %" className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
            <input name="open_incidents" type="number" defaultValue={0} placeholder="Incidents" className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
          </div>
          <button type="submit" className="px-4 py-2 rounded-lg bg-[#0f4c81] text-white text-xs font-semibold">Evaluate & Add Gate</button>
        </form>
      </Modal>

      <Modal open={newProgOpen} title="Create Institutional Programme" onClose={() => setNewProgOpen(false)}>
        <form
          className="space-y-3"
          onSubmit={async (e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            await api('/institution/programmes', {
              method: 'POST',
              body: {
                institution_id: Number(fd.get('institution_id') || selectedInstId || 1),
                title: fd.get('title'),
                category: fd.get('category'),
                accreditation_body: fd.get('accreditation_body'),
                cost_per_seat: Number(fd.get('cost_per_seat')),
                status: 'active',
              },
            });
            notify('Programme created', 'success');
            setNewProgOpen(false);
            loadAll();
          }}
        >
          <select name="institution_id" defaultValue={selectedInstId || 1} className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950">
            {directory.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
          </select>
          <input name="title" required placeholder="Programme Title" className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
          <select name="category" className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950">
            {INSTITUTION_TRAINING_FIELDS.map((f) => <option key={f} value={f}>{f}</option>)}
          </select>
          <input name="accreditation_body" placeholder="Accreditation / Governing Board" className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
          <input name="cost_per_seat" type="number" defaultValue={450} className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
          <button type="submit" className="px-4 py-2 rounded-lg bg-[#0f4c81] text-white text-xs font-semibold">Save Programme</button>
        </form>
      </Modal>

      <Modal open={newRuleOpen} title="Create Compliance Policy Rule" onClose={() => setNewRuleOpen(false)}>
        <form
          className="space-y-3"
          onSubmit={async (e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            await api('/institution/compliance-rules', {
              method: 'POST',
              body: { name: fd.get('name'), target_department: fd.get('target_department'), deadline_days: Number(fd.get('deadline_days')) },
            });
            notify('Compliance rule added', 'success');
            setNewRuleOpen(false);
            loadAll();
          }}
        >
          <input name="name" required placeholder="Rule Name (e.g. Annual SOC2 Privacy Training)" className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
          <input name="target_department" defaultValue="All" placeholder="Target Department" className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
          <input name="deadline_days" type="number" defaultValue={30} className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
          <button type="submit" className="px-4 py-2 rounded-lg bg-[#0f4c81] text-white text-xs font-semibold">Create Rule</button>
        </form>
      </Modal>

      <Modal open={newOrgOpen} title="Add Organizational Unit" onClose={() => setNewOrgOpen(false)}>
        <form
          className="space-y-3"
          onSubmit={async (e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            await api('/institution/org-units', { method: 'POST', body: { name: fd.get('name'), cost_centre: fd.get('cost_centre') } });
            notify('Org unit added', 'success');
            setNewOrgOpen(false);
            loadAll();
          }}
        >
          <input name="name" required placeholder="Department / Unit Name" className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
          <input name="cost_centre" placeholder="Cost Centre Code" className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
          <button type="submit" className="px-4 py-2 rounded-lg bg-[#0f4c81] text-white text-xs font-semibold">Save Unit</button>
        </form>
      </Modal>

      <Modal open={inviteOpen} title="Invite Trainee" onClose={() => setInviteOpen(false)}>
        <form
          className="space-y-3"
          onSubmit={async (e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            await api('/institution/trainees/invite', {
              method: 'POST',
              body: { name: fd.get('name'), email: fd.get('email'), department: fd.get('department'), programme_id: Number(fd.get('programme_id') || 0) || undefined },
            });
            notify('Trainee invited & enrolled', 'success');
            setInviteOpen(false);
            loadAll();
          }}
        >
          <input name="name" required placeholder="Full Name" className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
          <input name="email" type="email" required placeholder="Corporate Email" className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
          <input name="department" defaultValue="Engineering" placeholder="Department" className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
          <select name="programme_id" className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950">
            <option value="">Optional Programme</option>
            {programmes.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
          </select>
          <button type="submit" className="px-4 py-2 rounded-lg bg-[#0f4c81] text-white text-xs font-semibold">Send Invite</button>
        </form>
      </Modal>

      <Modal open={!!selectedTrainee} title={`Trainee Dossier · ${selectedTrainee?.trainee?.name || ''}`} onClose={() => setSelectedTrainee(null)}>
        {selectedTrainee && (
          <div className="space-y-3 text-sm">
            <div>Email: <strong>{selectedTrainee.trainee?.email}</strong></div>
            <div>Department: <strong>{selectedTrainee.trainee?.department || 'General'}</strong></div>
            <div>Enrollments: <strong>{(selectedTrainee.enrollments || []).length}</strong></div>
            <div>Certificates: <strong>{(selectedTrainee.certificates || []).length}</strong></div>
            <div>Assessed Skills: <strong>{(selectedTrainee.skills || []).map((s: any) => `${s.skill_name} (${s.level}/5)`).join(', ') || 'None yet'}</strong></div>
          </div>
        )}
      </Modal>
    </AppShell>
  );
}
