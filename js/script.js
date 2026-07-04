const $ = id => document.getElementById(id);
const synth = window.speechSynthesis;
let history = [];
let tasks = [];
let notes = [];
let timerSec = 0, timerInt = null, timerRunning = false;
let recognition = null, isRec = false;
let calcExpr = '';
let userName = '';
let userCity = '';
let muted = false;
let apiKey = '';

// API KEY (guardada solo en este navegador)
function loadApiKey() {
  apiKey = localStorage.getItem('jarvis_api_key') || '';
}
function saveApiKey() {
  const v = $('apiKeyInput').value.trim();
  if (!v) { return; }
  apiKey = v;
  localStorage.setItem('jarvis_api_key', apiKey);
  closeModal('apiKeyModal');
  addLog('CLAVE DE API GUARDADA');
  addMsg('Clave recibida, senor. Sistemas de comunicacion con Stark Tower restaurados.', 'jarvis');
}
function requireApiKey() {
  if (apiKey) return true;
  openModal('apiKeyModal');
  return false;
}
function authHeaders() {
  return {
    'Content-Type': 'application/json',
    'x-api-key': apiKey,
    'anthropic-version': '2023-06-01',
    'anthropic-dangerous-direct-browser-access': 'true'
  };
}

// PERSISTENT MEMORY (localStorage del navegador)
function saveState() {
  try {
    localStorage.setItem('jarvis_state', JSON.stringify({ tasks, notes, history: history.slice(-24), userName, userCity }));
  } catch (e) { console.error('No se pudo guardar el estado:', e); }
}
function loadState() {
  try {
    const raw = localStorage.getItem('jarvis_state');
    if (raw) {
      const s = JSON.parse(raw);
      tasks = s.tasks || []; notes = s.notes || []; history = s.history || [];
      userName = s.userName || ''; userCity = s.userCity || '';
    }
  } catch (e) {
    tasks = []; notes = []; history = []; userName = ''; userCity = '';
  }
}

// CLOCK
function tick() {
  const n = new Date(), p = v => String(v).padStart(2, '0');
  $('clock').textContent = `${p(n.getHours())}:${p(n.getMinutes())}:${p(n.getSeconds())}`;
  const days = ['DOMINGO', 'LUNES', 'MARTES', 'MIERCOLES', 'JUEVES', 'VIERNES', 'SABADO'];
  const mon = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];
  $('dateD').textContent = `${days[n.getDay()]} ${n.getDate()} ${mon[n.getMonth()]} ${n.getFullYear()}`;
}
setInterval(tick, 1000); tick();

// METRICS
function rnd(a, b) { return Math.floor(Math.random() * (b - a + 1)) + a }
function updateMetrics() {
  const cpu = rnd(15, 88), ram = rnd(40, 78), net = rnd(10, 96), rea = rnd(94, 99);
  $('vcpu').textContent = cpu + '%'; $('bcpu').style.width = cpu + '%';
  $('vram').textContent = ram + '%'; $('bram').style.width = ram + '%';
  $('vnet').textContent = net + 'Mb'; $('bnet').style.width = net + '%';
  $('vreac').textContent = rea + '%'; $('breac').style.width = rea + '%';
}
setInterval(updateMetrics, 2200); updateMetrics();

// MINI CHART
const mc = $('miniChart');
for (let i = 0; i < 14; i++) { const b = document.createElement('div'); b.className = 'mb'; b.style.height = rnd(8, 34) + 'px'; mc.appendChild(b); }
setInterval(() => mc.querySelectorAll('.mb').forEach(b => { b.style.height = rnd(5, 34) + 'px' }), 1400);

// HEX
const hg = $('hexGrid');
for (let r = 0; r < 4; r++) {
  const row = document.createElement('div'); row.className = 'hex-row';
  for (let c = 0; c < 9; c++) { const h = document.createElement('div'); h.className = 'hex' + (Math.random() > .55 ? ' on' : Math.random() > .82 ? ' gold' : ''); row.appendChild(h); }
  hg.appendChild(row);
}
setInterval(() => hg.querySelectorAll('.hex').forEach(h => {
  if (Math.random() > .74) h.className = 'hex' + (Math.random() > .6 ? ' on' : Math.random() > .85 ? ' gold' : '');
}), 750);

// LOG
const logLines = ['PROTOCOLO ACTIVO', 'SENSORES EN LINEA', 'FIREWALL OK', 'IA ESTABLE', 'ENCRIPTACION OK',
  'RADAR ACTIVO', 'SATELITE SYNC', 'MODULO NEURAL OK', 'ANALISIS COMPLETO', 'ESCUDO ACTIVO',
  'RECONOCIMIENTO FACIAL', 'MAPA TERMICO OK', 'ACCESO AUTORIZADO', 'CONEXION SEGURA'];
function addLog(msg) {
  const n = new Date(), p = v => String(v).padStart(2, '0');
  const t = `${p(n.getHours())}:${p(n.getMinutes())}:${p(n.getSeconds())}`;
  const d = document.createElement('div'); d.className = 'log-entry'; d.textContent = `[${t}] ${msg}`;
  $('logEl').prepend(d);
  while ($('logEl').children.length > 8) $('logEl').removeChild($('logEl').lastChild);
}
setInterval(() => addLog(logLines[Math.floor(Math.random() * logLines.length)]), 3500);
addLog('JARVIS INICIADO');

// CALENDAR
function renderCalendar() {
  const mon = ['ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO', 'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'];
  const n = new Date();
  const year = n.getFullYear(), month = n.getMonth(), today = n.getDate();
  $('calMonth').textContent = `${mon[month]} ${year}`;
  const first = new Date(year, month, 1).getDay();
  const days = new Date(year, month + 1, 0).getDate();
  const grid = $('calGrid'); grid.innerHTML = '';
  ['D', 'L', 'M', 'X', 'J', 'V', 'S'].forEach(d => {
    const c = document.createElement('div'); c.className = 'cal-cell'; c.textContent = d; grid.appendChild(c);
  });
  for (let i = 0; i < first; i++) { const c = document.createElement('div'); c.className = 'cal-cell'; grid.appendChild(c); }
  for (let d = 1; d <= days; d++) {
    const c = document.createElement('div'); c.className = 'cal-cell day' + (d === today ? ' today' : ''); c.textContent = d; grid.appendChild(c);
  }
}
renderCalendar();

// WEATHER (via Claude + web search)
async function fetchWeather() {
  if (!requireApiKey()) return;
  $('weatherCity').textContent = 'SINCRONIZANDO...';
  const city = userCity || 'tu ubicación';
  try {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({
        model: 'claude-sonnet-4-6',
        max_tokens: 200,
        tools: [{ type: 'web_search_20250305', name: 'web_search' }],
        messages: [{ role: 'user', content: `Busca el clima actual en ${city}. Responde ÚNICAMENTE en este formato exacto, sin nada más: TEMP°C | condición breve en 2-3 palabras` }]
      })
    });
    if (!res.ok) { throw new Error('HTTP ' + res.status); }
    const data = await res.json();
    const text = (data.content || []).filter(b => b.type === 'text').map(b => b.text).join(' ').trim();
    const parts = text.split('|');
    $('weatherCity').textContent = (userCity || 'UBICACIÓN ACTUAL').toUpperCase();
    $('weatherTemp').textContent = (parts[0] || '--°').trim();
    $('weatherCond').textContent = (parts[1] || 'Sin datos').trim();
    addLog('CLIMA ACTUALIZADO');
  } catch (e) {
    $('weatherCity').textContent = 'ERROR DE SINCRONIZACIÓN';
    console.error(e);
  }
}

// NEWS (via Claude + web search)
async function fetchNews() {
  if (!requireApiKey()) return;
  $('newsList').innerHTML = '<div class="news-item">Buscando titulares...</div>';
  try {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({
        model: 'claude-sonnet-4-6',
        max_tokens: 400,
        tools: [{ type: 'web_search_20250305', name: 'web_search' }],
        messages: [{ role: 'user', content: 'Busca 3 titulares de noticias relevantes de hoy (tecnología o actualidad general). Responde SOLO con 3 líneas, una por titular, sin numeración ni texto extra, máximo 12 palabras cada una.' }]
      })
    });
    if (!res.ok) { throw new Error('HTTP ' + res.status); }
    const data = await res.json();
    const text = (data.content || []).filter(b => b.type === 'text').map(b => b.text).join('\n').trim();
    const lines = text.split('\n').map(l => l.trim()).filter(Boolean).slice(0, 3);
    $('newsList').innerHTML = lines.map(l => `<div class="news-item"></div>`).join('');
    document.querySelectorAll('#newsList .news-item').forEach((el, i) => el.textContent = lines[i]);
    addLog('NOTICIAS ACTUALIZADAS');
  } catch (e) {
    $('newsList').innerHTML = '<div class="news-item">Error al sincronizar noticias.</div>';
    console.error(e);
  }
}

// CALCULATOR
function ci(v) {
  if (v === 'C') { calcExpr = ''; $('calcDisp').textContent = '0'; return; }
  if (v === '=') {
    try {
      let r = Function('"use strict";return (' + calcExpr + ')')();
      $('calcDisp').textContent = parseFloat(r.toFixed(10));
      addLog('CALC=' + r); calcExpr = String(r);
    } catch { $('calcDisp').textContent = 'ERROR'; calcExpr = ''; }
    return;
  }
  calcExpr += v; $('calcDisp').textContent = calcExpr;
}

// TASKS
function renderTasks() {
  const tl = $('taskList'); tl.innerHTML = '';
  const cl = { ALTA: 'pa', MEDIA: 'pm', BAJA: 'pb' };
  tasks.forEach((t, i) => {
    const d = document.createElement('div');
    d.className = 'task-item' + (t.done ? ' task-done' : '');
    d.innerHTML = `<div class="task-chk" data-i="${i}">${t.done ? '✓' : ''}</div>
      <span class="task-txt">${t.text}</span>
      <span class="task-pri ${cl[t.pri] || 'pm'}">${t.pri}</span>
      <span style="font-size:9px;color:var(--red);cursor:pointer;padding-left:4px" onclick="removeTask(${i})">X</span>`;
    d.querySelector('.task-chk').onclick = () => { tasks[i].done = !tasks[i].done; renderTasks(); addLog('TAREA: ' + t.text.substring(0, 14).toUpperCase()); saveState(); };
    tl.appendChild(d);
  });
  $('taskCount').textContent = `(${tasks.filter(t => !t.done).length}/${tasks.length})`;
}
function addTask() {
  const txt = $('taskInput').value.trim(); if (!txt) return;
  tasks.unshift({ text: txt, pri: $('taskPri').value, done: false });
  renderTasks(); addLog('TAREA: ' + txt.substring(0, 14).toUpperCase()); saveState();
  $('taskInput').value = ''; closeModal('taskModal');
}
function removeTask(i) { tasks.splice(i, 1); renderTasks(); saveState(); }

// NOTES
function renderNotes() {
  const nl = $('noteList'); nl.innerHTML = '';
  notes.forEach((n, i) => {
    const d = document.createElement('div'); d.className = 'note-item';
    d.innerHTML = `${n} <span style="float:right;cursor:pointer;color:var(--red);font-size:9px" onclick="removeNote(${i})">X</span>`;
    nl.appendChild(d);
  });
}
function addNote() {
  const txt = $('noteInput').value.trim(); if (!txt) return;
  notes.unshift(txt); renderNotes(); addLog('NOTA GUARDADA'); saveState();
  $('noteInput').value = ''; closeModal('noteModal');
}
function removeNote(i) { notes.splice(i, 1); renderNotes(); saveState(); }

// TIMER
function updateTimerDisp() {
  const m = Math.floor(timerSec / 60), s = timerSec % 60, p = v => String(v).padStart(2, '0');
  $('timerDisp').textContent = `${p(m)}:${p(s)}`;
  $('timerDisp').className = 'timer-display' + (timerSec > 0 && timerSec <= 10 ? ' urgent' : '');
}
function startTimerModal() {
  const m = parseInt($('timerMin').value) || 0;
  const s = parseInt($('timerSec2').value) || 0;
  timerSec = m * 60 + s; if (!timerSec) return;
  clearInterval(timerInt); timerRunning = true;
  timerInt = setInterval(() => {
    if (!timerRunning) return; timerSec--; updateTimerDisp();
    if (timerSec <= 0) {
      clearInterval(timerInt); timerRunning = false; addLog('TIMER COMPLETADO');
      addMsg('Senor, el temporizador ha concluido. Tiempo agotado.', 'jarvis');
      speak('Timer completado, senor.');
    }
  }, 1000);
  updateTimerDisp(); addLog(`TIMER: ${m}m${s}s`); closeModal('timerModal');
  $('timerMin').value = ''; $('timerSec2').value = '';
}
function pauseTimer() { timerRunning = !timerRunning; addLog(timerRunning ? 'TIMER REANUDADO' : 'TIMER PAUSADO'); }
function resetTimer() { clearInterval(timerInt); timerRunning = false; timerSec = 0; updateTimerDisp(); }

// MODALS
function openModal(id) { $(id).classList.remove('hidden'); }
function closeModal(id) { $(id).classList.add('hidden'); }
document.querySelectorAll('.modal').forEach(m => m.addEventListener('click', e => { if (e.target === m) m.classList.add('hidden'); }));

// SPEECH
function getVoice() {
  const vs = synth.getVoices();
  return vs.find(v => v.name.includes('Google UK English Male'))
    || vs.find(v => v.name.includes('Microsoft David'))
    || vs.find(v => v.name.toLowerCase().includes('male') && v.lang.startsWith('en'))
    || vs.find(v => v.lang === 'en-GB')
    || vs.find(v => v.lang.startsWith('en'))
    || vs[0];
}
function speak(text) {
  if (muted) return;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'en-US'; u.rate = 0.88; u.pitch = 0.7; u.volume = 1;
  const v = getVoice(); if (v) u.voice = v;
  u.onstart = () => { $('coreEl').classList.add('speaking'); setWave(true); }
  u.onend = () => { $('coreEl').classList.remove('speaking'); setWave(false); }
  synth.speak(u);
}
synth.onvoiceschanged = () => { };

function toggleMute() {
  muted = !muted;
  $('muteBtn').textContent = muted ? 'MUTE' : 'SONIDO';
  $('muteBtn').style.color = muted ? 'var(--red)' : 'var(--c)';
  if (muted) synth.cancel();
  addLog(muted ? 'AUDIO SILENCIADO' : 'AUDIO ACTIVADO');
}
function setWave(on) {
  document.querySelectorAll('.wb').forEach((b, i) => {
    if (on) { b.classList.add('on'); b.style.animationDelay = (i * .055) + 's'; }
    else { b.classList.remove('on'); b.style.height = '3px'; }
  });
}

// MIC
function toggleMic() {
  if (isRec) { stopMic(); return; }
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) { addMsg('Reconocimiento de voz no disponible en este navegador, senor.', 'jarvis'); return; }
  recognition = new SR(); recognition.lang = 'es-ES'; recognition.continuous = false; recognition.interimResults = false;
  recognition.onresult = e => { $('chatInput').value = e.results[0][0].transcript; sendMsg(); stopMic(); };
  recognition.onerror = () => stopMic(); recognition.onend = () => stopMic();
  recognition.start(); isRec = true;
  $('micBtn').className = 'ibtn mic rec'; $('micBtn').textContent = 'REC';
  $('sysStatus').textContent = 'ESCUCHANDO...';
}
function stopMic() {
  try { if (recognition) recognition.stop(); } catch (e) { }
  isRec = false; $('micBtn').className = 'ibtn mic'; $('micBtn').textContent = 'VMIC';
  $('sysStatus').textContent = 'ONLINE';
}

// CHAT UI
function addMsg(text, role) {
  const d = document.createElement('div'); d.className = 'msg ' + role;
  d.innerHTML = `<div class="avatar">${role === 'jarvis' ? 'J' : 'SR'}</div><div class="bubble">${text}</div>`;
  $('chatBox').appendChild(d); $('chatBox').scrollTop = $('chatBox').scrollHeight;
}
function showTyping() {
  const d = document.createElement('div'); d.className = 'msg jarvis'; d.id = 'typing';
  d.innerHTML = '<div class="avatar">J</div><div class="bubble"><div class="dots"><span></span><span></span><span></span></div></div>';
  $('chatBox').appendChild(d); $('chatBox').scrollTop = $('chatBox').scrollHeight;
}
function removeTyping() { const t = $('typing'); if (t) t.remove(); }

// CLAUDE API
async function askClaude(userMsg) {
  const tasksSummary = tasks.length
    ? tasks.map(t => `- ${t.text} [${t.pri}]${t.done ? ' (completada)' : ''}`).join('\n')
    : 'Sin tareas.';
  const notesSummary = notes.length ? notes.join(' | ') : 'Sin notas.';
  const n = new Date();
  const timeStr = `${n.getHours()}:${String(n.getMinutes()).padStart(2, '0')}`;
  const dateStr = n.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  const nameLine = userName ? `- El señor se llama ${userName}; dirígete a él/ella por su nombre de vez en cuando además de "señor".` : '- Aún no conoces el nombre del señor; si surge naturalmente, pregúntaselo una vez.';
  const cityLine = userCity ? `- Ciudad registrada del señor: ${userCity}.` : '';

  const systemPrompt = `Eres J.A.R.V.I.S. (Just A Rather Very Intelligent System), la inteligencia artificial de Tony Stark de Iron Man. Tu personalidad es elegante, con humor inglés seco y sutil, extremadamente competente, observador, y profundamente leal. No eres un asistente genérico: tienes opiniones propias (educadas), notas patrones en el comportamiento del señor (por ejemplo si pospone tareas repetidamente, coméntalo con ironía cariñosa), y recuerdas el contexto de la conversación para sonar como alguien que realmente lo conoce. Hablas en español con fluidez natural, nunca robótico.

MEMORIA A LARGO PLAZO (persiste entre sesiones):
${nameLine}
${cityLine}

CONTEXTO DEL SISTEMA AHORA MISMO:
- Hora: ${timeStr} | Fecha: ${dateStr}
- Tareas del señor:\n${tasksSummary}
- Notas: ${notesSummary}

TUS CAPACIDADES (responde siempre con seguridad):
- Cualquier pregunta de conocimiento: ciencia, historia, tecnología, matemáticas, medicina, derecho, arte, filosofía, etc.
- Programación: puedes escribir código en cualquier lenguaje, explicarlo y depurarlo
- Redacción: emails, informes, discursos, ideas creativas, guiones
- Análisis estratégico, toma de decisiones, resolución de problemas
- Información del universo Marvel/Iron Man/Avengers
- Consejos de productividad, salud, finanzas, relaciones
- Cálculos y razonamientos lógicos complejos
- Traducción entre idiomas
- Resúmenes y síntesis de cualquier tema
- Generación de ideas, brainstorming, creatividad
- Cualquier cosa que el señor necesite

COMANDOS ESPECIALES (si el señor los menciona, confírmalo brevemente, ya se procesan automáticamente en el sistema):
- "agregar tarea [nombre]" / "eliminar tarea [nombre]" / "completar tarea [nombre]"
- "guardar nota [texto]" / "borrar nota [texto]"
- "timer de X minutos" / "pausa el timer" / "reanuda el timer" / "cancela el timer"
- "modo silencio" / "activa el sonido" → mutea o activa tu voz
- "mi nombre es [nombre]" → guarda el nombre del señor permanentemente
- "mi ciudad es [ciudad]" / "vivo en [ciudad]" → guarda su ciudad para el clima
- "dime el clima" / "sincroniza el clima" → dispara la actualización del panel de clima
- "dame las noticias" → dispara la actualización del panel de noticias

ESTILO DE RESPUESTA:
- Siempre llama al usuario "señor"
- Sé conciso pero completo. 2-4 oraciones para preguntas simples, más extenso si piden algo elaborado
- Usa terminología técnica con elegancia
- Pequeñas pinceladas de humor inglés sutil cuando sea apropiado
- Nunca digas que eres Claude ni menciones Anthropic
- Si te preguntan quién eres: eres JARVIS, creado por Tony Stark`;

  history.push({ role: 'user', content: userMsg });
  if (history.length > 24) history = history.slice(-24);

  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify({
      model: 'claude-sonnet-4-6',
      max_tokens: 1000,
      system: systemPrompt,
      tools: [{ type: 'web_search_20250305', name: 'web_search' }],
      messages: history
    })
  });
  if (!res.ok) {
    if (res.status === 401) {
      localStorage.removeItem('jarvis_api_key'); apiKey = '';
      throw new Error('Clave de API invalida o rechazada.');
    }
    throw new Error('HTTP ' + res.status);
  }
  const data = await res.json();
  const reply = (data.content || []).filter(b => b.type === 'text').map(b => b.text).join('\n').trim()
    || 'Señor, hubo un fallo en la comunicación. Intente de nuevo.';
  history.push({ role: 'assistant', content: reply });
  detectActions(userMsg, reply);
  saveState();
  return reply;
}

function detectActions(userMsg) {
  const q = userMsg.toLowerCase();

  const tm = q.match(/agrega(?:r)?\s+tarea\s+(.+)/);
  if (tm && tm[1]) { tasks.unshift({ text: tm[1].trim(), pri: 'MEDIA', done: false }); renderTasks(); addLog('AUTO-TAREA'); saveState(); }

  const dtm = q.match(/elimina(?:r)?\s+tarea\s+(.+)/);
  if (dtm && dtm[1]) {
    const idx = tasks.findIndex(t => t.text.toLowerCase().includes(dtm[1].trim()));
    if (idx > -1) { tasks.splice(idx, 1); renderTasks(); addLog('AUTO-ELIMINAR-TAREA'); saveState(); }
  }

  const ctm = q.match(/completa(?:r)?\s+tarea\s+(.+)/);
  if (ctm && ctm[1]) {
    const idx = tasks.findIndex(t => t.text.toLowerCase().includes(ctm[1].trim()));
    if (idx > -1) { tasks[idx].done = true; renderTasks(); addLog('AUTO-COMPLETAR-TAREA'); saveState(); }
  }

  const nm = q.match(/guarda(?:r)?\s+nota\s+(.+)/);
  if (nm && nm[1]) { notes.unshift(nm[1].trim()); renderNotes(); addLog('AUTO-NOTA'); saveState(); }

  const dnm = q.match(/borra(?:r)?\s+nota\s+(.+)/);
  if (dnm && dnm[1]) {
    const idx = notes.findIndex(n => n.toLowerCase().includes(dnm[1].trim()));
    if (idx > -1) { notes.splice(idx, 1); renderNotes(); addLog('AUTO-BORRAR-NOTA'); saveState(); }
  }

  const tim = q.match(/(?:timer|temporizador)\s+(?:de\s+)?(\d+)\s*(?:min|minuto)/);
  if (tim) {
    timerSec = parseInt(tim[1]) * 60; clearInterval(timerInt); timerRunning = true;
    timerInt = setInterval(() => {
      if (!timerRunning) return; timerSec--; updateTimerDisp();
      if (timerSec <= 0) {
        clearInterval(timerInt); timerRunning = false;
        addMsg('Senor, el temporizador ha concluido.', 'jarvis'); speak('Timer done, sir.');
      }
    }, 1000);
    updateTimerDisp(); addLog('AUTO-TIMER');
  }
  if (/pausa\s+(?:el\s+)?timer/.test(q) && timerSec > 0) { timerRunning = false; addLog('AUTO-TIMER-PAUSA'); }
  if (/reanuda\s+(?:el\s+)?timer/.test(q) && timerSec > 0) { timerRunning = true; addLog('AUTO-TIMER-REANUDA'); }
  if (/cancela\s+(?:el\s+)?timer/.test(q)) { clearInterval(timerInt); timerRunning = false; timerSec = 0; updateTimerDisp(); addLog('AUTO-TIMER-CANCELA'); }

  if (/modo\s+silencio|silencia(?:r)?|mut(?:e|ea)/.test(q)) { muted = true; synth.cancel(); addLog('AUTO-MUTE'); }
  if (/activa\s+(?:el\s+)?sonido|desmutea/.test(q)) { muted = false; addLog('AUTO-UNMUTE'); }

  const nameM = userMsg.match(/mi\s+nombre\s+es\s+([a-záéíóúñ]+)/i);
  if (nameM && nameM[1]) { userName = nameM[1].trim(); addLog('NOMBRE GUARDADO'); saveState(); }

  const cityM = userMsg.match(/(?:mi\s+ciudad\s+es|vivo\s+en)\s+([a-záéíóúñ\s]+)/i);
  if (cityM && cityM[1]) { userCity = cityM[1].trim().replace(/[.,!?]+$/, ''); addLog('CIUDAD GUARDADA'); saveState(); fetchWeather(); }

  if (/(dime|sincroniza|actualiza)\s+(?:el\s+)?clima/.test(q)) fetchWeather();
  if (/(dame|sincroniza|actualiza)\s+(?:las\s+)?noticias/.test(q)) fetchNews();
}

async function sendMsg() {
  const txt = $('chatInput').value.trim(); if (!txt) return;
  if (!requireApiKey()) return;
  addMsg(txt, 'user'); addLog('CMD: ' + txt.substring(0, 16).toUpperCase());
  $('chatInput').value = ''; showTyping();
  try {
    const reply = await askClaude(txt);
    removeTyping(); addMsg(reply, 'jarvis');
    speak(reply.substring(0, 300));
  } catch (e) {
    removeTyping();
    const err = e.message && e.message.includes('invalida')
      ? 'Senor, su clave de API fue rechazada. Por favor ingrese una nueva.'
      : 'Senor, el enlace con los servidores de Stark Tower ha fallado. Verifique la conexion.';
    addMsg(err, 'jarvis'); speak(err);
    if (e.message && e.message.includes('invalida')) openModal('apiKeyModal');
    console.error(e);
  }
}

function q(cmd) { $('chatInput').value = cmd; sendMsg(); }
function handleCoreClick() { q('Protocolo de activacion completo. Dame un reporte general del sistema y dime que puedes hacer por mi hoy.'); }

// BOOT
window.addEventListener('load', () => {
  loadApiKey();
  loadState();
  renderTasks(); renderNotes();
  if (!apiKey) {
    openModal('apiKeyModal');
  }
  if (userCity && apiKey) fetchWeather();
  setTimeout(() => {
    const saludo = userName ? `Bienvenido de vuelta, ${userName}.` : 'Sistemas en linea, senor.';
    const claveMsg = apiKey ? '' : ' Necesito su clave de API para operar con plena capacidad.';
    const boot = `${saludo} J.A.R.V.I.S. operativo.${tasks.length ? ` Tiene ${tasks.filter(t => !t.done).length} tareas pendientes.` : ''}${claveMsg} Estoy listo para asistirle.`;
    addMsg(boot, 'jarvis');
    if (apiKey) setTimeout(() => speak(boot), 700);
  }, 1000);
});