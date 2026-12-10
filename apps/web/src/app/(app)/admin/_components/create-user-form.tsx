'use client';

import { useActionState } from 'react';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { createUserAction, type CreateUserState } from '../_actions/create-user';

const initialState: CreateUserState = {};

export function CreateUserForm() {
  const [state, action, pending] = useActionState(createUserAction, initialState);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Crear usuario</CardTitle>
        <CardDescription>Nueva cuenta de acceso con rol asignado.</CardDescription>
      </CardHeader>
      <CardContent>
        <form action={action} className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="email">Correo</Label>
            <Input
              id="email"
              name="email"
              type="email"
              required
              placeholder="nombre@munchy.com.ve"
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="password">Contraseña</Label>
            <Input id="password" name="password" type="password" required minLength={8} />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="role">Rol</Label>
            <Select id="role" name="role" required defaultValue="EMPLOYEE">
              <option value="ADMIN">Administrador</option>
              <option value="AREA_MANAGER">Responsable de área</option>
              <option value="EMPLOYEE">Trabajador</option>
            </Select>
          </div>

          {state.error ? (
            <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {state.error}
            </p>
          ) : null}
          {state.success ? (
            <p className="rounded-md bg-emerald-100 px-3 py-2 text-sm text-emerald-800">
              {state.success}
            </p>
          ) : null}

          <Button type="submit" disabled={pending}>
            {pending ? (
              <>
                <Loader2 className="animate-spin" />
                Creando…
              </>
            ) : (
              'Crear usuario'
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
