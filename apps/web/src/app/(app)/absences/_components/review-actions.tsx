'use client';

import { useActionState, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { reviewLeaveAction, type ReviewState } from '../_actions/review';

export function ReviewActions({ leaveId }: { leaveId: string }) {
  const [mode, setMode] = useState<'idle' | 'reject'>('idle');
  const [state, action, pending] = useActionState(reviewLeaveAction, {} as ReviewState);

  if (mode === 'idle') {
    return (
      <div className="flex gap-1">
        <form action={action}>
          <input type="hidden" name="leaveId" value={leaveId} />
          <input type="hidden" name="decision" value="APPROVED" />
          <Button type="submit" size="sm" disabled={pending}>
            Aprobar
          </Button>
        </form>
        <Button type="button" size="sm" variant="outline" onClick={() => setMode('reject')}>
          Rechazar
        </Button>
      </div>
    );
  }

  return (
    <form action={action} className="flex max-w-[240px] flex-col gap-1.5">
      <input type="hidden" name="leaveId" value={leaveId} />
      <input type="hidden" name="decision" value="REJECTED" />
      <Textarea
        name="reviewComment"
        placeholder="Observación obligatoria (mín. 5)"
        className="min-h-16 text-xs"
      />
      <div className="flex gap-1">
        <Button type="submit" size="sm" variant="destructive" disabled={pending}>
          {pending ? '…' : 'Rechazar'}
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={() => setMode('idle')}>
          Cancelar
        </Button>
      </div>
      {state.error ? <p className="text-xs text-destructive">{state.error}</p> : null}
    </form>
  );
}
