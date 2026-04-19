const BASE = "http://localhost:5000";
let requestCounts = { "AWS": 0, "Azure": 0, "Google Cloud": 0 };
let timeLabels = [];
let awsData = [];
let azureData = [];
let googleData = [];
let tickCount = 0;

// ─── LINE CHART SETUP ───────────────────────────────────────────
const lineCtx = document.getElementById('lineChart').getContext('2d');
const lineChart = new Chart(lineCtx, {
    type: 'line',
    data: {
        labels: timeLabels,
        datasets: [
            {
                label: 'AWS',
                data: awsData,
                borderColor: '#FF9900',
                backgroundColor: 'rgba(255,153,0,0.1)',
                tension: 0.4,
                fill: true,
                pointRadius: 3
            },
            {
                label: 'Azure',
                data: azureData,
                borderColor: '#0078D4',
                backgroundColor: 'rgba(0,120,212,0.1)',
                tension: 0.4,
                fill: true,
                pointRadius: 3
            },
            {
                label: 'Google Cloud',
                data: googleData,
                borderColor: '#34A853',
                backgroundColor: 'rgba(52,168,83,0.1)',
                tension: 0.4,
                fill: true,
                pointRadius: 3
            }
        ]
    },
    options: {
        responsive: true,
        animation: { duration: 300 },
        scales: {
            y: {
                min: 0,
                max: 100,
                ticks: { color: '#aaa', callback: val => val + '%' },
                grid: { color: '#333' }
            },
            x: {
                ticks: { color: '#aaa' },
                grid: { color: '#333' }
            }
        },
        plugins: {
            legend: { labels: { color: '#fff' } }
        }
    }
});

// ─── PIE CHART SETUP ────────────────────────────────────────────
const pieCtx = document.getElementById('pieChart').getContext('2d');
const pieChart = new Chart(pieCtx, {
    type: 'doughnut',
    data: {
        labels: ['AWS', 'Azure', 'Google Cloud'],
        datasets: [{
            data: [0, 0, 0],
            backgroundColor: ['#FF9900', '#0078D4', '#34A853'],
            borderColor: '#1a1a2e',
            borderWidth: 3
        }]
    },
    options: {
        responsive: true,
        plugins: {
            legend: { labels: { color: '#fff' } }
        }
    }
});

// ─── AUTO REFRESH HEALTH EVERY 2 SECONDS ────────────────────────
setInterval(refreshHealth, 2000);
refreshHealth();

// ─── SEND SINGLE REQUEST ────────────────────────────────────────
async function sendRequest() {
    try {
        const res = await fetch(`${BASE}/send`);
        const data = await res.json();
        if (data.routed_to) {
            requestCounts[data.routed_to]++;
            document.getElementById(`req-${data.routed_to}`).textContent = requestCounts[data.routed_to];
            updatePieChart();
            addLog(`✅ Request routed to ${data.routed_to} — Load: ${data.load}%`, "success", data.color);
        } else {
            addLog(`❌ ${data.error}`, "error", "#f44336");
        }
        refreshHealth();
    } catch (err) {
        addLog("❌ Load balancer not reachable!", "error", "#f44336");
    }
}

// ─── SEND 10 REQUESTS ───────────────────────────────────────────
async function sendMultiple() {
    for (let i = 0; i < 10; i++) {
        await sendRequest();
        await sleep(300);
    }
}

// ─── CRASH SERVER ───────────────────────────────────────────────
async function crashServer(name) {
    await fetch(`${BASE}/crash/${name}`);
    addLog(`💥 ${name} has been CRASHED!`, "warning", "#ff9800");
    refreshHealth();
}

// ─── RECOVER SERVER ─────────────────────────────────────────────
async function recoverServer(name) {
    await fetch(`${BASE}/recover/${name}`);
    addLog(`🔄 ${name} has RECOVERED!`, "success", "#4caf50");
    refreshHealth();
}

// ─── RECOVER ALL ────────────────────────────────────────────────
async function recoverAll() {
    await fetch(`${BASE}/recover_all`);
    requestCounts = { "AWS": 0, "Azure": 0, "Google Cloud": 0 };
    document.getElementById("req-AWS").textContent = 0;
    document.getElementById("req-Azure").textContent = 0;
    document.getElementById("req-Google Cloud").textContent = 0;
    pieChart.data.datasets[0].data = [0, 0, 0];
    pieChart.update();
    addLog("✅ All servers recovered and reset!", "success", "#4caf50");
    refreshHealth();
}

// ─── REFRESH HEALTH & UPDATE LINE CHART ─────────────────────────
async function refreshHealth() {
    try {
        const res = await fetch(`${BASE}/health`);
        const servers = await res.json();

        let awsLoad = 0, azureLoad = 0, googleLoad = 0;

        servers.forEach(server => {
            const name = server.name;
            const isOnline = server.status === "online";
            document.getElementById(`bar-${name}`).style.width = `${server.load}%`;
            document.getElementById(`percent-${name}`).textContent = `${server.load}%`;
            const statusEl = document.getElementById(`status-${name}`);
            const cardEl = document.getElementById(`card-${name}`);
            if (isOnline) {
                statusEl.textContent = "🟢 Online";
                statusEl.className = "status-badge online";
                cardEl.classList.remove("crashed");
            } else {
                statusEl.textContent = "🔴 Offline";
                statusEl.className = "status-badge offline";
                cardEl.classList.add("crashed");
            }
            if (name === "AWS") awsLoad = server.load;
            if (name === "Azure") azureLoad = server.load;
            if (name === "Google Cloud") googleLoad = server.load;
        });

        // Update line chart
        tickCount++;
        const label = `T${tickCount}`;
        timeLabels.push(label);
        awsData.push(awsLoad);
        azureData.push(azureLoad);
        googleData.push(googleLoad);

        // Keep only last 20 points
        if (timeLabels.length > 20) {
            timeLabels.shift();
            awsData.shift();
            azureData.shift();
            googleData.shift();
        }

        lineChart.update();

    } catch (err) {
        console.log("Health check failed");
    }
}

// ─── UPDATE PIE CHART ───────────────────────────────────────────
function updatePieChart() {
    pieChart.data.datasets[0].data = [
        requestCounts["AWS"],
        requestCounts["Azure"],
        requestCounts["Google Cloud"]
    ];
    pieChart.update();
}

// ─── ADD LOG ENTRY ──────────────────────────────────────────────
function addLog(message, type, color) {
    const log = document.getElementById("log");
    const entry = document.createElement("div");
    entry.className = `log-entry ${type}`;
    entry.style.borderColor = color;
    const time = new Date().toLocaleTimeString();
    entry.textContent = `[${time}] ${message}`;
    log.prepend(entry);
}

function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}
