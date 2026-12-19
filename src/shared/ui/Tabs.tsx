import type { ReactNode } from 'react';
import * as TabsPrimitive from '@radix-ui/react-tabs';
import { cn } from './cn';

export interface TabItem {
  value: string;
  label: string;
  icon?: ReactNode;
  content: ReactNode;
  disabled?: boolean;
}

export interface TabsProps {
  items: TabItem[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  className?: string;
}

export function Tabs({ items, value, defaultValue, onValueChange, className }: TabsProps) {
  const fallback = defaultValue ?? items[0]?.value;

  return (
    <TabsPrimitive.Root
      value={value}
      defaultValue={fallback}
      onValueChange={onValueChange}
      className={cn('flex flex-col w-full', className)}
    >
      <TabsPrimitive.List className="flex flex-wrap border-b-2 border-line bg-surface">
        {items.map((item) => (
          <TabsPrimitive.Trigger
            key={item.value}
            value={item.value}
            disabled={item.disabled}
            className={cn(
              'inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.08em]',
              'text-ink-secondary border-r border-line-subtle transition-colors',
              'hover:text-ink-primary hover:bg-[var(--bg-hover)]',
              'data-[state=active]:bg-elevated data-[state=active]:text-accent-primary data-[state=active]:border-b-2 data-[state=active]:border-b-accent-primary data-[state=active]:-mb-[2px]',
              'disabled:opacity-40 disabled:cursor-not-allowed',
            )}
          >
            {item.icon && <span className="shrink-0 flex items-center">{item.icon}</span>}
            <span>{item.label}</span>
          </TabsPrimitive.Trigger>
        ))}
      </TabsPrimitive.List>
      {items.map((item) => (
        <TabsPrimitive.Content
          key={item.value}
          value={item.value}
          className="pt-4 focus:outline-none"
        >
          {item.content}
        </TabsPrimitive.Content>
      ))}
    </TabsPrimitive.Root>
  );
}
