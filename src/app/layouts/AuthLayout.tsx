import { Link, Outlet } from 'react-router-dom';
import { ptBR } from '@/i18n/pt-BR';
import { BrandSeal, ThemeToggle } from '@/shared/ui';

export function AuthLayout() {
  return (
    <div className="min-h-screen bg-canvas text-ink-primary flex flex-col">
      <header className="border-b border-line bg-surface">
        <div className="max-w-5xl mx-auto px-6 py-3.5 flex items-center justify-between gap-4">
          <Link to="/login" className="flex items-center gap-3 group">
            <BrandSeal size={32} className="text-ink-primary" />
            <div>
              <span className="font-display font-bold text-lg text-ink-primary block leading-tight">
                {ptBR.app.name}
              </span>
              <span className="text-[11px] uppercase tracking-[0.08em] text-ink-secondary font-semibold block">
                {ptBR.app.tagline}
              </span>
            </div>
          </Link>
          <div className="flex items-center gap-3">
            <Link
              to="/design-system"
              className="text-xs font-semibold uppercase tracking-[0.08em] text-ink-secondary hover:text-accent-primary"
            >
              {ptBR.nav.designSystem}
            </Link>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-md panel-ornate shadow-modal p-6 sm:p-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
