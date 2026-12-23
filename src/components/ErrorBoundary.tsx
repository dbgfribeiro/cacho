import { Component, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  /** Shows instead of an empty page when something inside breaks. */
  fallback: ReactNode;
  children: ReactNode;
}

/** React only offers this as a class. It also reports the error in the console by itself. */
export class ErrorBoundary extends Component<ErrorBoundaryProps, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
