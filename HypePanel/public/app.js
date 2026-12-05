async function refresh() {
  const res = await fetch('/api/status');
  const { system, data } = await res.json();
  document.getElementById('sysStats').textContent =
    `${system.hostname} | ${system.cpus} vCPU | RAM: ${system.ramUsedGB}/${system.ramTotalGB} GB | Uptime: ${system.uptimeHours}h`;

  document.getElementById('panelCount').textContent = data.panels.length;
  document.getElementById('nodeCount').textContent = data.nodes.length;
  document.getElementById('tunnelCount').textContent = data.tunnels.length;

  document.getElementById('panelList').innerHTML = data.panels.length
    ? data.panels.map(p => `<div class="item"><strong>${p.name}</strong> (${p.software})<br/>Endpoint: ${p.domain}:${p.port}</div>`).join('')
    : '<p style="color:#777;font-size:0.85rem;">No panels deployed yet.</p>';

  document.getElementById('nodeList').innerHTML = data.nodes.length
    ? data.nodes.map(n => `<div class="item"><strong>${n.name}</strong> (${n.fqdn}) — ${n.ramMB}MB RAM<code>${n.wingsConfig}</code></div>`).join('')
    : '<p style="color:#777;font-size:0.85rem;">No nodes connected yet.</p>';

  document.getElementById('tunnelList').innerHTML = data.tunnels.length
    ? data.tunnels.map(t => `<div class="item"><strong>${t.subdomain}</strong> (${t.provider})<code>${t.command}</code></div>`).join('')
    : '<p style="color:#777;font-size:0.85rem;">No tunnels configured.</p>';

  document.getElementById('logList').innerHTML = data.logs.map(l => `<div>${l}</div>`).join('');
}

function openModal(id) { document.getElementById(id).classList.remove('hidden'); }
function closeModals() { document.querySelectorAll('.modal').forEach(m => m.classList.add('hidden')); }

async function postJSON(url, body) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  const json = await res.json();
  if (!res.ok) return alert(json.error || 'Action failed');
  closeModals();
  refresh();
}

function submitPanel() {
  postJSON('/api/panel', {
    name: document.getElementById('pName').value,
    domain: document.getElementById('pDomain').value,
    software: document.getElementById('pSoftware').value,
    port: document.getElementById('pPort').value
  });
}

function submitNode() {
  postJSON('/api/node', {
    name: document.getElementById('nName').value,
    fqdn: document.getElementById('nFqdn').value,
    ramMB: document.getElementById('nRam').value,
    diskMB: document.getElementById('nDisk').value,
    location: document.getElementById('nLoc').value
  });
}

function submitCombo() {
  postJSON('/api/combo', {
    panelName: document.getElementById('cPanelName').value,
    domain: document.getElementById('cDomain').value,
    software: document.getElementById('cSoftware').value,
    nodeName: document.getElementById('cNodeName').value,
    fqdn: document.getElementById('cFqdn').value,
    ramMB: document.getElementById('cRam').value,
    diskMB: document.getElementById('cDisk').value
  });
}

function submitTunnel() {
  postJSON('/api/tunnel', {
    subdomain: document.getElementById('tSub').value,
    localPort: document.getElementById('tPort').value,
    provider: document.getElementById('tProvider').value
  });
}

function submitWipe() {
  postJSON('/api/wipe', { confirm: document.getElementById('wipeConfirm').value });
}

function exitPage() {
  document.body.innerHTML = '<div style="display:flex;height:100vh;align-items:center;justify-content:center;background:#0a0a0d;color:#ff2a4b;font-family:sans-serif;"><h1>HypePanel Session Closed. You may close this tab.</h1></div>';
}

refresh();
setInterval(refresh, 10000);
