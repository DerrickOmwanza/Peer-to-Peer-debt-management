import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.jsx';
import BgLab from './screens/dev/BgLab.jsx';

// Dev tool route — the background tuning lab
if (window.location.pathname === '/bg-lab') {
  createRoot(document.getElementById('root')).render(<BgLab />);
} else {
  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <App />
    </StrictMode>
  );
}
