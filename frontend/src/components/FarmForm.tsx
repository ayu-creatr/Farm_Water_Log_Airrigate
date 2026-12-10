import { useState, type FormEvent } from 'react';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { api, type Farm, type FarmInput } from '@/lib/api';
import { ErrorMessage, Field, message, selectClass } from '@/components/shared';
export function FarmForm({ farm, onSaved, onCancel }: {
    farm?: Farm;
    onSaved: (farm: Farm) => void;
    onCancel: () => void;
}) {
    const [name, setName] = useState(farm?.name ?? '');
    const [owner, setOwner] = useState(farm?.owner_name ?? '');
    const [area, setArea] = useState(farm ? String(farm.area_hectares) : '');
    const [crop, setCrop] = useState(farm?.crop ?? '');
    const [irrigation, setIrrigation] = useState<FarmInput['irrigation_type']>(farm?.irrigation_type ?? 'drip');
    const [installed, setInstalled] = useState(farm?.automation_installed_on ?? '');
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);
    async function submit(e: FormEvent) { e.preventDefault(); setError(''); if (!name.trim() || !owner.trim() || !crop.trim() || !installed || !area.trim() || !Number.isFinite(Number(area)) || Number(area) <= 0) {
        setError('Enter all fields and an area greater than zero.');
        return;
    } setBusy(true); try {
        const data: FarmInput = { name: name.trim(), owner_name: owner.trim(), area_hectares: Number(area), crop: crop.trim(), irrigation_type: irrigation, automation_installed_on: installed };
        onSaved(farm ? await api.updateFarm(String(farm.id), data) : await api.createFarm(data));
    }
    catch (e) {
        setError(message(e));
    }
    finally {
        setBusy(false);
    } }
    return <Card><CardHeader><CardTitle>{farm ? 'Edit farm' : 'Register a new farm'}</CardTitle><CardDescription>Enter farm information and the irrigation automation installation date.</CardDescription></CardHeader><CardContent><form onSubmit={submit} className="space-y-4"><div className="grid gap-4 sm:grid-cols-2"><Field id="farm-name" label="Farm name"><Input id="farm-name" required maxLength={120} value={name} onChange={e => setName(e.target.value)} placeholder="Green Acres"/></Field><Field id="farm-owner" label="Owner name"><Input id="farm-owner" required maxLength={120} value={owner} onChange={e => setOwner(e.target.value)} placeholder="R. Sharma"/></Field><Field id="farm-area" label="Area (hectares)"><Input id="farm-area" type="number" required step="any" min="0" value={area} onChange={e => setArea(e.target.value)} placeholder="4.5"/></Field><Field id="farm-crop" label="Crop"><Input id="farm-crop" required maxLength={80} value={crop} onChange={e => setCrop(e.target.value)} placeholder="sugarcane"/></Field><Field id="farm-irrigation" label="Irrigation type"><select id="farm-irrigation" className={selectClass} value={irrigation} onChange={e => setIrrigation(e.target.value as FarmInput['irrigation_type'])}><option value="flood">Flood</option><option value="drip">Drip</option><option value="sprinkler">Sprinkler</option></select></Field><Field id="farm-installed" label="Automation installed on"><Input id="farm-installed" type="date" required value={installed} onChange={e => setInstalled(e.target.value)}/></Field></div><ErrorMessage error={error}/><div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={onCancel} disabled={busy}>Cancel</Button><Button disabled={busy}>{busy ? <Loader2 className="animate-spin"/> : null}{farm ? 'Save changes' : 'Create farm'}</Button></div></form></CardContent></Card>;
}
