import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from './cn';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  ornate?: boolean;
  header?: ReactNode;
  footer?: ReactNode;
  accentColor?: string;
}

export function Card({
  ornate = false,
  header,
  footer,
  accentColor,
  className,
  children,
  style,
  ...props
}: CardProps) {
  return (
    <div
      className={cn(
        ornate ? 'panel-ornate' : 'bg-elevated border border-line',
        'shadow-panel flex flex-col',
        className,
      )}
      style={{
        ...(accentColor ? { borderTopWidth: '3px', borderTopColor: accentColor } : {}),
        ...style,
      }}
      {...props}
    >
      {header && (
        <div className="px-4 py-3 border-b border-line-subtle bg-surface">{header}</div>
      )}
      <div className="p-4 flex-1">{children}</div>
      {footer && (
        <div className="px-4 py-3 border-t border-line-subtle bg-surface">{footer}</div>
      )}
    </div>
  );
}
