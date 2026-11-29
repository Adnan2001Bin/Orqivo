import { APP_NAME } from '@orqivo/shared';
import { createFileRoute } from '@tanstack/react-router';
import { Bot } from 'lucide-react';

export const Route = createFileRoute('/')({
  component: HomePlaceholder,
});

function HomePlaceholder() {
  return (
    <div className="mx-auto flex min-h-screen max-w-xl flex-col items-center justify-center gap-4 px-4 text-center">
      <Bot aria-hidden="true" className="size-10 text-emerald-700 dark:text-emerald-400" />
      <h1 className="text-4xl font-semibold tracking-tight">{APP_NAME}</h1>
      <p className="text-base text-neutral-600 dark:text-neutral-300">
        Your control center for personal AI agents. The prototype is being built.
      </p>
    </div>
  );
}
