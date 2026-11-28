import Link from 'next/link';
import { Badge, Button, Card } from '@ai-platform/ui';

const features = [
  ['Model freedom', 'Connect providers and models you already have access to.'],
  ['Agent workspace', 'Bounded agents with tools, budgets, and approvals.'],
  ['One workflow', 'Bring conversations, knowledge, and automation together.'],
];

export default function HomePage() {
  return (
    <main className="min-h-screen overflow-hidden">
      <div className="glow" />
      <div className="relative mx-auto flex min-h-screen max-w-7xl flex-col px-6 py-8 sm:px-10">
        <header className="flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3" aria-label="AI Agent Platform home">
            <span className="logo-mark" aria-hidden="true">✦</span>
            <span className="font-semibold">AI Agent Platform</span>
          </Link>
          <Badge>Foundation build</Badge>
        </header>
        <section className="grid flex-1 items-center gap-14 py-20 lg:grid-cols-2">
          <div>
            <p className="eyebrow">● &nbsp;A new kind of AI workspace</p>
            <h1 className="mt-6 text-5xl font-semibold tracking-tight sm:text-7xl">
              Your AI stack.<br /><span className="gradient">One intelligent space.</span>
            </h1>
            <p className="mt-7 max-w-xl text-lg leading-8 text-muted">
              Bring models, agents, and workflows into a unified workspace—designed to keep
              capabilities transparent, execution bounded, and your data in your control.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-3">
              <Button href="https://github.com/Athithiyan-org-s/AI-Agent" target="_blank" rel="noreferrer">Explore project ↗</Button>
              <span className="text-sm text-muted">Early development · Phase 02</span>
            </div>
            <div className="mt-12 grid gap-5 sm:grid-cols-3">
              {features.map(([title, description]) => (
                <div key={title} className="border-l pl-4">
                  <h2 className="text-sm font-medium">{title}</h2>
                  <p className="mt-2 text-sm leading-6 text-muted">{description}</p>
                </div>
              ))}
            </div>
          </div>
          <Card className="p-6 sm:p-8">
            <div className="flex items-center justify-between">
              <div><p className="text-sm text-muted">Workspace preview</p><p className="mt-1 font-medium">Platform foundation</p></div>
              <Badge tone="success">Initializing</Badge>
            </div>
            <div className="mt-7 space-y-3">
              {[
                ['✦', 'Provider gateway', 'Adapter architecture'],
                ['⌘', 'Agent runtime', 'Bounded execution'],
                ['▧', 'Knowledge layer', 'Private workspace data'],
              ].map(([icon, title, description]) => (
                <div className="preview" key={title}>
                  <span className="tile">{icon}</span><div><strong>{title}</strong><small>{description}</small></div><span className="text-xs text-muted">Planned</span>
                </div>
              ))}
            </div>
            <div className="mt-7 rounded-xl border p-4">
              <p className="text-xs text-muted">● Build status</p>
              <div className="mt-3 h-1.5 rounded-full bg-slate-100"><div className="h-full w-1/5 rounded-full bg-violet-500" /></div>
              <p className="mt-2 text-xs text-muted">Architecture approved · foundation underway</p>
            </div>
          </Card>
        </section>
        <footer className="flex justify-between border-t py-5 text-xs text-muted">
          <span>Privacy, safety, and provider choice in mind.</span><span>Development preview · Not production</span>
        </footer>
      </div>
    </main>
  );
}
