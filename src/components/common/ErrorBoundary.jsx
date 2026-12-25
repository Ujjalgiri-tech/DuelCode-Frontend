import { Component } from "react";
import { AlertTriangle, Home, RotateCcw } from "lucide-react";

/** Catches unexpected rendering errors and shows a friendly recovery screen. */
export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    // Keep diagnostics in the developer console; never show them to users.
    console.error("DuelCode UI error", error, info);
  }

  handleReload = () => {
    if (typeof window !== "undefined") window.location.reload();
  };

  handleHome = () => {
    if (typeof window !== "undefined") window.location.assign("/");
  };

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <div className="dc-error-boundary" role="alert">
        <div className="dc-error-boundary__card">
          <span className="dc-error-boundary__icon" aria-hidden="true">
            <AlertTriangle size={26} />
          </span>
          <h1>Something went wrong</h1>
          <p>Something went wrong on our side. Please reload or return to the home page.</p>
          <div className="dc-error-boundary__actions">
            <button type="button" className="btn primary" onClick={this.handleReload}>
              <RotateCcw size={16} /> Reload
            </button>
            <button type="button" className="btn secondary" onClick={this.handleHome}>
              <Home size={16} /> Home
            </button>
          </div>
        </div>
      </div>
    );
  }
}

export default ErrorBoundary;
