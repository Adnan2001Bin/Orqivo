// “Add folder”: pick a local folder and add it as a workspace (read-only to start). C10 builds the
// Workspaces page around it; onboarding uses the same picker.
import { Button, Dialog, DialogClose, DialogContent, toast } from '@orqivo/ui';
import { useState, type ReactNode } from 'react';
import { useAddWorkspace } from '@/client';
import { FolderPicker } from '@/onboarding/FolderPicker';

export function AddFolderDialog({ trigger }: { trigger: (open: () => void) => ReactNode }) {
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const add = useAddWorkspace();

  const submit = () => {
    if (!picked) return;
    add.mutate(
      { rootPath: picked },
      {
        onSuccess: (ws) => {
          setOpen(false);
          setPicked(null);
          toast.success(`${ws.name} added`, { description: 'Folders start at Read.' });
        },
        onError: (err) =>
          toast.error('Folder not added', {
            description: err instanceof Error ? err.message : String(err),
          }),
      },
    );
  };

  return (
    <>
      {trigger(() => setOpen(true))}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          title="Add folder"
          description="Agents only see folders you add. Everything starts at Read; protected paths stay locked."
          className="w-[min(520px,calc(100vw-32px))]"
          footer={
            <>
              <DialogClose asChild>
                <Button variant="ghost">Cancel</Button>
              </DialogClose>
              <Button variant="primary" disabled={!picked || add.isPending} onClick={submit}>
                {add.isPending ? 'Adding…' : 'Add folder'}
              </Button>
            </>
          }
        >
          <FolderPicker selected={picked} onSelect={setPicked} />
          <p className="mt-2 truncate font-mono text-xs text-ink-2">
            {picked ?? 'No folder selected'}
          </p>
        </DialogContent>
      </Dialog>
    </>
  );
}
