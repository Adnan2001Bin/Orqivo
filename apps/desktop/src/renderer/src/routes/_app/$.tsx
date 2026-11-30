import { createFileRoute } from '@tanstack/react-router';
import { NotFound } from '@/shell/states';

// Catch-all inside the shell, so an unknown path keeps the sidebar and top bar.
export const Route = createFileRoute('/_app/$')({
  staticData: { crumbs: [{ label: 'Not found' }] },
  component: NotFound,
});
