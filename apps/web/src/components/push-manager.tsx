'use client';

import { useEffect, useRef, useState } from 'react';
import { BellOff, BellRing } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import {
  getVapidPublicKeyAction,
  subscribePushAction,
  unsubscribePushAction,
} from '@/app/(app)/notifications/_actions/notifications';

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

async function registerServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return null;
  try {
    return await navigator.serviceWorker.register('/sw.js');
  } catch {
    return null;
  }
}

type Status = 'unsupported' | 'idle' | 'granted' | 'denied' | 'enabled';

export function PushManager() {
  const [status, setStatus] = useState<Status>('idle');
  const [enabled, setEnabled] = useState(false);
  const [busy, setBusy] = useState(false);
  const registrationRef = useRef<ServiceWorkerRegistration | null>(null);

  useEffect(() => {
    let active = true;

    const detect = async () => {
      const reg = await registerServiceWorker();
      if (!reg) {
        if (active) setStatus('unsupported');
        return;
      }
      registrationRef.current = reg;

      if (!('Notification' in window)) {
        if (active) setStatus('unsupported');
        return;
      }
      if (Notification.permission === 'granted') {
        const sub = await reg.pushManager.getSubscription();
        if (active) {
          setEnabled(!!sub);
          setStatus('granted');
        }
      } else if (Notification.permission === 'denied') {
        if (active) setStatus('denied');
      } else {
        if (active) setStatus('idle');
      }
    };

    void detect();
    return () => {
      active = false;
    };
  }, []);

  const enable = async () => {
    setBusy(true);
    try {
      const reg = registrationRef.current ?? (await registerServiceWorker());
      if (!reg) {
        setStatus('unsupported');
        return;
      }
      registrationRef.current = reg;

      const permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        setStatus('denied');
        return;
      }

      const publicKey = await getVapidPublicKeyAction();
      if (!publicKey) {
        setStatus('idle');
        return;
      }

      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey) as BufferSource,
      });

      const json = sub.toJSON();
      const result = await subscribePushAction({
        endpoint: json.endpoint!,
        p256dh: json.keys!.p256dh,
        auth: json.keys!.auth,
      });

      if (result.error) {
        setStatus('idle');
        return;
      }

      setEnabled(true);
      setStatus('granted');
    } finally {
      setBusy(false);
    }
  };

  const disable = async () => {
    setBusy(true);
    try {
      const reg = registrationRef.current;
      const sub = reg ? await reg.pushManager.getSubscription() : null;
      if (sub) {
        await sub.unsubscribe();
        await unsubscribePushAction(sub.endpoint);
      }
      setEnabled(false);
    } finally {
      setBusy(false);
    }
  };

  if (status === 'unsupported') return null;

  return (
    <div
      className={cn(
        'flex items-center justify-between gap-3 rounded-lg border bg-card p-3',
        status === 'denied' && 'border-destructive/30 bg-destructive/5',
      )}
    >
      <div className="flex items-center gap-2">
        {enabled ? (
          <BellRing className="size-4 text-emerald-600" />
        ) : (
          <BellOff className="size-4 text-muted-foreground" />
        )}
        <div>
          <p className="text-sm font-medium">
            {enabled ? 'Notificaciones activadas' : 'Notificaciones en pantalla'}
          </p>
          <p className="text-xs text-muted-foreground">
            {enabled
              ? 'Recibirás alertas en tu dispositivo cuando llegue una novedad.'
              : 'Actívalas para ver los mensajes en tu teléfono, tablet o computadora.'}
          </p>
        </div>
      </div>

      {status === 'denied' && !enabled ? (
        <p className="text-xs text-destructive">
          Permiso bloqueado. Actívalo en la configuración del navegador.
        </p>
      ) : enabled ? (
        <Button variant="outline" size="sm" disabled={busy} onClick={() => void disable()}>
          Desactivar
        </Button>
      ) : (
        <Button size="sm" disabled={busy} onClick={() => void enable()}>
          {busy ? 'Activando…' : 'Activar'}
        </Button>
      )}
    </div>
  );
}
