import type { ReactNode } from 'react';

export interface SectionHeaderProps {
  title: ReactNode;
  description: ReactNode;
}

export function SectionHeader({ title, description }: SectionHeaderProps) {
  return (
    <header className="space-y-1">
      <h2>{title}</h2>
      <p>{description}</p>
    </header>
  );
}
