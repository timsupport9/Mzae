/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React, { useEffect, useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { AuthScreen, LandingPage, VerifyCertificatePage } from './components/LandingPage';
import { AdminDashboard } from './dashboards/AdminDashboard';
import { ExpertDashboard } from './dashboards/ExpertDashboard';
import { LearnerDashboard } from './dashboards/LearnerDashboard';
import { InstitutionDashboard } from './dashboards/InstitutionDashboard';

function RouterView() {
  const { user, loadingAuth } = useApp();
  const [hash, setHash] = useState(() => window.location.hash || '#/');

  useEffect(() => {
    const onHash = () => setHash(window.location.hash || '#/');
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const navigate = (nextHash: string) => {
    window.location.hash = nextHash;
    setHash(nextHash);
  };

  if (hash.startsWith('#/verify/')) {
    const serial = decodeURIComponent(hash.slice('#/verify/'.length));
    return <VerifyCertificatePage serial={serial} onNavigate={navigate} />;
  }

  if (loadingAuth) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center text-sm text-slate-500">
        Loading ExpertHub workspace...
      </div>
    );
  }

  if (hash === '#/login') return <AuthScreen mode="login" onNavigate={navigate} />;
  if (hash === '#/register') return <AuthScreen mode="register" onNavigate={navigate} />;
  if (hash === '#/forgot') return <AuthScreen mode="forgot" onNavigate={navigate} />;
  if (hash === '#/reset') return <AuthScreen mode="reset" onNavigate={navigate} />;
  if (hash === '#/setup-account') return <AuthScreen mode="setup" onNavigate={navigate} />;

  const isDashboardRoute = hash === '#/dashboard' || hash === '#/institution/dashboard';
  if (isDashboardRoute) {
    if (!user) return <AuthScreen mode="login" onNavigate={navigate} />;
    if (user.role === 'admin') return <AdminDashboard />;
    if (user.role === 'expert') return <ExpertDashboard />;
    if (user.role === 'institution') return <InstitutionDashboard />;
    return <LearnerDashboard />;
  }

  return <LandingPage onNavigate={navigate} />;
}

export default function App() {
  return (
    <AppProvider>
      <RouterView />
    </AppProvider>
  );
}
