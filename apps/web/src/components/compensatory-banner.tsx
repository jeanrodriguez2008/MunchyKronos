import { TriangleAlert } from 'lucide-react';

export function CompensatoryBanner({
  count,
  overdueCount,
}: {
  count: number;
  overdueCount: number;
}) {
  if (count <= 0) return null;

  return (
    <div className="mb-4 flex items-start gap-3 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
      <TriangleAlert className="mt-0.5 size-4 shrink-0" />
      <div>
        <p className="font-medium">
          {count} trabajador{count !== 1 ? 'es' : ''} no ha{count !== 1 ? 'n' : ''} disfrutado su
          día compensatorio.
        </p>
        {overdueCount > 0 ? (
          <p className="text-amber-800">
            {overdueCount} superó el plazo de 5 días hábiles para disfrutarlo.
          </p>
        ) : null}
      </div>
    </div>
  );
}
