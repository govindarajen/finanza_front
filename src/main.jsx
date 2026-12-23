import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import 'bootstrap/dist/css/bootstrap.min.css';
import './theme.css';
import './theme-light.css';
import { initPwa, registerServiceWorker } from './helpers/pwa';

initPwa();
registerServiceWorker();

createRoot(document.getElementById('root')).render(
    <StrictMode>
        <App />
    </StrictMode>
)
