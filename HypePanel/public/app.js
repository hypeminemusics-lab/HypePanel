async function login() {
  const user = document.getElementById('loginUser').value;
  const pass = document.getElementById('loginPass').value;
  const res = await fetch('/api/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ user, pass })
  });
  const data = await res.json();
  if (data.ok) {
    document.getElementById('loggedUser').textContent = data.user;
    document.getElementById('loginView').style.display = 'none';
    document.getElementById('appView').style.display = 'flex';
    refreshState();
  } else {
    alert('Invalid admin credentials!');
  }
}

function logout() {
  location.reload();
}

function switchTab(tabId, btn) {
  document.querySelectorAll('.tab-section').forEach(s => s.style.display = 'none');
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
  document.getElementById(tabId).style.display = 'block';
  btn.classList.add('active');
}

async function refreshState() {
  const res = await fetch('/api/state');
  const d = await res.json();

  document.getElementById('statsGrid').innerHTML = `
    <div class="stat-box"><span>Host CPU</span><h2>${d.sys.cores} Cores</h2></div>
    <div class="stat-box"><span>Host RAM</span><h2>${d.sys.usedMem} / ${d.sys.totalMem} MB</h2></div>
    <div class="stat-box"><span>Active Nodes</span><h2>${d.nodes.length}</h2></div>
    <div class="stat-box"><span>Game Servers</span><h2>${d.servers.length}</h2></div>
  `;

  const nodeSelect = document.getElementById('srvNode');
  nodeSelect.innerHTML = d.nodes.length
    ? d.nodes.map(n => `<option value="${n.name}">${n.name} (${n.ip})</option>`).join('')
    : '<option value="Local-Node">Local-Node (Default)</option>';

  document.getElementById('serversList').innerHTML = d.servers.length ? d.servers.map(s => `
    <div class="card">
      <div class="server-header">
        <div>
          <strong>${s.name}</strong> &bull; <span style="color:#e11d48">${s.egg}</span>
          <div class="meta-strip">Node: ${s.nodeId} | Port: ${s.port} | RAM: ${s.ram} MB | Startup: <code>${s.startup}</code></div>
        </div>
        <span class="badge ${s.status === 'Running' ? 'badge-run' : 'badge-off'}">${s.status}</span>
      </div>
      <div class="console-box">${s.logs.join('<br>')}</div>
      <div class="cmd-row">
        <input id="cmd-${s.id}" placeholder="Send console command (e.g. say Hello, op player)...">
        <button class="btn-sm" onclick="sendCmd(${s.id})">Send</button>
      </div>
      <div class="power-row">
        <button class="btn-start" onclick="powerServer(${s.id}, 'Running')">Start</button>
        <button class="btn-restart" onclick="powerServer(${s.id}, 'Restarting')">Restart</button>
        <button class="btn-stop" onclick="powerServer(${s.id}, 'Offline')">Stop</button>
        <button class="btn-sm" onclick="deleteServer(${s.id})">Delete Server</button>
      </div>
    </div>
  `).join('') : '<div class="card">No game servers deployed yet. Create one above!</div>';

  document.getElementById('nodesList').innerHTML = d.nodes.length ? d.nodes.map(n => `
    <div class="card server-header">
      <div>
        <strong>${n.name}</strong> (${n.ip})
        <div class="meta-strip">RAM: ${n.ram} MB | Disk: ${n.disk} MB | Status: ${n.status}</div>
      </div>
      <button class="btn-sm" onclick="deleteNode(${n.id})">Remove</button>
    </div>
  `).join('') : '<div class="card">No external nodes added yet.</div>';

  document.getElementById('adminsList').innerHTML = d.admins.length ? d.admins.map(a => `
    <div class="card"><strong>${a.user}</strong> &bull; ${a.email}</div>
  `).join('') : '<div class="card">Running in open Setup Mode. Add an admin above to lock login!</div>';
}

async function createServer() {
  await fetch('/api/servers', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: document.getElementById('srvName').value,
      egg: document.getElementById('srvEgg').value,
      ram: document.getElementById('srvRam').value,
      port: document.getElementById('srvPort').value,
      nodeId: document.getElementById('srvNode').value
    })
  });
  refreshState();
}

async function powerServer(id, action) {
  await fetch(`/api/servers/${id}/power`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action })
  });
  refreshState();
}

async function sendCmd(id) {
  const input = document.getElementById(`cmd-${id}`);
  if (!input.value) return;
  await fetch(`/api/servers/${id}/command`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ cmd: input.value })
  });
  input.value = '';
  refreshState();
}

async function deleteServer(id) {
  await fetch(`/api/servers/${id}`, { method: 'DELETE' });
  refreshState();
}

async function createNode() {
  await fetch('/api/nodes', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: document.getElementById('nodeName').value,
      ip: document.getElementById('nodeIp').value,
      ram: document.getElementById('nodeRam').value,
      disk: document.getElementById('nodeDisk').value
    })
  });
  refreshState();
}

async function deleteNode(id) {
  await fetch(`/api/nodes/${id}`, { method: 'DELETE' });
  refreshState();
}

async function createAdmin() {
  await fetch('/api/admins', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      user: document.getElementById('admUser').value,
      email: document.getElementById('admEmail').value,
      pass: document.getElementById('admPass').value
    })
  });
  refreshState();
}

async function wipeAll() {
  const confirmVal = document.getElementById('wipeConfirm').value;
  const res = await fetch('/api/wipe', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ confirm: confirmVal })
  });
  if (res.ok) {
    alert('Everything wiped!');
    refreshState();
  } else {
    alert('Type DELETE in all caps to confirm.');
  }
}
