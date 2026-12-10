'use client';

import { useActionState, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { voidAction, type VoidState } from '../_actions/void';

export function VoidRecordButton({ recordId }: { recordId: string }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(voidAction, {} as VoidState);

  if (!open) {
    return (
      <Button variant="ghost" size="sm" onClick={() => setOpen(true)}>
        Anular
      </Button>
    );
  }

  return (
    <form action={action} className="flex max-w-[220px] flex-col gap-1.5">
      <input type="hidden" name="recordId" value={recordId} />
      <Input name="reason" placeholder="Motivo de anulación (mín. 5)" className="h-8 text-xs" />
      <div className="flex gap-1">
        <Button type="submit" size="sm" variant="destructive" disabled={pending}>
          {pending ? '…' : 'Confirmar'}
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={() => setOpen(false)}>
          Cancelar
        </Button>
      </div>
      {state.error ? <p className="text-xs text-destructive">{state.error}</p> : null}
    </form>
  );
}
