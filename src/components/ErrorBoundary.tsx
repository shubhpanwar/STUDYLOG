import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'Something unexpected happened in the study room.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Shubh's World ErrorBoundary caught:", error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0b0c0f] text-[#f2f3f5] flex items-center justify-center p-6">
          <div className="study-card max-w-md w-full p-8 text-center">
            <h1 className="font-display text-2xl font-medium mb-3">Quick pit stop</h1>
            <p className="text-sm text-[#949ba8] mb-6 leading-relaxed">
              We ran into a hiccup while saving or loading your data. Reloading usually clears it right up.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-[8px] bg-[#f2f3f5] text-[#0b0c0f] font-semibold text-sm hover:bg-white transition-colors cursor-pointer"
            >
              Reload Shubh’s World
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
