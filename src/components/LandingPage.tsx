import React, { useEffect, useState } from 'react';
import { ArrowRight, Award, Check, ChevronDown, Moon, ShieldCheck, Sun } from 'lucide-react';
import { api, formatCurrency } from '../services/api';
import { EH_CONFIG, INSTITUTION_SECTORS, type UserRole } from '../types';
import { useApp } from '../context/AppContext';

export function LandingPage({ onNavigate }: { onNavigate: (hash: string) => void }) {
  const { theme, toggleTheme, currency, user, notify } = useApp();
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [certSerial, setCertSerial] = useState('');
  const [inquirySent, setInquirySent] = useState(false);
  const [inquiryName, setInquiryName] = useState('');
  const [inquiryEmail, setInquiryEmail] = useState('');
  const [inquiryOrg, setInquiryOrg] = useState('');
  const [inquirySector, setInquirySector] = useState<string>(INSTITUTION_SECTORS[0]);
  const [inquiryNotes, setInquiryNotes] = useState('');

  const faqs = [
    {
      q: 'What makes ExpertHub different from standalone course platforms?',
      a: 'ExpertHub combines structured E-School learning, live 1-on-1 decision advisory across nine specialized domains, and full institutional operations management in one unified system—ensuring knowledge leads directly to real-world execution.',
    },
    {
      q: 'Who uses ExpertHub?',
      a: 'Ambitious professionals and students advancing their careers, verified industry practitioners advising clients 1-on-1, and institutions—including universities, hospitals, manufacturers, financial firms, and public agencies—running structured workforce training.',
    },
    {
      q: 'How are 1-on-1 advisory engagements structured and protected?',
      a: 'Every consultation begins with a structured pre-session brief and runs inside a shared decision workspace featuring weighted Decision Matrices, action roadmaps, milestone follow-ups, and escrow payment protection.',
    },
    {
      q: 'How does ExpertHub support institutional compliance and quality assurance?',
      a: 'Institutional workspaces include multi-campus cohort management, workforce performance ROI tracking, ISO/GMP quality control inspections with CAPA workflows, SOP operator readiness gates, and SAML/OIDC single sign-on.',
    },
  ];

  const handleInquirySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inquiryName.trim() || !inquiryEmail.includes('@')) {
      notify('Please enter your name and a valid work email address.', 'error');
      return;
    }
    setInquirySent(true);
    notify('Institutional deployment request received.', 'success');
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* 3-Zone Top Bar */}
      <header className="sticky top-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <a href="#/" className="font-bold text-xl tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0">
            ExpertHub
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300">
            <a href="#about" className="whitespace-nowrap shrink-0 hover:text-slate-900 dark:hover:text-white transition-colors">About Us</a>
            <a href="#advisory" className="whitespace-nowrap shrink-0 hover:text-slate-900 dark:hover:text-white transition-colors">Advisory</a>
            <a href="#institutions" className="whitespace-nowrap shrink-0 hover:text-slate-900 dark:hover:text-white transition-colors">Institutions</a>
            <a href="#pricing" className="whitespace-nowrap shrink-0 hover:text-slate-900 dark:hover:text-white transition-colors">Plans</a>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
              aria-label="Toggle color theme"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            {user ? (
              <button
                type="button"
                onClick={() => onNavigate(user.role === 'institution' ? '#/institution/dashboard' : '#/dashboard')}
                className="px-4 py-2 rounded-lg bg-[#0f4c81] dark:bg-sky-500 text-white dark:text-slate-950 text-sm font-semibold whitespace-nowrap shrink-0"
              >
                Open Dashboard
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => onNavigate('#/login')}
                  className="px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('#/register')}
                  className="px-4 py-2 rounded-lg bg-[#0f4c81] dark:bg-sky-500 text-white dark:text-slate-950 text-sm font-semibold hover:opacity-95 whitespace-nowrap shrink-0"
                >
                  Get Started
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-12 pb-16 lg:pt-20 lg:pb-24 grid lg:grid-cols-12 gap-10 items-stretch">
        <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
          <div className="text-xs font-semibold uppercase tracking-wider text-teal-700 dark:text-teal-400">
            Learning · Verified Advisory · Institutional Excellence
          </div>
          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight leading-[1.08] text-slate-900 dark:text-white [text-wrap:balance]">
            Where deep expertise meets structured learning and institutional performance.
          </h1>
          <p className="text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
            ExpertHub is an integrated knowledge ecosystem uniting accredited E-School education, 1-on-1 decision advisory across life and career, and quality-driven workforce academies for modern organizations.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate(user ? (user.role === 'institution' ? '#/institution/dashboard' : '#/dashboard') : '#/register')}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#0f4c81] dark:bg-sky-500 text-white dark:text-slate-950 font-semibold text-sm hover:opacity-95 whitespace-nowrap shrink-0"
            >
              {user ? 'Go to Workspace' : 'Get Started'}
              <ArrowRight className="w-4 h-4" />
            </button>
            <a
              href="#about"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-slate-300 dark:border-slate-700 font-semibold text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              About ExpertHub
            </a>
          </div>
          <div className="pt-1 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
            <span>Accredited E-School</span>
            <span>·</span>
            <span>Escrow-Protected Advisory</span>
            <span>·</span>
            <span>ISO & CAPA Institutional Governance</span>
          </div>
        </div>

        <div className="lg:col-span-6 flex">
          <div className="w-full rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-200 dark:bg-slate-800 min-h-[300px]">
            <img
              src="/src/assets/images/hero_learning_hub_1796570631617.jpg"
              alt="Executive engineering, medical, and leadership training environment"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Quantified Authority Metrics Strip */}
      <section className="border-y border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-slate-800">
          {[
            { metric: '4 Consoles', label: 'Unified Ecosystem', detail: 'Learner, Expert, Institution & Platform Governance' },
            { metric: '9 Domains', label: 'Decision Advisory', detail: 'Career, Finance, Legal, Health, Tech & Life' },
            { metric: '8 Sectors', label: 'Institutional Academies', detail: 'Corporate, Universities, Hospitals & Plants' },
            { metric: '100% Verified', label: 'Trust & Credentials', detail: 'Escrow protection & tamper-proof certificates' },
          ].map((item) => (
            <div key={item.label} className="py-6 px-4 sm:px-6">
              <div className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white tabular-nums">{item.metric}</div>
              <div className="mt-1 text-sm font-semibold text-slate-800 dark:text-slate-200">{item.label}</div>
              <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{item.detail}</div>
            </div>
          ))}
        </div>
      </section>

      {/* About ExpertHub & Editorial Architecture */}
      <section id="about" className="bg-slate-50 dark:bg-slate-950 py-16 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-12">
          <div className="max-w-3xl">
            <div className="text-xs font-semibold uppercase tracking-wider text-teal-700 dark:text-teal-400">About ExpertHub</div>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 dark:text-white [text-wrap:balance]">
              Closing the gap between learning theory, critical life decisions, and operational excellence
            </h2>
            <p className="mt-3 text-slate-600 dark:text-slate-300 leading-relaxed">
              Most platforms treat education, expert guidance, and organizational training as disconnected silos. ExpertHub unifies them on a single foundation—empowering individuals to master practical craft, consult seasoned authorities when stakes are high, and equip institutions with audit-ready workforce readiness.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            <div id="eschool" className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-3">
              <div className="text-sm font-mono font-bold text-[#0f4c81] dark:text-sky-400">01.</div>
              <h3 className="text-lg font-bold">E-School & Learner Support</h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Structured video and reading modules, spaced-repetition flashcards, Focus Pomodoro planner, peer study circles, TA tutoring desk, and verified course certificates.
              </p>
            </div>

            <div id="advisory" className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-3">
              <div className="text-sm font-mono font-bold text-teal-700 dark:text-teal-400">02.</div>
              <h3 className="text-lg font-bold">9-Domain 1-on-1 Advisory</h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Pre-session dilemma briefs, weighted Decision Matrices, milestone roadmaps, and escrow-protected sessions across Career, Finance, Health, Legal, Tech, Education, Business, Mindset, and Relocation.
              </p>
            </div>

            <div id="institutions" className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-3">
              <div className="text-sm font-mono font-bold text-amber-700 dark:text-amber-400">03.</div>
              <h3 className="text-lg font-bold">Institutional Operations & QC</h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Cross-sector training cohorts, workforce Performance & ROI scorecards, ISO/GMP Quality Control & CAPA inspections, SOP Production Go-Live gates, and 9-box succession planning.
              </p>
            </div>
          </div>

          {/* Principal Advisor Spotlight & Credential Lookup */}
          <div className="grid lg:grid-cols-2 gap-8 items-stretch pt-2">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col sm:flex-row gap-5 items-center justify-between">
              <div className="flex flex-col sm:flex-row gap-5 items-center">
                <div className="w-24 h-24 rounded-xl overflow-hidden shrink-0 bg-slate-200 dark:bg-slate-800">
                  <img
                    src="/src/assets/images/expert_portrait_one_1796570631672.jpg"
                    alt="Dr. Sarah Kimani, Principal Systems Architect and Lead Expert"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-teal-700 dark:text-teal-400">Featured Principal Advisor</div>
                  <h4 className="text-lg font-bold mt-0.5">Dr. Sarah Kimani</h4>
                  <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
                    Distributed Systems & Applied AI · 4.9 rating · <strong className="tabular-nums">{formatCurrency(120, currency)}/hr</strong>
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Teaches Fault-Tolerant Microservices & Production AI Architecture
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate(user ? '#/dashboard' : '#/login')}
                className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                Book Advisory
              </button>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden grid sm:grid-cols-5">
              <div className="sm:col-span-2 bg-slate-200 dark:bg-slate-800 min-h-[160px]">
                <img
                  src="/src/assets/images/institution_academy_1796570632228.jpg"
                  alt="Enterprise corporate academy leadership seminar"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="sm:col-span-3 p-5 flex flex-col justify-center">
                <div className="text-xs font-semibold uppercase tracking-wider text-[#0f4c81] dark:text-sky-400">Public Verification Registry</div>
                <h4 className="text-base font-bold mt-1">Verify Credential Serial</h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Validate any institutional training or E-School completion certificate against our cryptographic ledger.
                </p>
                <form
                  className="mt-3 flex gap-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (certSerial.trim()) onNavigate(`#/verify/${encodeURIComponent(certSerial.trim())}`);
                  }}
                >
                  <input
                    type="text"
                    value={certSerial}
                    onChange={(e) => setCertSerial(e.target.value)}
                    placeholder="e.g. EH-INST-2026-8841"
                    className="flex-1 min-w-0 px-3 py-1.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono"
                  />
                  <button type="submit" className="px-3.5 py-1.5 rounded-lg bg-[#0f4c81] dark:bg-sky-500 text-white dark:text-slate-950 text-xs font-semibold whitespace-nowrap shrink-0">
                    Verify
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Plans & Access */}
      <section id="pricing" className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 py-16 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-10">
          <div className="max-w-2xl">
            <div className="text-xs font-semibold uppercase tracking-wider text-[#0f4c81] dark:text-sky-400">Membership & Licensing</div>
            <h2 className="mt-1 text-3xl font-bold tracking-tight">Built for learners, practitioners, and institutions</h2>
            <p className="mt-2 text-slate-600 dark:text-slate-300">
              Start learning free, join our vetted network of advisors, or deploy a dedicated academy for your organization.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                name: 'Individual Learner',
                price: formatCurrency(0, currency),
                cadence: 'Free account · pay per course or session',
                featured: false,
                perks: [
                  'Full E-School catalog & interactive labs',
                  'Spaced-repetition flashcards & Pomodoro planner',
                  'Escrow-backed 1-on-1 decision sessions',
                  'Cryptographically verifiable certificates',
                ],
                cta: 'Create Learner Account',
              },
              {
                name: 'Verified Expert',
                price: '15% Fee',
                cadence: 'Platform commission on completed engagements',
                featured: false,
                perks: [
                  'Course, quiz & capstone project builder',
                  'Multi-tier 15m / 30m / 60m slot scheduling',
                  'Automated payouts via M-Pesa, card & wire',
                  'Live decision-matrix & roadmap workspace',
                ],
                cta: 'Apply as Expert',
              },
              {
                name: 'Enterprise & Institution',
                price: formatCurrency(1490, currency),
                cadence: 'Per month · unlimited tracks & campuses',
                featured: true,
                perks: [
                  'Multi-campus cohorts, waitlists & bulk CSV import',
                  'ISO/GMP Quality Controls, CAPA & SOP Go-Live gates',
                  'Workforce Performance ROI & 9-Box Succession Grid',
                  'SAML/OIDC SSO, API keys & scheduled executive reports',
                ],
                cta: 'Deploy Institutional Academy',
              },
            ].map((tier) => (
              <div
                key={tier.name}
                className={`rounded-xl p-6 flex flex-col justify-between bg-slate-50 dark:bg-slate-950 ${
                  tier.featured
                    ? 'border-2 border-[#0f4c81] dark:border-sky-500'
                    : 'border border-slate-200 dark:border-slate-800'
                }`}
              >
                <div>
                  <div className="text-sm font-semibold text-slate-600 dark:text-slate-300">{tier.name}</div>
                  <div className="mt-2 text-3xl font-extrabold tabular-nums text-slate-900 dark:text-white">{tier.price}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">{tier.cadence}</div>
                  <ul className="mt-5 space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
                    {tier.perks.map((p) => (
                      <li key={p} className="flex items-start gap-2">
                        <Check className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0 mt-0.5" />
                        <span>{p}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('#/register')}
                  className={`mt-6 w-full py-2.5 rounded-lg font-semibold text-sm transition-colors ${
                    tier.featured
                      ? 'bg-[#0f4c81] dark:bg-sky-500 text-white dark:text-slate-950 hover:opacity-95'
                      : 'border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-white dark:hover:bg-slate-900'
                  }`}
                >
                  {tier.cta}
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Client Evidence & Institutional Inquiry */}
      <section id="contact" className="max-w-7xl mx-auto px-4 sm:px-6 py-16 lg:py-20 space-y-14">
        <div className="grid md:grid-cols-2 gap-6">
          <blockquote className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
            <p className="text-slate-700 dark:text-slate-200 text-sm leading-relaxed">
              "Consolidating our clinical safety curricula, CAPA quality inspections, and regional advisory mentorship inside ExpertHub reduced onboarding ramp time across three campuses by 34%."
            </p>
            <footer className="mt-4 text-xs font-semibold text-slate-500 dark:text-slate-400">
              Nadia Okafor · VP of Engineering & Operations Enablement, Acme Regional Holdings
            </footer>
          </blockquote>
          <blockquote className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
            <p className="text-slate-700 dark:text-slate-200 text-sm leading-relaxed">
              "Having tiered 1-on-1 decision sessions alongside self-paced technical tracks lets founders and senior engineers move from architecture review to verified execution in hours."
            </p>
            <footer className="mt-4 text-xs font-semibold text-slate-500 dark:text-slate-400">
              Marcus Sterling · Principal Enterprise Security Advisor
            </footer>
          </blockquote>
        </div>

        <div className="grid lg:grid-cols-12 gap-8 items-start">
          {/* Institutional Deployment Inquiry */}
          <div className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-teal-700 dark:text-teal-400">Partner With Us</div>
              <h3 className="text-xl font-bold mt-1">Request an Institutional Deployment</h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
                Launch multi-campus academies, accredited training programmes, and compliance governance tailored to your organization.
              </p>
            </div>

            {inquirySent ? (
              <div className="rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 p-5 space-y-2">
                <div className="text-sm font-bold text-emerald-800 dark:text-emerald-300">Deployment inquiry submitted</div>
                <p className="text-xs text-emerald-700 dark:text-emerald-200">
                  Thank you, <strong>{inquiryName}</strong>. Our enterprise onboarding team will contact <strong>{inquiryEmail}</strong> regarding <strong>{inquiryOrg || inquirySector}</strong> within one business day.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setInquirySent(false);
                    setInquiryName('');
                    setInquiryEmail('');
                    setInquiryOrg('');
                    setInquiryNotes('');
                  }}
                  className="text-xs font-semibold underline text-emerald-800 dark:text-emerald-300"
                >
                  Submit another inquiry
                </button>
              </div>
            ) : (
              <form onSubmit={handleInquirySubmit} className="space-y-3">
                <div className="grid sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    value={inquiryName}
                    onChange={(e) => setInquiryName(e.target.value)}
                    placeholder="Full name & title"
                    className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                  />
                  <input
                    type="email"
                    required
                    value={inquiryEmail}
                    onChange={(e) => setInquiryEmail(e.target.value)}
                    placeholder="Work email address"
                    className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                  />
                </div>
                <div className="grid sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={inquiryOrg}
                    onChange={(e) => setInquiryOrg(e.target.value)}
                    placeholder="Organization / Institution name"
                    className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                  />
                  <select
                    value={inquirySector}
                    onChange={(e) => setInquirySector(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                  >
                    {INSTITUTION_SECTORS.map((sector) => (
                      <option key={sector} value={sector}>{sector}</option>
                    ))}
                  </select>
                </div>
                <textarea
                  rows={3}
                  value={inquiryNotes}
                  onChange={(e) => setInquiryNotes(e.target.value)}
                  placeholder="Share estimated cohort size, training fields, or compliance requirements..."
                  className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                />
                <button
                  type="submit"
                  className="w-full sm:w-auto px-5 py-2.5 rounded-lg bg-[#0f4c81] dark:bg-sky-500 text-white dark:text-slate-950 text-sm font-semibold hover:opacity-95"
                >
                  Request Institutional Onboarding
                </button>
              </form>
            )}
          </div>

          {/* FAQ Accordion */}
          <div className="lg:col-span-6 space-y-3">
            <h3 className="text-xl font-bold mb-2">Frequently Asked Questions</h3>
            {faqs.map((item, idx) => (
              <div key={item.q} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
                <button
                  type="button"
                  onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                  className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left font-semibold text-sm"
                >
                  <span>{item.q}</span>
                  <ChevronDown className={`w-4 h-4 shrink-0 transition-transform ${openFaq === idx ? 'rotate-180' : ''}`} />
                </button>
                {openFaq === idx && <div className="px-5 pb-4 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{item.a}</div>}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Hosting-Ready Production Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 grid sm:grid-cols-2 lg:grid-cols-4 gap-8 text-sm">
          <div className="space-y-2">
            <div className="font-bold text-base text-slate-900 dark:text-white">ExpertHub</div>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              An integrated platform for accredited E-School education, verified 1-on-1 decision advisory, and quality-governed institutional academies.
            </p>
          </div>
          <div className="space-y-2">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">About ExpertHub</div>
            <div className="flex flex-col gap-1.5 text-xs text-slate-600 dark:text-slate-300">
              <a href="#about" className="hover:text-slate-900 dark:hover:text-white">Our Mission</a>
              <a href="#eschool" className="hover:text-slate-900 dark:hover:text-white">E-School & Study Hub</a>
              <a href="#advisory" className="hover:text-slate-900 dark:hover:text-white">9-Domain Advisory</a>
              <a href="#institutions" className="hover:text-slate-900 dark:hover:text-white">Institutional Academies</a>
            </div>
          </div>
          <div className="space-y-2">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">Access & Verification</div>
            <div className="flex flex-col gap-1.5 text-xs text-slate-600 dark:text-slate-300">
              <button type="button" onClick={() => onNavigate('#/login')} className="text-left hover:text-slate-900 dark:hover:text-white">Sign In</button>
              <button type="button" onClick={() => onNavigate('#/register')} className="text-left hover:text-slate-900 dark:hover:text-white">Get Started</button>
              <a href="#pricing" className="hover:text-slate-900 dark:hover:text-white">Membership & Plans</a>
              <a href="#contact" className="hover:text-slate-900 dark:hover:text-white">Institutional Onboarding</a>
            </div>
          </div>
          <div className="space-y-2">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">Trust & Governance</div>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Escrow-Protected Consultations
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              ISO & CAPA Quality Audits · Verified Credential Registry
            </p>
          </div>
        </div>
        <div className="border-t border-slate-200 dark:border-slate-800">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span>© {new Date().getFullYear()} {EH_CONFIG.PLATFORM_NAME}. All rights reserved.</span>
            <span>E-School · Decision Advisory · Institutional Workforce Operations</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

export function AuthScreen({
  mode,
  onNavigate,
}: {
  mode: 'login' | 'register' | 'forgot' | 'reset' | 'setup';
  onNavigate: (hash: string) => void;
}) {
  const { login, notify } = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<UserRole>('learner');
  const [instName, setInstName] = useState('');
  const [spec, setSpec] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleDemo = async (demoEmail: string, demoPass: string) => {
    setSubmitting(true);
    try {
      const u = await login(demoEmail, demoPass);
      notify(`Signed in as ${u.name}`, 'success');
      onNavigate(u.role === 'institution' ? '#/institution/dashboard' : '#/dashboard');
    } catch (e: any) {
      notify(e.message || 'Sign in failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (mode === 'login') {
        const u = await login(email, password);
        notify(`Welcome back, ${u.name}`, 'success');
        onNavigate(u.role === 'institution' ? '#/institution/dashboard' : '#/dashboard');
      } else if (mode === 'register') {
        const res = await api<{ message: string }>('/auth/register', {
          method: 'POST',
          body: { name, email, password, role, extra: { institution_name: instName, specialization: spec } },
        });
        notify(res.message || 'Account created', 'success');
        onNavigate('#/login');
      } else if (mode === 'forgot') {
        const res = await api<{ reset_token: string }>('/auth/forgot', { method: 'POST', body: { email } });
        notify(`Reset token generated: ${res.reset_token}`, 'success');
        setResetToken(res.reset_token || '');
        onNavigate('#/reset');
      } else if (mode === 'reset') {
        await api('/auth/reset', { method: 'POST', body: { token: resetToken, password } });
        notify('Password updated. You can sign in now.', 'success');
        onNavigate('#/login');
      } else if (mode === 'setup') {
        await api('/auth/setup-account', { method: 'POST', body: { email, password } });
        notify('Account activated! Sign in now.', 'success');
        onNavigate('#/login');
      }
    } catch (err: any) {
      notify(err.message || 'Authentication error', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-5">
        <div className="flex items-center justify-between">
          <a href="#/" className="font-bold text-lg text-slate-900 dark:text-white">ExpertHub</a>
          <a href="#/" className="text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white">Back to home</a>
        </div>

        <div>
          <h1 className="text-xl font-bold">
            {mode === 'login' ? 'Sign in to your console' : mode === 'register' ? 'Create an account' : mode === 'forgot' ? 'Reset password' : mode === 'reset' ? 'Confirm new password' : 'Complete invited account'}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Unified workspace for E-School, Advisory, and Corporate Academies.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          {mode === 'register' && (
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Full name"
              className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          )}
          {mode !== 'reset' && (
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email address"
              className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          )}
          {mode === 'reset' && (
            <input
              type="text"
              required
              value={resetToken}
              onChange={(e) => setResetToken(e.target.value)}
              placeholder="Reset token"
              className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
            />
          )}
          {mode !== 'forgot' && (
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={mode === 'reset' || mode === 'setup' ? 'New password' : 'Password'}
              className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          )}
          {mode === 'register' && (
            <>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                <option value="learner">Learner Account</option>
                <option value="expert">Subject-Matter Expert</option>
                <option value="institution">Institution / Enterprise Academy</option>
              </select>
              {role === 'institution' && (
                <input
                  type="text"
                  value={instName}
                  onChange={(e) => setInstName(e.target.value)}
                  placeholder="Organization / Academy Name"
                  className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              )}
              {role === 'expert' && (
                <input
                  type="text"
                  value={spec}
                  onChange={(e) => setSpec(e.target.value)}
                  placeholder="Primary specialization"
                  className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              )}
            </>
          )}
          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded-lg bg-[#0f4c81] dark:bg-sky-500 text-white dark:text-slate-950 text-sm font-semibold disabled:opacity-50"
          >
            {submitting ? 'Processing...' : mode === 'login' ? 'Sign In' : mode === 'register' ? 'Create Account' : 'Continue'}
          </button>
        </form>

        {mode === 'login' && (
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">One-Click Role Demos</div>
            <div className="grid grid-cols-2 gap-2">
              {EH_CONFIG.DEMO_ACCOUNTS.map((d) => (
                <button
                  key={d.role}
                  type="button"
                  disabled={submitting}
                  onClick={() => handleDemo(d.email, d.pass)}
                  className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-left hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  <div className="text-xs font-semibold text-slate-900 dark:text-white">{d.label}</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{d.email}</div>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 pt-1">
          {mode === 'login' ? (
            <>
              <a href="#/register" className="hover:underline">Create account</a>
              <a href="#/forgot" className="hover:underline">Forgot password?</a>
            </>
          ) : (
            <a href="#/login" className="hover:underline">Back to sign in</a>
          )}
        </div>
      </div>
    </div>
  );
}

export function VerifyCertificatePage({ serial, onNavigate }: { serial: string; onNavigate: (hash: string) => void }) {
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api(`/verify/${encodeURIComponent(serial)}`)
      .then((res) => setResult(res))
      .catch(() => setResult({ valid: false, status: 'not_found' }))
      .finally(() => setLoading(false));
  }, [serial]);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-4">
      <div className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2 text-teal-700 dark:text-teal-400">
          {result?.valid ? <ShieldCheck className="w-6 h-6" /> : <Award className="w-6 h-6" />}
          <h1 className="text-lg font-bold text-slate-900 dark:text-white">Credential Verification Registry</h1>
        </div>
        <div className="text-xs font-mono text-slate-500">Serial: {serial}</div>
        {loading ? (
          <p className="text-sm text-slate-500">Querying ExpertHub certificate ledger...</p>
        ) : result?.valid ? (
          <div className="border border-emerald-200 dark:border-emerald-800 bg-emerald-50/50 dark:bg-emerald-950/20 rounded-xl p-4 space-y-1.5 text-sm">
            <div className="font-bold text-emerald-800 dark:text-emerald-300">Verified Authentic Credential</div>
            <div>Holder: <strong>{result.certificate?.trainee_name}</strong></div>
            <div>Programme / Course: <strong>{result.certificate?.title || result.certificate?.course_title}</strong></div>
            <div>Issuer: {result.certificate?.institution_name}</div>
            {result.certificate?.blockchain_hash && (
              <div className="text-xs font-mono text-slate-500 break-all pt-1">Hash: {result.certificate.blockchain_hash}</div>
            )}
          </div>
        ) : (
          <div className="border border-red-200 dark:border-red-900 bg-red-50/50 dark:bg-red-950/20 rounded-xl p-4 text-sm text-red-700 dark:text-red-300">
            Credential status: <strong>{result?.status || 'not_found'}</strong>
          </div>
        )}
        <button
          type="button"
          onClick={() => onNavigate('#/')}
          className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-sm font-semibold"
        >
          Return Home
        </button>
      </div>
    </div>
  );
}
