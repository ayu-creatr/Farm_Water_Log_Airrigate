import * as React from 'react';
import * as Recharts from 'recharts';
import { cn } from '@/lib/utils';
export type ChartConfig = Record<string, {
    label?: React.ReactNode;
    color?: string;
}>;
const ChartContext = React.createContext<ChartConfig>({});
export function ChartContainer({ config, className, children }: {
    config: ChartConfig;
    className?: string;
    children: React.ComponentProps<typeof Recharts.ResponsiveContainer>['children'];
}) {
    const style = Object.fromEntries(Object.entries(config).map(([key, value]) => [`--color-${key}`, value.color])) as React.CSSProperties;
    return <ChartContext.Provider value={config}><div style={style} className={cn('flex aspect-video justify-center text-xs [&_.recharts-cartesian-axis-tick_text]:fill-muted-foreground [&_.recharts-cartesian-grid_line]:stroke-border [&_.recharts-reference-line_line]:stroke-muted-foreground [&_.recharts-surface]:outline-none', className)}><Recharts.ResponsiveContainer width="100%" height="100%">{children}</Recharts.ResponsiveContainer></div></ChartContext.Provider>;
}
export const ChartTooltip = Recharts.Tooltip;
export function ChartTooltipContent({ active, payload, label, labelFormatter }: {
    active?: boolean;
    payload?: Array<{
        dataKey?: string | number;
        name?: string | number;
        value?: string | number;
        payload?: {
            flag_reason?: string | null;
        };
    }>;
    label?: string | number;
    labelFormatter?: (label: string | number) => React.ReactNode;
}) {
    const config = React.useContext(ChartContext);
    if (!active || !payload?.length)
        return null;
    return <div className="rounded-lg border bg-card px-3 py-2 shadow-lg text-xs"><p className="font-semibold mb-2">{label !== undefined ? (labelFormatter ? labelFormatter(label) : label) : ''}</p>{payload.filter(p => p.value != null).map(p => <div key={String(p.dataKey)} className="flex items-center gap-2 py-0.5"><span className="size-2 rounded-sm" style={{ background: config[String(p.dataKey)]?.color }}/><span className="text-muted-foreground">{config[String(p.dataKey)]?.label ?? p.name}</span><span className="font-mono ml-auto">{p.value} m³</span></div>)}{payload[0]?.payload?.flag_reason && <p className="mt-1 text-amber-800 max-w-52">{payload[0].payload.flag_reason}</p>}</div>;
}
