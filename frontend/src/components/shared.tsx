import { type ReactNode } from 'react';
import { AlertTriangle, Loader2, Sprout } from 'lucide-react';
import { Alert } from '@/components/ui/alert';
import { Label } from '@/components/ui/label';
export const message = (err: unknown) => err instanceof Error ? err.message : 'An unexpected error occurred.';
export const selectClass = 'h-10 w-full rounded-md border bg-card px-3 text-sm focus-visible:ring-2 focus-visible:ring-ring';
export function ErrorMessage({ error }: {
    error: string;
}) { return error ? <Alert className="border-red-200 bg-red-50 text-red-800 flex items-start gap-2"><AlertTriangle className="size-4 shrink-0 mt-0.5"/>{error}</Alert> : null; }
export function Loading() { return <div role="status" className="flex items-center justify-center gap-2 rounded-lg border bg-card py-16 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin"/>Loading farm data…</div>; }
export function Empty({ title, children }: {
    title: string;
    children?: ReactNode;
}) { return <div className="flex flex-col items-center gap-3 py-12 px-5 text-center"><div className="rounded-full bg-muted p-3"><Sprout className="size-6 text-primary"/></div><h3 className="font-semibold">{title}</h3><div className="text-sm text-muted-foreground">{children}</div></div>; }
export function Field({ id, label, children }: {
    id: string;
    label: string;
    children: ReactNode;
}) { return <div className="space-y-2"><Label htmlFor={id}>{label}</Label>{children}</div>; }
