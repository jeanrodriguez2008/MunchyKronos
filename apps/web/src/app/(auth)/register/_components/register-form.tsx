'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { SECURITY_QUESTIONS } from '@/lib/security-questions';
import { registerAction, type RegisterState } from '../_actions/register';

const initialState: RegisterState = {};

export function RegisterForm() {
  const [state, formAction, pending] = useActionState(registerAction, initialState);

  if (state.success) {
    return (
      <div className="grid gap-4 text-center">
        <p className="rounded-md bg-emerald-100 px-3 py-2 text-sm text-emerald-800">
          {state.success}
        </p>
        <Button asChild variant="outline">
          <Link href="/login">Ir a iniciar sesión</Link>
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

      <div className="grid gap-2">
        <Label htmlFor="password">Contraseña</Label>
        <Input
          id="password"
          name="password"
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

      <div className="grid gap-2">
        <Label htmlFor="securityQuestion">Pregunta de seguridad</Label>
        <Select id="securityQuestion" name="securityQuestion" required defaultValue="">
          <option value="" disabled>
            Selecciona una pregunta…
          </option>
          {SECURITY_QUESTIONS.map((q) => (
            <option key={q} value={q}>
              {q}
            </option>
          ))}
        </Select>
      </div>

      <div className="grid gap-2">
        <Label htmlFor="securityAnswer">Respuesta de seguridad</Label>
        <Input
          id="securityAnswer"
          name="securityAnswer"
          type="text"
          autoComplete="off"
          required
        />
        <p className="text-xs text-muted-foreground">
          La usarás para recuperar tu contraseña si la olvidas.
        </p>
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
            Registrando…
          </>
        ) : (
          'Registrarse'
        )}
      </Button>

      <p className="text-center text-sm text-muted-foreground">
        ¿Ya tienes cuenta?{' '}
        <Link href="/login" className="font-medium text-primary hover:underline">
          Inicia sesión
        </Link>
      </p>
    </form>
  );
}
