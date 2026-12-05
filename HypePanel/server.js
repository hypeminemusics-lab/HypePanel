const express = require('express');
const fs = require('fs');
const path = require('path');
const os = require('os');

const app = express();
const PORT = process.env.PORT || 3000;
const DB = path.join(__dirname, 'panel_data.json');

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

if (!fs.existsSync(DB)) {
  fs.writeFileSync(DB, JSON.stringify({ admins: [], nodes: [], servers: [] }, null, 2));
}

const getDB = () => JSON.parse(fs.readFileSync(DB, 'utf8'));
const saveDB = (data) => fs.writeFileSync(DB, JSON.stringify(data, null, 2));

app.post('/api/login', (req, res) => {
  const { user, pass } = req.body;
  const db = getDB();
  if (db.admins.length === 0) {
    return res.json({ ok: true, user: 'Admin (Setup Mode)' });
  }
  const found = db.admins.find(a => a.user === user && a.pass === pass);
  res.json({ ok: !!found, user: found ? found.user : null });
});

app.post('/api/admins', (req, res) => {
  const { user, email, pass } = req.body;
  if (!user || !pass) return res.status(400).json({ ok: false, error: 'Missing fields' });
  const db = getDB();
  db.admins.push({ user, email: email || 'admin@hypepanel.local', pass });
  saveDB(db);
  res.json({ ok: true });
});

app.get('/api/state', (req, res) => {
  const db = getDB();
  const freeMem = Math.round(os.freemem() / 1024 / 1024);
  const totalMem = Math.round(os.totalmem() / 1024 / 1024);
  res.json({
    admins: db.admins.map(a => ({ user: a.user, email: a.email })),
    nodes: db.nodes,
    servers: db.servers,
    sys: {
      cores: os.cpus().length,
      usedMem: totalMem - freeMem,
      totalMem,
      uptime: Math.floor(os.uptime() / 60)
    }
  });
});

app.post('/api/nodes', (req, res) => {
  const { name, ip, ram, disk } = req.body;
  const db = getDB();
  db.nodes.push({
    id: Date.now(),
    name: name || 'Node-01',
    ip: ip || '127.0.0.1',
    ram: Number(ram) || 8192,
    disk: Number(disk) || 51200,
    status: 'Online'
  });
  saveDB(db);
  res.json({ ok: true });
});

app.delete('/api/nodes/:id', (req, res) => {
  const db = getDB();
  db.nodes = db.nodes.filter(n => String(n.id) !== String(req.params.id));
  saveDB(db);
  res.json({ ok: true });
});

app.post('/api/servers', (req, res) => {
  const { name, egg, ram, port, nodeId } = req.body;
  const db = getDB();
  const server = {
    id: Date.now(),
    name: name || 'Hype Server',
    egg: egg || 'Minecraft Paper 1.21',
    ram: Number(ram) || 2048,
    port: Number(port) || 25565,
    nodeId: nodeId || 'Local-Node',
    status: 'Running',
    startup: egg && egg.includes('Node') ? 'node index.js' : egg && egg.includes('Python') ? 'python3 main.py' : `java -Xms128M -Xmx${ram || 2048}M -jar server.jar nogui`,
    files: ['server.properties', 'eula.txt', 'server.jar', 'plugins/'],
    logs: [
      '[HypePanel] Container initialized by ItxHype Daemon...',
      `[System] Allocating ${ram || 2048}MB RAM on port ${port || 25565}...`,
      '[Server] Server marked as Running!'
    ]
  };
  db.servers.push(server);
  saveDB(db);
  res.json({ ok: true, server });
});

app.post('/api/servers/:id/power', (req, res) => {
  const db = getDB();
  const srv = db.servers.find(s => String(s.id) === String(req.params.id));
  if (srv) {
    srv.status = req.body.action;
    srv.logs.push(`[Power] State changed to ${req.body.action}`);
    saveDB(db);
  }
  res.json({ ok: true });
});

app.post('/api/servers/:id/command', (req, res) => {
  const db = getDB();
  const srv = db.servers.find(s => String(s.id) === String(req.params.id));
  if (srv && req.body.cmd) {
    srv.logs.push(`> ${req.body.cmd}`);
    srv.logs.push(`[Server] Executed command: ${req.body.cmd}`);
    saveDB(db);
  }
  res.json({ ok: true });
});

app.delete('/api/servers/:id', (req, res) => {
  const db = getDB();
  db.servers = db.servers.filter(s => String(s.id) !== String(req.params.id));
  saveDB(db);
  res.json({ ok: true });
});

app.post('/api/wipe', (req, res) => {
  if (req.body.confirm === 'DELETE') {
    saveDB({ admins: [], nodes: [], servers: [] });
    return res.json({ ok: true });
  }
  res.status(400).json({ ok: false });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`HypePanel by ItxHype running on http://0.0.0.0:${PORT}`);
});
