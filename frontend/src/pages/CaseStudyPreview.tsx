import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { CheckCircle2, FileText, Pause, Play, UserRoundCheck } from 'lucide-react';
import { api } from '../api';
import { Button } from '../ui';
import { trackPointerGlow } from './public-motion';

interface Preview {
  responsibility: string;
  evidence: { source: string; version: number; excerpt: string };
  ownership: { successor: string };
  validation: { title: string };
  counts: { sources: number; accepted: number; reviewed: number };
}

const views = ['Evidence', 'Ownership', 'Validation'] as const;

export function Aurora() {
  const [paused, setPaused] = useState(false);
  const label = paused ? 'Resume background motion' : 'Pause background motion';
  return <>
    <div className={`entry-aurora${paused ? ' is-paused' : ''}`} aria-hidden="true" />
    <button type="button" className="aurora-control" title={label} aria-label={label} onClick={() => setPaused(!paused)}>
      {paused ? <Play size={15} aria-hidden="true" /> : <Pause size={15} aria-hidden="true" />}
    </button>
  </>;
}

export function CaseStudyPreview() {
  const [view, setView] = useState<(typeof views)[number]>('Evidence');
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ['public-case-study-preview'],
    queryFn: () => api<Preview>('/auth/judge-demo/preview'),
    retry: false,
  });
  return <section className="case-preview" aria-label="ShopEase case study preview" onPointerMove={event => trackPointerGlow(event, true)} onPointerLeave={event => {
    event.currentTarget.style.removeProperty('--preview-rx');
    event.currentTarget.style.removeProperty('--preview-ry');
  }}>
    <header className="case-preview-header">
      <div><p className="case-preview-name">ShopEase case study</p><h2>DevOps handover</h2></div>
      <FileText aria-hidden="true" size={24} />
    </header>
    {isPending && <p className="case-preview-empty" role="status">Loading the case study…</p>}
    {isError && <div className="case-preview-empty" role="alert">
      <p>Couldn’t load the case study preview.</p>
      <Button variant="secondary" onClick={() => void refetch()}>Retry preview</Button>
    </div>}
    {data && <>
      <div className="case-preview-tabs" role="group" aria-label="Preview sections">
        {views.map(item => <button type="button" key={item} aria-pressed={view === item} onClick={() => setView(item)}>{item}</button>)}
      </div>
      <div className="case-preview-content" aria-live="polite">
        <div key={view} className="case-preview-record">
          {view === 'Evidence' && <>
            <h3>{data.responsibility}</h3>
            <span className="case-preview-source"><FileText size={14} aria-hidden="true" />{data.evidence.source} · v{data.evidence.version}</span>
            <blockquote>“{data.evidence.excerpt}”</blockquote>
          </>}
          {view === 'Ownership' && <>
            <h3>{data.responsibility}</h3>
            <span className="case-preview-source"><UserRoundCheck size={16} aria-hidden="true" />Accepted by {data.ownership.successor}</span>
            <p>See who took ownership and the evidence behind the transfer in the completed workspace.</p>
          </>}
          {view === 'Validation' && <>
            <h3>{data.validation.title}</h3>
            <span className="case-preview-source"><CheckCircle2 size={16} aria-hidden="true" />Reviewed walkthrough</span>
            <p>Inspect the submitted explanation, review criteria and escalation notes in the completed workspace.</p>
          </>}
        </div>
      </div>
      <ul className="case-preview-metrics" aria-label="Completed case study totals">
        <li><strong>{data.counts.sources}</strong> sources</li>
        <li><strong>{data.counts.accepted}</strong> accepted responsibilities</li>
        <li><strong>{data.counts.reviewed}</strong> reviewed walkthroughs</li>
      </ul>
    </>}
  </section>;
}
