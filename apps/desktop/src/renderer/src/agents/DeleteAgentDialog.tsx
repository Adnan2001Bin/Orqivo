import type { Agent } from '@orqivo/shared';
import { Button, Dialog, DialogContent, toast } from '@orqivo/ui';
import { useDeleteAgent, useTasks } from '@/client';
import { isActive } from '@/shell/live-counts';

/** “Delete agent?” confirm. Running tasks of the agent are cancelled; its history stays. */
export function DeleteAgentDialog({
  agent,
  onClose,
  onDeleted,
}: {
  agent: Agent | null;
  onClose: () => void;
  onDeleted?: () => void;
}) {
  const del = useDeleteAgent();
  const tasks = useTasks(agent ? { agentId: agent.id } : {});
  const active = agent ? (tasks.data ?? []).filter(isActive).length : 0;

  const confirm = () => {
    if (!agent) return;
    del.mutate(agent.id, {
      onSuccess: () => {
        toast.success(`${agent.name} deleted`);
        onDeleted?.();
      },
      onError: (err) => toast.error('Could not delete the agent', { description: String(err) }),
    });
    onClose();
  };

  return (
    <Dialog open={!!agent} onOpenChange={(open) => !open && onClose()}>
      {agent ? (
        <DialogContent
          title={`Delete ${agent.name}?`}
          description={
            active
              ? `This stops its ${active} active task${active === 1 ? '' : 's'}. Past tasks and the audit log keep its history.`
              : 'Past tasks and the audit log keep its history. This can’t be undone.'
          }
          footer={
            <>
              <Button variant="secondary" onClick={onClose}>
                Cancel
              </Button>
              <Button variant="stop" onClick={confirm}>
                Delete agent
              </Button>
            </>
          }
        />
      ) : null}
    </Dialog>
  );
}
