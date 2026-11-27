import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle2, GitBranch, ShieldCheck, Users } from 'lucide-react';
import { api, post } from '../api';
import { Logo } from '../Brand';
import type { Session, Transition } from '../types';
import { Button, ErrorState, Notice, Panel } from '../ui';
import { ThemeToggle } from '../ThemeToggle';
import { useJourneySummary, useProjectQuery, useWorkspace } from '../workspace';
import { Aurora, CaseStudyPreview } from './CaseStudyPreview';
import { usePublicMotion } from './public-motion';

const steps = [
  ['Connect', 'Rudransh', '/sources', 'Inspect authorised runbooks, decisions and issue notes. Upload a document of your own to test a fresh input.'],
  ['Reconstruct', 'Rudransh', '/investigation', 'Run an investigation. It finds candidate responsibilities, dependencies, decisions and missing recovery knowledge.'],
  ['Verify & review', 'Rudransh', '/memory', 'Open a claim and inspect its exact source. Approve supported information, reject unsupported claims and resolve conflicting decisions.'],
  ['Handover', 'Rudransh', '/handover', 'Generate and approve a version, assign Gaurav’s responsibilities to Savinay and create practical validation tasks.'],
  ['Accept & validate', 'Savinay', '/validation', 'Switch persona in the topbar. Review assignments, accept or reject ownership, then submit a cited walkthrough and escalation path.'],
  ['Assess & recover', 'Rudransh', '/validation', 'Review practical criteria. Request revision when evidence is incomplete. Close only after acceptance, review and required prerequisites.'],
];

export type DemoMode = 'fresh' | 'completed';
function useDemoStart(onLogin: (session: Session, mode: DemoMode) => void) {
  const config = useQuery({ queryKey: ['judge-demo-info'], queryFn: () => api<{ enabled: boolean; expires_hours: number }>('/auth/judge-demo') });
  const [busy, setBusy] = useState(false);
  const [workingMode, setWorkingMode] = useState<DemoMode | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const starting = useRef(false);
  const lastMode = useRef<DemoMode>('fresh');
  async function start(mode: DemoMode = lastMode.current) {
    if (starting.current || !config.data?.enabled) return;
    starting.current = true;
    setBusy(true); setWorkingMode(mode); setError(null);
    lastMode.current = mode;
    try { onLogin(await post<Session>('/auth/judge-demo/start', { mode }), mode); }
    catch (e) { setError(e as Error); }
    finally { starting.current = false; setBusy(false); setWorkingMode(null); }
  }
  return { config, busy, workingMode, error, start };
}

export function JudgeDemoEntry({ onLogin }: { onLogin: (session: Session, mode: DemoMode) => void }) {
  const demo = useDemoStart(onLogin);
  const disabled = demo.busy || !demo.config.data?.enabled;
  return <section className="judge-demo-entry landing-demo-entry" aria-label="Judge demo access">
    <div className="judge-demo-actions">
      <Button busy={demo.workingMode === 'completed'} disabled={disabled} onClick={() => void demo.start('completed')}>Open judge workspace <ArrowRight size={17} aria-hidden="true" /></Button>
      <Link to="/demo" className="button button-secondary">Explore demo</Link>
    </div>
    <p className="judge-demo-access-note">No email, password or API key needed. Each visitor gets an isolated workspace.</p>
    <Button className="entry-fresh" variant="ghost" busy={demo.workingMode === 'fresh'} disabled={disabled} onClick={() => void demo.start('fresh')}>
      Try a fresh handover <ArrowRight size={14} aria-hidden="true" />
    </Button>
    <DemoStartFeedback demo={demo} />
  </section>;
}

function DemoStartFeedback({ demo }: { demo: ReturnType<typeof useDemoStart> }) {
  const { config, busy, error, start } = demo;
  return <>
    {busy && <p className="demo-preparing" role="status">Preparing your sources and role accounts…</p>}
    {error && <ErrorState error={error} retry={() => void start()} />}
    {config.error && <ErrorState error={config.error} retry={() => void config.refetch()} />}
    {config.data && !config.data.enabled && <Notice tone="warning">Judge workspace is currently unavailable. The demo guide remains accessible.</Notice>}
  </>;
}

export function DemoPage({ onLogin, signedIn }: { onLogin: (session: Session, mode: DemoMode) => void; signedIn: boolean }) {
  const motion = usePublicMotion();
  const demo = useDemoStart(onLogin);
  const disabled = demo.busy || !demo.config.data?.enabled;
  useEffect(() => { document.title = 'ShopEase case study · INHERIA'; }, []);
  return <div className="demo-page public-demo" data-public-motion={motion.enabled ? 'on' : 'off'}><a className="skip-link" href="#main-content">Skip to main content</a>
    <header className="demo-top"><Link to="/" aria-label="INHERIA home"><Logo /></Link><div><ThemeToggle /><Link to={signedIn ? '/' : '/#account'}>{signedIn ? 'Workspace' : 'Sign in'}</Link></div></header><main id="main-content">
    <div className="demo-hero-grid">
      <Aurora {...motion} />
      <section className="demo-hero"><h1>Gaurav leaves. <span>Savinay can continue.</span></h1><p>Follow a ShopEase DevOps handover from release and recovery evidence to a reviewed continuation plan.</p>
        <div className="demo-cta">
          <Button busy={demo.workingMode === 'fresh'} disabled={disabled} onClick={() => void demo.start('fresh')}>Start interactive demo <ArrowRight size={18} aria-hidden="true" /></Button>
          <Button variant="secondary" busy={demo.workingMode === 'completed'} disabled={disabled} onClick={() => void demo.start('completed')}>Explore completed handover</Button>
          <a className="text-link" href="#demo-walkthrough">View guided tour <ArrowRight size={15} aria-hidden="true" /></a>
          <span>No account or API key needed · Your own isolated workspace</span>
        </div><DemoStartFeedback demo={demo} />
      </section>
      <CaseStudyPreview />
    </div>
    <div className="demo-people">{[['Gaurav', 'Departing DevOps engineer', 'Knows deployments, alert triage and recovery gaps.'], ['Savinay', 'Incoming DevOps engineer', 'Reviews knowledge, accepts ownership and demonstrates understanding.'], ['Rudransh', 'Administrator & coordinator', 'Controls sources, review, access and transition closure.']].map(([name, role, detail]) => <Panel key={name}><Users size={23} /><h2>{name}</h2><strong>{role}</strong><p>{detail}</p></Panel>)}</div>
    <DemoWalkthrough />
    <div className="demo-people"><Panel title="Traceable"><GitBranch /><p>Open exact excerpts, document names, locations and versions behind every important claim. Source statements begin pending human verification.</p></Panel><Panel title="Actionable"><CheckCircle2 /><p>Savinay sees ownership, unresolved issues, procedures and next tasks. Missing restore evidence remains a blocker until it is reviewed.</p></Panel><Panel title="Permission-aware"><ShieldCheck /><p>A coordinator-only source stays hidden from Savinay. Persona switching applies only to your own case-study accounts.</p></Panel></div>
    <section className="demo-section" aria-label="Three delivered improvements"><h2>Try the three handover improvements</h2><div className="demo-people"><Panel title="Join and access the right knowledge"><p>In Team, create a one-time invitation. As Savinay, request missing knowledge; as Rudransh, review the request. Revoke access and check that restricted evidence stays hidden.</p><small>INHERIA knowledge permissions; external cloud access is separate.</small></Panel><Panel title="See what a changed document affects"><p>In a fresh workspace, run Investigation, then Sources → New version → Impact. Inspect which claims need new review and why the old handover cannot rely on changed evidence.</p><small>Source versions and exact citations remain inspectable.</small></Panel><Panel title="Recover an incomplete transfer"><p>As Savinay, reject incomplete ownership or submit a walkthrough. As Rudransh, request revision and inspect closure readiness. Required checks must pass before the transition can close.</p><small>Human-reviewed knowledge transfer; no production commands execute.</small></Panel></div></section>
    <Panel title="Inspect executed local test evidence"><p>A separate isolated toy-service exercise records a failed release, rollback, rejected empty backup and successful local restore with integrity checks. Download the actual record, upload it as an authorised source and review it before use.</p><a className="text-link" href="/api/auth/judge-demo/local-exercise" download>Download local exercise evidence <ArrowRight size={15} /></a><p>No cloud or production execution, and no independent human competence claim.</p></Panel>
    <Notice><strong>About this case study.</strong> ShopEase uses authored DevOps examples. Completed approvals and reviews are recorded examples. Actions performed in your copy are recorded as demo actions. Workspaces expire after {demo.config.data?.expires_hours || 4} hours. Use only information you are authorised to share.</Notice>
  </main><footer className="workspace-footer"><span>INHERIA · People leave. Knowledge lives on.</span><Link to="/">Open your own workspace <ArrowRight size={14} /></Link></footer></div>;
}

function DemoWalkthrough() {
  const [step, setStep] = useState(0);
  const [name, person, , detail] = steps[step];
  return <section id="demo-walkthrough" className="demo-section walkthrough" aria-labelledby="walkthrough-heading">
    <h2 id="walkthrough-heading">Walk through the handover</h2>
    <div className="walkthrough-grid">
      <div className="walkthrough-select" role="group" aria-label="Handover steps">
        {steps.map(([label], index) => <button type="button" key={label} aria-pressed={step === index} onClick={() => setStep(index)}>
          {label}<ArrowRight size={15} aria-hidden="true" />
        </button>)}
      </div>
      <div className="walkthrough-detail">
        <progress className="walkthrough-progress" value={step + 1} max={steps.length} aria-label="Walkthrough progress" />
        <div aria-live="polite">
          <div className="walkthrough-record" key={step}>
            <p className="walkthrough-person">{person} · Step {step + 1} of {steps.length}</p>
            <h3>{name}</h3><p>{detail}</p>
          </div>
        </div>
        <div className="walkthrough-actions">
          <Button variant="ghost" disabled={step === 0} onClick={() => setStep(step - 1)}><ArrowLeft size={15} aria-hidden="true" /> Previous</Button>
          <Button variant="secondary" disabled={step === steps.length - 1} onClick={() => setStep(step + 1)}>Next step <ArrowRight size={15} aria-hidden="true" /></Button>
        </div>
      </div>
    </div>
  </section>;
}

export function DemoGuide() {
  const { user } = useWorkspace();
  const summary = useJourneySummary();
  const transitions = useProjectQuery<Transition[]>('/transitions');
  const [expanded, setExpanded] = useState(true);
  const transition = transitions.data?.[0];
  const count = summary.data?.candidate_count || 0;
  const completed = transition?.status === 'closed';
  return <section className="demo-guide" aria-label="Demo next steps">
    <div className="demo-guide-heading">
      <div>
        <strong>ShopEase handover · You are {user.name}</strong>
        <p>{completed ? 'Explore current ownership, exact evidence and the team’s recorded contributions.'
          : user.name === 'Savinay' ? 'Review your handover and submit practical evidence. Only you can accept your assigned ownership.'
          : user.name === 'Gaurav' ? 'Inspect your responsibilities and record targeted explanations in Investigation → Remediation tasks.'
          : count ? 'Inspect evidence, review supported claims and build the handover.'
          : 'Start in Investigation to reconstruct the preloaded project sources.'}</p>
      </div>
      <Button variant="ghost" onClick={() => setExpanded(!expanded)} aria-expanded={expanded}>{expanded ? 'Hide guide' : 'Show guide'}</Button>
    </div>
    {expanded && <>
      <nav aria-label="Demo workflow">{steps.map(([name, person, path]) => <Link to={path} key={name}><span>{name}</span><small>{person}</small></Link>)}</nav>
      <p className="muted">Switch personas using the topbar to see what each role can do.</p>
    </>}
  </section>;
}
