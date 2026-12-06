import React, { useCallback, useEffect, useState } from 'react';
import { AppShell, DataTable, Modal, StatCard, type NavItem } from '../components/ui';
import { BarChart, DonutChart, LineChart } from '../components/Charts';
import { api, convertFromBaseUsd, downloadTextFile, formatCurrency, formatDate, getCurrencyPrefix } from '../services/api';
import { useApp } from '../context/AppContext';
import { ConsultationModal } from '../components/ConsultationModal';

const ADMIN_NAV: NavItem[] = [
  { id: 'overview', label: 'Overview', group: 'Governance' },
  { id: 'analytics', label: 'Platform Analytics', group: 'Governance' },
  { id: 'consult_analytics', label: 'Consultation Analytics', group: 'Governance' },
  { id: 'users', label: 'Users & Approvals', group: 'Directory' },
  { id: 'experts', label: 'Experts', group: 'Directory' },
  { id: 'institutions', label: 'Institutions', group: 'Directory' },
  { id: 'consultations', label: 'Consultations', group: 'Operations' },
  { id: 'disputes', label: 'Disputes & Escrow', group: 'Operations' },
  { id: 'events', label: 'Events', group: 'Operations' },
  { id: 'transactions', label: 'Transactions', group: 'Finance' },
  { id: 'payouts', label: 'Expert Payouts', group: 'Finance' },
  { id: 'refunds', label: 'Course Refunds', group: 'Finance' },
  { id: 'coupons', label: 'Promo Coupons', group: 'Finance' },
  { id: 'claims', label: 'Claims', group: 'Support' },
  { id: 'tickets', label: 'Support Tickets', group: 'Support' },
  { id: 'reviews', label: 'Reviews Moderation', group: 'Support' },
  { id: 'broadcasts', label: 'Broadcasts', group: 'System' },
  { id: 'audit', label: 'Audit Log', group: 'System' },
  { id: 'settings', label: 'Platform Settings', group: 'System' },
  { id: 'profile', label: 'Admin Profile', group: 'System' },
];

export function AdminDashboard() {
  const { user, activeTab, notify, refreshUser, currency } = useApp();
  const [users, setUsers] = useState<any[]>([]);
  const [experts, setExperts] = useState<any[]>([]);
  const [institutions, setInstitutions] = useState<any[]>([]);
  const [consultations, setConsultations] = useState<any[]>([]);
  const [disputes, setDisputes] = useState<any[]>([]);
  const [events, setEvents] = useState<any[]>([]);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [payouts, setPayouts] = useState<any[]>([]);
  const [refunds, setRefunds] = useState<any[]>([]);
  const [coupons, setCoupons] = useState<any[]>([]);
  const [claims, setClaims] = useState<any[]>([]);
  const [tickets, setTickets] = useState<any[]>([]);
  const [reviews, setReviews] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [analytics, setAnalytics] = useState<any>(null);
  const [consultAnalytics, setConsultAnalytics] = useState<any>(null);
  const [settings, setSettings] = useState<Record<string, string>>({});

  const [selectedUserIds, setSelectedUserIds] = useState<number[]>([]);
  const [editingUser, setEditingUser] = useState<any | null>(null);
  const [editingInst, setEditingInst] = useState<any | null>(null);
  const [instModalOpen, setInstModalOpen] = useState(false);
  const [newExpertOpen, setNewExpertOpen] = useState(false);
  const [newEventOpen, setNewEventOpen] = useState(false);
  const [newCouponOpen, setNewCouponOpen] = useState(false);
  const [activeDispute, setActiveDispute] = useState<any | null>(null);
  const [activeConsult, setActiveConsult] = useState<any | null>(null);
  const [broadcastTitle, setBroadcastTitle] = useState('');
  const [broadcastMsg, setBroadcastMsg] = useState('');
  const [broadcastAudience, setBroadcastAudience] = useState('all');

  const loadAll = useCallback(async () => {
    const safe = <T,>(p: string) => api<T>(p).catch(() => null);
    const [u, e, i, c, d, ev, tx, py, rf, cp, cl, tk, rv, lg, an, ca, st] = await Promise.all([
      safe<{ users: any[] }>('/admin/users'),
      safe<{ experts: any[] }>('/admin/experts'),
      safe<{ institutions: any[] }>('/admin/institutions'),
      safe<{ consultations: any[] }>('/common/consultations'),
      safe<{ disputes: any[] }>('/admin/disputes'),
      safe<{ events: any[] }>('/common/events'),
      safe<{ transactions: any[] }>('/admin/transactions'),
      safe<{ payouts: any[] }>('/admin/payouts'),
      safe<{ refunds: any[] }>('/admin/refunds'),
      safe<{ coupons: any[] }>('/admin/coupons'),
      safe<{ claims: any[] }>('/admin/claims'),
      safe<{ tickets: any[] }>('/admin/tickets'),
      safe<{ reviews: any[] }>('/admin/reviews'),
      safe<{ logs: any[] }>('/admin/audit-logs'),
      safe<any>('/admin/analytics'),
      safe<any>('/admin/consultation-analytics'),
      safe<{ settings: Record<string, string> }>('/admin/settings'),
    ]);
    if (u) setUsers(u.users || []);
    if (e) setExperts(e.experts || []);
    if (i) setInstitutions(i.institutions || []);
    if (c) setConsultations(c.consultations || []);
    if (d) setDisputes(d.disputes || []);
    if (ev) setEvents(ev.events || []);
    if (tx) setTransactions(tx.transactions || []);
    if (py) setPayouts(py.payouts || []);
    if (rf) setRefunds(rf.refunds || []);
    if (cp) setCoupons(cp.coupons || []);
    if (cl) setClaims(cl.claims || []);
    if (tk) setTickets(tk.tickets || []);
    if (rv) setReviews(rv.reviews || []);
    if (lg) setAuditLogs(lg.logs || []);
    if (an) setAnalytics(an);
    if (ca) setConsultAnalytics(ca);
    if (st?.settings) setSettings(st.settings);
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const exportAnalyticsCSV = () => {
    const rows = [
      'metric,value',
      `total_users,${users.length}`,
      `total_revenue,${analytics?.totals?.total_revenue || 0}`,
      `published_courses,${analytics?.totals?.published_courses || 0}`,
      `consultations,${consultations.length}`,
      `open_disputes,${disputes.filter((d) => d.status === 'open').length}`,
    ];
    downloadTextFile('experthub-platform-analytics.csv', rows.join('\n'));
    notify('Platform analytics CSV downloaded', 'success');
  };

  const navWithCounts = ADMIN_NAV.map((n) => {
    if (n.id === 'disputes') return { ...n, badge: disputes.filter((d) => d.status === 'open').length };
    if (n.id === 'tickets') return { ...n, badge: tickets.filter((t) => t.status === 'open').length };
    if (n.id === 'users') return { ...n, badge: users.filter((u) => u.status === 'pending').length };
    return n;
  });

  const handleBulkUserStatus = async (action: 'approve' | 'suspend') => {
    if (!selectedUserIds.length) return notify('Select users first', 'error');
    await Promise.all(selectedUserIds.map((id) => api(`/admin/users/${id}/${action}`, { method: 'PUT' })));
    setSelectedUserIds([]);
    notify(`Updated ${selectedUserIds.length} user(s)`, 'success');
    loadAll();
  };

  return (
    <AppShell title="Platform Admin" navItems={navWithCounts}>
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard label="Total Platform Users" value={users.length} meta={`${users.filter((u) => u.status === 'pending').length} pending approval`} />
            <StatCard label="Gross Transaction Volume" value={formatCurrency(analytics?.totals?.total_revenue || 0)} meta="Courses · Advisory · Corporate" />
            <StatCard label="Published Courses" value={analytics?.totals?.published_courses || 0} meta={`${events.length} scheduled events`} />
            <StatCard label="Open Escrow Disputes" value={disputes.filter((d) => d.status === 'open').length} meta={`${tickets.filter((t) => t.status === 'open').length} open support tickets`} />
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold">Monthly Revenue Trend</h2>
                <button type="button" onClick={exportAnalyticsCSV} className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold">
                  Export Snapshot CSV
                </button>
              </div>
              <LineChart
                data={(analytics?.revenueByMonth || []).slice().reverse().map((m: any) => ({ label: m.ym, value: convertFromBaseUsd(m.total || 0, currency) }))}
                valuePrefix={getCurrencyPrefix(currency)}
              />
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
              <h2 className="text-base font-bold">User Distribution by Role</h2>
              <DonutChart
                data={(analytics?.usersByRole || []).map((r: any) => ({ label: r.role.toUpperCase(), value: Number(r.c || 0) }))}
              />
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
            <h2 className="text-base font-bold">Top Performing Experts</h2>
            <DataTable
              rows={analytics?.topExperts || experts}
              columns={[
                { key: 'name', label: 'Expert' },
                { key: 'specialization', label: 'Specialization' },
                { key: 'average_rating', label: 'Rating', align: 'right', render: (r) => `${r.average_rating || 0} ★` },
                { key: 'total_earnings', label: 'Net Earnings', align: 'right', render: (r) => formatCurrency(r.total_earnings) },
              ]}
            />
          </div>
        </div>
      )}

      {activeTab === 'analytics' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold">Platform Analytics</h2>
            <button type="button" onClick={exportAnalyticsCSV} className="px-4 py-2 rounded-lg bg-[#0f4c81] text-white text-xs font-semibold">
              Export CSV Report
            </button>
          </div>
          <div className="grid lg:grid-cols-2 gap-6">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
              <h3 className="text-sm font-bold mb-3">User Growth by Month</h3>
              <BarChart data={(analytics?.usersByMonth || []).slice().reverse().map((m: any) => ({ label: m.ym, value: Number(m.c || 0) }))} />
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
              <h3 className="text-sm font-bold mb-3">Revenue Velocity</h3>
              <LineChart data={(analytics?.revenueByMonth || []).slice().reverse().map((m: any) => ({ label: m.ym, value: convertFromBaseUsd(m.total || 0, currency) }))} valuePrefix={getCurrencyPrefix(currency)} />
            </div>
          </div>
        </div>
      )}

      {activeTab === 'consult_analytics' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard label="Total Sessions" value={consultAnalytics?.totals?.total || consultations.length} />
            <StatCard label="Completed" value={consultAnalytics?.totals?.completed || 0} />
            <StatCard label="Average Ticket" value={formatCurrency(consultAnalytics?.totals?.avg_price || 0)} />
            <StatCard label="No-Shows" value={consultAnalytics?.totals?.no_shows || 0} />
          </div>
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <h3 className="text-sm font-bold mb-3">Consultations by Status</h3>
            <BarChart data={consultAnalytics?.byStatus || []} />
          </div>
        </div>
      )}

      {activeTab === 'users' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-bold">User Directory & Governance</h2>
            <div className="flex gap-2">
              <button type="button" onClick={() => handleBulkUserStatus('approve')} className="px-3.5 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold">
                Approve Selected ({selectedUserIds.length})
              </button>
              <button type="button" onClick={() => handleBulkUserStatus('suspend')} className="px-3.5 py-2 rounded-lg bg-red-600 text-white text-xs font-semibold">
                Suspend Selected
              </button>
            </div>
          </div>
          <DataTable
            rows={users}
            searchKeys={['name', 'email', 'role', 'status']}
            searchPlaceholder="Filter by name, email, role..."
            columns={[
              {
                key: 'select',
                label: 'Sel',
                render: (u) => (
                  <input
                    type="checkbox"
                    checked={selectedUserIds.includes(u.id)}
                    onChange={(e) =>
                      setSelectedUserIds((prev) => (e.target.checked ? [...prev, u.id] : prev.filter((x) => x !== u.id)))
                    }
                  />
                ),
              },
              { key: 'name', label: 'Name' },
              { key: 'email', label: 'Email' },
              { key: 'role', label: 'Role' },
              { key: 'status', label: 'Status' },
              {
                key: 'actions',
                label: 'Actions',
                align: 'right',
                render: (u) => (
                  <div className="flex justify-end gap-1.5">
                    {u.status !== 'active' && (
                      <button
                        type="button"
                        onClick={async () => {
                          await api(`/admin/users/${u.id}/approve`, { method: 'PUT' });
                          notify('User approved', 'success');
                          loadAll();
                        }}
                        className="px-2.5 py-1 rounded bg-emerald-600 text-white text-xs"
                      >
                        Approve
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setEditingUser({ ...u })}
                      className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 text-xs"
                    >
                      Edit
                    </button>
                  </div>
                ),
              },
            ]}
          />
        </div>
      )}

      {activeTab === 'experts' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold">Verified Experts Roster</h2>
            <button type="button" onClick={() => setNewExpertOpen(true)} className="px-4 py-2 rounded-lg bg-[#0f4c81] text-white text-xs font-semibold">
              + Provision Expert
            </button>
          </div>
          <DataTable
            rows={experts}
            searchKeys={['name', 'email', 'specialization']}
            columns={[
              { key: 'name', label: 'Name' },
              { key: 'specialization', label: 'Specialization' },
              { key: 'hourly_rate', label: 'Hourly Rate', align: 'right', render: (r) => formatCurrency(r.hourly_rate) },
              { key: 'verified_badge', label: 'Badge', render: (r) => (r.verified_badge ? 'Verified' : 'Standard') },
              {
                key: 'actions',
                label: 'Actions',
                align: 'right',
                render: (r) => (
                  <button
                    type="button"
                    onClick={async () => {
                      await api(`/admin/experts/${r.id}/verify-badge`, { method: 'POST' });
                      notify('Verified badge granted', 'success');
                      loadAll();
                    }}
                    className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 text-xs"
                  >
                    Verify Badge
                  </button>
                ),
              },
            ]}
          />
        </div>
      )}

      {activeTab === 'institutions' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold">Enterprise Institutions</h2>
            <button
              type="button"
              onClick={() => {
                setEditingInst({ name: '', type: 'corporate', contact_email: '', status: 'active' });
                setInstModalOpen(true);
              }}
              className="px-4 py-2 rounded-lg bg-[#0f4c81] text-white text-xs font-semibold"
            >
              + Add Institution
            </button>
          </div>
          <DataTable
            rows={institutions}
            searchKeys={['name', 'type', 'contact_email', 'status']}
            columns={[
              { key: 'name', label: 'Institution' },
              { key: 'type', label: 'Type' },
              { key: 'ops_manager_name', label: 'Ops Manager', render: (i) => i.ops_manager_name || i.contact_email },
              { key: 'status', label: 'Status' },
              {
                key: 'actions',
                label: 'Actions',
                align: 'right',
                render: (i) => (
                  <div className="flex justify-end gap-1.5">
                    {i.status !== 'active' && (
                      <button
                        type="button"
                        onClick={async () => {
                          await api(`/admin/institutions/${i.id}/approve`, { method: 'PUT' });
                          notify('Institution activated', 'success');
                          loadAll();
                        }}
                        className="px-2.5 py-1 rounded bg-emerald-600 text-white text-xs"
                      >
                        Approve
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setEditingInst({ ...i });
                        setInstModalOpen(true);
                      }}
                      className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 text-xs"
                    >
                      Manage
                    </button>
                  </div>
                ),
              },
            ]}
          />
        </div>
      )}

      {activeTab === 'consultations' && (
        <div className="space-y-4">
          <h2 className="text-xl font-bold">All Platform Consultations</h2>
          <DataTable
            rows={consultations}
            searchKeys={['title', 'client_name', 'expert_name', 'status']}
            columns={[
              { key: 'id', label: 'ID', render: (c) => `#${c.id}` },
              { key: 'title', label: 'Topic' },
              { key: 'client_name', label: 'Client' },
              { key: 'expert_name', label: 'Expert', render: (c) => c.expert_name || 'Unassigned' },
              { key: 'price', label: 'Escrow', align: 'right', render: (c) => formatCurrency(c.price) },
              { key: 'status', label: 'Status' },
              {
                key: 'actions',
                label: 'Room',
                align: 'right',
                render: (c) => (
                  <button type="button" onClick={() => setActiveConsult(c)} className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 text-xs">
                    Inspect
                  </button>
                ),
              },
            ]}
          />
        </div>
      )}

      {activeTab === 'disputes' && (
        <div className="space-y-4">
          <h2 className="text-xl font-bold">Consultation Escrow Disputes</h2>
          <DataTable
            rows={disputes}
            searchKeys={['reason', 'status', 'consultation_topic']}
            columns={[
              { key: 'id', label: 'ID', render: (d) => `#${d.id}` },
              { key: 'consultation_topic', label: 'Session', render: (d) => d.consultation_topic || `Session #${d.consultation_id}` },
              { key: 'reason', label: 'Reason' },
              { key: 'status', label: 'Status' },
              {
                key: 'actions',
                label: 'Arbitration',
                align: 'right',
                render: (d) => (
                  <button type="button" onClick={() => setActiveDispute(d)} className="px-3 py-1 rounded bg-[#0f4c81] text-white text-xs font-semibold">
                    Resolve
                  </button>
                ),
              },
            ]}
          />
        </div>
      )}

      {activeTab === 'events' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold">Live Workshops & Webinars</h2>
            <button type="button" onClick={() => setNewEventOpen(true)} className="px-4 py-2 rounded-lg bg-[#0f4c81] text-white text-xs font-semibold">
              + Create Event
            </button>
          </div>
          <DataTable
            rows={events}
            searchKeys={['title', 'host_name', 'category']}
            columns={[
              { key: 'title', label: 'Event Title' },
              { key: 'host_name', label: 'Host' },
              { key: 'event_date', label: 'Date', render: (e) => formatDate(e.event_date) },
              { key: 'registered_count', label: 'Registered', align: 'right' },
              {
                key: 'actions',
                label: 'Action',
                align: 'right',
                render: (e) => (
                  <button
                    type="button"
                    onClick={async () => {
                      await api(`/admin/events/${e.id}`, { method: 'DELETE' });
                      notify('Event removed', 'success');
                      loadAll();
                    }}
                    className="px-2.5 py-1 rounded border border-red-300 text-red-600 text-xs"
                  >
                    Delete
                  </button>
                ),
              },
            ]}
          />
        </div>
      )}

      {activeTab === 'transactions' && (
        <div className="space-y-4">
          <h2 className="text-xl font-bold">Financial Ledger</h2>
          <DataTable
            rows={transactions}
            searchKeys={['reference', 'user_name', 'description', 'provider']}
            columns={[
              { key: 'reference', label: 'Ref' },
              { key: 'user_name', label: 'User' },
              { key: 'description', label: 'Description' },
              { key: 'provider', label: 'Channel' },
              { key: 'amount', label: 'Amount', align: 'right', render: (t) => formatCurrency(t.amount) },
              { key: 'status', label: 'Status' },
            ]}
          />
        </div>
      )}

      {activeTab === 'payouts' && (
        <div className="space-y-4">
          <h2 className="text-xl font-bold">Expert Withdrawal Requests</h2>
          <DataTable
            rows={payouts}
            columns={[
              { key: 'expert_name', label: 'Expert' },
              { key: 'method', label: 'Method' },
              { key: 'amount', label: 'Amount', align: 'right', render: (p) => formatCurrency(p.amount) },
              { key: 'status', label: 'Status' },
              {
                key: 'actions',
                label: 'Process',
                align: 'right',
                render: (p) =>
                  p.status === 'pending' ? (
                    <button
                      type="button"
                      onClick={async () => {
                        await api(`/admin/payouts/${p.id}`, { method: 'PUT', body: { status: 'paid' } });
                        notify('Payout released', 'success');
                        loadAll();
                      }}
                      className="px-3 py-1 rounded bg-emerald-600 text-white text-xs font-semibold"
                    >
                      Mark Paid
                    </button>
                  ) : (
                    <span className="text-xs text-slate-400">Settled</span>
                  ),
              },
            ]}
          />
        </div>
      )}

      {activeTab === 'refunds' && (
        <div className="space-y-4">
          <h2 className="text-xl font-bold">Course Refund Queue</h2>
          <DataTable
            rows={refunds}
            columns={[
              { key: 'user_name', label: 'Learner' },
              { key: 'course_title', label: 'Course' },
              { key: 'reason', label: 'Reason' },
              { key: 'amount', label: 'Amount', align: 'right', render: (r) => formatCurrency(r.amount) },
              { key: 'status', label: 'Status' },
              {
                key: 'actions',
                label: 'Decision',
                align: 'right',
                render: (r) =>
                  r.status === 'requested' ? (
                    <div className="flex justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={async () => {
                          await api(`/admin/refunds/${r.id}`, { method: 'PUT', body: { status: 'approved' } });
                          notify('Refund credited to wallet', 'success');
                          loadAll();
                        }}
                        className="px-2.5 py-1 rounded bg-emerald-600 text-white text-xs"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await api(`/admin/refunds/${r.id}`, { method: 'PUT', body: { status: 'rejected' } });
                          loadAll();
                        }}
                        className="px-2.5 py-1 rounded border border-red-300 text-red-600 text-xs"
                      >
                        Reject
                      </button>
                    </div>
                  ) : (
                    r.status
                  ),
              },
            ]}
          />
        </div>
      )}

      {activeTab === 'coupons' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold">Promo Coupons</h2>
            <button type="button" onClick={() => setNewCouponOpen(true)} className="px-4 py-2 rounded-lg bg-[#0f4c81] text-white text-xs font-semibold">
              + Create Coupon
            </button>
          </div>
          <DataTable
            rows={coupons}
            columns={[
              { key: 'code', label: 'Code' },
              { key: 'discount_type', label: 'Type' },
              { key: 'discount_value', label: 'Value', align: 'right' },
              { key: 'used_count', label: 'Redemptions', align: 'right' },
              { key: 'active', label: 'Active', render: (c) => (c.active ? 'Active' : 'Paused') },
              {
                key: 'actions',
                label: 'Toggle',
                align: 'right',
                render: (c) => (
                  <button
                    type="button"
                    onClick={async () => {
                      await api(`/admin/coupons/${c.id}/toggle`, { method: 'PUT' });
                      loadAll();
                    }}
                    className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 text-xs"
                  >
                    {c.active ? 'Pause' : 'Activate'}
                  </button>
                ),
              },
            ]}
          />
        </div>
      )}

      {activeTab === 'claims' && (
        <div className="space-y-4">
          <h2 className="text-xl font-bold">Guarantee & Protection Claims</h2>
          <DataTable
            rows={claims}
            columns={[
              { key: 'id', label: 'ID' },
              { key: 'title', label: 'Claim' },
              { key: 'description', label: 'Details' },
              { key: 'status', label: 'Status' },
              {
                key: 'actions',
                label: 'Resolve',
                align: 'right',
                render: (c) => (
                  <button
                    type="button"
                    onClick={async () => {
                      await api(`/admin/claims/${c.id}`, { method: 'PUT', body: { status: 'resolved' } });
                      notify('Claim resolved', 'success');
                      loadAll();
                    }}
                    className="px-2.5 py-1 rounded bg-teal-600 text-white text-xs"
                  >
                    Mark Resolved
                  </button>
                ),
              },
            ]}
          />
        </div>
      )}

      {activeTab === 'tickets' && (
        <div className="space-y-4">
          <h2 className="text-xl font-bold">Support Tickets</h2>
          <DataTable
            rows={tickets}
            searchKeys={['reference', 'subject', 'user_name', 'status']}
            columns={[
              { key: 'reference', label: 'Ref' },
              { key: 'user_name', label: 'Requester' },
              { key: 'subject', label: 'Subject' },
              { key: 'priority', label: 'Priority' },
              { key: 'status', label: 'Status' },
              {
                key: 'actions',
                label: 'Action',
                align: 'right',
                render: (t) => (
                  <button
                    type="button"
                    onClick={async () => {
                      await api(`/admin/tickets/${t.id}`, { method: 'PUT', body: { status: 'resolved' } });
                      notify('Ticket closed', 'success');
                      loadAll();
                    }}
                    className="px-2.5 py-1 rounded bg-emerald-600 text-white text-xs"
                  >
                    Close Ticket
                  </button>
                ),
              },
            ]}
          />
        </div>
      )}

      {activeTab === 'reviews' && (
        <div className="space-y-4">
          <h2 className="text-xl font-bold">Reviews Moderation</h2>
          <DataTable
            rows={reviews}
            columns={[
              { key: 'author_name', label: 'Author' },
              { key: 'rating', label: 'Rating', render: (r) => `${r.rating} ★` },
              { key: 'comment', label: 'Comment' },
              { key: 'status', label: 'Status' },
              {
                key: 'actions',
                label: 'Moderate',
                align: 'right',
                render: (r) => (
                  <button
                    type="button"
                    onClick={async () => {
                      await api(`/admin/reviews/${r.id}`, { method: 'PUT', body: { status: r.status === 'published' ? 'hidden' : 'published' } });
                      loadAll();
                    }}
                    className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 text-xs"
                  >
                    {r.status === 'published' ? 'Hide' : 'Publish'}
                  </button>
                ),
              },
            ]}
          />
        </div>
      )}

      {activeTab === 'broadcasts' && (
        <div className="max-w-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
          <h2 className="text-lg font-bold">Send Platform Broadcast</h2>
          <form
            className="space-y-3"
            onSubmit={async (e) => {
              e.preventDefault();
              const res = await api<{ sent: number }>('/admin/notifications/broadcast', {
                method: 'POST',
                body: { title: broadcastTitle, message: broadcastMsg, audience: broadcastAudience },
              });
              notify(`Broadcast delivered to ${res.sent} recipient(s)`, 'success');
              setBroadcastTitle('');
              setBroadcastMsg('');
            }}
          >
            <select
              value={broadcastAudience}
              onChange={(e) => setBroadcastAudience(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
            >
              <option value="all">All Active Users</option>
              <option value="learners">Learners Only</option>
              <option value="experts">Experts Only</option>
              <option value="institutions">Institution Operations</option>
            </select>
            <input
              required
              value={broadcastTitle}
              onChange={(e) => setBroadcastTitle(e.target.value)}
              placeholder="Announcement Title"
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
            <textarea
              required
              rows={3}
              value={broadcastMsg}
              onChange={(e) => setBroadcastMsg(e.target.value)}
              placeholder="Broadcast message..."
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
            <button type="submit" className="px-4 py-2 rounded-lg bg-[#0f4c81] text-white text-sm font-semibold">
              Dispatch Notification
            </button>
          </form>
        </div>
      )}

      {activeTab === 'audit' && (
        <div className="space-y-4">
          <h2 className="text-xl font-bold">Security & Governance Audit Log</h2>
          <DataTable
            rows={auditLogs}
            searchKeys={['action', 'target', 'actor_name']}
            columns={[
              { key: 'action', label: 'Action' },
              { key: 'target', label: 'Target' },
              { key: 'actor_name', label: 'Actor' },
              { key: 'created_at', label: 'Timestamp', render: (l) => formatDate(l.created_at) },
            ]}
          />
        </div>
      )}

      {activeTab === 'settings' && (
        <div className="max-w-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
          <h2 className="text-lg font-bold">Global Platform Configuration</h2>
          <form
            className="space-y-3"
            onSubmit={async (e) => {
              e.preventDefault();
              await api('/admin/settings', { method: 'PUT', body: { settings } });
              notify('Platform settings saved', 'success');
            }}
          >
            {Object.entries(settings).map(([k, v]) => (
              <div key={k}>
                <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">{k.replace(/_/g, ' ')}</label>
                <input
                  value={v}
                  onChange={(e) => setSettings((prev) => ({ ...prev, [k]: e.target.value }))}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
            ))}
            <button type="submit" className="px-4 py-2 rounded-lg bg-[#0f4c81] text-white text-sm font-semibold">
              Save Settings
            </button>
          </form>
        </div>
      )}

      {activeTab === 'profile' && (
        <div className="max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-3">
          <h2 className="text-lg font-bold">Administrator Profile</h2>
          <div className="text-sm space-y-1">
            <div>Name: <strong>{user?.name}</strong></div>
            <div>Email: <strong>{user?.email}</strong></div>
            <div>Role: <strong>{user?.role}</strong></div>
          </div>
          <button type="button" onClick={() => refreshUser()} className="px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold">
            Refresh Session
          </button>
        </div>
      )}

      {/* Edit User Modal */}
      <Modal open={!!editingUser} title={`Edit User · ${editingUser?.name || ''}`} onClose={() => setEditingUser(null)}>
        {editingUser && (
          <form
            className="space-y-3"
            onSubmit={async (e) => {
              e.preventDefault();
              await api(`/admin/users/${editingUser.id}`, {
                method: 'PUT',
                body: { name: editingUser.name, role: editingUser.role, status: editingUser.status },
              });
              notify('User updated', 'success');
              setEditingUser(null);
              loadAll();
            }}
          >
            <input
              value={editingUser.name}
              onChange={(e) => setEditingUser({ ...editingUser, name: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
            <select
              value={editingUser.role}
              onChange={(e) => setEditingUser({ ...editingUser, role: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
            >
              <option value="learner">learner</option>
              <option value="expert">expert</option>
              <option value="institution">institution</option>
              <option value="admin">admin</option>
            </select>
            <select
              value={editingUser.status}
              onChange={(e) => setEditingUser({ ...editingUser, status: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
            >
              <option value="active">active</option>
              <option value="pending">pending</option>
              <option value="suspended">suspended</option>
              <option value="rejected">rejected</option>
            </select>
            <button type="submit" className="px-4 py-2 rounded-lg bg-[#0f4c81] text-white text-sm font-semibold">
              Save Changes
            </button>
          </form>
        )}
      </Modal>

      {/* Institution Modal */}
      <Modal open={instModalOpen} title={editingInst?.id ? 'Manage Institution' : 'Add Institution'} onClose={() => setInstModalOpen(false)}>
        {editingInst && (
          <form
            className="space-y-3"
            onSubmit={async (e) => {
              e.preventDefault();
              if (editingInst.id) {
                await api(`/admin/institutions/${editingInst.id}`, { method: 'PUT', body: editingInst });
              } else {
                await api('/admin/institutions', { method: 'POST', body: editingInst });
              }
              notify('Institution saved', 'success');
              setInstModalOpen(false);
              loadAll();
            }}
          >
            <input
              required
              value={editingInst.name}
              onChange={(e) => setEditingInst({ ...editingInst, name: e.target.value })}
              placeholder="Institution Name"
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
            <select
              value={editingInst.type || 'corporate'}
              onChange={(e) => setEditingInst({ ...editingInst, type: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
            >
              <option value="corporate">Corporate Academy</option>
              <option value="university">University</option>
              <option value="bootcamp">Training Bootcamp</option>
            </select>
            <input
              required
              type="email"
              value={editingInst.contact_email || ''}
              onChange={(e) => setEditingInst({ ...editingInst, contact_email: e.target.value })}
              placeholder="Contact Email"
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
            <button type="submit" className="px-4 py-2 rounded-lg bg-[#0f4c81] text-white text-sm font-semibold">
              Save Institution
            </button>
          </form>
        )}
      </Modal>

      {/* Provision Expert Modal */}
      <Modal open={newExpertOpen} title="Provision Verified Expert" onClose={() => setNewExpertOpen(false)}>
        <form
          className="space-y-3"
          onSubmit={async (e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            const res = await api<{ temp_password: string }>('/admin/experts/create', {
              method: 'POST',
              body: {
                name: fd.get('name'),
                email: fd.get('email'),
                specialization: fd.get('specialization'),
                hourly_rate: Number(fd.get('hourly_rate')),
                bio: fd.get('bio'),
              },
            });
            notify(`Expert created! Temp password: ${res.temp_password}`, 'success');
            setNewExpertOpen(false);
            loadAll();
          }}
        >
          <input name="name" required placeholder="Full name" className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
          <input name="email" type="email" required placeholder="Email" className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
          <input name="specialization" required placeholder="Specialization" className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
          <input name="hourly_rate" type="number" defaultValue={125} required placeholder={`Hourly Rate (eq. ${formatCurrency(125)})`} className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
          <textarea name="bio" rows={2} placeholder="Bio" className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
          <button type="submit" className="px-4 py-2 rounded-lg bg-[#0f4c81] text-white text-sm font-semibold">Create Expert</button>
        </form>
      </Modal>

      {/* New Event Modal */}
      <Modal open={newEventOpen} title="Schedule Platform Event" onClose={() => setNewEventOpen(false)}>
        <form
          className="space-y-3"
          onSubmit={async (e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            await api('/admin/events', {
              method: 'POST',
              body: { title: fd.get('title'), host_name: fd.get('host_name'), event_date: fd.get('event_date'), category: fd.get('category') },
            });
            notify('Event published', 'success');
            setNewEventOpen(false);
            loadAll();
          }}
        >
          <input name="title" required placeholder="Event Title" className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
          <input name="host_name" required placeholder="Host Speaker" className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
          <input name="event_date" type="date" required className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
          <input name="category" placeholder="Category" className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
          <button type="submit" className="px-4 py-2 rounded-lg bg-[#0f4c81] text-white text-sm font-semibold">Publish Event</button>
        </form>
      </Modal>

      {/* New Coupon Modal */}
      <Modal open={newCouponOpen} title="Create Promo Coupon" onClose={() => setNewCouponOpen(false)}>
        <form
          className="space-y-3"
          onSubmit={async (e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            await api('/admin/coupons', {
              method: 'POST',
              body: { code: String(fd.get('code')).toUpperCase(), discount_type: fd.get('discount_type'), discount_value: Number(fd.get('discount_value')) },
            });
            notify('Coupon created', 'success');
            setNewCouponOpen(false);
            loadAll();
          }}
        >
          <input name="code" required placeholder="Code (e.g. LAUNCH25)" className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 uppercase font-mono" />
          <select name="discount_type" className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950">
            <option value="percent">Percent (%)</option>
            <option value="fixed">Fixed Amount ({currency})</option>
          </select>
          <input name="discount_value" type="number" defaultValue={20} required className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
          <button type="submit" className="px-4 py-2 rounded-lg bg-[#0f4c81] text-white text-sm font-semibold">Create Coupon</button>
        </form>
      </Modal>

      {/* Dispute Arbitration Modal */}
      <Modal open={!!activeDispute} title={`Arbitrate Dispute #${activeDispute?.id || ''}`} onClose={() => setActiveDispute(null)}>
        {activeDispute && (
          <form
            className="space-y-3"
            onSubmit={async (e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              await api(`/admin/disputes/${activeDispute.id}`, {
                method: 'PUT',
                body: { status: fd.get('status'), resolution_notes: fd.get('notes') },
              });
              notify('Dispute decision recorded', 'success');
              setActiveDispute(null);
              loadAll();
            }}
          >
            <p className="text-sm text-slate-600 dark:text-slate-300">Reason: <strong>{activeDispute.reason}</strong></p>
            <select name="status" className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950">
              <option value="resolved_refund">Refund Learner Escrow</option>
              <option value="resolved_release">Release Escrow to Expert</option>
              <option value="rejected">Dismiss Dispute</option>
            </select>
            <textarea name="notes" required rows={3} placeholder="Arbitration summary..." className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
            <button type="submit" className="px-4 py-2 rounded-lg bg-[#0f4c81] text-white text-sm font-semibold">Submit Arbitration</button>
          </form>
        )}
      </Modal>

      <ConsultationModal consultation={activeConsult} onClose={() => setActiveConsult(null)} onUpdated={loadAll} />
    </AppShell>
  );
}
