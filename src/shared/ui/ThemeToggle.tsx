import { Moon, Sun } from 'lucide-react';
import { ptBR } from '@/i18n/pt-BR';
import { useUiStore } from '@/shared/stores/ui.store';
import { Button } from './Button';

export function ThemeToggle({ showLabel = true }: { showLabel?: boolean }) {
  const theme = useUiStore((s) => s.theme);
  const toggleTheme = useUiStore((s) => s.toggleTheme);

  const isDark = theme === 'dark';
  const ariaLabel = isDark ? ptBR.theme.switchToLight : ptBR.theme.switchToDark;

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={toggleTheme}
      aria-label={ariaLabel}
      title={ariaLabel}
      leftIcon={
        isDark ? (
          <Sun className="h-4 w-4 text-accent-primary" strokeWidth={1.75} />
        ) : (
          <Moon className="h-4 w-4 text-accent-primary" strokeWidth={1.75} />
        )
      }
    >
      {showLabel ? (isDark ? ptBR.theme.dark : ptBR.theme.light) : ''}
    </Button>
  );
}
