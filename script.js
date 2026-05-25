const navButtons = document.querySelectorAll(".nav-btn");
const pages = document.querySelectorAll(".page");
const quickActions = document.querySelectorAll(".quick-action");

const currentFlow = document.getElementById("currentFlow");
const dailyVolume = document.getElementById("dailyVolume");
const dailyLimit = document.getElementById("dailyLimit");
const systemStateTag = document.getElementById("systemStateTag");
const telemetryPayload = document.getElementById("telemetryPayload");
const alertList = document.getElementById("alertList");
const historyTableBody = document.getElementById("historyTableBody");
const reportPreview = document.getElementById("reportPreview");
const limitInput = document.getElementById("limitInput");
const saveLimitBtn = document.getElementById("saveLimitBtn");
const clearAlertsBtn = document.getElementById("clearAlerts");
const simulateBtn = document.getElementById("simulateBtn");
const themeToggle = document.getElementById("themeToggle");
const generateReportBtn = document.getElementById("generateReportBtn");
const alertsToday = document.getElementById("alertsToday");
const lastIncident = document.getElementById("lastIncident");
const toast = document.getElementById("toast");
const chartCanvas = document.getElementById("consumptionChart");

const appState = {
  estado: "CONSUMO_NORMAL",
  statusClass: "info",
  vazao: 12.4,
  consumoDiario: 248,
  limiteDiario: 400,
  dispositivo: "ESP32-AGUA-01",
  sensor: "Sensor de vazão",
  scoreAnomalia: 14,
  ultimoIncidente: "Consumo elevado",
  totalAlertasHoje: 7,
  grafico24h: [6, 5, 5, 4, 4, 5, 6, 8, 11, 13, 15, 16, 14, 11, 10, 12, 14, 17, 16, 14, 11, 9, 8, 7],
  historico: [
    { periodo: "Hoje", consumo: "248 L", pico: "18.4 L/min", status: "Normal" },
    { periodo: "Ontem", consumo: "392 L", pico: "22.3 L/min", status: "Consumo elevado" },
    { periodo: "Há 2 dias", consumo: "355 L", pico: "17.9 L/min", status: "Normal" },
    { periodo: "Há 3 dias", consumo: "281 L", pico: "8.2 L/min", status: "Suspeita de vazamento" }
  ],
  alertas: [
    {
      tipo: "normal",
      titulo: "Sistema inicializado",
      mensagem: "O monitoramento contínuo foi iniciado com sucesso.",
      horario: "Agora"
    },
    {
      tipo: "warning",
      titulo: "Consumo elevado detectado",
      mensagem: "O sistema identificou uso acima do limite esperado para o período.",
      horario: "Há 12 min"
    },
    {
      tipo: "normal",
      titulo: "Servidor sincronizado",
      mensagem: "Os dados foram enviados e armazenados corretamente.",
      horario: "Há 25 min"
    }
  ]
};

const presets = {
  normal: {
    estado: "CONSUMO_NORMAL",
    statusClass: "info",
    vazao: 12.4,
    consumoDiario: 248,
    scoreAnomalia: 14,
    incidente: "Operação estável",
    alerta: {
      tipo: "normal",
      titulo: "Consumo dentro do padrão",
      mensagem: "O comportamento atual está compatível com o uso esperado."
    }
  },
  excess: {
    estado: "ALERTA_EXCESSO",
    statusClass: "warning",
    vazao: 24.8,
    consumoDiario: 436,
    scoreAnomalia: 61,
    incidente: "Consumo elevado",
    alerta: {
      tipo: "warning",
      titulo: "Consumo elevado",
      mensagem: "O limite configurado pelo usuário foi ultrapassado."
    }
  },
  leak: {
    estado: "ALERTA_VAZAMENTO",
    statusClass: "danger",
    vazao: 3.3,
    consumoDiario: 289,
    scoreAnomalia: 87,
    incidente: "Suspeita de vazamento",
    alerta: {
      tipo: "danger",
      titulo: "Suspeita de vazamento",
      mensagem: "Fluxo residual contínuo detectado fora do padrão esperado."
    }
  }
};

function showToast(message) {
  toast.textContent = message;
  toast.classList.remove("hidden");
  requestAnimationFrame(() => toast.classList.add("show"));

  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => {
    toast.classList.remove("show");
    setTimeout(() => toast.classList.add("hidden"), 300);
  }, 2200);
}

function setActivePage(pageId) {
  pages.forEach((page) => {
    page.classList.toggle("active", page.id === pageId);
  });

  navButtons.forEach((button) => {
    button.classList.toggle("active", button.dataset.section === pageId);
  });
}

function renderPayload() {
  const payload = {
    device_id: appState.dispositivo,
    sensor: appState.sensor,
    vazao_l_min: Number(appState.vazao.toFixed(1)),
    consumo_diario_l: appState.consumoDiario,
    limite_usuario_l: appState.limiteDiario,
    score_anomalia: appState.scoreAnomalia,
    estado: appState.estado,
    timestamp: new Date().toISOString()
  };

  telemetryPayload.textContent = JSON.stringify(payload, null, 2);
}

function renderDashboard() {
  currentFlow.textContent = appState.vazao.toFixed(1);
  dailyVolume.textContent = `${appState.consumoDiario} L`;
  dailyLimit.textContent = `${appState.limiteDiario} L`;

  systemStateTag.textContent = appState.estado;
  systemStateTag.className = `pill ${appState.statusClass}`;

  alertsToday.textContent = String(appState.totalAlertasHoje).padStart(2, "0");
  lastIncident.textContent = appState.ultimoIncidente;

  renderPayload();
  drawChart();
}

function renderAlerts() {
  alertList.innerHTML = "";

  appState.alertas.forEach((alerta) => {
    const item = document.createElement("article");
    item.className = "alert-item";

    const icon = alerta.tipo === "danger" ? "!" : alerta.tipo === "warning" ? "▲" : "✓";

    item.innerHTML = `
      <div class="alert-icon ${alerta.tipo}">${icon}</div>
      <div class="alert-copy">
        <h4>${alerta.titulo}</h4>
        <p>${alerta.mensagem}</p>
        <small>${alerta.horario}</small>
      </div>
    `;

    alertList.appendChild(item);
  });
}

function renderHistory() {
  historyTableBody.innerHTML = "";

  appState.historico.forEach((item) => {
    const row = document.createElement("tr");
    row.innerHTML = `
      <td>${item.periodo}</td>
      <td>${item.consumo}</td>
      <td>${item.pico}</td>
      <td>${item.status}</td>
    `;
    historyTableBody.appendChild(row);
  });
}

function renderReportPreview() {
  reportPreview.innerHTML = `
    <strong>Relatório analítico do sistema</strong>
    <p>
      O sistema registrou consumo diário de <strong>${appState.consumoDiario} litros</strong>,
      com estado atual <strong>${appState.estado}</strong>. O limite configurado é
      <strong>${appState.limiteDiario} litros</strong> e o último incidente relevante foi
      <strong>${appState.ultimoIncidente}</strong>.
    </p>
    <p>
      A plataforma mantém acompanhamento contínuo do consumo, auxilia na
      identificação de anomalias e contribui para uma gestão mais eficiente do uso da água.
    </p>
  `;
}

function applyPreset(type) {
  const preset = presets[type];

  appState.estado = preset.estado;
  appState.statusClass = preset.statusClass;
  appState.vazao = preset.vazao;
  appState.consumoDiario = preset.consumoDiario;
  appState.scoreAnomalia = preset.scoreAnomalia;
  appState.ultimoIncidente = preset.incidente;

  appState.alertas.unshift({
    tipo: preset.alerta.tipo,
    titulo: preset.alerta.titulo,
    mensagem: preset.alerta.mensagem,
    horario: "Agora"
  });

  appState.alertas = appState.alertas.slice(0, 6);
  appState.totalAlertasHoje += 1;

  renderDashboard();
  renderAlerts();
  renderReportPreview();
  showToast(`Simulação aplicada: ${preset.estado}`);
}

function drawChart() {
  const ctx = chartCanvas.getContext("2d");
  const ratio = window.devicePixelRatio || 1;
  const width = chartCanvas.clientWidth || chartCanvas.parentElement.clientWidth;
  const height = 240;

  chartCanvas.width = width * ratio;
  chartCanvas.height = height * ratio;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.clearRect(0, 0, width, height);

  const padding = 28;
  const chartHeight = height - padding * 2;
  const chartWidth = width - padding * 2;
  const values = [...appState.grafico24h];
  values[values.length - 1] = Math.round(appState.vazao);

  const maxValue = Math.max(...values) + 6;
  const stepX = chartWidth / (values.length - 1);

  const isLight = document.body.classList.contains("light");
  const gridColor = isLight ? "rgba(15,23,42,0.08)" : "rgba(255,255,255,0.08)";
  const fillText = isLight ? "#5b6b83" : "#9db0cf";

  ctx.strokeStyle = gridColor;
  ctx.lineWidth = 1;

  for (let i = 0; i < 4; i++) {
    const y = padding + (chartHeight / 3) * i;
    ctx.beginPath();
    ctx.moveTo(padding, y);
    ctx.lineTo(width - padding, y);
    ctx.stroke();
  }

  ctx.beginPath();
  values.forEach((value, index) => {
    const x = padding + stepX * index;
    const y = height - padding - (value / maxValue) * chartHeight;
    if (index === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });

  const gradient = ctx.createLinearGradient(0, 0, width, height);
  gradient.addColorStop(0, "#43d3ff");
  gradient.addColorStop(1, "#4d7dff");

  ctx.strokeStyle = gradient;
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.lineTo(width - padding, height - padding);
  ctx.lineTo(padding, height - padding);
  ctx.closePath();

  const fill = ctx.createLinearGradient(0, 0, 0, height);
  fill.addColorStop(0, "rgba(67,211,255,0.25)");
  fill.addColorStop(1, "rgba(67,211,255,0.02)");
  ctx.fillStyle = fill;
  ctx.fill();

  ctx.fillStyle = fillText;
  ctx.font = "12px Inter";
  ctx.fillText("00h", padding, height - 8);
  ctx.fillText("06h", padding + chartWidth * 0.25, height - 8);
  ctx.fillText("12h", padding + chartWidth * 0.5, height - 8);
  ctx.fillText("18h", padding + chartWidth * 0.75, height - 8);
  ctx.fillText("24h", width - padding - 20, height - 8);
}

navButtons.forEach((button) => {
  button.addEventListener("click", () => {
    setActivePage(button.dataset.section);
  });
});

quickActions.forEach((button) => {
  button.addEventListener("click", () => {
    applyPreset(button.dataset.state);
  });
});

simulateBtn.addEventListener("click", () => {
  const scenarios = ["normal", "normal", "excess", "leak"];
  const random = scenarios[Math.floor(Math.random() * scenarios.length)];
  applyPreset(random);
});

saveLimitBtn.addEventListener("click", () => {
  const value = Math.max(100, Number(limitInput.value || 400));
  appState.limiteDiario = value;
  renderDashboard();

  appState.alertas.unshift({
    tipo: "normal",
    titulo: "Limite atualizado",
    mensagem: `O usuário definiu um novo limite diário de ${value} litros.`,
    horario: "Agora"
  });

  appState.alertas = appState.alertas.slice(0, 6);
  renderAlerts();
  renderReportPreview();
  showToast(`Limite salvo: ${value} L`);
});

clearAlertsBtn.addEventListener("click", () => {
  appState.alertas = [
    {
      tipo: "normal",
      titulo: "Fila de alertas reiniciada",
      mensagem: "Os alertas simulados foram limpos pelo usuário.",
      horario: "Agora"
    }
  ];

  renderAlerts();
  showToast("Alertas limpos");
});

generateReportBtn.addEventListener("click", () => {
  renderReportPreview();
  showToast("Relatório gerado");
});

themeToggle.addEventListener("click", () => {
  document.body.classList.toggle("light");
  drawChart();
  showToast(document.body.classList.contains("light") ? "Tema claro ativado" : "Tema escuro ativado");
});

window.addEventListener("resize", drawChart);

renderDashboard();
renderAlerts();
renderHistory();
renderReportPreview();
showToast("Sistema carregado com sucesso");
