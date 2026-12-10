'use client';

import { useActionState } from 'react';
import { Button } from '@/components/ui/button';
import { cancelLeaveAction, type CancelState } from '../_actions/cancel';

export function CancelButton({ leaveId }: { leaveId: string }) {
  const [state, action, pending] = useActionState(cancelLeaveAction, {} as CancelState);

  return (
    <form action={action}>
      <input type="hidden" name="leaveId" value={leaveId} />
      <Button type="submit" size="sm" variant="ghost" disabled={pending}>
        Cancelar
      </Button>
      {state.error ? <p className="text-xs text-destructive">{state.error}</p> : null}
    </form>
  );
}
