'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { forgotPasswordAction, type ForgotState } from '../_actions/forgot-password';

const initialState: ForgotState = {};

export function ForgotPasswordForm() {
  const [state, formAction, pending] = useActionState(forgotPasswordAction, initialState);

  if (state.message) {
    return (
      <div className="grid gap-4">
        <p className="rounded-md bg-emerald-100 px-3 py-2 text-sm text-emerald-800">
          {state.message}
        </p>
        {state.resetToken ? (
          <Button asChild variant="default">
            <Link href={`/reset-password?token=${state.resetToken}`}>
              Restablecer contraseña
            </Link>
          </Button>
        ) : null}
        <Button asChild variant="outline">
          <Link href="/login">Volver al inicio de sesión</Link>
        </Button>
      </div>
    );
  }

  return (
    <form action={formAction} className="grid gap-4">
      <div className="grid gap-2">
        <Label htmlFor="email">Correo electrónico</Label>
        <Input
          id="email"
          name="email"
          type="email"
          placeholder="nombre@munchy.com.ve"
          autoComplete="email"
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
            Enviando…
          </>
        ) : (
          'Enviar enlace de recuperación'
        )}
      </Button>

      <p className="text-center text-sm text-muted-foreground">
        <Link href="/login" className="font-medium text-primary hover:underline">
          Volver al inicio de sesión
        </Link>
      </p>
    </form>
  );
}
