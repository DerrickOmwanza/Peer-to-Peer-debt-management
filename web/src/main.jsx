import { StrictMode, Component } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.jsx';
import FacePreview from './screens/dev/FacePreview.jsx';

/* ------------------------------------------------------------------
 * Diagnostics: if anything fails at runtime, show the error ON SCREEN
 * instead of a silent blank page. (Remove after stabilization.)
 * ------------------------------------------------------------------ */
function showFatal(prefix, detail) {
  try {
    const el = document.createElement('div');
    el.style.cssText =
      'position:fixed;left:12px;right:12px;bottom:12px;z-index:99999;background:#2b0d12;color:#ffd7dd;' +
      'font:12px/1.5 monospace;padding:10px 12px;border-radius:10px;border:1px solid #7f1d1d;' +
      'white-space:pre-wrap;max-height:40vh;overflow:auto';
    el.textContent = `${prefix}\n${detail}`;
    document.body.appendChild(el);
  } catch {
    /* ignore */
  }
}
window.addEventListener('error', (e) => showFatal('Runtime error', e.message));
window.addEventListener('unhandledrejection', (e) =>
  showFatal('Unhandled promise rejection', e.reason?.message || String(e.reason))
);

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error) {
    return { error };
  }
  render() {
    if (this.state.error) {
      showFatal('Render error', this.state.error.message || String(this.state.error));
      return (
        <div
          style={{
            minHeight: '100dvh',
            background: '#07090F',
            color: '#F4F6FB',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontFamily: 'monospace',
            padding: 24,
            textAlign: 'center',
          }}
        >
          <div>
            <p style={{ fontSize: 18, marginBottom: 8 }}>Something broke while rendering.</p>
            <p style={{ color: '#9AA3B5', fontSize: 13 }}>{String(this.state.error.message)}</p>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

// Dev preview route — standalone Face ID animation review
if (window.location.pathname === '/face-preview') {
  createRoot(document.getElementById('root')).render(<FacePreview />);
} else {
  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <ErrorBoundary>
        <App />
      </ErrorBoundary>
    </StrictMode>
  );
}
