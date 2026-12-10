import { Coins, Droplets, Leaf, TrendingDown, TrendingUp, Minus } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Alert } from '@/components/ui/alert';
import { type Summary } from '@/lib/api';
import { number } from '@/lib/utils';

export function SummaryCards({ summary }: { summary: Summary }) {
  const fmt = (n: number | undefined, digits = 2) => n === undefined ? '—' : number(n, digits);
  const baseline = summary.baseline_daily;
  const post = summary.post_daily;
  const saved = summary.water_saved_m3;
  const credits = summary.credits;
  const reduction = summary.reduction_percent;
  const comparable = summary.status === 'ok' && baseline !== undefined && post !== undefined;
  const scale = Math.max(baseline ?? 0, post ?? 0, 1);
  const dailyDifference = comparable ? baseline! - post! : undefined;
  const remainder = saved !== undefined && credits !== undefined
    ? Math.min(1000, Math.max(0, saved - credits * 1000)) : undefined;
  const ReductionIcon = reduction === undefined || reduction === 0 ? Minus : reduction > 0 ? TrendingDown : TrendingUp;
  const reductionColor = reduction === undefined || reduction === 0 ? 'text-muted-foreground' : reduction > 0 ? 'text-emerald-800' : 'text-amber-800';
  const metrics = [
    { label: 'Baseline daily use', value: fmt(baseline), unit: 'm³/day', detail: `${summary.baseline_count} valid readings`, icon: Droplets },
    { label: 'Post-automation use', value: fmt(post), unit: 'm³/day', detail: `${summary.post_count} valid readings`, icon: Leaf },
    { label: 'Water saved', value: fmt(saved), unit: 'm³', detail: saved === undefined ? 'Across recorded post-automation days' : `${number(saved * 1000, 0)} litres saved`, icon: Droplets },
  ];

  return (
    <div className="min-w-0 space-y-4">
      {summary.status === 'insufficient_data' && (
        <Alert className="border-amber-200 bg-amber-50 text-amber-900">
          Insufficient data: add at least one unflagged reading before and on/after the automation date.
        </Alert>
      )}
      {summary.status === 'ok' && reduction === undefined && (
        <Alert>Percentage reduction is undefined because baseline use is zero.</Alert>
      )}

      <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map(({ label, value, unit, detail, icon: Icon }) => (
          <Card key={label} className="min-w-0 p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <p className="min-w-0 text-sm font-medium text-muted-foreground">{label}</p>
              <span className="shrink-0 rounded-xl bg-emerald-50 p-2 text-primary"><Icon className="size-4" /></span>
            </div>
            <div className="mt-3 flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
              <p className="break-all text-2xl font-semibold tracking-tight tabular-nums sm:text-3xl">{value}</p>
              <span className="text-xs text-muted-foreground">{unit}</span>
            </div>
            <p className="mt-2 break-words text-xs text-muted-foreground">{detail}</p>
          </Card>
        ))}

        <Card className="min-w-0 border-emerald-900 bg-gradient-to-br from-emerald-950 to-emerald-800 p-4 text-white sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-medium text-emerald-100">Water credits earned</p>
            <span className="shrink-0 rounded-xl bg-white/10 p-2"><Coins className="size-4" /></span>
          </div>
          <div className="mt-3 flex flex-wrap items-baseline gap-1.5">
            <p className="break-all text-2xl font-semibold tracking-tight tabular-nums sm:text-3xl">{fmt(credits, 0)}</p>
            <span className="text-xs text-emerald-100">credits</span>
          </div>
          {remainder !== undefined ? (
            <div className="mt-2 space-y-1.5">
              <p className="break-words text-xs text-emerald-100">{fmt(remainder)} / 1,000 m³ towards next credit</p>
              <div role="progressbar" aria-label="Water saved towards next credit" aria-valuemin={0} aria-valuemax={1000} aria-valuenow={remainder} className="h-1.5 overflow-hidden rounded-full bg-white/20">
                <div className="h-full rounded-full bg-emerald-300" style={{ width: `${remainder / 10}%` }} />
              </div>
            </div>
          ) : <p className="mt-2 text-xs text-emerald-100">1 credit per 1,000 m³ saved</p>}
        </Card>
      </div>

      <Card className="min-w-0 p-4 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-base font-semibold tracking-tight">Daily water use comparison</h3>
            <p className="mt-1 text-sm text-muted-foreground">Average consumption before and after automation (m³/day)</p>
          </div>
          <div className="shrink-0 sm:text-right">
            <div className={`flex items-center gap-2 text-2xl font-semibold tabular-nums ${reductionColor}`}>
              <ReductionIcon className="size-5" />
              {reduction === undefined ? '—' : `${fmt(Math.abs(reduction))}%`}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">{reduction !== undefined && reduction < 0 ? 'Increase in daily use' : 'Reduction in daily use'}</p>
          </div>
        </div>

        {comparable ? (
          <>
            <div className="mt-5 space-y-4 border-t pt-5">
              {[
                { label: 'Before automation', value: baseline!, color: 'bg-slate-400' },
                { label: 'After automation', value: post!, color: 'bg-emerald-600' },
              ].map(({ label, value, color }) => (
                <div key={label} className="min-w-0">
                  <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-sm">
                    <span>{label}</span>
                    <strong className="tabular-nums">{fmt(value)} <span className="text-xs font-medium text-muted-foreground">m³/day</span></strong>
                  </div>
                  <div className="h-3.5 w-full overflow-hidden rounded-full bg-muted" aria-hidden="true">
                    <div className={`h-full rounded-full ${color}`} style={{ width: `${value / scale * 100}%` }} />
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t pt-4 text-sm">
              <div className="flex items-center gap-2 text-muted-foreground">
                <Leaf className="size-4 shrink-0" />
                {dailyDifference! < 0 ? 'Average daily water use increase' : 'Average daily water saving'}
              </div>
              <strong className={`tabular-nums ${dailyDifference! < 0 ? 'text-amber-800' : 'text-emerald-800'}`}>
                {fmt(Math.abs(dailyDifference!))} m³/day
              </strong>
            </div>
          </>
        ) : <p className="mt-4 rounded-lg bg-muted p-3 text-sm text-muted-foreground">Add valid readings to both periods to compare daily consumption.</p>}
      </Card>
    </div>
  );
}
