'use client';

import { usePathname, useRouter } from 'next/navigation';
import { Select } from '@/components/ui/select';

export interface SedeOption {
  id: string;
  name: string;
}

export function SedeFilter({
  locations,
  value,
}: {
  locations: SedeOption[];
  value?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();

  function onChange(next: string) {
    const params = new URLSearchParams();
    if (next) params.set('locationId', next);
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname);
  }

  return (
    <Select
      value={value ?? ''}
      onChange={(e) => onChange(e.target.value)}
      className="h-9 w-auto min-w-[12rem]"
      aria-label="Filtrar por sede"
    >
      <option value="">Todas las sedes</option>
      {locations.map((l) => (
        <option key={l.id} value={l.id}>
          {l.name}
        </option>
      ))}
    </Select>
  );
}
