import { Bar, BarChart, CartesianGrid, ReferenceLine, XAxis, YAxis, Legend } from 'recharts';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { type Reading } from '@/lib/api';
import { dateLabel } from '@/lib/utils';
import { Empty } from '@/components/shared';
export function UsageChart({ readings, installed }: {
    readings: Reading[];
    installed: string;
}) {
    // Epoch days preserve missing-date spacing; the reference line works even without a reading on installation day.
    const epoch = (d: string) => Date.parse(d + 'T00:00:00Z') / 86400000;
    const asDate = (day: number) => new Date(day * 86400000).toISOString().slice(0, 10);
    const data = readings.map(r => ({ day: epoch(r.reading_date), normal: r.is_flagged ? null : r.volume_m3, flagged: r.is_flagged ? r.volume_m3 : null, flag_reason: r.flag_reason }));
    const mark = epoch(installed);
    const min = Math.min(mark, ...data.map(d => d.day));
    const max = Math.max(mark, ...data.map(d => d.day));
    return <Card><CardHeader><CardTitle>Daily water consumption</CardTitle><CardDescription>Metered volume over time (m³). Amber readings are excluded from the savings calculation.</CardDescription></CardHeader><CardContent>{!data.length ? <Empty title="No readings yet">Add a reading to view water consumption.</Empty> : <><ChartContainer config={{ normal: { label: 'Valid reading', color: '#087f5b' }, flagged: { label: 'Flagged reading', color: '#d97706' } }} className="h-[260px] sm:h-[330px] w-full aspect-auto"><BarChart data={data} margin={{ top: 25, right: 12, bottom: 8, left: 0 }}><CartesianGrid vertical={false} strokeDasharray="3 3"/><XAxis dataKey="day" type="number" domain={[min - 1, max + 1]} tickCount={5} tickFormatter={v => dateLabel(asDate(v)).slice(0, 6)} tickLine={false} axisLine={false}/><YAxis tickLine={false} axisLine={false} width={44}/><ChartTooltip content={<ChartTooltipContent labelFormatter={v => dateLabel(asDate(Number(v)))}/>}/><Legend /><ReferenceLine x={mark} strokeDasharray="4 4" label={{ value: 'Automation', position: 'top', fill: '#4b6358', fontSize: 11 }}/><Bar dataKey="normal" name="Valid reading" stackId="volume" fill="var(--color-normal)" radius={[2, 2, 0, 0]} isAnimationActive={false}/><Bar dataKey="flagged" name="Flagged reading" stackId="volume" fill="var(--color-flagged)" radius={[2, 2, 0, 0]} isAnimationActive={false}/></BarChart></ChartContainer><p className="mt-2 text-xs text-muted-foreground">Automation installed: {dateLabel(installed)}</p></>}</CardContent></Card>;
}
