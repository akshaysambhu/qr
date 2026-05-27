import { useState, useEffect } from 'react';
import Dashboard from './views/Dashboard';
import ImageViewer from './views/ImageViewer';
import { QrCode, ShieldCheck } from 'lucide-react';

interface RouteState {
  page: 'dashboard' | 'view';
  imageId?: string;
}

export default function App() {
  const [route, setRoute] = useState<RouteState>({ page: 'dashboard' });

  // Get current route based on window.location
  const parseRoute = (): RouteState => {
    const path = window.location.pathname;
    const viewMatch = path.match(/^\/view\/(.+)$/);
    if (viewMatch) {
      return { page: 'view', imageId: viewMatch[1] };
    }
    return { page: 'dashboard' };
  };

  useEffect(() => {
    // Initial route parse
    setRoute(parseRoute());

    // Listen to back/forward button clicks
    const handlePopState = () => {
      setRoute(parseRoute());
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigateToDashboard = () => {
    window.history.pushState({}, '', '/');
    setRoute({ page: 'dashboard' });
  };

  return (
    <>
      {/* Dynamic Animated background */}
      <div className="app-bg" />

      {route.page === 'view' && route.imageId ? (
        <ImageViewer imageId={route.imageId} />
      ) : (
        <div className="app-container">
          {/* Top Header */}
          <header className="header">
            <div className="logo-group" onClick={navigateToDashboard} style={{ cursor: 'pointer' }}>
              <QrCode className="logo-icon" />
              <div>
                <h1 className="logo-text">QREnvision</h1>
                <p className="subtitle">Scan to visualize assets instantly</p>
              </div>
            </div>
            
            <div className="ip-badge" style={{ background: 'rgba(255,255,255,0.03)', borderColor: 'hsl(var(--border-light))', color: 'hsl(var(--text-secondary))' }}>
              <ShieldCheck size={14} style={{ color: 'hsl(var(--primary))' }} />
              Secure local link
            </div>
          </header>

          {/* Main Content Area */}
          <main style={{ flex: 1 }}>
            <Dashboard />
          </main>

          {/* Footer */}
          <footer style={{ 
            marginTop: '4rem', 
            paddingTop: '1.5rem', 
            borderTop: '1px solid hsl(var(--border-light))', 
            textAlign: 'center',
            color: 'hsl(var(--text-muted))',
            fontSize: '0.85rem'
          }}>
            <p>© 2026 QREnvision. Powered by React & Python FastAPI.</p>
          </footer>
        </div>
      )}
    </>
  );
}
