import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('Application error boundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-white text-[#111111] flex items-center justify-center p-6">
          <div className="max-w-md w-full border border-[#E5E5E2] p-8 space-y-4">
            <h1 className="font-display text-2xl font-semibold tracking-tight">Something went wrong</h1>
            <p className="text-sm text-[#666663] leading-relaxed">
              We encountered a rendering error while loading this view. You can reload the storefront to continue browsing.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 bg-[#111111] text-white text-xs font-medium tracking-wider uppercase hover:bg-[#2A2A28] transition-colors cursor-pointer"
            >
              Reload Storefront
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
