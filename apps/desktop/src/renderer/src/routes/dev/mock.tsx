import { createFileRoute } from '@tanstack/react-router';
import { MockPlayground } from '@/dev/MockPlayground';

// /dev/mock: test page for the mock backend (tasks, live events, questions, approvals).
export const Route = createFileRoute('/dev/mock')({
  component: MockPlayground,
});
