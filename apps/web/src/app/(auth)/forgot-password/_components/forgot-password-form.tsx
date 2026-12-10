'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  forgotPasswordAction,
  getSecurityQuestionAction,
  type ForgotState,
  type QuestionState,
} from '../_actions/forgot-password';

const initialQuestion: QuestionState = {};
const initialForgot: ForgotState = {};

export function ForgotPasswordForm() {
  const [questionState, questionAction, questionPending] = useActionState(
    getSecurityQuestionAction,
    initialQuestion,
  );
  const [forgotState, forgotAction, forgotPending] = useActionState(
    forgotPasswordAction,
    initialForgot,
  );

  // Paso 3: enlace generado
  if (forgotState.message) {
    return (
      <div className="grid gap-4">
        <p className="rounded-md bg-emerald-100 px-3 py-2 text-sm text-emerald-800">
          {forgotState.message}
        </p>
        {forgotState.resetToken ? (
          <Button asChild variant="default">
            <Link href={`/reset-password?token=${forgotState.resetToken}`}>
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

  // Paso 2: la pregunta ya fue consultada (string o null)
  if (questionState.securityQuestion !== undefined) {
    if (questionState.securityQuestion === null) {
      return (
        <div className="grid gap-4 text-center">
          <p className="text-sm text-muted-foreground">
            Este correo no tiene una pregunta de seguridad configurada. Contacta al webmaster para
            recuperar tu acceso.
          </p>
          <Button asChild variant="outline">
            <Link href="/login">Volver al inicio de sesión</Link>
          </Button>
        </div>
      );
    }

    return (
      <div className="grid gap-4">
        <p className="rounded-md bg-muted px-3 py-2 text-sm text-muted-foreground">
          Pregunta de seguridad:{' '}
          <span className="font-medium">{questionState.securityQuestion}</span>
        </p>

        <form action={forgotAction} className="grid gap-4">
          <input type="hidden" name="email" value={questionState.email} />
          <div className="grid gap-2">
            <Label htmlFor="securityAnswer">Tu respuesta</Label>
            <Input
              id="securityAnswer"
              name="securityAnswer"
              type="text"
              autoComplete="off"
              required
            />
          </div>

          {forgotState.error ? (
            <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {forgotState.error}
            </p>
          ) : null}

          <Button type="submit" disabled={forgotPending}>
            {forgotPending ? (
              <>
                <Loader2 className="animate-spin" />
                Verificando…
              </>
            ) : (
              'Verificar y continuar'
            )}
          </Button>
        </form>

        <Button asChild variant="ghost">
          <Link href="/forgot-password">Volver</Link>
        </Button>
      </div>
    );
  }

  // Paso 1: correo
  return (
    <form action={questionAction} className="grid gap-4">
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

      {questionState.error ? (
        <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {questionState.error}
        </p>
      ) : null}

      <Button type="submit" disabled={questionPending}>
        {questionPending ? (
          <>
            <Loader2 className="animate-spin" />
            Consultando…
          </>
        ) : (
          'Continuar'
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
