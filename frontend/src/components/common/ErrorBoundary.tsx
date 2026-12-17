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
      <div className="flex min-h-screen items-center justify-center p-6">
        <div className="panel-solid max-w-lg p-6">
          <h1 className="text-lg font-semibold">Something went wrong on this page</h1>
          <pre className="mt-3 overflow-auto rounded-lg bg-bg-2 p-3 font-mono text-xs whitespace-pre-wrap text-crit">{this.state.error.message}</pre>
          <button className="btn btn-primary mt-4" onClick={() => (window.location.href = '/')}>Back to home</button>
        </div>
      </div>
    )
  }
}
