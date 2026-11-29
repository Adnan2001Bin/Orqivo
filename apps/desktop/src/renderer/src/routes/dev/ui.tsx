import { createFileRoute } from '@tanstack/react-router';
import { UiGallery } from '@/dev/UiGallery';

// /dev/ui: every design-system component in every state + the theme panel (in-app Theme studio).
export const Route = createFileRoute('/dev/ui')({
  component: UiGallery,
});
