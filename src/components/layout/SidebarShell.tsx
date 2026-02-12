import React, { useEffect, useState, ReactNode } from 'react';
import { LayoutDashboard, Users, Upload, Files, FileWarning, ChevronRight, ChevronLeft, SunMedium, MoonStar, ClipboardCheck, Settings } from 'lucide-react';
import { useNavigation } from '../../context/navigation';

const SidebarLink = ({ to, icon: Icon, label, collapsed }: { to: string; icon: any; label: string; collapsed: boolean }) => {
  const { currentPath, navigate, navGuard } = useNavigation();
  const isActive = currentPath === to;
  return (
    <button
      onClick={() => navigate(to)}
      className={`group w-full flex items-center gap-2 rounded-2xl px-2.5 py-2 transition-colors ${isActive ? 'bg-sky-500 text-slate-50 shadow-md shadow-sky-500/40' : 'text-slate-300 hover:bg-slate-800 hover:text-slate-50'} ${navGuard.active ? 'opacity-60 cursor-not-allowed' : ''}`}
      disabled={navGuard.active}
      title={navGuard.active ? navGuard.message : undefined}
    >
      <Icon className="h-4 w-4 shrink-0" />
      {!collapsed && <span className="whitespace-nowrap">{label}</span>}
    </button>
  );
};

export const SidebarShell = ({ children }: { children: ReactNode }) => {
  const [collapsed, setCollapsed] = useState(false);
  const [dark, setDark] = useState(true);
  useEffect(() => { dark ? document.documentElement.classList.add('dark') : document.documentElement.classList.remove('dark'); }, [dark]);
  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900 transition-colors duration-300 dark:bg-slate-950 dark:text-slate-100 font-sans selection:bg-sky-500/30">
      <aside className={`flex flex-col border-r border-slate-200 bg-slate-900/95 px-3 py-4 text-slate-100 shadow-xl shadow-slate-900/40 backdrop-blur-xl transition-all duration-300 dark:border-slate-800 sticky top-0 h-screen overflow-y-auto z-20 ${collapsed ? 'w-16' : 'w-64'}`}>
        <div className="mb-4 flex items-center justify-between gap-2 px-1">
          <div className="flex items-center gap-2 overflow-hidden">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-sky-500 text-xs font-bold shadow-lg shadow-sky-500/40">TX</div>
            {!collapsed && (
              <div className="leading-tight whitespace-nowrap">
                <p className="text-[11px] uppercase tracking-[0.2em] text-slate-400">Tax Platform</p>
                <p className="text-sm font-semibold">Document Intelligence</p>
              </div>
            )}
          </div>
          <button onClick={() => setCollapsed(c => !c)} className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-800 text-slate-300 hover:bg-slate-700">
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>
        <nav className="mt-2 flex-1 space-y-1 text-sm">
          <SidebarLink to="dashboard" icon={LayoutDashboard} label="Dashboard" collapsed={collapsed} />
          <SidebarLink to="clients" icon={Users} label="Clients" collapsed={collapsed} />
          <SidebarLink to="upload" icon={Upload} label="Upload Documents" collapsed={collapsed} />
          <SidebarLink to="documents" icon={Files} label="All Documents" collapsed={collapsed} />
          <SidebarLink to="other-docs" icon={FileWarning} label="Other Docs Review" collapsed={collapsed} />
          <SidebarLink to="review" icon={ClipboardCheck} label="Human Review" collapsed={collapsed} />
          <SidebarLink to="settings" icon={Settings} label="Settings" collapsed={collapsed} />
        </nav>
        <div className="mt-4 border-t border-slate-800 pt-3">
          <button onClick={() => setDark(d => !d)} className="flex w-full items-center justify-between rounded-2xl bg-slate-800 px-2.5 py-2 text-xs text-slate-200 hover:bg-slate-700">
            <span className="flex items-center gap-2">{dark ? <MoonStar className="h-3.5 w-3.5" /> : <SunMedium className="h-3.5 w-3.5" />}{!collapsed && <span>Toggle theme</span>}</span>
            {!collapsed && (<span className="rounded-full bg-slate-900 px-2 py-0.5 text-[10px] text-slate-400">{dark ? 'Dark' : 'Light'}</span>)}
          </button>
        </div>
      </aside>
      <div className="flex min-h-screen flex-1 flex-col min-w-0">
        <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 pb-8 pt-4">
          {children}
        </main>
      </div>
    </div>
  );
};
