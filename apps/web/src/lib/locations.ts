import { z } from 'zod';
import { apiFetch } from './api';

const locationOptionSchema = z.object({
  id: z.string(),
  name: z.string(),
});
export type LocationOption = z.infer<typeof locationOptionSchema>;

export async function listLocationOptions(): Promise<LocationOption[]> {
  const data = await apiFetch<unknown>('/api/v1/locations');
  return z.array(locationOptionSchema).parse(data);
}
