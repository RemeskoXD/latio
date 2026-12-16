import { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'Nastala neočekávaná chyba aplikace.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Application ErrorBoundary:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FAF9F7] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white border border-[#E6E2DC] rounded-xl p-8 space-y-4">
            <p className="text-xs font-semibold text-[#B81D3A]">Olymp Latino · Upozornění</p>
            <h1 className="font-display text-2xl font-semibold text-[#141211]">
              Něco se nepovedlo
            </h1>
            <p className="text-sm text-[#57524D] leading-relaxed">
              Při komunikaci s databází došlo k chybě. Zkuste stránku obnovit nebo se znovu
              přihlásit.
            </p>
            <div className="pt-2 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-5 py-2.5 text-sm font-semibold text-white bg-[#B81D3A] hover:bg-[#99152E] rounded-md transition-colors"
              >
                Obnovit stránku
              </button>
              <button
                type="button"
                onClick={() => this.setState({ hasError: false, message: '' })}
                className="px-4 py-2.5 text-sm font-medium text-[#57524D] border border-[#E6E2DC] rounded-md hover:text-[#141211] transition-colors"
              >
                Zkusit pokračovat
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
