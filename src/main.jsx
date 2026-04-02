import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import AppDemo from './AppDemo.jsx'
import './index.css'

const isDemoUrl = new URLSearchParams(window.location.search).get('demo') === 'true';
const isDemoFile = window.location.pathname.toLowerCase().includes('demo');
const isDemo = isDemoUrl || isDemoFile;

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    {isDemo ? <AppDemo /> : <App />}
  </React.StrictMode>,
)
