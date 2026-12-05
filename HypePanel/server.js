const express = require('express');
const fs = require('fs');
const os = require('os');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'data.json');

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

function loadData() {
  if (!fs.existsSync(DATA_FILE)) {
    const initial = { panels: [], nodes: [], tunnels: [], logs: ['HypePanel initialized and ready.'] };
    fs.writeFileSync(DATA_FILE, JSON.stringify(initial, null, 2));
    return initial;
  }
  return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
}

function saveData(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

function addLog(data, msg) {
  const stamp = new Date().toISOString().replace('T', ' ').split('.')[0];
  data.logs.unshift(`[${stamp}] ${msg}`);
  if (data.logs.length > 50) data.logs.pop();
}

app.get('/api/status', (req, res) => {
  const data = loadData();
  const totalMem = os.totalmem();
  const freeMem = os.freemem();
  res.json({
    system: {
      hostname: os.hostname(),
      platform: `${os.type()} ${os.release()}`,
      cpus: os.cpus().length,
      ramUsedGB: ((totalMem - freeMem) / 1073741824).toFixed(2),
      ramTotalGB: (totalMem / 1073741824).toFixed(2),
      uptimeHours: (os.uptime() / 3600).toFixed(1)
    },
    data
  });
});

app.post('/api/panel', (req, res) => {
  const { name, domain, software, port } = req.body;
  if (!name || !domain) return res.status(400).json({ error: 'Panel name and domain are required.' });
  const data = loadData();
  const panel = {
    id: 'pnl_' + Date.now().toString(36),
    name,
    domain,
    software: software || 'Pterodactyl',
    port: port || 8080,
    status: 'Online',
    createdAt: new Date().toISOString()
  };
  data.panels.push(panel);
  addLog(data, `Deployed Panel "${name}" (${panel.software}) at ${domain}:${panel.port}`);
  saveData(data);
  res.json({ ok: true, panel });
});

app.post('/api/node', (req, res) => {
  const { name, fqdn, ramMB, diskMB, location } = req.body;
  if (!name || !fqdn) return res.status(400).json({ error: 'Node name and FQDN/IP are required.' });
  const data = loadData();
  const token = Math.random().toString(36).substring(2) + Math.random().toString(36).substring(2);
  const node = {
    id: 'nd_' + Date.now().toString(36),
    name,
    fqdn,
    ramMB: Number(ramMB) || 8192,
    diskMB: Number(diskMB) || 51200,
    location: location || 'Default',
    token,
    wingsConfig: `debug: false\nuuid: ${Date.now()}\ntoken_id: hype_${token.slice(0,8)}\ntoken: ${token}\napi:\n  host: 0.0.0.0\n  port: 8080\n  ssl:\n    enabled: false\nsystem:\n  data: /var/lib/pterodactyl/volumes\nremote: 'http://${fqdn}'`
  };
  data.nodes.push(node);
  addLog(data, `Added Node "${name}" (${fqdn}) with ${node.ramMB}MB RAM`);
  saveData(data);
  res.json({ ok: true, node });
});

app.post('/api/combo', (req, res) => {
  const { panelName, domain, software, nodeName, fqdn, ramMB, diskMB } = req.body;
  if (!panelName || !domain || !nodeName || !fqdn) {
    return res.status(400).json({ error: 'All Panel + Node fields are required.' });
  }
  const data = loadData();
  const panel = {
    id: 'pnl_' + Date.now().toString(36),
    name: panelName,
    domain,
    software: software || 'Pterodactyl',
    port: 8080,
    status: 'Online',
    createdAt: new Date().toISOString()
  };
  const token = Math.random().toString(36).substring(2) + Math.random().toString(36).substring(2);
  const node = {
    id: 'nd_' + (Date.now() + 1).toString(36),
    name: nodeName,
    fqdn,
    ramMB: Number(ramMB) || 16384,
    diskMB: Number(diskMB) || 102400,
    location: 'Cluster-Primary',
    token,
    wingsConfig: `debug: false\nuuid: ${Date.now()}\ntoken_id: hype_${token.slice(0,8)}\ntoken: ${token}\napi:\n  host: 0.0.0.0\n  port: 8080\n  ssl:\n    enabled: false\nsystem:\n  data: /var/lib/pterodactyl/volumes\nremote: 'http://${domain}'`
  };
  data.panels.push(panel);
  data.nodes.push(node);
  addLog(data, `Cluster Deploy: Panel "${panelName}" + Node "${nodeName}" linked.`);
  saveData(data);
  res.json({ ok: true, panel, node });
});

app.post('/api/tunnel', (req, res) => {
  const { subdomain, localPort, provider } = req.body;
  if (!subdomain || !localPort) return res.status(400).json({ error: 'Subdomain and local port required.' });
  const data = loadData();
  const tunnel = {
    id: 'tun_' + Date.now().toString(36),
    subdomain,
    localPort: Number(localPort),
    provider: provider || 'Cloudflare Tunnel',
    command: provider === 'Pinggy'
      ? `ssh -p 443 -R0:localhost:${localPort} a.pinggy.io`
      : `cloudflared tunnel --url http://localhost:${localPort}`
  };
  data.tunnels.push(tunnel);
  addLog(data, `Created ${tunnel.provider} for ${subdomain} -> localhost:${localPort}`);
  saveData(data);
  res.json({ ok: true, tunnel });
});

app.post('/api/wipe', (req, res) => {
  const { confirm } = req.body;
  if (confirm !== 'DELETE') return res.status(400).json({ error: 'Type DELETE to confirm wipe.' });
  const fresh = { panels: [], nodes: [], tunnels: [], logs: ['All HypePanel data wiped clean.'] };
  saveData(fresh);
  res.json({ ok: true });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`HypePanel running at http://0.0.0.0:${PORT}`);
});
