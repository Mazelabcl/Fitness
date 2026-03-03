/* ========================================
   FitTracker — Main App (Core + Screens 1-3)
   ======================================== */
const App = {
    currentScreen: 'dashboard',
    fastingInterval: null,
    _celebrationShown: {},
    _viewDate: null,

    init() {
        this.checkFirstRun();
        this.setupNavigation();
        this.renderScreen('dashboard');
        this.updateStreakBadge();
        Gamification.checkAchievements();
    },

    checkFirstRun() { if (!DB.getSettings().setupComplete) this.showSetupModal(); },

    showSetupModal() {
        this.openModal(`<div class="modal-handle"></div>
            <h2 class="modal-title">👋 Bienvenido a FitTracker</h2>
            <p style="color:var(--text-secondary);margin-bottom:20px;font-size:0.9rem">Configura tu API key de OpenAI para análisis de fotos.</p>
            <div class="form-group"><label class="form-label">OpenAI API Key</label><input type="password" class="form-input" id="setup-api-key" placeholder="sk-..."></div>
            <div class="grid-2">
                <div class="form-group"><label class="form-label">Meta Calorías/día</label><input type="number" class="form-input" id="setup-calories" value="2000"></div>
                <div class="form-group"><label class="form-label">Meta Proteína (g)</label><input type="number" class="form-input" id="setup-protein" value="140"></div>
            </div>
            <button class="btn btn-primary btn-block btn-lg" onclick="App.saveSetup()">Empezar 🚀</button>
            <button class="btn btn-secondary btn-block" style="margin-top:8px" onclick="App.closeModal();DB.saveSettings({setupComplete:true})">Saltar por ahora</button>`);
    },

    saveSetup() {
        DB.saveSettings({ apiKey: document.getElementById('setup-api-key')?.value || '', dailyCalorieGoal: parseInt(document.getElementById('setup-calories')?.value) || 2000, dailyProteinGoal: parseInt(document.getElementById('setup-protein')?.value) || 140, setupComplete: true });
        this.closeModal(); this.showToast('¡Configuración guardada!', 'success');
    },

    setupNavigation() {
        document.querySelectorAll('.nav-item').forEach(btn => btn.addEventListener('click', () => { if (btn.dataset.screen) this.renderScreen(btn.dataset.screen); }));
        document.getElementById('settings-btn').addEventListener('click', () => this.renderScreen('settings'));
    },

    renderScreen(screen) {
        if (!['nutrition', 'exercise', 'supplements'].includes(screen)) this._viewDate = null;
        this.currentScreen = screen;
        document.querySelectorAll('.nav-item').forEach(b => b.classList.toggle('active', b.dataset.screen === screen));
        const main = document.getElementById('main-content');
        if (this.fastingInterval) { clearInterval(this.fastingInterval); this.fastingInterval = null; }
        const fn = this['render_' + screen];
        if (fn) { main.innerHTML = fn.call(this); const initFn = this['init_' + screen]; if (initFn) initFn.call(this); }
        main.scrollTop = 0;
    },

    // ========== DASHBOARD ==========
    render_dashboard() {
        const c = DB.getDailyCompletion(), s = DB.getStreakData(), n = DB.getDailyNutritionSummary(), st = DB.getSettings();
        const sc = DB.getSupplementCompletionForDate(), f = DB.getFasting(), lw = DB.getLatestBodyMetric(), tr = DB.getDailyTreatSummary();
        const def = DB.getDailyDeficit(), ex = DB.getDailyExerciseSummary();
        const msg = Gamification.getMotivationalMessage(c.percentage);
        const calP = Math.min(100, Math.round((n.calories / st.dailyCalorieGoal) * 100));
        const proP = Math.min(100, Math.round((n.protein / st.dailyProteinGoal) * 100));
        const circ = 2 * Math.PI * 42, off = circ - (c.percentage / 100) * circ;
        const alerts = c.tasks.filter(t => !t.done && !t.partial);
        const partials = c.tasks.filter(t => t.partial);
        const isDeficit = def.deficit > 0;
        const hasFood = def.consumed > 0;
        return `<div class="card daily-progress-card">
            <div class="daily-progress-ring"><svg viewBox="0 0 100 100"><defs><linearGradient id="progress-gradient" x1="0%" y1="0%" x2="100%" y2="0%"><stop offset="0%" stop-color="#6c5ce7"/><stop offset="100%" stop-color="#a29bfe"/></linearGradient></defs><circle class="track" cx="50" cy="50" r="42"/><circle class="fill" cx="50" cy="50" r="42" stroke-dasharray="${circ}" stroke-dashoffset="${off}"/></svg><div class="daily-progress-text">${c.percentage}%</div></div>
            <div style="font-size:0.9rem;font-weight:600;margin-bottom:4px">${msg}</div>
            <div style="font-size:0.75rem;color:var(--text-muted)">${c.done}/${c.total} tareas completadas</div></div>
            ${partials.length > 0 ? `<ul class="alert-list">${partials.map(a => `<li class="alert-item" onclick="App.renderScreen('${a.screen}')" style="background:rgba(245,166,35,0.08);border-color:rgba(245,166,35,0.15);color:var(--accent-orange)"><span class="alert-icon">🔄</span> ${a.name} — en progreso</li>`).join('')}</ul>` : ''}
            ${alerts.length > 0 ? `<ul class="alert-list">${alerts.map(a => `<li class="alert-item" onclick="App.renderScreen('${a.screen}')"><span class="alert-icon">⚠️</span> ${a.name} pendiente</li>`).join('')}</ul>` : ''}
            <div class="quick-stats">
                <div class="card quick-stat"><div class="quick-stat-value" style="color:var(--accent-orange)">${n.calories}</div><div class="quick-stat-label">kcal</div><div class="progress-bar"><div class="progress-fill orange" style="width:${calP}%"></div></div></div>
                <div class="card quick-stat"><div class="quick-stat-value" style="color:var(--accent-blue)">${n.protein}g</div><div class="quick-stat-label">proteína</div><div class="progress-bar"><div class="progress-fill blue" style="width:${proP}%"></div></div></div>
                <div class="card quick-stat"><div class="quick-stat-value" style="color:var(--accent-green)">${sc.done}/${sc.total}</div><div class="quick-stat-label">suplem.</div><div class="progress-bar"><div class="progress-fill green" style="width:${sc.percentage}%"></div></div></div>
            </div>
            <div class="card ${hasFood ? (isDeficit ? 'card-green' : 'card-red') : ''}" style="padding:12px">
                <div class="card-header"><span class="card-title">${!hasFood ? '📊 Balance calórico' : isDeficit ? '📉 Déficit calórico' : '📈 Superávit calórico'}</span><span style="font-size:0.7rem;color:var(--text-muted)">${def.bmr} base${ex.calories > 0 ? ' + ' + ex.calories + ' ejercicio' : ''}</span></div>
                ${!hasFood ? '<div style="font-size:0.8rem;color:var(--text-muted);margin-top:6px">Registra comida para ver tu balance</div>' : `<div style="display:flex;align-items:baseline;gap:8px;margin-top:4px"><span style="font-size:1.4rem;font-weight:800;color:${isDeficit ? 'var(--accent-green)' : 'var(--accent-red)'}">${isDeficit ? '-' : '+'}${Math.abs(def.deficit)}</span><span style="color:var(--text-muted);font-size:0.8rem">kcal</span></div>`}
                ${hasFood ? `<div style="font-size:0.7rem;color:var(--text-muted);margin-top:4px">${def.consumed} consumidas / ${def.budget} presupuesto</div>` : ''}</div>
            ${ex.count > 0 ? `<div class="card" onclick="App.renderScreen('exercise')" style="cursor:pointer"><div class="card-header"><span class="card-title">🏋️ Ejercicio hoy</span></div><div class="treat-counter"><div class="treat-stat"><div class="treat-stat-value" style="color:var(--accent-blue)">${ex.count}</div><div class="treat-stat-label">sesiones</div></div>${ex.calories > 0 ? `<div class="treat-stat"><div class="treat-stat-value" style="color:var(--accent-orange)">${ex.calories}</div><div class="treat-stat-label">kcal</div></div>` : ''}${ex.duration > 0 ? `<div class="treat-stat"><div class="treat-stat-value" style="color:var(--accent-green)">${ex.duration}'</div><div class="treat-stat-label">min</div></div>` : ''}${ex.volume > 0 ? `<div class="treat-stat"><div class="treat-stat-value" style="color:var(--accent-purple)">${(ex.volume / 1000).toFixed(1)}t</div><div class="treat-stat-label">volumen</div></div>` : ''}</div></div>` : ''}
            ${tr.count > 0 ? `<div class="card card-red" onclick="App.renderScreen('nutrition')" style="cursor:pointer"><div class="card-header"><span class="card-title">🍬 Treats hoy</span></div><div class="treat-counter"><div class="treat-stat"><div class="treat-stat-value" style="color:var(--accent-red)">${tr.count}</div><div class="treat-stat-label">treats</div></div><div class="treat-stat"><div class="treat-stat-value" style="color:var(--accent-orange)">${tr.calories}</div><div class="treat-stat-label">kcal extra</div></div><div class="treat-stat"><div class="treat-stat-value" style="color:var(--accent-pink)">${tr.sugar}g</div><div class="treat-stat-label">azúcar</div></div></div></div>` : ''}
            ${f.active ? `<div class="card card-accent" onclick="App.renderScreen('fasting')" style="cursor:pointer"><div class="card-header"><span class="card-title">⏱️ Ayuno activo</span><span class="animate-pulse" style="color:var(--accent-green)">●</span></div><div class="card-value" id="dash-fast-timer">--:--</div></div>` : ''}
            ${lw ? `<div class="card" onclick="App.renderScreen('metrics')" style="cursor:pointer"><div class="card-header"><span class="card-title">⚖️ Último peso</span></div><div style="display:flex;align-items:baseline;gap:8px"><span class="card-value">${lw.weight}</span><span style="color:var(--text-muted);font-size:0.9rem">kg</span>${lw.fatPct ? `<span class="macro-pill" style="margin-left:auto">${lw.fatPct}% grasa</span>` : ''}</div><div class="card-subtitle">${lw.date}</div></div>` : ''}
            <div class="card" style="cursor:pointer" onclick="App.renderScreen('progress')"><div class="card-header"><span class="card-title">📊 Peso — 7 días</span></div><div class="chart-container"><canvas id="dash-weight-chart"></canvas></div></div>`;
    },

    init_dashboard() {
        Charts.renderWeightChart('dash-weight-chart', 7);
        if (DB.getFasting().active) this.startFastingTicker('dash-fast-timer');
        DB.updateStreak(); this.updateStreakBadge();
        const na = Gamification.checkAchievements();
        na.forEach(a => this.showToast(`🏆 Logro: ${a.name}!`, 'success'));
    },

    // ========== SUPPLEMENTS ==========
    render_supplements() {
        const date = this._getViewDate();
        const taken = DB.getSupplementsForDate(date), f = DB.getFasting();
        const blocks = { morning: [], meal: [], night: [] };
        DB.SUPPLEMENT_DEFS.forEach(s => blocks[s.block].push(s));
        const rb = (title, icon, items, blockName) => {
            const bc = DB.getBlockCompletion(blockName, date);
            return `<div class="supp-block"><div class="supp-block-header"><span class="supp-block-icon">${icon}</span> ${title} ${bc.complete ? '<span style="margin-left:auto;color:var(--accent-green)">✅</span>' : `<span style="margin-left:auto;color:var(--text-muted);font-size:0.7rem">${bc.done}/${bc.total}</span>`}</div>
            <ul class="checklist supp-block-body">${items.map(s => `<li class="checklist-item ${taken[s.id] ? 'checked' : ''}" data-supp="${s.id}" data-block="${blockName}"><div class="check-box"></div><span style="font-size:1.1rem">${s.icon}</span><span class="checklist-text">${s.name}</span>${taken[s.id] ? `<span class="checklist-time">${new Date(taken[s.id]).toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' })}</span>` : ''}</li>`).join('')}</ul></div>`;
        };
        const mealTitle = f.active ? '🍽️ Con primera comida (en ayuno)' : '🍳 Con desayuno / primera comida';
        return `<div class="section-header"><h2 class="section-title">💊 Suplementos</h2></div>
            ${this._dateNavBar('supplements')}
            ${f.active ? '<div class="toggle-container"><span class="toggle-label">⏱️ Modo ayuno activo — suplementos de comida se toman con primera comida</span></div>' : ''}
            ${rb('🌅 Al despertar (ayunas)', '🌅', blocks.morning, 'morning')}
            ${rb(mealTitle, '🍳', blocks.meal, 'meal')}
            ${rb('🌙 Noche (antes de dormir)', '🌙', blocks.night, 'night')}`;
    },

    init_supplements() {
        document.querySelectorAll('.checklist-item[data-supp]').forEach(item => {
            item.addEventListener('click', () => {
                const id = item.dataset.supp, block = item.dataset.block;
                const date = App._getViewDate();
                const wasChecked = item.classList.contains('checked');
                DB.toggleSupplement(id, date);
                if (!wasChecked) {
                    const bc = DB.getBlockCompletion(block, date);
                    if (bc.complete && !this._celebrationShown[block + '_' + date]) {
                        this._celebrationShown[block + '_' + date] = true;
                        this.showCelebration(block);
                    } else {
                        const supp = DB.SUPPLEMENT_DEFS.find(s => s.id === id);
                        this.showToast(`✅ ${supp?.name || 'Tomado'}!`, 'success');
                    }
                }
                DB.updateStreak(); this.updateStreakBadge();
                Gamification.checkAchievements().forEach(a => this.showToast(`🏆 ${a.name}!`, 'success'));
                this.renderScreen('supplements');
            });
        });
    },

    showCelebration(blockName) {
        const cel = Gamification.getCelebrationForBlock(blockName);
        if (!cel) return;
        const emojis = { morning: '🌅', meal: '🍳', night: '🌙' };
        const colors = ['#6c5ce7', '#a29bfe', '#00d2a0', '#f5a623', '#4facfe', '#ff6b81', '#ffeaa7', '#f78fb3'];
        let particles = '';
        for (let i = 0; i < 20; i++) {
            const c = colors[Math.floor(Math.random() * colors.length)];
            const x = Math.random() * 100, d = Math.random() * 1.5 + 0.5;
            particles += `<div class="particle" style="left:${x}%;top:-10px;background:${c};animation-delay:${d * 0.1}s;animation-duration:${d + 1}s"></div>`;
        }
        const overlay = document.createElement('div');
        overlay.className = 'celebration-overlay';
        overlay.innerHTML = `<div class="celebration-card ${blockName}">
            <div class="celebration-particles">${particles}</div>
            <div class="celebration-emoji">${emojis[blockName] || '🎉'}</div>
            <div class="celebration-title">${cel.title}</div>
            <div class="celebration-tip">${cel.tip}</div>
            <button class="btn btn-primary btn-block" onclick="this.closest('.celebration-overlay').remove()">¡Genial! 🔥</button></div>`;
        document.body.appendChild(overlay);
        overlay.addEventListener('click', e => { if (e.target === overlay) overlay.remove(); });
        setTimeout(() => { if (overlay.parentNode) overlay.remove(); }, 10000);
    },

    // ========== FASTING ==========
    render_fasting() {
        const f = DB.getFasting(), circ = 2 * Math.PI * 100;
        return `<div class="section-header"><h2 class="section-title">⏱️ Ayuno Intermitente</h2></div>
            <div class="timer-container">
                <div class="timer-circle"><svg viewBox="0 0 220 220"><defs><linearGradient id="timer-gradient" x1="0%" y1="0%" x2="100%" y2="0%"><stop offset="0%" stop-color="#00d2a0"/><stop offset="100%" stop-color="#4facfe"/></linearGradient></defs><circle class="track" cx="110" cy="110" r="100"/><circle class="progress" cx="110" cy="110" r="100" stroke-dasharray="${circ}" stroke-dashoffset="${circ}" id="fast-progress"/></svg>
                <div class="timer-inner"><div class="timer-value" id="fast-timer">${f.active ? '--:--:--' : '00:00:00'}</div><div class="timer-label" id="fast-label">${f.active ? 'En ayuno...' : 'Listo para ayunar'}</div></div></div>
                ${f.active
                ? `<button class="btn btn-danger btn-lg btn-block" onclick="App.endFast()">🍽️ Romper Ayuno</button>`
                : `<button class="btn btn-success btn-lg btn-block" onclick="App.startFastNow()">🚀 Empezar Ayuno Ahora</button>
                       <button class="btn btn-secondary btn-block" style="margin-top:8px" onclick="App.showCustomFastStart()">⏰ Empecé antes (hora manual)</button>`}
            </div>
            <button class="btn btn-secondary btn-block btn-sm" style="margin-top:8px" onclick="App.showManualFastLog()">📝 Registrar ayuno pasado</button>
            ${f.history.length > 0 ? `<div class="section-header" style="margin-top:24px"><h2 class="section-title" style="font-size:0.95rem">Historial</h2></div>${f.history.slice(0, 10).map(h => `<div class="card" style="padding:12px"><div style="display:flex;justify-content:space-between;align-items:center"><span style="font-weight:600">${h.durationHours}h</span><span style="display:flex;gap:8px;align-items:center">${h.manual ? '<span style="font-size:0.65rem;color:var(--text-muted)">manual</span>' : ''}<span style="color:var(--text-muted);font-size:0.8rem">${h.date}</span></span></div></div>`).join('')}` : ''}`;
    },

    init_fasting() { if (DB.getFasting().active) this.startFastingTicker('fast-timer', 'fast-progress', 'fast-label'); },

    startFastNow() { DB.startFasting(); this.renderScreen('fasting'); this.showToast('⏱️ Ayuno iniciado!', 'info'); },

    showCustomFastStart() {
        this.openModal(`<div class="modal-handle"></div><h2 class="modal-title">⏰ ¿Cuándo empezaste?</h2>
            <div class="form-group"><label class="form-label">Fecha y hora de inicio</label><input type="datetime-local" class="form-input" id="custom-fast-start"></div>
            <button class="btn btn-primary btn-block" onclick="App.startCustomFast()">Iniciar ayuno</button>`);
        const now = new Date(); now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
        const el = document.getElementById('custom-fast-start');
        if (el) el.value = now.toISOString().slice(0, 16);
    },

    startCustomFast() {
        const val = document.getElementById('custom-fast-start')?.value;
        if (!val) { this.showToast('Ingresa fecha/hora', 'error'); return; }
        DB.startFasting(new Date(val).toISOString());
        this.closeModal(); this.renderScreen('fasting');
        this.showToast('⏱️ Ayuno iniciado!', 'info');
    },

    showManualFastLog() {
        this.openModal(`<div class="modal-handle"></div><h2 class="modal-title">📝 Registrar ayuno pasado</h2>
            <div class="form-group"><label class="form-label">Fecha</label><input type="date" class="form-input" id="manual-fast-date" value="${DB._today()}"></div>
            <div class="form-group"><label class="form-label">Duración (horas)</label><input type="number" step="0.5" class="form-input" id="manual-fast-hours" placeholder="16"></div>
            <button class="btn btn-primary btn-block" onclick="App.saveManualFast()">Guardar</button>`);
    },

    saveManualFast() {
        const date = document.getElementById('manual-fast-date')?.value;
        const hours = parseFloat(document.getElementById('manual-fast-hours')?.value);
        if (!date || !hours) { this.showToast('Completa los campos', 'error'); return; }
        DB.addManualFast(date, hours);
        this.closeModal(); this.renderScreen('fasting');
        this.showToast('✅ Ayuno registrado!', 'success');
    },

    endFast() {
        const hours = DB.getFastingElapsedHours().toFixed(1);
        this.openModal(`<div class="modal-handle"></div><h2 class="modal-title">🍽️ Romper Ayuno</h2>
            <p style="color:var(--text-secondary);font-size:0.85rem;margin-bottom:16px">Llevas <strong>${hours}h</strong> de ayuno</p>
            <button class="btn btn-success btn-block btn-lg" onclick="App.confirmEndFast()">Romper ahora</button>
            <button class="btn btn-secondary btn-block" style="margin-top:8px" onclick="App.showCustomEndFast()">Rompí antes (hora manual)</button>`);
    },

    confirmEndFast(endTime) {
        const completedFast = DB.stopFasting(endTime || null);
        this.closeModal();
        this.renderScreen('fasting');
        Gamification.checkAchievements().forEach(a => this.showToast(`🏆 ${a.name}!`, 'success'));

        // Show immediate celebration + async AI analysis
        if (completedFast) {
            const h = completedFast.durationHours;
            const phase = h >= 24 ? '🧬 Autofagia profunda' : h >= 18 ? '🔥 Cetosis avanzada' : h >= 16 ? '⚡ Quema de grasa' : h >= 14 ? '🔄 Autofagia inicial' : '✅ Ayuno completado';
            this.openModal(`<div class="modal-handle"></div>
                <div style="text-align:center;padding:10px 0">
                    <div style="font-size:3.5rem;margin-bottom:8px">${h >= 18 ? '🏆' : '🎉'}</div>
                    <h2 style="font-size:1.3rem;margin-bottom:4px">${phase}</h2>
                    <div style="font-size:2rem;font-weight:900;color:var(--accent-orange);margin:8px 0">${h}h</div>
                    <div id="fasting-ai-card" style="margin-top:16px;text-align:left">
                        <div style="text-align:center"><div class="spinner" style="width:20px;height:20px"></div><div style="font-size:0.75rem;color:var(--text-muted);margin-top:6px">🤖 Analizando tu ayuno...</div></div>
                    </div>
                </div>`);

            // Async AI analysis
            AI.analyzeFasting(completedFast, DB.getSettings().apiKey).then(analysis => {
                const card = document.getElementById('fasting-ai-card');
                if (!card) return;
                if (!analysis) {
                    card.innerHTML = `<div class="card" style="padding:12px;text-align:left">
                        <div style="font-weight:600;font-size:0.85rem;margin-bottom:6px">🎯 Resumen</div>
                        <div style="font-size:0.8rem;color:var(--text-secondary)">Completaste ${h}h de ayuno. ${h >= 16 ? 'Tu cuerpo entró en fase de autofagia y quema de grasa. ¡Excelente!' : 'Buen inicio. Intenta llegar a 16h para activar la autofagia.'}</div>
                    </div>`;
                    return;
                }
                card.innerHTML = `
                    <div class="card" style="padding:12px;border-left:3px solid var(--accent-green)">
                        <div style="font-weight:700;font-size:0.95rem;margin-bottom:8px">${analysis.title || '✅ Ayuno completado'}</div>
                        <div style="font-size:0.8rem;color:var(--text-secondary);margin-bottom:8px;line-height:1.4">${analysis.bodyEffects || ''}</div>
                        ${analysis.mealImpact ? `<div style="font-size:0.75rem;padding:6px 8px;background:rgba(245,166,35,0.1);border-radius:6px;margin-bottom:8px;color:var(--accent-orange)">🍽️ ${analysis.mealImpact}</div>` : ''}
                        ${analysis.streak ? `<div style="font-size:0.75rem;padding:6px 8px;background:rgba(108,92,231,0.1);border-radius:6px;margin-bottom:8px;color:var(--accent-primary)">📊 ${analysis.streak}</div>` : ''}
                        ${analysis.nextChallenge ? `<div style="font-size:0.75rem;padding:6px 8px;background:rgba(0,210,160,0.1);border-radius:6px;margin-bottom:8px;color:var(--accent-green)">🎯 ${analysis.nextChallenge}</div>` : ''}
                        ${analysis.tip ? `<div style="font-size:0.75rem;color:var(--text-muted);margin-top:4px">💡 ${analysis.tip}</div>` : ''}
                    </div>`;
            }).catch(() => {
                const card = document.getElementById('fasting-ai-card');
                if (card) card.innerHTML = `<div class="card" style="padding:12px;text-align:center"><div style="font-size:0.85rem">🎉 ¡${h}h de ayuno completados!</div></div>`;
            });
        } else {
            this.showToast('🍽️ Ayuno terminado!', 'success');
        }
    },

    showCustomEndFast() {
        const now = new Date(); now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
        this.openModal(`<div class="modal-handle"></div><h2 class="modal-title">⏰ ¿Cuándo rompiste el ayuno?</h2>
            <div class="form-group"><label class="form-label">Fecha y hora</label><input type="datetime-local" class="form-input" id="custom-fast-end" value="${now.toISOString().slice(0, 16)}"></div>
            <button class="btn btn-primary btn-block" onclick="App.confirmEndFast(document.getElementById('custom-fast-end').value)">Confirmar</button>`);
    },

    startFastingTicker(timerId, progressId, labelId) {
        const f = DB.getFasting(); if (!f.active || !f.startTime) return;
        const startTime = new Date(f.startTime).getTime(), circ = 2 * Math.PI * 100;
        const update = () => {
            const el = document.getElementById(timerId); if (!el) return;
            const elapsed = Date.now() - startTime;
            const h = Math.floor(elapsed / 3600000), m = Math.floor((elapsed % 3600000) / 60000), s = Math.floor((elapsed % 60000) / 1000);
            el.textContent = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
            if (progressId) { const p = document.getElementById(progressId); if (p) p.setAttribute('stroke-dashoffset', circ - (Math.min(1, elapsed / (16 * 3600000)) * circ)); }
            if (labelId) { const l = document.getElementById(labelId); if (l) { const th = elapsed / 3600000; l.textContent = th >= 16 ? '🔥 16h+ alcanzadas!' : th >= 12 ? '💪 Pasaste las 12h' : 'En ayuno...'; } }
        };
        update(); this.fastingInterval = setInterval(update, 1000);
    },

    // ========== DATE NAVIGATION ==========
    _getViewDate() { return this._viewDate || DB._today(); },

    _dateNavBar(screen) {
        const d = this._getViewDate(), today = DB._today();
        const isToday = d === today;
        const yest = new Date(); yest.setDate(yest.getDate() - 1);
        const yesterdayStr = yest.toISOString().split('T')[0];
        const label = isToday ? 'Hoy' : d === yesterdayStr ? 'Ayer' : new Date(d + 'T12:00:00').toLocaleDateString('es', { weekday: 'short', day: 'numeric', month: 'short' });
        return `<div class="date-nav-bar">
            <button class="date-nav-btn" onclick="App.navDate(-1,'${screen}')">&#8249;</button>
            <span class="date-nav-label${isToday ? '' : ' past'}">${label}</span>
            <button class="date-nav-btn" onclick="App.navDate(1,'${screen}')"${isToday ? ' disabled' : ''}>&#8250;</button>
        </div>`;
    },

    navDate(delta, screen) {
        const cur = new Date(this._getViewDate() + 'T12:00:00');
        cur.setDate(cur.getDate() + delta);
        const today = new Date(DB._today() + 'T12:00:00');
        const minDate = new Date(DB._today() + 'T12:00:00'); minDate.setDate(minDate.getDate() - 7);
        if (cur > today || cur < minDate) return;
        this._viewDate = cur.toISOString().split('T')[0];
        this.renderScreen(screen);
    },

    // ========== UTILITIES ==========
    updateStreakBadge() { const s = DB.getStreakData(); const el = document.getElementById('streak-count'); if (el) el.textContent = s.currentStreak; },

    openModal(html) {
        const o = document.getElementById('modal-overlay'), c = document.getElementById('modal-content');
        c.innerHTML = html; o.classList.remove('hidden');
        o.onclick = e => { if (e.target === o) this.closeModal(); };
    },

    closeModal() { document.getElementById('modal-overlay').classList.add('hidden'); },

    showToast(message, type = 'info') {
        const container = document.getElementById('toast-container');
        const icons = { success: '✅', error: '❌', info: 'ℹ️' };
        const t = document.createElement('div'); t.className = `toast toast-${type}`;
        t.innerHTML = `<span class="toast-icon">${icons[type] || 'ℹ️'}</span><span>${message}</span>`;
        container.appendChild(t); setTimeout(() => t.remove(), 3000);
    },
};
