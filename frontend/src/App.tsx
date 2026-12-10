import { Routes, Route, Link } from 'react-router-dom';
import { Droplets, Sprout } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Empty } from '@/components/shared';
import { Farms } from '@/pages/Farms';
import { FarmDetail } from '@/pages/FarmDetail';
import { AddReadings } from '@/pages/AddReadings';

export default function App() {
  return (
    <div className="min-h-screen min-w-0 bg-background">
      <header className="border-b bg-card">
        <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-5">
          <Link to="/" className="flex items-center gap-3">
            <div className="rounded-xl bg-primary p-2.5 text-white">
              <Droplets className="size-5" />
            </div>
            <div>
              <div className="font-semibold tracking-tight">Farm Water Log</div>
              <div className="text-xs text-muted-foreground">Airrigate · Water Intelligence</div>
            </div>
          </Link>
          <nav aria-label="Main navigation">
            <Button asChild variant="ghost">
              <Link to="/">
                <Sprout />
                Farms
              </Link>
            </Button>
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full min-w-0 max-w-7xl px-4 py-6 sm:px-5 md:py-10">
        <Routes>
          <Route path="/" element={<Farms />} />
          <Route path="/farms/:id" element={<FarmDetail />} />
          <Route path="/farms/:id/readings/new" element={<AddReadings />} />
          <Route
            path="*"
            element={
              <Empty title="Page not found">
                <Button asChild>
                  <Link to="/">Return to farms</Link>
                </Button>
              </Empty>
            }
          />
        </Routes>
      </main>
    </div>
  );
}
