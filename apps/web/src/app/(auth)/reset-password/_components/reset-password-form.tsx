'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { resetPasswordAction, type ResetState } from '../_actions/reset-password';

const initialState: ResetState = {};

export function ResetPasswordForm({ token }: { token: string }) {
  const [state, formAction, pending] = useActionState(resetPasswordAction, initialState);

  if (state.success) {
    return (
      <div className="grid gap-4 text-center">
        <p className="rounded-md bg-emerald-100 px-3 py-2 text-sm text-emerald-800">
          {state.success}
        </p>
        <Button asChild variant="default">
          <Link href="/login">Ir a iniciar sesión</Link>
        </Button>
      </div>
    );
  }

  if (!token) {
    return (
      <div className="grid gap-4 text-center">
        <p className="text-sm text-muted-foreground">
          Enlace de recuperación inválido. Solicita uno nuevo.
        </p>
        <Button asChild variant="outline">
          <Link href="/forgot-password">Solicitar enlace</Link>
        </Button>
      </div>
    );
  }

  return (
    <form action={formAction} className="grid gap-4">
      <input type="hidden" name="token" value={token} />

      <div className="grid gap-2">
        <Label htmlFor="newPassword">Nueva contraseña</Label>
        <Input
          id="newPassword"
          name="newPassword"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
        />
        <p className="text-xs text-muted-foreground">
          Mínimo 8 caracteres, con una mayúscula y un número.
        </p>
      </div>

      <div className="grid gap-2">
        <Label htmlFor="confirmPassword">Confirmar contraseña</Label>
        <Input
          id="confirmPassword"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          required
        />
      </div>

      {state.error ? (
        <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {state.error}
        </p>
      ) : null}

      <Button type="submit" disabled={pending}>
        {pending ? (
          <>
            <Loader2 className="animate-spin" />
            Restableciendo…
          </>
        ) : (
          'Restablecer contraseña'
        )}
      </Button>
    </form>
  );
}
