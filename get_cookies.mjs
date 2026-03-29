import fetch from 'node-fetch';
import WebSocket from 'ws';
import fs from 'fs';

async function extractCookies() {
    try {
        const res = await fetch('http://localhost:9222/json');
        const pages = await res.json();
        const page = pages.find(p => p.url.includes('notebooklm.google.com')) || pages[0];
        if (!page) {
            console.log('No debugger page found');
            return;
        }

        const wsUrl = page.webSocketDebuggerUrl;
        const ws = new WebSocket(wsUrl, { headers: { Host: 'localhost:9222', Origin: 'http://localhost:9222' } });

        ws.on('open', () => {
             ws.send(JSON.stringify({
                 id: 1,
                 method: 'Network.getCookies'
             }));
        });

        ws.on('message', (data) => {
             const res = JSON.parse(data);
             if (res.id === 1) {
                  const cookies = res.result.cookies;
                  const targetCookies = cookies.filter(c => c.domain.includes('google.com')); // Or we can format all
                  const formatted = targetCookies.map(c => `${c.name}=${c.value}`).join('; ');
                  console.log('EXTRACTED_COOKIES_LEN:', formatted.length);
                  fs.writeFileSync('ext_cookies.txt', formatted);
                  ws.close();
             }
        });
    } catch (err) {
        console.error('Error:', err.message);
    }
}
extractCookies();
