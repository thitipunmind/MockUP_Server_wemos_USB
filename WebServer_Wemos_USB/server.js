// npm i express serialport
const express = require('express');
const path = require('path');
const { SerialPort } = require('serialport');

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

let port; // SerialPort instance

async function openAuto() {
  const ports = await SerialPort.list();
  console.log('Detected ports:');
  ports.forEach(p => console.log(`- ${p.path} | ${p.manufacturer || ''} | ${p.friendlyName || ''}`));

  // Prefer common USB-UART chips / ESP32
  const hit =
    ports.find(p => /CH340|wch|CP210|Silicon Labs|FTDI|USB-SERIAL|ESP32|Wemos/i
      .test(`${p.path} ${p.manufacturer||''} ${p.friendlyName||''}`))
    || ports.find(p => /^COM\d+$/i.test(p.path))
    || ports[0];

  if (!hit) throw new Error('No serial ports found');
  const chosen = hit.path;

  port = new SerialPort({ path: chosen, baudRate: 115200 });
  port.on('open',  () => console.log(`✅ Opened ${chosen}`));
  port.on('error', e => console.error('Serial error:', e.message));
  port.on('data',  d => console.log('ESP →', d.toString().trim()));
  return chosen;
}

// list ports (for manual pick if needed)
app.get('/ports', async (_req, res) => {
  const ports = await SerialPort.list();
  res.json(ports.map(p => ({ path: p.path, manufacturer: p.manufacturer, name: p.friendlyName })));
});

// open specific port: POST /open { "path": "COM4" } or auto if no path
app.post('/open', async (req, res) => {
  try { if (port?.isOpen) port.close(); } catch {}
  const chosen = req.body?.path;
  if (chosen) {
    port = new SerialPort({ path: chosen, baudRate: 115200 });
    port.on('open',  () => console.log(`✅ Opened ${chosen}`));
    port.on('error', e => console.error('Serial error:', e.message));
    port.on('data',  d => console.log('ESP →', d.toString().trim()));
    return res.json({ ok: true, path: chosen });
  } else {
    const opened = await openAuto();
    return res.json({ ok: true, path: opened });
  }
});

// send a line to ESP: POST /send { "command": "BLINK" }
app.post('/send', (req, res) => {
  if (!port || !port.isOpen) return res.status(503).send('Serial not open');
  const cmd = (req.body.command || '').trim();
  if (!cmd) return res.status(400).send('No command');
  port.write(cmd + '\n', err =>
    err ? res.status(500).send(err.message) : res.json({ ok: true })
  );
});

app.listen(3000, async () => {
  console.log('Server on http://localhost:3000');
  try { const p = await openAuto(); console.log('Auto-opened', p); }
  catch (e) {
    console.warn('Auto-open failed:', e.message);
    console.warn('Open Arduino Monitor is a common cause; close it and POST /open.');
  }
});
