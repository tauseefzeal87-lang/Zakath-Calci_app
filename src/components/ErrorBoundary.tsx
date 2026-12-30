import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let displayMessage = 'Something went wrong while loading this view.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string };
      if (parsed && typeof parsed.error === 'string') {
        displayMessage = parsed.error;
      }
    } catch {
      if (error.message) {
        displayMessage = error.message;
      }
    }
    return { hasError: true, message: displayMessage };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Application ErrorBoundary caught error:', error, errorInfo);
  }

  handleReload = () => {
    this.setState({ hasError: false, message: '' });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen w-full bg-surface dark:bg-dark-surface text-on-surface dark:text-dark-on-surface flex items-center justify-center p-gutter-lg">
          <div className="max-w-md w-full bg-surface-card dark:bg-dark-surface-card border border-outline dark:border-dark-outline rounded-card p-gutter-lg flex flex-col gap-gutter-md text-center">
            <h2 className="font-headline text-headline-md text-primary dark:text-dark-primary">
              Something went wrong
            </h2>
            <p className="text-body-sm text-on-surface-muted dark:text-dark-on-surface-muted break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              className="mx-auto min-h-[42px] px-gutter-lg rounded-pill bg-primary dark:bg-dark-primary text-on-primary dark:text-dark-on-primary font-label text-label-md hover:bg-primary-hover dark:hover:bg-dark-primary-hover cursor-pointer transition-colors duration-state-change"
            >
              Try again
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
