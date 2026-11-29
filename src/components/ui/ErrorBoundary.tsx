import { Component, type ErrorInfo, type ReactNode } from 'react';

interface State {
  hasError: boolean;
  message?: string;
}

export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('VELORA error boundary:', error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-[60vh] flex-col items-center justify-center gap-6 px-6 text-center">
          <div className="font-display text-7xl font-bold text-gradient">500</div>
          <h1 className="font-display text-3xl font-bold">Something came off the chain.</h1>
          <p className="max-w-md text-sm text-white/50">{this.state.message ?? 'An unexpected error occurred.'}</p>
          <button type="button" onClick={() => window.location.assign('/')} className="btn-neon">Back to home</button>
        </div>
      );
    }
    return this.props.children;
  }
}
