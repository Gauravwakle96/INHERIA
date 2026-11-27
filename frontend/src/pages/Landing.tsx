import { useEffect, useState, type FormEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, ClipboardCheck, FileSearch, FolderGit2 } from 'lucide-react';
import { api, post } from '../api';
import { Logo } from '../Brand';
import { initials } from '../formatting';
import { ThemeToggle } from '../ThemeToggle';
import type { Session, User } from '../types';
import { Button, ErrorState } from '../ui';
import { Aurora, CaseStudyPreview } from './CaseStudyPreview';
import { trackPointerGlow, usePublicMotion } from './public-motion';
import { JudgeDemoEntry, type DemoMode } from './Demo';
import './public-entry.css';

const workflow = [
  { icon: FolderGit2, title: 'Connect sources', description: 'Bring together runbooks, repositories and team knowledge.' },
  { icon: FileSearch, title: 'Review the evidence', description: 'Open exact citations behind claims and flag what is missing.' },
  { icon: ClipboardCheck, title: 'Hand over ownership', description: 'Give the incoming owner responsibilities and reviewed walkthroughs.' },
];

export function LandingPage({ onLogin, onDemoLogin }: {
  onLogin: (session: Session) => void;
  onDemoLogin: (session: Session, mode: DemoMode) => void;
}) {
  const { hash } = useLocation();
  const motion = usePublicMotion();
  const demo = useQuery({ queryKey: ['demo-users'], queryFn: () => api<User[]>('/auth/demo-users'), retry: false });
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  useEffect(() => { document.title = 'INHERIA · Knowledge continuity'; }, []);
  useEffect(() => {
    if (hash !== '#account') return;
    const account = document.getElementById('account');
    account?.focus({ preventScroll: true });
    account?.scrollIntoView();
  }, [hash]);

  async function authenticate(path: string, body: unknown) {
    setBusy(true);
    setError(null);
    try { onLogin(await post<Session>(path, body)); }
    catch (failure) { setError(failure as Error); }
    finally { setBusy(false); }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void authenticate(`/auth/${mode}`, Object.fromEntries(new FormData(event.currentTarget)));
  }

  return <div className="public-entry" data-public-motion={motion.enabled ? 'on' : 'off'}>
    <a className="skip-link" href="#main-content">Skip to main content</a>
    <header className="public-header">
      <div className="public-shell public-header-inner">
        <Link to="/" aria-label="INHERIA home"><Logo /></Link>
        <nav aria-label="Public navigation">
          <a className="public-header-detail" href="#workflow">How it works</a>
          <Link className="public-header-detail" to="/demo">Case study</Link>
          <Link to="/#account">Sign in</Link>
          <ThemeToggle />
        </nav>
      </div>
    </header>
    <main id="main-content">
      <div className="entry-hero">
        <Aurora {...motion} />
        <div className="public-shell entry-hero-grid">
          <div className="entry-intro">
            <h1>People leave.<span>Knowledge lives on.</span></h1>
            <p className="entry-lede">Turn scattered project knowledge into an evidence-backed handover. Give the next owner a clear path forward.</p>
            <JudgeDemoEntry onLogin={onDemoLogin} />
          </div>
          <CaseStudyPreview />
        </div>
      </div>
      <section className="entry-workflow" id="workflow" aria-labelledby="workflow-heading">
        <div className="public-shell">
          <h2 id="workflow-heading">From source to successor.</h2>
          <div className="entry-workflow-grid">
            {workflow.map(({ icon: Icon, title, description }) => <article key={title} onPointerMove={trackPointerGlow}>
              <Icon size={23} aria-hidden="true" />
              <h3>{title}</h3><p>{description}</p>
            </article>)}
          </div>
        </div>
      </section>
      <section id="account" className="public-shell account-section" aria-labelledby="account-heading" tabIndex={-1}>
        <div className="account-intro">
          <h2 id="account-heading">{mode === 'login' ? 'Sign in to your workspace' : 'Create your organisation'}</h2>
          <p>{mode === 'login' ? 'Access the projects and handovers shared with you.' : 'Start with your own project, sources and handover.'}</p>
          {!!demo.data?.length && <details className="entry-personas" open>
            <summary>Explore Nexora sample accounts</summary>
            <div className="persona-grid">
              {demo.data.map(user => <button key={user.id} className="persona" disabled={busy}
                onClick={() => void authenticate('/auth/demo-login', { user_id: user.id })}>
                <span className={`avatar avatar-${user.role}`}>{initials(user.name)}</span>
                <span><strong>{user.name}</strong><small>{user.title || user.role}</small></span>
                <ArrowRight size={16} aria-hidden="true" />
              </button>)}
            </div>
          </details>}
        </div>
        <div className="account-form-panel">
          {error && <ErrorState error={error} />}
          <form className="form-stack" onSubmit={submit}>
            {mode === 'register' && <>
              <label>Full name<input name="name" required minLength={2} maxLength={100} autoComplete="name" /></label>
              <label>Organisation<input name="organisation" required minLength={2} maxLength={120} autoComplete="organization" /></label>
            </>}
            <label>Email address<input name="email" type="email" required autoComplete="username" /></label>
            <label>Password<input name="password" type="password" required minLength={mode === 'register' ? 12 : 1} maxLength={128}
              autoComplete={mode === 'register' ? 'new-password' : 'current-password'} /></label>
            <Button busy={busy} type="submit">{mode === 'login' ? 'Sign in' : 'Create account'}<ArrowRight size={16} aria-hidden="true" /></Button>
          </form>
          <p className="account-switch">{mode === 'login' ? 'New organisation?' : 'Already have an account?'} <button type="button"
            onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(null); }}>
            {mode === 'login' ? 'Create an account' : 'Sign in'}
          </button></p>
        </div>
      </section>
    </main>
    <footer className="public-footer">
      <div className="public-shell public-footer-inner"><span>INHERIA</span><a href="https://github.com/Gauravwakle96/INHERIA">View source on GitHub</a></div>
    </footer>
  </div>;
}
