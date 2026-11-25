import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import './styles/main.css';
import App from './App.jsx';
import CurrentUserProvider from './components/CurrentUserProvider.jsx';

const rootElement = document.getElementById('app');

createRoot(rootElement).render(
    <StrictMode>
        <BrowserRouter>
            <CurrentUserProvider>
                <App />
            </CurrentUserProvider>
        </BrowserRouter>
    </StrictMode>,
);
