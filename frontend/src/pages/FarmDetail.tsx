import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CalendarDays, Pencil, Download, Plus, ShieldCheck, AlertTriangle, Filter, ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { api, type Farm, type Reading, type Summary } from '@/lib/api';
import { dateLabel, number } from '@/lib/utils';
import { FarmForm } from '@/components/FarmForm';
import { SummaryCards } from '@/components/SummaryCards';
import { UsageChart } from '@/components/UsageChart';
import { ErrorMessage, Loading, Empty, Field, message, selectClass } from '@/components/shared';

export function FarmDetail() {
  const { id = '' } = useParams();
  const [farm, setFarm] = useState<Farm | null>(null);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [readings, setReadings] = useState<Reading[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [edit, setEdit] = useState(false);
  const [reload, setReload] = useState(0);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [range, setRange] = useState({ from: '', to: '' });
  const [rangeError, setRangeError] = useState('');
  const [flagOnly, setFlagOnly] = useState(false);
  const [tableBusy, setTableBusy] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  useEffect(() => {
    setPage(1);
  }, [id]);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError('');
    Promise.all([api.farm(id), api.summary(id)])
      .then(([f, s]) => {
        if (alive) {
          setFarm(f);
          setSummary(s);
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
  }, [id, reload]);

  useEffect(() => {
    let alive = true;
    setTableBusy(true);
    setRangeError('');
    api.readings(id, range.from, range.to)
      .then((r) => {
        if (alive) setReadings(r);
      })
      .catch((e) => {
        if (alive) {
          setReadings([]);
          setRangeError(message(e));
        }
      })
      .finally(() => {
        if (alive) setTableBusy(false);
      });
    return () => {
      alive = false;
    };
  }, [id, range, reload]);

  const displayed = flagOnly ? readings.filter((r) => r.is_flagged) : readings;
  const totalPages = Math.max(1, Math.ceil(displayed.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const start = (currentPage - 1) * pageSize;
  const end = Math.min(start + pageSize, displayed.length);
  const pageReadings = displayed.slice(start, end);
  const firstPageButton = Math.max(1, Math.min(currentPage - 2, totalPages - 4));
  const pageButtons = Array.from({ length: Math.min(5, totalPages) }, (_, i) => firstPageButton + i);

  useEffect(() => {
    setPage((p) => Math.min(p, totalPages));
  }, [totalPages]);

  if (loading) return <Loading />;

  if (error || !farm || !summary) {
    return (
      <div className="space-y-4">
        <Button variant="outline" asChild>
          <Link to="/">
            <ArrowLeft />
            Farms
          </Link>
        </Button>
        <ErrorMessage error={error || 'Farm not found'} />
        <Button onClick={() => setReload((v) => v + 1)}>Retry</Button>
      </div>
    );
  }

  return (
    <div className="min-w-0 w-full space-y-6">
      <Link to="/" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary">
        <ArrowLeft className="size-4" />
        All farms
      </Link>

      <div className="flex min-w-0 flex-col gap-5 rounded-2xl border bg-card p-5 sm:p-7 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-primary">Farm overview</p>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="break-words text-3xl font-semibold tracking-tight sm:text-4xl">{farm.name}</h1>
            <Badge className="capitalize">{farm.crop}</Badge>
          </div>
          <p className="mt-2 text-sm text-muted-foreground">
            {farm.owner_name} · {farm.area_hectares} ha · <span className="capitalize">{farm.irrigation_type}</span> irrigation
          </p>
          <p className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
            <CalendarDays className="size-4" />
            Installed {dateLabel(farm.automation_installed_on)}
          </p>
        </div>

        <div className="flex min-w-0 flex-wrap items-center justify-start gap-2 self-start lg:justify-end">
          <Button variant="outline" onClick={() => setEdit((v) => !v)}>
            <Pencil />
            Edit
          </Button>
          <Button variant="outline" asChild>
            <a href={api.exportUrl(id)} download>
              <Download />
              Export CSV
            </a>
          </Button>
          <Button asChild>
            <Link to={`/farms/${id}/readings/new`}>
              <Plus />
              Add readings
            </Link>
          </Button>
        </div>
      </div>

      {edit && (
        <FarmForm
          farm={farm}
          onCancel={() => setEdit(false)}
          onSaved={() => {
            setEdit(false);
            setReload((v) => v + 1);
          }}
        />
      )}

      <section aria-label="Water performance" className="min-w-0 space-y-3">
        <div>
          <h2 className="text-lg font-semibold">Water performance</h2>
          <p className="text-xs text-muted-foreground">Across all valid readings for this farm</p>
        </div>
        <SummaryCards summary={summary} />
      </section>

      <p className="text-xs text-muted-foreground">
        Summary always uses all unflagged readings for this farm. The filters below affect the chart and table only.
      </p>

      <Card className="p-4">
        <div className="mb-4 flex items-center gap-2 text-sm font-semibold">
          <Filter className="size-4 text-primary" />
          Reading date range
        </div>
        <form
          className="grid gap-3 sm:flex sm:flex-wrap sm:items-end"
          onSubmit={(e) => {
            e.preventDefault();
            if (from && to && from > to) {
              setRangeError('From date must be on or before to date.');
              return;
            }
            setRangeError('');
            setPage(1);
            setRange({ from, to });
          }}
        >
          <Field id="from" label="From date">
            <Input id="from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          </Field>
          <Field id="to" label="To date">
            <Input id="to" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          </Field>
          <Button>Apply dates</Button>
          <Button
            variant="outline"
            type="button"
            onClick={() => {
              setFrom('');
              setTo('');
              setRangeError('');
              setPage(1);
              setRange({ from: '', to: '' });
            }}
          >
            Clear
          </Button>
        </form>
        <div className="mt-2">
          <ErrorMessage error={rangeError} />
        </div>
      </Card>

      {tableBusy ? (
        <Loading />
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            <Card className="flex items-center gap-3 p-4">
              <ShieldCheck className="size-5 shrink-0 text-primary" />
              <div>
                <p className="text-sm font-semibold">{readings.filter((r) => !r.is_flagged).length} valid readings</p>
                <p className="text-xs text-muted-foreground">In selected date range</p>
              </div>
            </Card>
            <Card className="flex items-center gap-3 p-4">
              <AlertTriangle className="size-5 shrink-0 text-amber-700" />
              <div>
                <p className="text-sm font-semibold">{readings.filter((r) => r.is_flagged).length} flagged readings</p>
                <p className="text-xs text-muted-foreground">Excluded from savings · selected date range</p>
              </div>
            </Card>
          </div>

          <UsageChart readings={readings} installed={farm.automation_installed_on} />

          <Card className="min-w-0">
            <CardHeader className="flex-row flex-wrap items-center justify-between gap-3 space-y-0">
              <div>
                <CardTitle>Meter readings</CardTitle>
                <CardDescription>
                  {displayed.length} matching readings · {readings.filter((r) => r.is_flagged).length} flagged in date range
                </CardDescription>
              </div>
              <label className="flex cursor-pointer items-center gap-2 rounded-lg border bg-muted/40 px-3 py-2 text-sm">
                <input
                  type="checkbox"
                  checked={flagOnly}
                  onChange={(e) => {
                    setFlagOnly(e.target.checked);
                    setPage(1);
                  }}
                  className="size-4 accent-emerald-800"
                />
                Flagged only
              </label>
            </CardHeader>

            <CardContent className="min-w-0 p-0">
              {!displayed.length ? (
                <Empty title="No matching readings">Change filters or add a new reading.</Empty>
              ) : (
                <>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        {['Date', 'Volume (m³)', 'Period', 'Source', 'Status / reason'].map((h) => (
                          <TableHead key={h}>{h}</TableHead>
                        ))}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {pageReadings.map((r) => (
                        <TableRow key={r.id} className={r.is_flagged ? 'bg-amber-50 hover:bg-amber-100' : ''}>
                          <TableCell className="whitespace-nowrap">{dateLabel(r.reading_date)}</TableCell>
                          <TableCell className="tabular-nums font-medium">{number(r.volume_m3, 1)}</TableCell>
                          <TableCell>{r.reading_date < farm.automation_installed_on ? 'Baseline' : 'Post'}</TableCell>
                          <TableCell className="capitalize">{r.source === 'csv' ? 'CSV' : r.source}</TableCell>
                          <TableCell>
                            {r.is_flagged ? (
                              <>
                                <Badge className="border-amber-200 bg-amber-100 text-amber-900">Flagged</Badge>
                                <p className="mt-1 text-xs text-amber-900">{r.flag_reason}</p>
                              </>
                            ) : (
                              <Badge className="border-emerald-100 bg-emerald-50 text-emerald-800">Valid</Badge>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>

                  <div className="flex flex-col gap-4 border-t px-4 py-4 lg:flex-row lg:items-center lg:justify-between">
                    <p role="status" className="tabular-nums text-sm text-muted-foreground">
                      Showing <span className="font-medium text-foreground">{start + 1}–{end}</span> of{' '}
                      <span className="font-medium text-foreground">{displayed.length}</span> readings
                    </p>
                    <div className="flex flex-wrap items-center gap-3">
                      <label className="flex items-center gap-2 whitespace-nowrap text-sm text-muted-foreground" htmlFor="readings-page-size">
                        Rows per page
                        <select
                          id="readings-page-size"
                          className={`${selectClass} w-auto`}
                          value={pageSize}
                          onChange={(e) => {
                            setPageSize(Number(e.target.value));
                            setPage(1);
                          }}
                        >
                          {[10, 25, 50].map((size) => (
                            <option key={size} value={size}>
                              {size}
                            </option>
                          ))}
                        </select>
                      </label>
                      <nav aria-label="Meter readings pagination" className="flex flex-wrap items-center gap-1">
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          aria-label="Previous page"
                          title="Previous page"
                          disabled={currentPage === 1}
                          onClick={() => setPage(currentPage - 1)}
                        >
                          <ChevronLeft />
                        </Button>
                        <div className="hidden items-center gap-1 sm:flex">
                          {firstPageButton > 1 && (
                            <>
                              <Button type="button" variant="outline" size="icon" aria-label="Page 1" onClick={() => setPage(1)}>
                                1
                              </Button>
                              {firstPageButton > 2 && (
                                <span className="px-1 text-muted-foreground" aria-hidden="true">
                                  …
                                </span>
                              )}
                            </>
                          )}
                          {pageButtons.map((p) => (
                            <Button
                              key={p}
                              type="button"
                              variant={currentPage === p ? 'default' : 'outline'}
                              size="icon"
                              aria-label={`Page ${p}`}
                              aria-current={currentPage === p ? 'page' : undefined}
                              onClick={() => setPage(p)}
                            >
                              {p}
                            </Button>
                          ))}
                          {pageButtons[pageButtons.length - 1] < totalPages && (
                            <>
                              {pageButtons[pageButtons.length - 1] < totalPages - 1 && (
                                <span className="px-1 text-muted-foreground" aria-hidden="true">
                                  …
                                </span>
                              )}
                              <Button
                                type="button"
                                variant="outline"
                                size="icon"
                                aria-label={`Page ${totalPages}`}
                                onClick={() => setPage(totalPages)}
                              >
                                {totalPages}
                              </Button>
                            </>
                          )}
                        </div>
                        <span className="px-2 text-sm tabular-nums text-muted-foreground sm:hidden">
                          {currentPage} / {totalPages}
                        </span>
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          aria-label="Next page"
                          title="Next page"
                          disabled={currentPage === totalPages}
                          onClick={() => setPage(currentPage + 1)}
                        >
                          <ChevronRight />
                        </Button>
                      </nav>
                    </div>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
