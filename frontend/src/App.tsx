import { ContinuationPage, JourneyStatus } from './pages/Continuation';
import { lazy, Suspense, useEffect, useState, type FormEvent } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { NavLink, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { Activity, ArrowRight, AudioLines, BookOpen, Boxes, BrainCircuit, ChevronDown, ClipboardCheck, FolderGit2, GitBranch, LayoutDashboard, LogOut, Menu, Network, Shield, Users, X } from 'lucide-react';
import { ApiError, api, post, setCsrfToken } from './api';
import type { EvidenceDocument, Project, Session, User } from './types';
import { Badge, Button, Dialog, Empty, ErrorState, Loading, Notice } from './ui';
import { initials } from './formatting';
import { Workspace } from './workspace';
import { ThemeToggle } from './ThemeToggle';
import { OverviewPage, TeamPage } from './pages/Overview';
import { SourcesPage } from './pages/Sources';
import { MemoryPage, InvestigationPage } from './pages/Intelligence';
import { SuccessorPage } from './pages/Chat';
import { RiskPage, HandoverPage, ValidationPage } from './pages/Continuity';
import { JoinPage } from './pages/Onboarding';
import { DemoGuide, DemoPage } from './pages/Demo';
import { LandingPage } from './pages/Landing';
import { Logo } from './Brand';
import { GovernancePage } from './pages/Governance';
import { ContinuityStatus } from './ContinuityStatus';

const GraphPage = lazy(() => import('./pages/Graph').then(module => ({ default: module.GraphPage })));

const navigation = [
  { label: 'Workspace', items: [{ path: '/', label: 'Overview', icon: LayoutDashboard }, { path: '/continue', label: 'My continuation plan', icon: ArrowRight }, { path: '/memory', label: 'Project memory', icon: BookOpen }, { path: '/sources', label: 'Connected sources', icon: FolderGit2 }, { path: '/team', label: 'Knowledge owners', icon: Users }] },
  { label: 'Intelligence', items: [{ path: '/investigation', label: 'Investigation', icon: BrainCircuit }, { path: '/decisions', label: 'Decision intelligence', icon: GitBranch }, { path: '/graph', label: 'Knowledge graph', icon: Network }, { path: '/risk', label: 'Continuity risk', icon: Activity }] },
  { label: 'Transitions', items: [{ path: '/handover', label: 'Handover workspace', icon: Boxes }, { path: '/validation', label: 'Verified transfer', icon: ClipboardCheck }, { path: '/successor', label: 'Digital successor', icon: AudioLines }] },
  { label: 'Governance', items: [{ path: '/governance', label: 'Privacy & audit', icon: Shield }] },
];

export function App() {
  const client = useQueryClient();
  const location = useLocation();
  const navigate = useNavigate();
  const me = useQuery({ queryKey: ['session'], queryFn: () => api<Session>('/auth/me'), retry: false });
  const [projectId, setProjectId] = useState(() => localStorage.getItem('inheria-project') || '');
  const [navOpen, setNavOpen] = useState(false);
  const [switching, setSwitching] = useState(false);
  const [toast, setToast] = useState<{ message: string; error: boolean } | null>(null);
  const [evidenceId, setEvidenceId] = useState<string | null>(null);
  const projects = useQuery({ queryKey: ['projects', me.data?.user.id], queryFn: () => api<Project[]>('/projects'), enabled: !!me.data });
  const project = projects.data?.find(p => p.id === projectId) || projects.data?.[0];
  const demo = useQuery({ queryKey: ['demo-users'], queryFn: () => api<User[]>('/auth/demo-users'), retry: false, enabled: !!me.data });
  const judgePeople = useQuery({ queryKey: ['judge-people', me.data?.user.id], queryFn: () => api<User[]>('/auth/judge-demo/people'), retry: false, enabled: !!me.data && !!project?.is_demo });
  const personas = judgePeople.data || demo.data || [];
  const evidence = useQuery({ queryKey: ['project', project?.id, 'evidence', evidenceId], queryFn: () => api<EvidenceDocument>(`/projects/${project?.id}/evidence/${evidenceId}`), enabled: !!evidenceId && !!project });
  useEffect(() => { if (me.data) setCsrfToken(me.data.csrf_token); }, [me.data]);
  useEffect(() => { if (!toast) return; const timer = window.setTimeout(() => setToast(null), 6500); return () => clearTimeout(timer); }, [toast]);
  function login(session: Session) { setCsrfToken(session.csrf_token); client.removeQueries({ predicate: query => query.queryKey[0] !== 'session' }); client.setQueryData(['session'], session); setEvidenceId(null); }
  async function switchRole(userId: string) { setSwitching(true); try { login(await post<Session>(judgePeople.data ? '/auth/judge-demo/switch' : '/auth/demo-login', { user_id: userId })); } catch (error) { setToast({ message: (error as Error).message, error: true }); } finally { setSwitching(false); } }
  async function logout() { try { await post('/auth/logout'); setCsrfToken(''); client.removeQueries({ predicate: query => query.queryKey[0] !== 'session' }); client.setQueryData(['session'], null); } catch (e) { setToast({ message: (e as Error).message, error: true }); } }
  if (location.pathname === '/join') return <JoinPage onLogin={login} />;
  if (location.pathname === '/demo') return <DemoPage signedIn={!!me.data} onLogin={(session, mode) => { login(session); navigate(mode === 'completed' ? '/handover' : '/investigation'); }} />;
  if (me.isPending) return <div className="startup"><Logo /><Loading label="Opening your workspace…" /></div>;
  if (me.error && !(me.error instanceof ApiError && me.error.status === 401)) return <div className="startup"><Logo /><ErrorState error={me.error} retry={() => void me.refetch()} /></div>;
  if (!me.data) return <LandingPage onLogin={login} onDemoLogin={(session, mode) => { login(session); navigate(mode === 'completed' ? '/handover' : '/investigation'); }} />;
  if (projects.isPending) return <div className="startup"><Logo /><Loading /></div>;
  if (projects.error) return <div className="startup"><ErrorState error={projects.error} retry={() => void projects.refetch()} /><Button onClick={() => void logout()}>Sign out</Button></div>;
  if (!project) return <div className="startup"><Logo /><ProjectSetup onCreated={() => void projects.refetch()} /><Button variant="ghost" onClick={() => void logout()}>Sign out</Button></div>;
  const user = me.data.user;
  return <Workspace.Provider key={project.id + user.id} value={{ user, project, notify: (message, error = false) => setToast({ message, error }), openEvidence: setEvidenceId }}><a className="skip-link" href="#main-content">Skip to main content</a><div className="app-shell">{navOpen && <button className="nav-backdrop" aria-label="Close navigation" onClick={() => setNavOpen(false)} />}<aside className={`sidebar ${navOpen ? 'is-open' : ''}`}><div className="sidebar-brand"><Logo /><button className="icon-button mobile-close" aria-label="Close navigation" onClick={() => setNavOpen(false)}><X size={20} /></button></div><div className="organisation"><span className="org-icon">{project.is_demo ? 'N' : project.name[0]}</span><div><strong>{judgePeople.data ? 'ShopEase case study' : project.is_demo ? 'Nexora Technologies' : 'Your organisation'}</strong><small>Knowledge workspace</small></div><ChevronDown size={14} /></div><nav aria-label="Main navigation">{navigation.map(group => <div className="nav-group" key={group.label}><div className="nav-label">{group.label}</div>{group.items.map(item => <NavLink key={item.path} to={item.path} end={item.path === '/'} onClick={() => setNavOpen(false)} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}><item.icon size={18} /><span>{item.label}</span>{item.path === '/investigation' && <span className="nav-pill">AI</span>}</NavLink>)}</div>)}</nav><div className="sidebar-footer"><div className="continuity-mark"><span /><small>Evidence-grounded workspace</small></div><div className="user-summary"><span className={`avatar avatar-${user.role}`}>{initials(user.name)}</span><div><strong>{user.name}</strong><small>{user.title || user.role}</small></div><button className="icon-button" aria-label="Sign out" title="Sign out" onClick={() => void logout()}><LogOut size={17} /></button></div></div></aside><div className="workspace-main"><header className="topbar"><div className="topbar-project"><button className="icon-button menu-button" aria-label="Open navigation" onClick={() => setNavOpen(true)}><Menu size={21} /></button><span className="breadcrumb-label">Workspace <span>/</span></span><label className="project-select"><FolderGit2 size={15} /><select aria-label="Active project" value={project.id} onChange={event => { setProjectId(event.target.value); localStorage.setItem('inheria-project', event.target.value); setEvidenceId(null); }}>{projects.data?.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label></div><div className="topbar-end"><div className="topbar-tools">{project.is_demo && <span className="synthetic-tag"><span />Demo workspace</span>}<ThemeToggle /></div>{personas.some(u => u.id === user.id) && <select className="role-select" disabled={switching} aria-busy={switching} aria-label="Switch demo role" value={user.id} onChange={event => { void switchRole(event.target.value); }}>{personas.map(u => <option key={u.id} value={u.id}>{u.name} · {u.role}</option>)}</select>}<span className="avatar topbar-avatar">{initials(user.name)}</span></div></header><main id="main-content" className="content workspace-content">{judgePeople.data && <DemoGuide />}<JourneyStatus /><ContinuityStatus /><Routes><Route path="/" element={<OverviewPage />} /><Route path="/continue" element={<ContinuationPage />} /><Route path="/sources" element={<SourcesPage />} /><Route path="/memory" element={<MemoryPage />} /><Route path="/decisions" element={<MemoryPage decisions />} /><Route path="/investigation" element={<InvestigationPage />} /><Route path="/graph" element={<Suspense fallback={<Loading label="Opening the relationship explorer…" />}><GraphPage /></Suspense>} /><Route path="/risk" element={<RiskPage />} /><Route path="/team" element={<TeamPage />} /><Route path="/handover" element={<HandoverPage />} /><Route path="/validation" element={<ValidationPage />} /><Route path="/successor" element={<SuccessorPage />} /><Route path="/governance" element={<GovernancePage />} /><Route path="*" element={<Navigate to="/" replace />} /></Routes></main><footer className="workspace-footer"><span>INHERIA · People leave. Knowledge lives on.</span><span>Evidence <span className="footer-dot">·</span> Human oversight <span className="footer-dot">·</span> Continuity</span></footer></div></div>{toast && <div className={`toast ${toast.error ? 'toast-error' : ''}`} role={toast.error ? 'alert' : 'status'}><span>{toast.message}</span><button className="icon-button" aria-label="Dismiss notification" onClick={() => setToast(null)}><X size={16} /></button></div>}<Dialog open={!!evidenceId} onClose={() => setEvidenceId(null)} title="Source evidence" wide>{evidence.isPending ? <Loading /> : evidence.error ? <ErrorState error={evidence.error} retry={() => void evidence.refetch()} /> : evidence.data && <><div className="source-document-heading"><h3>{evidence.data.source.name}</h3><Badge value={evidence.data.source.status} /><span className="mini-label">Version {evidence.data.source.version}</span></div>{evidence.data.source.synthetic && <Notice>Authored case-study source. See the document for its scenario and context.</Notice>}{evidence.data.chunks.map(chunk => <section className="source-chunk" key={chunk.id}><h4>{chunk.locator}</h4><pre>{chunk.text}</pre></section>)}</>}</Dialog></Workspace.Provider>;
}

function ProjectSetup({ onCreated }: { onCreated: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  async function submit(event: FormEvent<HTMLFormElement>) { event.preventDefault(); setBusy(true); const values = Object.fromEntries(new FormData(event.currentTarget)); try { await post('/projects', values); onCreated(); } catch (e) { setError(e as Error); } finally { setBusy(false); } }
  return <div className="project-setup"><Empty title="Your first continuity project" description="Create a project, then connect authorised sources to begin reconstructing its knowledge." />{error && <ErrorState error={error} />}<form className="form-stack" onSubmit={submit}><label>Project name<input name="name" required maxLength={120} /></label><label>Description<textarea name="description" rows={3} maxLength={2000} /></label><Button busy={busy}>Create project <ArrowRight size={16} /></Button></form></div>;
}
