import Link from 'next/link';
import { Badge, Button, Card } from '@ai-platform/ui';
const features = [
  ['Model freedom', 'Connect the providers and models you choose.'],
  ['Agent workspace', 'Bounded execution with tools, budgets, and approvals.'],
  [
    'Unified workflows',
    'Bring conversations, knowledge, and automation together.',
  ],
];
export default function Home() {
  return (
    <main className="min-h-screen overflow-hidden">
      <div className="glow" />
      <div className="relative mx-auto flex min-h-screen max-w-7xl flex-col px-6 py-8 sm:px-10">
        <header className="flex items-center justify-between">
          <Link href="/" className="brand">
            <span className="logo-mark">✦</span>AI Agent Platform
          </Link>
          <div className="flex gap-3">
            <Button href="/login" variant="secondary">
              Sign in
            </Button>
            <Button href="/signup">Create account</Button>
          </div>
        </header>
        <section className="grid flex-1 items-center gap-14 py-20 lg:grid-cols-2">
          <div>
            <p className="eyebrow">A new kind of AI workspace</p>
            <h1 className="mt-6 text-5xl font-semibold tracking-tight sm:text-7xl">
              Your AI stack.
              <br />
              <span className="gradient">One intelligent space.</span>
            </h1>
            <p className="text-muted mt-7 max-w-xl text-lg leading-8">
              Bring models, agents, and workflows into one workspace—designed
              for transparent capabilities, bounded execution, and control of
              your data.
            </p>
            <div className="mt-9 flex gap-3">
              <Button href="/signup">Get started</Button>
              <Button href="/login" variant="secondary">
                Sign in
              </Button>
            </div>
            <div className="mt-12 grid gap-5 sm:grid-cols-3">
              {features.map(([title, desc]) => (
                <div key={title} className="border-l pl-4">
                  <h2 className="text-sm font-medium">{title}</h2>
                  <p className="text-muted mt-2 text-sm leading-6">{desc}</p>
                </div>
              ))}
            </div>
          </div>
          <Card className="p-6 sm:p-8">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-muted text-sm">Platform foundation</p>
                <p className="mt-1 font-medium">
                  Authentication and workspaces
                </p>
              </div>
              <Badge tone="success">Phase 04</Badge>
            </div>
            <div className="mt-7 space-y-3">
              {[
                ['✦', 'Supabase Auth', 'Email identity and session security'],
                ['⌘', 'Personal workspaces', 'Provisioned at account creation'],
                ['▧', 'Organization teams', 'Roles and invitations'],
              ].map(([icon, title, desc]) => (
                <div className="preview" key={title}>
                  <span className="tile">{icon}</span>
                  <div>
                    <strong>{title}</strong>
                    <small>{desc}</small>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </section>
        <footer className="text-muted flex justify-between border-t py-5 text-xs">
          <span>Privacy, safety, and provider choice in mind.</span>
          <span>Early development</span>
        </footer>
      </div>
    </main>
  );
}
