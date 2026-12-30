import type { ReactNode } from 'react';
import { Boxes } from 'lucide-react';

const widthClasses = {
  md: 'max-w-md',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
} as const;

export interface AuthLayoutProps {
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  width?: keyof typeof widthClasses;
}

export function AuthLayout({
  title,
  description,
  children,
  footer,
  width = 'md',
}: AuthLayoutProps) {
  return (
    <main className="grid min-h-screen w-full max-w-none place-items-center px-4 py-10 sm:px-6">
      <div className={`w-full ${widthClasses[width]} space-y-6`}>
        <div className="flex items-center justify-center gap-2.5">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-teal-600 text-white shadow-sm">
            <Boxes aria-hidden="true" className="h-5 w-5" />
          </span>
          <span className="text-xl font-semibold tracking-tight text-slate-950">
            StockFlow
          </span>
        </div>

        <section className="auth-card space-y-6">
          <header className="space-y-1.5">
            <h1 className="text-2xl">{title}</h1>
            {description && <p>{description}</p>}
          </header>
          {children}
          {footer && (
            <div className="border-t border-slate-200 pt-4 text-sm text-slate-600">
              {footer}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
