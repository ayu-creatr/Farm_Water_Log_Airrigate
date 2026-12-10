import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Plus, RefreshCw, Sprout, Layers, Droplets } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { api, type Farm } from '@/lib/api';
import { dateLabel, cn } from '@/lib/utils';
import { DeleteFarmButton } from '@/components/DeleteFarmButton';
import { FarmForm } from '@/components/FarmForm';
import { ErrorMessage, Loading, Empty, message, selectClass } from '@/components/shared';

export function Farms() {
  const [farms, setFarms] = useState<Farm[]>([]);
  const [allFarms, setAllFarms] = useState<Farm[]>([]);
  const [allCrops, setAllCrops] = useState<string[]>([]);
  const [crop, setCrop] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [add, setAdd] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const navigate = useNavigate();

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError('');
    Promise.all([api.farms(crop), api.farms()])
      .then(([rows, all]) => {
        if (alive) {
          setFarms(rows);
          setAllFarms(all);
          setAllCrops([...new Set(all.map((f) => f.crop))].sort());
        }
      })
      .catch((e) => {
        if (alive) setError(message(e));
      })
      .finally(() => {
        if (alive) setLoading(false);
      });

    return () => {
      alive = false;
    };
  }, [crop, refresh]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-5 rounded-2xl bg-gradient-to-br from-emerald-950 to-emerald-800 p-5 text-white sm:p-8">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-emerald-200">Farm management</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Your farms</h1>
          <p className="mt-2 max-w-xl text-sm text-emerald-100">Track water use and verified savings across your farms.</p>
        </div>
        <Button className="bg-white text-emerald-900 hover:bg-emerald-50" onClick={() => setAdd((v) => !v)}>
          <Plus />
          Add farm
        </Button>
      </div>

      {!loading && !error && (
        <div className="grid gap-3 sm:grid-cols-3">
          {[
            { label: 'Registered farms', value: allFarms.length, icon: Sprout },
            {
              label: 'Total farm area (ha)',
              value: allFarms.reduce((sum, f) => sum + f.area_hectares, 0).toLocaleString(undefined, { maximumFractionDigits: 2 }),
              icon: Layers,
            },
            { label: 'Crop types', value: allCrops.length, icon: Droplets },
          ].map(({ label, value, icon: Icon }) => (
            <Card key={label} className="flex items-center gap-4 p-4">
              <span className="rounded-xl bg-emerald-50 p-3 text-primary">
                <Icon className="size-5" />
              </span>
              <div>
                <p className="text-xs text-muted-foreground">{label}</p>
                <p className="text-2xl font-semibold tabular-nums">{value}</p>
              </div>
            </Card>
          ))}
        </div>
      )}

      {add && <FarmForm onCancel={() => setAdd(false)} onSaved={(f) => navigate(`/farms/${f.id}`)} />}

      <Card>
        <CardHeader className="flex-row flex-wrap items-center justify-between gap-3 space-y-0">
          <div>
            <CardTitle>Farm directory</CardTitle>
            <CardDescription>{loading ? 'Retrieving records' : `${farms.length} ${farms.length === 1 ? 'farm' : 'farms'} displayed`}</CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Label htmlFor="crop-filter">Crop</Label>
            <select className={cn(selectClass, 'w-32 capitalize sm:w-40')} id="crop-filter" value={crop} onChange={(e) => setCrop(e.target.value)}>
              <option value="">All crops</option>
              {allCrops.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <Button variant="outline" size="icon" aria-label="Refresh farms" onClick={() => setRefresh((v) => v + 1)}>
              <RefreshCw />
            </Button>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {loading ? (
            <Loading />
          ) : error ? (
            <div className="p-5">
              <ErrorMessage error={error} />
            </div>
          ) : farms.length === 0 ? (
            <Empty title={crop ? 'No farms match this crop' : 'No farms registered yet'}>
              {crop ? (
                'Choose another crop to see more farms.'
              ) : (
                <Button onClick={() => setAdd(true)} size="sm">
                  <Plus />
                  Register your first farm
                </Button>
              )}
            </Empty>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  {['Farm name', 'Owner', 'Crop', 'Area (ha)', 'Automation date', 'Actions'].map((h) => (
                    <TableHead key={h} className={h === 'Actions' ? 'text-right' : ''}>
                      {h}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {farms.map((f) => (
                  <TableRow key={f.id}>
                    <TableCell>
                      <Link className="font-semibold text-primary hover:underline" to={`/farms/${f.id}`}>
                        {f.name}
                      </Link>
                      <p className="text-xs capitalize text-muted-foreground">{f.irrigation_type}</p>
                    </TableCell>
                    <TableCell>{f.owner_name}</TableCell>
                    <TableCell>
                      <Badge className="capitalize">{f.crop}</Badge>
                    </TableCell>
                    <TableCell>{f.area_hectares}</TableCell>
                    <TableCell className="whitespace-nowrap">{dateLabel(f.automation_installed_on)}</TableCell>
                    <TableCell className="w-[170px] text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button variant="ghost" size="sm" asChild>
                          <Link to={`/farms/${f.id}`}>
                            View
                            <ArrowRight />
                          </Link>
                        </Button>
                        <DeleteFarmButton farm={f} compact onDeleted={() => setRefresh((v) => v + 1)} />
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
