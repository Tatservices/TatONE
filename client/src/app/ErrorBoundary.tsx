import React from 'react';

interface ErrorBoundaryState {
  err?: Error | undefined;
}

export class ErrorBoundary extends React.Component<{children:React.ReactNode}, ErrorBoundaryState> {
  state: ErrorBoundaryState = { err: undefined };
  
  static getDerivedStateFromError(err:Error){ return { err }; }
  
  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('Error caught by boundary:', error, errorInfo);
  }
  
  render() {
    if (this.state.err) return (
      <div className="p-10 text-center">
        <h1 className="text-xl font-bold">Something went wrong</h1>
        <p className="text-sm opacity-70">{this.state.err.message}</p>
        <button 
          className="mt-4 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700" 
          onClick={()=>location.reload()}
        >
          Reload
        </button>
      </div>
    );
    return this.props.children as any;
  }
}