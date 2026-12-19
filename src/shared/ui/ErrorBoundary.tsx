import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { Button } from './Button';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'Erro inesperado ao renderizar esta tela.',
    };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo): void {
    // Erro tratado visualmente pelo fallback
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-canvas text-ink-primary flex items-center justify-center p-6">
          <div className="max-w-lg w-full panel-ornate p-6 flex flex-col gap-4">
            <div className="flex items-center gap-2.5 text-status-danger">
              <AlertTriangle className="h-5 w-5 shrink-0" strokeWidth={1.75} />
              <h1 className="text-xl">Ocorreu um erro nesta tela</h1>
            </div>
            <p className="text-sm text-ink-secondary">{this.state.message}</p>
            <div className="flex gap-2">
              <Button
                variant="primary"
                onClick={() => {
                  this.setState({ hasError: false, message: '' });
                  window.location.reload();
                }}
                leftIcon={<RefreshCw className="h-4 w-4" strokeWidth={1.75} />}
              >
                Recarregar Página
              </Button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
