// Shared page states: placeholder for pages built in later chunks, loading skeleton, route error,
// not found, and a last-resort error boundary for the shell chrome itself.
import { Button, Card, EmptyState, PageHeader, Skeleton } from '@orqivo/ui';
import { Link, useRouter, type ErrorComponentProps } from '@tanstack/react-router';
import { Compass, Hammer, TriangleAlert } from 'lucide-react';
import { Component, type ErrorInfo, type ReactNode } from 'react';

export function PagePlaceholder({
  icon,
  title,
  status,
  chunk,
  description,
}: {
  icon: ReactNode;
  title: string;
  status?: string;
  /** Chunk that builds this page, e.g. `C07`. */
  chunk: string;
  description: string;
}) {
  return (
    <div className="flex flex-col gap-5">
      <PageHeader icon={icon} title={title} status={status} />
      <EmptyState
        icon={<Hammer aria-hidden />}
        title="Coming in the next build"
        description={`${description} This page is built in chunk ${chunk}.`}
      />
    </div>
  );
}

/** The loading pattern every page uses: header + cards in the page's shape. */
export function PageSkeleton() {
  return (
    <div role="status" aria-label="Loading" className="flex flex-col gap-5">
      <div className="flex items-center gap-3">
        <Skeleton className="size-10" />
        <div className="flex flex-col gap-1.5">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-3 w-64" />
        </div>
      </div>
      <div className="grid grid-cols-4 gap-3">
        {[0, 1, 2, 3].map((i) => (
          <Card key={i} className="flex flex-col gap-2 p-4">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-6 w-14" />
          </Card>
        ))}
      </div>
      <Card className="flex flex-col gap-3 p-4">
        {[0, 1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-4" style={{ width: `${90 - i * 9}%` }} />
        ))}
      </Card>
    </div>
  );
}

export function RouteError({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  const message = error instanceof Error ? error.message : String(error);
  return (
    <div role="alert" className="flex flex-col gap-5">
      <EmptyState
        icon={<TriangleAlert aria-hidden />}
        title="This page hit a problem"
        description={message || 'Something went wrong while showing this page.'}
        actions={
          <>
            <Button
              variant="primary"
              onClick={() => {
                reset();
                void router.invalidate();
              }}
            >
              Try again
            </Button>
            <Button asChild variant="secondary">
              <Link to="/">Go to Home</Link>
            </Button>
          </>
        }
      />
    </div>
  );
}

export function NotFound() {
  return (
    <EmptyState
      icon={<Compass aria-hidden />}
      title="Page not found"
      description="This address doesn’t match any page in Orqivo."
      actions={
        <Button asChild variant="primary">
          <Link to="/">Go to Home</Link>
        </Button>
      }
    />
  );
}

/** Catches crashes outside the routed page (sidebar, top bar), so the app never goes blank. */
export class AppErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  override state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  override componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Orqivo crashed', error, info.componentStack);
  }

  override render() {
    if (!this.state.error) return this.props.children;
    return (
      <main className="grid min-h-screen place-items-center bg-bg p-6">
        <div role="alert" className="flex max-w-md flex-col items-center gap-3 text-center">
          <TriangleAlert aria-hidden className="size-8 text-bad" />
          <h1 className="font-display text-lg caps">Orqivo hit a problem</h1>
          <p className="text-[13px] text-ink-2">{this.state.error.message}</p>
          <Button variant="primary" onClick={() => window.location.reload()}>
            Reload
          </Button>
        </div>
      </main>
    );
  }
}
