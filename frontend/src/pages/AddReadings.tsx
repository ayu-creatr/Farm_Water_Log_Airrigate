import { useEffect, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Droplets, FileUp, CheckCircle2, Loader2, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Alert } from '@/components/ui/alert';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { api, type Farm, type Reading, type UploadReport } from '@/lib/api';
import { today, cn } from '@/lib/utils';
import { ErrorMessage, Loading, Empty, Field, message, selectClass } from '@/components/shared';
export function AddReadings() {
    const { id = '' } = useParams();
    const [farm, setFarm] = useState<Farm | null>(null);
    const [loadError, setLoadError] = useState('');
    const [retry, setRetry] = useState(0);
    const [date, setDate] = useState(today());
    const [volume, setVolume] = useState('');
    const [manualError, setManualError] = useState('');
    const [manualResult, setManualResult] = useState<Reading | null>(null);
    const [saving, setSaving] = useState(false);
    const [file, setFile] = useState<File | null>(null);
    const [uploadError, setUploadError] = useState('');
    const [uploading, setUploading] = useState(false);
    const [report, setReport] = useState<UploadReport | null>(null);
    useEffect(() => { let alive = true; setLoadError(''); api.farm(id).then(f => { if (alive)
        setFarm(f); }).catch(e => { if (alive)
        setLoadError(message(e)); }); return () => { alive = false; }; }, [id, retry]);
    async function manual(e: FormEvent) { e.preventDefault(); setManualError(''); setManualResult(null); if (!date || date > today() || !volume.trim() || !Number.isFinite(Number(volume)) || Number(volume) < 0) {
        setManualError('Enter a valid non-future date and a non-negative volume.');
        return;
    } setSaving(true); try {
        setManualResult(await api.addReading(id, { reading_date: date, volume_m3: Number(volume) }));
        setVolume('');
    }
    catch (e) {
        setManualError(message(e));
    }
    finally {
        setSaving(false);
    } }
    async function upload(e: FormEvent) { e.preventDefault(); setUploadError(''); setReport(null); if (!file) {
        setUploadError('Select a CSV file.');
        return;
    } if (file.size > 2 * 1024 * 1024) {
        setUploadError('CSV exceeds the 2 MB limit.');
        return;
    } setUploading(true); try {
        setReport(await api.upload(id, file));
    }
    catch (e) {
        setUploadError(message(e));
    }
    finally {
        setUploading(false);
    } }
    if (loadError)
        return <div className="space-y-3"><ErrorMessage error={loadError}/><Button onClick={() => setRetry(v => v + 1)}>Retry</Button></div>;
    if (!farm)
        return <Loading />;
    return <div className="space-y-6"><Link to={`/farms/${id}`} className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary"><ArrowLeft className="size-4"/>Back to {farm.name}</Link><div><h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Add meter readings</h1><p className="mt-2 text-sm text-muted-foreground">{farm.name} · Enter a single daily volume or import historical records.</p></div><div className="grid items-start gap-5 md:grid-cols-2"><Card><CardHeader><div className="mb-2 size-10 flex items-center justify-center rounded-lg bg-emerald-50 text-primary"><Droplets className="size-5"/></div><CardTitle>Manual reading</CardTitle><CardDescription>One reading per farm per date.</CardDescription></CardHeader><CardContent><form className="space-y-4" onSubmit={manual}><Field id="reading-date" label="Reading date"><Input id="reading-date" type="date" required max={today()} value={date} onChange={e => setDate(e.target.value)}/></Field><Field id="reading-volume" label="Water volume (m³)"><Input id="reading-volume" type="number" required min="0" step="any" placeholder="e.g. 82.5" value={volume} onChange={e => setVolume(e.target.value)}/></Field><ErrorMessage error={manualError}/>{manualResult && <Alert className={manualResult.is_flagged ? 'bg-amber-50 border-amber-200 text-amber-900' : 'bg-emerald-50 border-emerald-200 text-emerald-900'}><div className="flex items-center gap-2">{manualResult.is_flagged ? <AlertTriangle className="size-4 shrink-0"/> : <CheckCircle2 className="size-4 shrink-0"/>}<strong>{manualResult.is_flagged ? "Reading saved with a warning" : "Reading saved successfully"}</strong></div><p className="mt-2 text-sm">Recorded volume: {manualResult.volume_m3} m³</p>{manualResult.flag_reason && <p className="mt-1 text-sm">{manualResult.flag_reason}</p>}{manualResult.is_flagged && <p className="mt-2 border-t border-amber-200 pt-2 text-xs">This reading is retained for review but excluded from water savings and credit calculations.</p>}<Link className="mt-3 inline-flex items-center gap-1 text-xs font-semibold underline" to={`/farms/${id}`}>View dashboard <ArrowRight className="size-3"/></Link></Alert>}<Button className="w-full" disabled={saving || uploading}>{saving ? <Loader2 className="animate-spin"/> : null}Save reading</Button></form></CardContent></Card><Card><CardHeader><div className="mb-2 size-10 flex items-center justify-center rounded-lg bg-emerald-50 text-primary"><FileUp className="size-5"/></div><CardTitle>CSV import</CardTitle><CardDescription>Upload a CSV with reading_date and volume_m3 columns.</CardDescription></CardHeader><CardContent><form className="space-y-4" onSubmit={upload}><div className="rounded-xl border-2 border-dashed border-emerald-200 bg-emerald-50/40 p-4 sm:p-5"><Field id="csv-file" label="Choose CSV file"><Input id="csv-file" type="file" accept=".csv,text/csv" required onChange={e => { setFile(e.target.files?.[0] ?? null); setReport(null); }}/></Field><p className="mt-2 text-xs text-muted-foreground">UTF-8 · maximum 2 MB · date format YYYY-MM-DD</p></div><ErrorMessage error={uploadError}/><Button className="w-full" disabled={uploading || saving}>{uploading ? <Loader2 className="animate-spin"/> : <FileUp />}Upload CSV</Button></form></CardContent></Card></div>{report && <Card><CardHeader><CardTitle>Import complete</CardTitle><CardDescription>Flagged readings are saved but do not contribute to credits.</CardDescription></CardHeader><CardContent className="space-y-4"><div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-3">{[{ label: 'Saved (including flagged)', n: report.saved, style: 'text-emerald-800' }, { label: 'Flagged', n: report.flagged, style: 'text-amber-800' }, { label: 'Rejected', n: report.rejected.length, style: 'text-red-800' }].map(x => <div className="rounded-xl border bg-muted/40 p-4" key={x.label}><div className={cn('text-2xl font-semibold', x.style)}>{x.n}</div><p className="text-xs text-muted-foreground">{x.label}</p></div>)}</div>{report.rejected.length > 0 ? <Table><TableHeader><TableRow><TableHead>CSV line</TableHead><TableHead>Reason</TableHead></TableRow></TableHeader><TableBody>{report.rejected.map((r, i) => <TableRow key={i}><TableCell>{r.row}</TableCell><TableCell>{r.reason}</TableCell></TableRow>)}</TableBody></Table> : <p className="text-sm text-primary">All rows were accepted.</p>}<Button asChild><Link to={`/farms/${id}`}>View updated dashboard<ArrowRight /></Link></Button></CardContent></Card>}</div>;
}
