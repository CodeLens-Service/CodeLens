import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { LocalPathProvider } from './context/LocalPathContext';
import './App.css';

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <LocalPathProvider>
      <App />
    </LocalPathProvider>
  </React.StrictMode>
);
