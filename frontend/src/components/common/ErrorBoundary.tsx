import { Component, type ErrorInfo, type ReactNode } from 'react'

/** Shows a readable message instead of a blank page if a component crashes. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null }

  static getDerivedStateFromError(error: Error) {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('CivicPulse UI error:', error, info.componentStack)
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="flex min-h-full items-center justify-center p-6">
        <div className="card max-w-lg p-6">
          <h1 className="text-lg font-semibold text-ink-900">Something went wrong on this page</h1>
          <pre className="mt-3 overflow-auto rounded-lg bg-surface p-3 font-mono text-xs whitespace-pre-wrap text-red-700">{this.state.error.message}</pre>
          <button className="btn btn-primary mt-4" onClick={() => (window.location.href = '/')}>
            Back to dashboard
          </button>
        </div>
      </div>
    )
  }
}
