import { useEffect, useId, useRef, useState } from 'react';
import { AlertTriangle, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ErrorMessage, message } from '@/components/shared';
import { api, type Farm } from '@/lib/api';

export function DeleteFarmButton({ farm, onDeleted, compact = false }: {
    farm: Farm;
    onDeleted: () => void;
    compact?: boolean;
}) {
    const dialog = useRef<HTMLDialogElement>(null);
    const titleId = useId();
    const descriptionId = useId();
    const [busy, setBusy] = useState(false);
    const inFlight = useRef(false);
    const [error, setError] = useState('');
    useEffect(() => {
        const element = dialog.current;
        return () => { if (element?.open) element.close(); };
    }, []);
    async function remove() {
        if (inFlight.current) return;
        inFlight.current = true;
        setBusy(true);
        setError('');
        try {
            await api.deleteFarm(String(farm.id));
            dialog.current?.close();
            onDeleted();
        } catch (e) {
            setError(message(e));
        } finally {
            inFlight.current = false;
            setBusy(false);
        }
    }
    return <>
        <Button type="button" variant="outline" size={compact ? 'icon' : 'default'}
            className="border-red-200 text-red-700 hover:bg-red-50 hover:text-red-800"
            aria-label={`Delete ${farm.name}`} title={`Delete ${farm.name}`}
            onClick={() => { setError(''); dialog.current?.showModal(); }}>
            <Trash2 />{!compact && 'Delete farm'}
        </Button>
        <dialog ref={dialog} aria-labelledby={titleId} aria-describedby={descriptionId}
            className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border bg-card p-6 text-foreground shadow-xl backdrop:bg-black/50"
            onCancel={e => { if (inFlight.current) e.preventDefault(); }}>
            <div className="mb-4 flex items-center gap-3">
                <div className="rounded-xl bg-red-50 p-3 text-red-700"><AlertTriangle className="size-5"/></div>
                <h2 id={titleId} className="text-lg font-semibold">Delete {farm.name}?</h2>
            </div>
            <p id={descriptionId} className="text-sm text-muted-foreground">This permanently deletes the farm and all its meter readings, including flagged readings. Its savings and credit records will no longer be available. This action cannot be undone.</p>
            <p className="mt-3 text-sm text-muted-foreground">Export the evidence CSV from the farm dashboard first if you need a backup.</p>
            {error && <div className="mt-4"><ErrorMessage error={error}/></div>}
            <div className="mt-6 flex flex-wrap justify-end gap-2">
                <Button type="button" variant="outline" autoFocus disabled={busy} onClick={() => dialog.current?.close()}>Cancel</Button>
                <Button type="button" disabled={busy} className="bg-red-700 text-white hover:bg-red-800" onClick={remove}>
                    <Trash2 />{busy ? 'Deleting…' : 'Delete permanently'}
                </Button>
            </div>
        </dialog>
    </>;
}
