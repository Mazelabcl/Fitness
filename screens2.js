/* FitTracker — Screens Part 2: Nutrition, Exercise, Metrics, Progress, Settings, Chat */

// ========== NUTRITION ==========
App.render_nutrition = function () {
    const date = App._getViewDate();
    const n = DB.getDailyNutritionSummary(date), st = DB.getSettings(), meals = DB.getMealsForDate(date), treats = DB.getTreatsForDate(date);
    const tw = DB.getTreatsWeekTrend();
    const calP = Math.min(100, Math.round((n.calories / st.dailyCalorieGoal) * 100));
    const proP = Math.min(100, Math.round((n.protein / st.dailyProteinGoal) * 100));
    return `<div class="section-header"><h2 class="section-title">📸 Nutrición</h2></div>
        ${App._dateNavBar('nutrition')}
        <div class="grid-2">
            <div class="card"><div class="card-title" style="font-size:0.7rem;margin-bottom:4px">Calorías</div><div style="font-size:1.3rem;font-weight:700;color:var(--accent-orange)">${n.calories} <span style="font-size:0.7rem;color:var(--text-muted)">/ ${st.dailyCalorieGoal}</span></div><div class="progress-bar"><div class="progress-fill orange" style="width:${calP}%"></div></div></div>
            <div class="card"><div class="card-title" style="font-size:0.7rem;margin-bottom:4px">Proteína</div><div style="font-size:1.3rem;font-weight:700;color:var(--accent-blue)">${n.protein}g <span style="font-size:0.7rem;color:var(--text-muted)">/ ${st.dailyProteinGoal}g</span></div><div class="progress-bar"><div class="progress-fill blue" style="width:${proP}%"></div></div></div>
        </div>
        <div class="card" style="padding:8px"><div class="macro-pills" style="justify-content:center"><span class="macro-pill carb">🍞 ${n.carbs}g</span><span class="macro-pill fat">🧈 ${n.fat}g</span><span class="macro-pill sugar">🍬 ${n.sugar}g</span></div></div>
        <div class="photo-upload" id="photo-upload-area"><input type="file" accept="image/*" capture="environment" id="food-photo-input" style="display:none"><div class="photo-upload-icon">📸</div><div class="photo-upload-text">Foto de comida</div></div>
        <div id="photo-preview-area"></div><div id="ai-result-area"></div>
        <div class="quick-input-row"><textarea class="form-input" id="quick-food-text" placeholder="Ej: tallarines con bolognesa" rows="1" style="resize:none;overflow:hidden" oninput="this.style.height='auto';this.style.height=this.scrollHeight+'px'"></textarea><button class="btn btn-secondary btn-sm" id="food-mic-btn" onclick="App.voiceMeal()" title="Dictar por voz">🎤</button><button class="btn btn-primary btn-sm" onclick="App.quickTextMeal()">🤖</button></div>
        <button class="btn btn-secondary btn-block btn-sm" style="border-color:rgba(255,71,87,0.3);color:var(--accent-red);margin-bottom:16px" onclick="App.showTreatForm()">🍬 Registrar Treat</button>
        ${tw.some(t => t.count > 0) ? `<div class="card" style="padding:12px"><div class="card-header"><span class="card-title">🍬 Treats — 7 días</span></div><div style="display:flex;gap:4px;align-items:end;height:60px;margin-top:8px">${tw.map(t => { const h = Math.max(4, t.count * 15); return `<div style="flex:1;text-align:center"><div style="background:${t.count === 0 ? 'var(--accent-green)' : 'var(--accent-red)'};height:${h}px;border-radius:4px;opacity:${t.count === 0 ? 0.3 : 0.7};margin:0 auto;width:80%"></div><div style="font-size:0.55rem;color:var(--text-muted);margin-top:4px">${t.day}</div><div style="font-size:0.6rem;font-weight:600">${t.count}</div></div>`; }).join('')}</div></div>` : ''}
        ${treats.length > 0 ? `<div class="section-header"><span class="section-title" style="font-size:0.95rem">🍬 Treats (${treats.length})</span><span style="color:var(--accent-red);font-weight:700;font-size:0.8rem">${treats.reduce((s, t) => s + (t.calories || 0), 0)} kcal</span></div>${treats.map(t => `<div class="meal-card"><div class="meal-card-body"><div style="display:flex;justify-content:space-between"><div class="meal-card-name">${t.name || 'Treat'}</div><button class="btn btn-sm" style="padding:2px 6px;font-size:0.65rem;color:var(--accent-red);background:none" onclick="App.removeTreat('${t.id}')">✕</button></div><div class="macro-pills"><span class="macro-pill cal">🔥 ${t.calories} kcal</span><span class="macro-pill sugar">🍬 ${t.sugar || 0}g</span></div></div></div>`).join('')}` : ''}
        ${meals.length > 0 ? `<div class="section-header"><span class="section-title" style="font-size:0.95rem">🍽️ Comidas (${meals.length})</span></div>${meals.map(m => `<div class="meal-card"><div class="meal-card-body"><div style="display:flex;justify-content:space-between"><div class="meal-card-name">${m.name || 'Comida'}</div><button class="btn btn-sm" style="padding:2px 6px;font-size:0.65rem;color:var(--accent-red);background:none" onclick="App.removeMeal('${m.id}')">✕</button></div>${m.items ? `<div style="margin:4px 0">${m.items.map(it => `<div class="item-row"><span class="item-name">${it.name}</span><span class="item-portion">${it.portion || ''}</span><span class="item-cal">${it.calories} kcal</span></div>`).join('')}</div>` : ''}<div class="macro-pills"><span class="macro-pill cal">🔥 ${m.calories}</span><span class="macro-pill prot">💪 ${m.protein}g</span><span class="macro-pill carb">🍞 ${m.carbs}g</span><span class="macro-pill fat">🧈 ${m.fat}g</span></div></div></div>`).join('')}` : ''}`;
};
App.init_nutrition = function () {
    const ua = document.getElementById('photo-upload-area'), inp = document.getElementById('food-photo-input');
    if (ua && inp) { ua.addEventListener('click', () => inp.click()); inp.addEventListener('change', e => App.handleFoodPhoto(e.target.files[0])); }
};

App.handleFoodPhoto = async function (file) {
    if (!file) return;
    const preview = document.getElementById('photo-preview-area'), result = document.getElementById('ai-result-area');
    preview.innerHTML = `<div class="photo-preview"><img src="${URL.createObjectURL(file)}" alt="Comida"><button class="photo-preview-remove" onclick="App.clearPhotoPreview()">✕</button></div>`;
    result.innerHTML = `<div class="card" style="text-align:center;padding:20px"><div class="spinner"></div><div style="margin-top:10px;color:var(--text-secondary);font-size:0.85rem">🤖 Analizando...</div></div>`;
    try {
        const compressed = await AI.compressImage(file), base64 = await AI.fileToBase64(compressed);
        const a = await AI.analyzeFoodPhoto(base64, DB.getSettings().apiKey);
        App._lastAnalysis = a; App._showAIResult(result, a);
    } catch (err) { result.innerHTML = `<div class="card card-red"><p style="font-size:0.85rem">❌ ${err.message}</p></div>`; }
};

App.quickTextMeal = async function () {
    const text = document.getElementById('quick-food-text')?.value;
    if (!text) { App.showToast('Escribe lo que comiste', 'error'); return; }
    const result = document.getElementById('ai-result-area');
    result.innerHTML = `<div class="card" style="text-align:center;padding:20px"><div class="spinner"></div><div style="margin-top:10px;color:var(--text-secondary);font-size:0.85rem">🤖 Estimando "${text}"...</div></div>`;
    try {
        const a = await AI.analyzeTextDescription(text, DB.getSettings().apiKey);
        App._lastAnalysis = a; App._showAIResult(result, a);
    } catch (err) { result.innerHTML = `<div class="card card-red"><p style="font-size:0.85rem">❌ ${err.message}</p></div>`; }
};

App._showAIResult = function (el, a) {
    el.innerHTML = `<div class="card card-green">
        <div class="card-header"><span class="card-title">🤖 AI</span><span class="glucose-indicator glucose-normal">${a.confidence || 'media'}</span></div>
        <h3 style="font-size:1rem;margin-bottom:6px">${a.name}</h3>
        ${a.items ? `<div style="margin:6px 0;padding:6px;background:var(--bg-glass);border-radius:8px">${a.items.map(it => `<div class="item-row"><span class="item-name">${it.name}</span><span class="item-portion">${it.portion || ''}</span><span class="item-cal">${it.calories} kcal</span></div>`).join('')}</div>` : ''}
        <div class="macro-pills" style="margin-bottom:10px"><span class="macro-pill cal">🔥 ${a.totalCalories || 0}</span><span class="macro-pill prot">💪 ${a.totalProtein || 0}g</span><span class="macro-pill carb">🍞 ${a.totalCarbs || 0}g</span><span class="macro-pill fat">🧈 ${a.totalFat || 0}g</span></div>
        <button class="btn btn-success btn-block" onclick="App.saveMealFromAI()">✅ Guardar</button>
        <button class="btn btn-secondary btn-block btn-sm" style="margin-top:4px" onclick="App.editMealFromAI()">✏️ Editar</button></div>`;
};

App.saveMealFromAI = function () {
    const a = App._lastAnalysis; if (!a) return;
    const date = App._getViewDate();
    DB.addMeal({ name: a.name, calories: a.totalCalories || 0, protein: a.totalProtein || 0, carbs: a.totalCarbs || 0, fat: a.totalFat || 0, sugar: a.totalSugar || 0, items: a.items || null }, date);
    App.showToast('✅ Registrado!', 'success'); DB.updateStreak(); App.renderScreen('nutrition');
};

App.editMealFromAI = function () {
    const a = App._lastAnalysis || {};
    App.openModal(`<div class="modal-handle"></div><h2 class="modal-title">✏️ Editar comida</h2>
        <div class="form-group"><label class="form-label">Nombre</label><input class="form-input" id="meal-name" value="${a.name || ''}"></div>
        <div class="grid-2"><div class="form-group"><label class="form-label">Calorías</label><input type="number" class="form-input" id="meal-cal" value="${a.totalCalories || 0}"></div><div class="form-group"><label class="form-label">Proteína</label><input type="number" class="form-input" id="meal-prot" value="${a.totalProtein || 0}"></div></div>
        <div class="grid-2"><div class="form-group"><label class="form-label">Carbos</label><input type="number" class="form-input" id="meal-carb" value="${a.totalCarbs || 0}"></div><div class="form-group"><label class="form-label">Grasa</label><input type="number" class="form-input" id="meal-fat" value="${a.totalFat || 0}"></div></div>
        <div class="form-group"><label class="form-label">Azúcar</label><input type="number" class="form-input" id="meal-sugar" value="${a.totalSugar || 0}"></div>
        <button class="btn btn-primary btn-block" onclick="App.saveEditedMeal()">Guardar</button>`);
};

App.saveEditedMeal = function () {
    DB.addMeal({ name: document.getElementById('meal-name')?.value || 'Comida', calories: parseInt(document.getElementById('meal-cal')?.value) || 0, protein: parseInt(document.getElementById('meal-prot')?.value) || 0, carbs: parseInt(document.getElementById('meal-carb')?.value) || 0, fat: parseInt(document.getElementById('meal-fat')?.value) || 0, sugar: parseInt(document.getElementById('meal-sugar')?.value) || 0 }, App._getViewDate());
    App.closeModal(); App.showToast('✅ Registrado!', 'success'); DB.updateStreak(); App.renderScreen('nutrition');
};

App.showTreatForm = function () {
    App.openModal(`<div class="modal-handle"></div><h2 class="modal-title">🍬 Registrar Treat</h2>
        <div class="form-group"><label class="form-label">¿Qué fue?</label><div class="quick-input-row"><input class="form-input" id="treat-name" placeholder="Ej: Flan"><button class="btn btn-secondary btn-sm" id="treat-mic-btn" onclick="App.voiceTreat()" title="Dictar">🎤</button></div></div>
        <div class="grid-2"><div class="form-group"><label class="form-label">Calorías</label><input type="number" class="form-input" id="treat-cal" placeholder="150"></div><div class="form-group"><label class="form-label">Azúcar (g)</label><input type="number" class="form-input" id="treat-sugar" placeholder="10"></div></div>
        <button class="btn btn-secondary btn-block btn-sm" onclick="App.quickTreatAI()" id="treat-ai-btn" style="margin-bottom:12px">🤖 Estimar con AI</button>
        <button class="btn btn-primary btn-block" onclick="App.saveTreat()">Guardar</button>`);
};

App.quickTreatAI = async function () {
    const name = document.getElementById('treat-name')?.value;
    if (!name) { App.showToast('Escribe qué comiste', 'error'); return; }
    const btn = document.getElementById('treat-ai-btn');
    if (btn) { btn.textContent = '⏳ Analizando...'; btn.disabled = true; }
    try {
        const a = await AI.analyzeTextDescription(name, DB.getSettings().apiKey);
        document.getElementById('treat-cal').value = a.totalCalories || a.calories || 0;
        document.getElementById('treat-sugar').value = a.totalSugar || a.sugar || 0;
        if (btn) { btn.textContent = '✅ Estimado!'; }
    } catch (e) { if (btn) { btn.textContent = '🤖 Estimar con AI'; btn.disabled = false; } App.showToast('❌ ' + e.message, 'error'); }
};

App.saveTreat = function () {
    DB.addTreat({ name: document.getElementById('treat-name')?.value || 'Treat', calories: parseInt(document.getElementById('treat-cal')?.value) || 0, sugar: parseInt(document.getElementById('treat-sugar')?.value) || 0 }, App._getViewDate());
    App.closeModal(); App.showToast('🍬 Registrado', 'info'); App.renderScreen('nutrition');
};

App.removeMeal = function (id) { DB.removeMeal(id, App._getViewDate()); App.renderScreen('nutrition'); };
App.removeTreat = function (id) { DB.removeTreat(id, App._getViewDate()); App.renderScreen('nutrition'); };
App.clearPhotoPreview = function () { document.getElementById('photo-preview-area').innerHTML = ''; document.getElementById('ai-result-area').innerHTML = ''; };

App.voiceTreat = async function () {
    const btn = document.getElementById('treat-mic-btn');
    if (btn) { btn.textContent = '🔴'; btn.classList.add('recording'); }
    try {
        const text = await AI.startVoiceInput('treat-name');
        if (btn) { btn.textContent = '🎤'; btn.classList.remove('recording'); }
        if (text) App.quickTreatAI();
    } catch (e) {
        if (btn) { btn.textContent = '🎤'; btn.classList.remove('recording'); }
        App.showToast('❌ ' + e.message, 'error');
    }
};

App.voiceMeal = async function () {
    const btn = document.getElementById('food-mic-btn');
    if (btn) { btn.textContent = '🔴'; btn.classList.add('recording'); }
    try {
        const text = await AI.startVoiceInput('quick-food-text');
        if (btn) { btn.textContent = '🎤'; btn.classList.remove('recording'); }
        if (text) App.quickTextMeal();
    } catch (e) {
        if (btn) { btn.textContent = '🎤'; btn.classList.remove('recording'); }
        App.showToast('❌ ' + e.message, 'error');
    }
};

App.voiceExercise = async function () {
    const btn = document.getElementById('exercise-mic-btn');
    if (btn) { btn.textContent = '🔴'; btn.classList.add('recording'); }
    try {
        const text = await AI.startVoiceInput('exercise-text');
        if (btn) { btn.textContent = '🎤'; btn.classList.remove('recording'); }
        if (text) App.quickExerciseAI();
    } catch (e) {
        if (btn) { btn.textContent = '🎤'; btn.classList.remove('recording'); }
        App.showToast('❌ ' + e.message, 'error');
    }
};

// ========== EXERCISE ==========
App._workoutPhotos = [];
App.render_exercise = function () {
    const date = App._getViewDate();
    const exercises = DB.getExercisesForDate(date), summary = DB.getDailyExerciseSummary(date);
    return `<div class="section-header"><h2 class="section-title">🏋️ Ejercicio</h2></div>
        ${App._dateNavBar('exercise')}
        ${summary.count > 0 ? `<div class="card" style="padding:12px"><div class="treat-counter">${summary.calories > 0 ? `<div class="treat-stat"><div class="treat-stat-value" style="color:var(--accent-orange)">${summary.calories}</div><div class="treat-stat-label">kcal</div></div>` : ''}${summary.duration > 0 ? `<div class="treat-stat"><div class="treat-stat-value" style="color:var(--accent-blue)">${summary.duration}'</div><div class="treat-stat-label">min</div></div>` : ''}${summary.volume > 0 ? `<div class="treat-stat"><div class="treat-stat-value" style="color:var(--accent-green)">${(summary.volume / 1000).toFixed(1)}t</div><div class="treat-stat-label">volumen</div></div>` : ''}<div class="treat-stat"><div class="treat-stat-value" style="color:var(--accent-purple)">${summary.count}</div><div class="treat-stat-label">sesiones</div></div></div></div>` : ''}
        <div class="photo-upload" id="workout-upload-area" style="border-color:var(--accent-blue)"><input type="file" accept="image/*" capture="environment" id="workout-photo-input" multiple style="display:none"><div class="photo-upload-icon">📱</div><div class="photo-upload-text">Subir screenshots de rutina</div><div class="photo-upload-hint">Sube 1-3 fotos — la AI analiza todas juntas</div></div>
        <div id="workout-photos-strip"></div>
        <div id="workout-ai-result"></div>
        <div class="quick-input-row"><textarea class="form-input" id="exercise-text" placeholder="Ej: EMOM 12 min kettlebell 15kg" rows="1" style="resize:none;overflow:hidden" oninput="this.style.height='auto';this.style.height=this.scrollHeight+'px'"></textarea><button class="btn btn-secondary btn-sm" id="exercise-mic-btn" onclick="App.voiceExercise()" title="Dictar por voz">🎤</button><button class="btn btn-primary btn-sm" onclick="App.quickExerciseAI()">🤖</button></div>
        <button class="btn btn-secondary btn-block btn-sm" onclick="App.showManualExercise()" style="margin-bottom:16px">✏️ Agregar manual</button>
        ${exercises.length > 0 ? `<div class="section-header"><span class="section-title" style="font-size:0.95rem">Hoy</span></div>${exercises.map(e => `<div class="card" style="padding:12px"><div style="display:flex;justify-content:space-between;align-items:start"><div style="flex:1"><div style="font-weight:600;font-size:0.9rem">${e.name}</div>${e.muscleGroups ? `<div style="margin-top:4px">${e.muscleGroups.map(g => `<span class="macro-pill" style="font-size:0.6rem">${g}</span>`).join('')}</div>` : ''}</div><button class="btn btn-sm" style="padding:2px 6px;font-size:0.65rem;color:var(--accent-red);background:none" onclick="DB.removeExercise('${e.id}',App._getViewDate());App.renderScreen('exercise')">✕</button></div>${e.exercises ? `<div style="margin-top:8px">${e.exercises.map(ex => `<div class="item-row"><span class="item-name">${ex.name}</span><span class="item-portion">${ex.sets || ''}x${ex.reps || ''} ${ex.weight ? ex.weight + 'kg' : ''}</span><span class="item-cal">${ex.volume ? ex.volume + 'kg vol' : ''}</span></div>`).join('')}</div>` : e.details ? `<div style="font-size:0.75rem;color:var(--text-secondary);margin-top:6px;white-space:pre-wrap">${e.details}</div>` : ''}<div class="macro-pills" style="margin-top:8px">${e.caloriesBurned ? `<span class="macro-pill cal">🔥 ${e.caloriesBurned} kcal</span>` : ''}${e.totalVolume ? `<span class="macro-pill">📊 ${(e.totalVolume / 1000).toFixed(1)}t vol</span>` : ''}${e.duration ? `<span class="macro-pill">⏱️ ${e.duration} min</span>` : ''}</div></div>`).join('')}` : '<div style="text-align:center;padding:40px;color:var(--text-muted)"><div style="font-size:2.5rem;margin-bottom:8px">🏋️</div><div>Sube fotos de tu rutina o descríbela</div></div>'}`;
};
App.init_exercise = function () {
    App._workoutPhotos = [];
    const ua = document.getElementById('workout-upload-area'), inp = document.getElementById('workout-photo-input');
    if (ua && inp) {
        ua.addEventListener('click', () => inp.click());
        inp.addEventListener('change', e => {
            const files = Array.from(e.target.files).slice(0, 3);
            files.forEach(f => App.addWorkoutPhoto(f));
        });
    }
};

App.addWorkoutPhoto = async function (file) {
    if (!file || App._workoutPhotos.length >= 3) { App.showToast('Máximo 3 fotos', 'info'); return; }
    const compressed = await AI.compressImage(file);
    const base64 = await AI.fileToBase64(compressed);
    App._workoutPhotos.push({ file, base64, url: URL.createObjectURL(file) });
    App._renderPhotoStrip();
};

App._renderPhotoStrip = function () {
    const strip = document.getElementById('workout-photos-strip');
    if (!strip) return;
    const photos = App._workoutPhotos;
    strip.innerHTML = photos.length > 0 ? `<div style="display:flex;gap:8px;margin-bottom:12px;align-items:start">
        ${photos.map((p, i) => `<div style="flex:1;position:relative"><img src="${p.url}" alt="Foto ${i + 1}" style="width:100%;border-radius:8px;border:1px solid var(--border-glass)"><button style="position:absolute;top:4px;right:4px;background:rgba(0,0,0,0.7);color:white;border:none;border-radius:50%;width:20px;height:20px;font-size:0.6rem;cursor:pointer" onclick="App.removeWorkoutPhoto(${i})">✕</button><div style="text-align:center;font-size:0.6rem;color:var(--text-muted);margin-top:2px">${i + 1}/${photos.length}</div></div>`).join('')}
    </div>
    ${photos.length < 3 ? `<button class="btn btn-secondary btn-block btn-sm" style="margin-bottom:8px" onclick="document.getElementById('workout-photo-input').click()">+ Agregar foto (${photos.length}/3)</button>` : ''}
    <button class="btn btn-primary btn-block" onclick="App.analyzeWorkoutPhotos()">🤖 Analizar ${photos.length} foto${photos.length > 1 ? 's' : ''}</button>` : '';
};

App.removeWorkoutPhoto = function (index) {
    App._workoutPhotos.splice(index, 1);
    App._renderPhotoStrip();
    document.getElementById('workout-ai-result').innerHTML = '';
};

App.analyzeWorkoutPhotos = async function () {
    if (App._workoutPhotos.length === 0) return;
    const result = document.getElementById('workout-ai-result');
    result.innerHTML = `<div class="card" style="text-align:center;padding:20px"><div class="spinner"></div><div style="margin-top:10px;font-size:0.85rem;color:var(--text-secondary)">🤖 Analizando ${App._workoutPhotos.length} screenshot${App._workoutPhotos.length > 1 ? 's' : ''}...</div></div>`;
    try {
        const base64Array = App._workoutPhotos.map(p => p.base64);
        const a = await AI.analyzeWorkoutPhoto(base64Array, DB.getSettings().apiKey);
        App._lastWorkout = a;
        result.innerHTML = `<div class="card card-green">
            <div class="card-header"><span class="card-title">🤖 Rutina detectada</span><span style="font-size:0.65rem;color:var(--text-muted)">${App._workoutPhotos.length} fotos</span></div>
            <h3 style="font-size:1rem;margin-bottom:4px">${a.name}</h3>
            ${a.muscleGroups ? `<div style="margin:4px 0">${a.muscleGroups.map(g => `<span class="macro-pill" style="font-size:0.6rem">${g}</span>`).join('')}</div>` : ''}
            ${a.exercises ? `<div style="margin:8px 0;padding:6px;background:var(--bg-glass);border-radius:8px">${a.exercises.map(ex => `<div class="item-row"><span class="item-name">${ex.name}</span><span class="item-portion">${ex.sets}x${ex.reps} ${ex.weight ? ex.weight + 'kg' : ''}</span><span class="item-cal">${ex.volume ? ex.volume + 'kg' : ''}</span></div>`).join('')}</div>` : ''}
            <div class="macro-pills" style="margin-bottom:10px">${a.caloriesBurned ? `<span class="macro-pill cal">🔥 ${a.caloriesBurned} kcal</span>` : ''}${a.totalVolume ? `<span class="macro-pill">📊 ${(a.totalVolume / 1000).toFixed(1)}t vol</span>` : ''}${a.totalSets ? `<span class="macro-pill">💪 ${a.totalSets} series</span>` : ''}${a.estimatedDuration ? `<span class="macro-pill">⏱️ ${a.estimatedDuration} min</span>` : ''}</div>
            <button class="btn btn-success btn-block" onclick="App.saveWorkoutFromAI()">✅ Guardar</button></div>`;
    } catch (e) { result.innerHTML = `<div class="card card-red"><p style="font-size:0.85rem">❌ ${e.message}</p></div>`; }
};

App.quickExerciseAI = async function () {
    const text = document.getElementById('exercise-text')?.value;
    if (!text) { App.showToast('Describe tu ejercicio', 'error'); return; }
    const result = document.getElementById('workout-ai-result');
    result.innerHTML = `<div class="card" style="text-align:center;padding:20px"><div class="spinner"></div><div style="margin-top:10px;font-size:0.85rem;color:var(--text-secondary)">🤖 Analizando...</div></div>`;
    try {
        const a = await AI.analyzeExerciseText(text, DB.getSettings().apiKey);
        App._lastWorkout = a;
        result.innerHTML = `<div class="card card-green">
            <div class="card-header"><span class="card-title">🤖 AI</span></div>
            <h3 style="font-size:1rem;margin-bottom:4px">${a.name}</h3>
            ${a.exercises ? `<div style="margin:6px 0;padding:6px;background:var(--bg-glass);border-radius:8px">${a.exercises.map(ex => `<div class="item-row"><span class="item-name">${ex.name}</span><span class="item-portion">${ex.sets ? ex.sets + 'x' + ex.reps : ''} ${ex.weight ? ex.weight + 'kg' : ''}</span></div>`).join('')}</div>` : ''}
            <div class="macro-pills" style="margin-bottom:10px">${a.caloriesBurned ? `<span class="macro-pill cal">🔥 ${a.caloriesBurned} kcal</span>` : ''}${a.totalVolume ? `<span class="macro-pill">📊 ${(a.totalVolume / 1000).toFixed(1)}t</span>` : ''}</div>
            <button class="btn btn-success btn-block" onclick="App.saveWorkoutFromAI()">✅ Guardar</button></div>`;
    } catch (e) { result.innerHTML = `<div class="card card-red"><p style="font-size:0.85rem">❌ ${e.message}</p></div>`; }
};

App.saveWorkoutFromAI = function () {
    const a = App._lastWorkout; if (!a) return;
    DB.addExercise({ name: a.name, exercises: a.exercises, muscleGroups: a.muscleGroups, totalVolume: a.totalVolume || 0, caloriesBurned: a.caloriesBurned || 0, duration: a.estimatedDuration || 0, totalSets: a.totalSets || 0, source: 'ai' }, App._getViewDate());
    App.showToast('✅ Ejercicio registrado!', 'success'); App.renderScreen('exercise');
};

App.showManualExercise = function () {
    App.openModal(`<div class="modal-handle"></div><h2 class="modal-title">🏋️ Agregar ejercicio</h2>
        <div class="form-group"><label class="form-label">Nombre</label><input class="form-input" id="ex-name" placeholder="Ej: Piernas Speediance"></div>
        <div class="form-group"><label class="form-label">Detalles</label><textarea class="form-input" id="ex-details" rows="3" placeholder="3x12 estocadas 70kg..."></textarea></div>
        <div class="grid-2"><div class="form-group"><label class="form-label">Duración (min)</label><input type="number" class="form-input" id="ex-dur" placeholder="45"></div><div class="form-group"><label class="form-label">Cal quemadas</label><input type="number" class="form-input" id="ex-cal" placeholder="300"></div></div>
        <button class="btn btn-primary btn-block" onclick="App.saveManualExercise()">Guardar</button>`);
};

App.saveManualExercise = function () {
    const name = document.getElementById('ex-name')?.value;
    if (!name) { App.showToast('Ingresa nombre', 'error'); return; }
    DB.addExercise({ name, details: document.getElementById('ex-details')?.value || '', duration: parseInt(document.getElementById('ex-dur')?.value) || 0, caloriesBurned: parseInt(document.getElementById('ex-cal')?.value) || 0 }, App._getViewDate());
    App.closeModal(); App.showToast('✅ Registrado!', 'success'); App.renderScreen('exercise');
};

// ========== METRICS ==========
App.render_metrics = function () {
    const latest = DB.getLatestBodyMetric();
    return `<div class="section-header"><h2 class="section-title">⚖️ Métricas</h2></div>
        ${latest ? `<div class="card"><div class="card-header"><span class="card-title">Último registro</span><span style="font-size:0.75rem;color:var(--text-muted)">${latest.date}</span></div>
            <div class="grid-3"><div class="quick-stat" style="padding:8px 4px"><div class="quick-stat-value" style="font-size:1.1rem">${latest.weight || '--'}</div><div class="quick-stat-label">kg</div></div><div class="quick-stat" style="padding:8px 4px"><div class="quick-stat-value" style="font-size:1.1rem;color:var(--accent-orange)">${latest.fatPct || '--'}</div><div class="quick-stat-label">% grasa</div></div><div class="quick-stat" style="padding:8px 4px"><div class="quick-stat-value" style="font-size:1.1rem;color:var(--accent-blue)">${latest.musclePct || '--'}</div><div class="quick-stat-label">% músculo</div></div></div></div>` : ''}
        <button class="btn btn-primary btn-block btn-lg" onclick="App.showMetricsForm()">📝 ${latest ? 'Actualizar' : 'Registrar'} métricas</button>
        <div style="margin-top:20px"><div class="section-header"><span class="section-title" style="font-size:0.95rem">🩸 Glucosa</span></div>
        <button class="btn btn-secondary btn-block btn-sm" onclick="App.showGlucoseForm()" style="margin-bottom:12px">+ Registrar glucosa</button>
        ${(() => { const r = DB.getGlucoseReadings(10); return r.length > 0 ? r.map(r => { const st = DB.getGlucoseStatus(r.value, r.context); return `<div class="card" style="padding:10px 14px;display:flex;justify-content:space-between;align-items:center"><div><span style="font-weight:700;font-size:1.1rem">${r.value}</span> <span style="color:var(--text-muted);font-size:0.8rem">mg/dL</span></div><div style="display:flex;gap:6px;align-items:center"><span class="glucose-indicator ${st.class}">${st.label}</span><span style="color:var(--text-muted);font-size:0.65rem">${r.date}</span><button class="btn btn-sm" style="padding:2px 4px;font-size:0.6rem;color:var(--accent-red);background:none" onclick="DB.removeGlucoseReading('${r.id || r.timestamp}');App.renderScreen('metrics')">✕</button></div></div>`; }).join('') : ''; })()}</div>`;
};
App.init_metrics = function () { };

App.showMetricsForm = function () {
    const l = DB.getLatestBodyMetric() || {};
    App.openModal(`<div class="modal-handle"></div><h2 class="modal-title">📝 Métricas</h2>
        <div class="form-group"><label class="form-label">Peso (kg)</label><input type="number" step="0.1" class="form-input" id="m-weight" value="${l.weight || ''}" placeholder="90.0"></div>
        <div class="grid-2"><div class="form-group"><label class="form-label">% Grasa</label><input type="number" step="0.1" class="form-input" id="m-fat" placeholder="${l.fatPct || ''}"></div><div class="form-group"><label class="form-label">% Músculo</label><input type="number" step="0.1" class="form-input" id="m-muscle" placeholder="${l.musclePct || ''}"></div></div>
        <div class="grid-2"><div class="form-group"><label class="form-label">Cintura (cm)</label><input type="number" step="0.1" class="form-input" id="m-waist" placeholder="${l.waist || ''}"></div><div class="form-group"><label class="form-label">Muslo (cm)</label><input type="number" step="0.1" class="form-input" id="m-thigh" placeholder="${l.thigh || ''}"></div></div>
        <button class="btn btn-primary btn-block" onclick="App.saveMetrics()">Guardar</button>`);
};

App.saveMetrics = function () {
    const e = {};
    [['m-weight', 'weight'], ['m-fat', 'fatPct'], ['m-muscle', 'musclePct'], ['m-waist', 'waist'], ['m-thigh', 'thigh']].forEach(([id, key]) => { const v = parseFloat(document.getElementById(id)?.value); if (v) e[key] = v; });
    if (!Object.keys(e).length) { App.showToast('Ingresa al menos un valor', 'error'); return; }
    DB.addBodyMetric(e); App.closeModal(); DB.updateStreak();
    App.showToast('✅ Guardado!', 'success'); App.renderScreen('metrics');
};

App.showGlucoseForm = function () {
    const f = DB.getFasting(), fh = f.active ? DB.getFastingElapsedHours().toFixed(1) : null;
    App.openModal(`<div class="modal-handle"></div><h2 class="modal-title">🩸 Glucosa</h2>
        ${fh ? `<div style="padding:8px 12px;background:rgba(108,92,231,0.1);border-radius:8px;margin-bottom:12px;font-size:0.8rem">⏱️ ${fh}h de ayuno</div>` : ''}
        <div class="form-group"><label class="form-label">Valor (mg/dL)</label><input type="number" class="form-input" id="g-value" placeholder="95"></div>
        <div class="form-group"><label class="form-label">Contexto</label><select class="form-input" id="g-context"><option value="fasting" ${f.active ? 'selected' : ''}>Ayunas</option><option value="post-meal">Post-comida</option></select></div>
        <button class="btn btn-primary btn-block" onclick="App.saveGlucose()">Guardar</button>`);
};

App.saveGlucose = function () {
    const val = parseInt(document.getElementById('g-value')?.value), ctx = document.getElementById('g-context')?.value || 'fasting';
    if (!val) { App.showToast('Ingresa un valor', 'error'); return; }
    const fh = DB.getFasting().active ? parseFloat(DB.getFastingElapsedHours().toFixed(1)) : null;
    DB.addGlucoseReading(val, ctx, ctx === 'fasting' ? fh : null);
    App.closeModal(); App.showToast('✅ Registrado!', 'success'); App.renderScreen('metrics');
};

// ========== PROGRESS ==========
App.render_progress = function () {
    const achs = Gamification.getAchievementStatus(), str = DB.getStreakData();
    return `<div class="section-header"><h2 class="section-title">📊 Progreso</h2></div>
        <div class="card card-accent" style="text-align:center;padding:20px"><div style="font-size:2.5rem;font-weight:900;color:var(--accent-orange)">${str.currentStreak}</div><div style="font-size:0.8rem;color:var(--text-secondary)">días de racha</div><div style="font-size:0.7rem;color:var(--text-muted);margin-top:4px">Récord: ${str.longestStreak}</div></div>
        <div class="period-selector"><button class="period-btn active" data-period="7">7d</button><button class="period-btn" data-period="30">30d</button><button class="period-btn" data-period="90">90d</button></div>
        <div class="card"><div class="card-header"><span class="card-title">⚖️ Peso</span></div><div class="chart-container"><canvas id="prog-weight"></canvas></div></div>
        <div class="card"><div class="card-header"><span class="card-title">📉 % Grasa</span></div><div class="chart-container"><canvas id="prog-fat"></canvas></div></div>
        <div class="card"><div class="card-header"><span class="card-title">🩸 Glucosa</span></div><div class="chart-container"><canvas id="prog-glucose"></canvas></div></div>
        <div class="card"><div class="card-header"><span class="card-title">🔥 Calorías consumidas</span></div><div class="chart-container"><canvas id="prog-cal"></canvas></div></div>
        <div class="card"><div class="card-header"><span class="card-title">🍬 Treats (kcal diario)</span></div><div class="chart-container"><canvas id="prog-treats"></canvas></div></div>
        <div class="card"><div class="card-header"><span class="card-title">🏋️ Ejercicio (kcal quemadas)</span></div><div class="chart-container"><canvas id="prog-exercise"></canvas></div></div>
        <div class="section-header" style="margin-top:16px"><h2 class="section-title" style="font-size:0.95rem">🏆 Logros</h2></div>
        ${achs.map(a => `<div class="achievement ${a.unlocked ? 'unlocked' : 'locked'}"><div class="achievement-icon">${a.icon}</div><div class="achievement-info"><div class="achievement-name">${a.name}</div><div class="achievement-desc">${a.desc}</div></div>${a.unlocked ? '<span style="color:var(--accent-green)">✓</span>' : ''}</div>`).join('')}`;
};

App.init_progress = function () {
    Charts.renderWeightChart('prog-weight', 30); Charts.renderFatChart('prog-fat', 30);
    Charts.renderGlucoseChart('prog-glucose', 30); Charts.renderCaloriesChart('prog-cal', 7);
    Charts.renderTreatsChart('prog-treats', 14); Charts.renderExerciseChart('prog-exercise', 14);
    document.querySelectorAll('.period-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.period-btn').forEach(b => b.classList.remove('active')); btn.classList.add('active');
            const p = parseInt(btn.dataset.period);
            Charts.renderWeightChart('prog-weight', p); Charts.renderFatChart('prog-fat', p);
            Charts.renderGlucoseChart('prog-glucose', p); Charts.renderCaloriesChart('prog-cal', p);
            Charts.renderTreatsChart('prog-treats', p); Charts.renderExerciseChart('prog-exercise', p);
        });
    });
};

// ========== AI CHAT ==========
App._chatHistory = [];
App.render_chat = function () {
    return `<div class="section-header"><h2 class="section-title">🤖 Coach AI</h2></div>
        <div id="chat-messages" style="min-height:300px;max-height:60vh;overflow-y:auto;padding-bottom:12px">
            ${App._chatHistory.length === 0 ? `<div style="text-align:center;padding:40px;color:var(--text-muted)"><div style="font-size:2.5rem;margin-bottom:8px">🤖</div><div style="font-weight:600">Soy tu coach personal</div><div style="font-size:0.8rem;margin-top:8px">Tengo acceso a toda tu data. Pregúntame sobre tu progreso, pide consejos, o analiza tus hábitos.</div>
                <div style="margin-top:16px;display:flex;flex-wrap:wrap;gap:6px;justify-content:center">
                    <button class="btn btn-secondary btn-sm" onclick="App.chatSuggestion('¿Cómo voy con mi peso?')">📊 Mi peso</button>
                    <button class="btn btn-secondary btn-sm" onclick="App.chatSuggestion('Analiza mis treats')">🍬 Treats</button>
                    <button class="btn btn-secondary btn-sm" onclick="App.chatSuggestion('¿Estoy comiendo suficiente proteína?')">💪 Proteína</button>
                    <button class="btn btn-secondary btn-sm" onclick="App.chatSuggestion('¿Qué debería mejorar?')">🎯 Consejos</button>
                </div></div>` :
            App._chatHistory.map(m => `<div class="chat-msg chat-${m.role}"><div class="chat-bubble ${m.role}">${m.role === 'user' ? m.content : App._formatChatResponse(m.content)}</div></div>`).join('')}
        </div>
        <div class="quick-input-row" style="position:sticky;bottom:0;background:var(--bg-primary);padding:8px 0"><input class="form-input" id="chat-input" placeholder="Pregúntame algo..." onkeydown="if(event.key==='Enter')App.sendChat()"><button class="btn btn-secondary btn-sm" id="chat-mic-btn" onclick="App.voiceChat()" title="Dictar">🎤</button><button class="btn btn-primary btn-sm" onclick="App.sendChat()">📤</button></div>`;
};
App.init_chat = function () {
    const msgs = document.getElementById('chat-messages');
    if (msgs) msgs.scrollTop = msgs.scrollHeight;
};

App.voiceChat = async function () {
    const btn = document.getElementById('chat-mic-btn');
    if (btn) { btn.textContent = '🔴'; btn.classList.add('recording'); }
    try {
        await AI.startVoiceInput('chat-input');
        if (btn) { btn.textContent = '🎤'; btn.classList.remove('recording'); }
        App.sendChat();
    } catch (e) {
        if (btn) { btn.textContent = '🎤'; btn.classList.remove('recording'); }
        App.showToast('❌ ' + e.message, 'error');
    }
};

App.chatSuggestion = function (text) {
    document.getElementById('chat-input').value = text;
    App.sendChat();
};

App.sendChat = async function () {
    const input = document.getElementById('chat-input');
    const msg = input?.value?.trim(); if (!msg) return;
    input.value = '';
    App._chatHistory.push({ role: 'user', content: msg });
    App.renderScreen('chat');
    const msgs = document.getElementById('chat-messages');
    msgs.innerHTML += `<div class="chat-msg chat-assistant"><div class="chat-bubble assistant"><div class="spinner" style="width:16px;height:16px"></div> Pensando...</div></div>`;
    msgs.scrollTop = msgs.scrollHeight;
    try {
        const reply = await AI.chat(msg, DB.getSettings().apiKey);
        App._chatHistory.push({ role: 'assistant', content: reply });
    } catch (e) {
        App._chatHistory.push({ role: 'assistant', content: '❌ Error: ' + e.message });
    }
    App.renderScreen('chat');
};

App._formatChatResponse = function (text) {
    return text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>').replace(/\n/g, '<br>');
};

// ========== HABITS SCREEN ==========
App.render_habits = function () {
    const date = App._getViewDate();
    const habits = DB.getCustomHabits();
    const activeHabits = habits.filter(h => h.active);

    if (activeHabits.length === 0) {
        const presets = DB.HABITS_PRESETS.filter(p => p.id !== 'custom');
        return `<div class="section-header"><h2 class="section-title">📊 Hábitos</h2>
            <button class="btn btn-primary btn-sm" onclick="App.showAddHabitModal()">+ Añadir</button></div>
            <div style="text-align:center;padding:32px 16px;color:var(--text-muted)">
                <div style="font-size:2.5rem;margin-bottom:8px">📊</div>
                <div style="font-weight:600;color:var(--text-secondary);margin-bottom:4px">Sin hábitos configurados</div>
                <div style="font-size:0.8rem;margin-bottom:20px">Añade los objetivos que quieres mejorar</div>
                <div style="font-size:0.75rem;color:var(--text-muted);margin-bottom:10px">Empieza rápido:</div>
                <div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:center">
                    ${presets.map(p => `<button class="btn btn-secondary" style="padding:8px 12px;flex-direction:column;gap:3px;height:auto" onclick="App._quickAddPreset('${p.id}')">
                        <span style="font-size:1.5rem">${p.icon}</span>
                        <span style="font-size:0.65rem">${p.name}</span>
                    </button>`).join('')}
                </div>
            </div>`;
    }

    return `<div class="section-header"><h2 class="section-title">📊 Hábitos</h2>
        <button class="btn btn-primary btn-sm" onclick="App.showAddHabitModal()">+ Añadir</button></div>
        ${App._dateNavBar('habits')}
        ${activeHabits.map(h => {
            const today = DB.getHabitTotalForDate(h.id, date);
            const isGood = h.direction === 'lower' ? today <= h.target : today >= h.target;
            const pct = h.direction === 'lower'
                ? (h.target > 0 ? Math.min(100, Math.round((today / h.target) * 100)) : today === 0 ? 0 : 100)
                : Math.min(100, Math.round((today / Math.max(h.target, 1)) * 100));
            const mainColor = isGood ? 'var(--accent-green)' : (today === 0 && h.direction === 'higher' ? 'var(--text-muted)' : 'var(--accent-red)');
            const barColor = isGood ? 'var(--accent-green)' : 'var(--accent-red)';
            const trend = DB.getHabitTrend(h.id, 7);
            const maxT = Math.max(...trend.map(t => t.total), h.target, 1);
            const logs = DB.getHabitLogsForDate(date)[h.id] || [];
            return `<div class="card" style="padding:14px">
                <div style="display:flex;justify-content:space-between;align-items:start;margin-bottom:8px">
                    <div style="display:flex;align-items:center;gap:8px">
                        <span style="font-size:1.6rem">${h.icon}</span>
                        <div>
                            <div style="font-weight:700;font-size:0.9rem">${h.name}</div>
                            <div style="font-size:0.65rem;color:var(--text-muted)">${h.direction === 'lower' ? '↓ menor es mejor' : '↑ mayor es mejor'} · meta ${h.target} ${h.unit}</div>
                        </div>
                    </div>
                    <div style="display:flex;gap:4px;align-items:center">
                        <button class="btn btn-sm" style="padding:2px 6px;font-size:0.65rem;background:none;color:var(--text-muted)" onclick="App._editHabitModal('${h.id}')">✏️</button>
                        <div style="text-align:right">
                            <div style="font-size:1.8rem;font-weight:900;color:${mainColor};line-height:1">${today}</div>
                            <div style="font-size:0.6rem;color:var(--text-muted)">${h.unit}</div>
                        </div>
                    </div>
                </div>
                <div style="background:var(--bg-glass);border-radius:6px;height:5px;overflow:hidden;margin-bottom:10px">
                    <div style="height:100%;width:${pct}%;background:${barColor};border-radius:6px;transition:width 0.4s"></div>
                </div>
                <div style="display:flex;gap:2px;align-items:end;height:24px;margin-bottom:12px">
                    ${trend.map(t => {
                        const th = Math.max(3, Math.round((t.total / maxT) * 24));
                        const tGood = h.direction === 'lower' ? t.total <= h.target : t.total >= h.target;
                        const isToday = t.date === DB._today();
                        return `<div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:1px">
                            <div style="width:100%;height:${th}px;background:${t.total > 0 ? (tGood ? 'var(--accent-green)' : 'var(--accent-red)') : 'rgba(255,255,255,0.07)'};border-radius:2px;${isToday ? 'border:1px solid rgba(255,255,255,0.3)' : ''}"></div>
                            <div style="font-size:0.45rem;color:var(--text-muted)">${t.day.slice(0,1)}</div>
                        </div>`;
                    }).join('')}
                </div>
                <div style="display:flex;gap:6px;align-items:center">
                    <button class="btn btn-secondary" style="width:36px;height:36px;padding:0;font-size:1.1rem;flex-shrink:0" onclick="App._habitDelta('${h.id}',-1,'${date}')">−</button>
                    <input type="number" step="any" class="form-input" id="habit-input-${h.id}" placeholder="valor" style="text-align:center;height:36px;padding:4px 8px">
                    <button class="btn btn-secondary" style="width:36px;height:36px;padding:0;font-size:0.85rem;flex-shrink:0" onclick="App._habitVoice('${h.id}')" title="Voz">🎤</button>
                    <button class="btn btn-primary" style="height:36px;padding:0 12px;font-size:0.85rem;flex-shrink:0" onclick="App._habitAdd('${h.id}','${date}')">+</button>
                    <button class="btn btn-secondary" style="width:36px;height:36px;padding:0;font-size:1.1rem;flex-shrink:0" onclick="App._habitDelta('${h.id}',1,'${date}')">+1</button>
                </div>
                ${logs.length > 0 ? `<div style="margin-top:8px;padding-top:8px;border-top:1px solid var(--border-glass)">
                    <div style="font-size:0.65rem;color:var(--text-muted);margin-bottom:4px">Entradas:</div>
                    <div style="display:flex;flex-wrap:wrap;gap:4px">
                        ${logs.map(e => `<span style="font-size:0.7rem;padding:2px 6px;background:var(--bg-glass);border-radius:10px;display:flex;align-items:center;gap:4px">${e.value} ${h.unit}<button style="background:none;border:none;color:var(--text-muted);cursor:pointer;padding:0;font-size:0.6rem;line-height:1" onclick="App._removeHabitEntry2('${h.id}','${e.id}','${date}')">✕</button></span>`).join('')}
                    </div>
                </div>` : ''}
            </div>`;
        }).join('')}
        ${habits.filter(h => !h.active).length > 0 ? `<div style="text-align:center;margin-top:8px"><button class="btn btn-sm" style="font-size:0.7rem;color:var(--text-muted);background:none" onclick="App._showInactiveHabits()">Ver hábitos desactivados (${habits.filter(h=>!h.active).length})</button></div>` : ''}`;
};

App.init_habits = function () { };

App._quickAddPreset = function (presetId) {
    const p = DB.HABITS_PRESETS.find(p => p.id === presetId); if (!p) return;
    DB.addCustomHabit({ name: p.name, icon: p.icon, unit: p.unit, target: p.defaultTarget, direction: p.direction, active: true });
    App.showToast(`${p.icon} ${p.name} añadido!`, 'success');
    App.renderScreen('habits');
};

App._habitDelta = function (habitId, delta, date) {
    DB.logHabitEntry(habitId, delta, date);
    App.renderScreen('habits');
    const h = DB.getCustomHabits().find(h => h.id === habitId);
    App.showToast(`${h?.icon} ${DB.getHabitTotalForDate(habitId, date)} ${h?.unit}`, 'info');
};

App._habitAdd = function (habitId, date) {
    const val = parseFloat(document.getElementById('habit-input-' + habitId)?.value);
    if (!val && val !== 0) { App.showToast('Ingresa un valor', 'error'); return; }
    DB.logHabitEntry(habitId, val, date);
    App.renderScreen('habits');
    const h = DB.getCustomHabits().find(h => h.id === habitId);
    App.showToast(`${h?.icon} ${DB.getHabitTotalForDate(habitId, date)} ${h?.unit}`, 'success');
};

App._habitVoice = async function (habitId) {
    const btn = document.querySelector(`[onclick="App._habitVoice('${habitId}')"]`);
    if (btn) { btn.textContent = '🔴'; }
    try {
        await AI.startVoiceInput('habit-input-' + habitId);
        if (btn) { btn.textContent = '🎤'; }
    } catch (e) {
        if (btn) { btn.textContent = '🎤'; }
        App.showToast('❌ ' + e.message, 'error');
    }
};

App._removeHabitEntry2 = function (habitId, entryId, date) {
    DB.removeHabitEntry(habitId, entryId, date);
    App.renderScreen('habits');
};

App._editHabitModal = function (habitId) {
    const h = DB.getCustomHabits().find(h => h.id === habitId); if (!h) return;
    App.openModal(`<div class="modal-handle"></div><h2 class="modal-title">✏️ Editar ${h.name}</h2>
        <div class="grid-2">
            <div class="form-group"><label class="form-label">Ícono</label><input class="form-input" id="eh-icon" value="${h.icon}" style="font-size:1.2rem;text-align:center"></div>
            <div class="form-group"><label class="form-label">Nombre</label><input class="form-input" id="eh-name" value="${h.name}"></div>
        </div>
        <div class="grid-2">
            <div class="form-group"><label class="form-label">Unidad</label><input class="form-input" id="eh-unit" value="${h.unit}"></div>
            <div class="form-group"><label class="form-label">Meta</label><input type="number" class="form-input" id="eh-target" value="${h.target}"></div>
        </div>
        <div class="form-group"><label class="form-label">Dirección</label>
            <select class="form-input" id="eh-dir">
                <option value="lower" ${h.direction === 'lower' ? 'selected' : ''}>↓ Menor es mejor</option>
                <option value="higher" ${h.direction === 'higher' ? 'selected' : ''}>↑ Mayor es mejor</option>
            </select>
        </div>
        <div style="display:flex;gap:8px">
            <button class="btn btn-primary" style="flex:1" onclick="App._saveEditHabit('${habitId}')">Guardar</button>
            <button class="btn btn-secondary" style="flex:1" onclick="App._toggleHabitActive('${habitId}',${h.active})">${h.active ? '⏸ Pausar' : '▶ Activar'}</button>
        </div>
        <button class="btn btn-danger btn-block btn-sm" style="margin-top:8px" onclick="App._deleteHabit('${habitId}')">🗑️ Eliminar hábito</button>`);
};

App._saveEditHabit = function (habitId) {
    DB.updateCustomHabit(habitId, {
        icon: document.getElementById('eh-icon')?.value?.trim() || '⭐',
        name: document.getElementById('eh-name')?.value?.trim() || 'Hábito',
        unit: document.getElementById('eh-unit')?.value?.trim() || 'veces',
        target: parseFloat(document.getElementById('eh-target')?.value) || 0,
        direction: document.getElementById('eh-dir')?.value || 'lower',
    });
    App.closeModal(); App.renderScreen('habits');
};

App._toggleHabitActive = function (habitId, wasActive) {
    DB.updateCustomHabit(habitId, { active: !wasActive });
    App.closeModal(); App.renderScreen('habits');
    App.showToast(!wasActive ? '▶ Hábito activado' : '⏸ Hábito pausado', 'info');
};

App._deleteHabit = function (habitId) {
    const h = DB.getCustomHabits().find(h => h.id === habitId);
    if (!confirm(`¿Eliminar "${h?.name}"? Se perderán todos los registros.`)) return;
    DB.removeCustomHabit(habitId);
    App.closeModal(); App.renderScreen('habits');
    App.showToast('🗑️ Hábito eliminado', 'info');
};

App._showInactiveHabits = function () {
    const inactive = DB.getCustomHabits().filter(h => !h.active);
    App.openModal(`<div class="modal-handle"></div><h2 class="modal-title">Hábitos pausados</h2>
        ${inactive.map(h => `<div style="display:flex;justify-content:space-between;align-items:center;padding:10px 0;border-bottom:1px solid var(--border-glass)">
            <span>${h.icon} ${h.name}</span>
            <button class="btn btn-secondary btn-sm" onclick="DB.updateCustomHabit('${h.id}',{active:true});App.closeModal();App.renderScreen('habits');App.showToast('▶ Activado','success')">Activar</button>
        </div>`).join('')}`);
};

// ========== SETTINGS ==========
App.render_settings = function () {
    const s = DB.getSettings();
    const isCloud = typeof Cloud !== 'undefined' && Cloud.user;
    const habits = DB.getCustomHabits();
    const suppDefs = DB.getSupplementDefs();

    return `<div class="section-header"><h2 class="section-title">⚙️ Configuración</h2></div>
        <div class="card">
            <div class="form-group"><label class="form-label">OpenAI API Key</label><input type="password" class="form-input" id="s-api" value="${s.apiKey}" placeholder="sk-..."></div>
            <div class="grid-2"><div class="form-group"><label class="form-label">Meta Calorías/día</label><input type="number" class="form-input" id="s-cal" value="${s.dailyCalorieGoal}"></div><div class="form-group"><label class="form-label">Meta Proteína (g)</label><input type="number" class="form-input" id="s-prot" value="${s.dailyProteinGoal}"></div></div>
            <button class="btn btn-primary btn-block" onclick="App.saveSettingsForm()">Guardar</button></div>

        <div class="card" style="margin-top:16px">
            <div class="card-header"><span class="card-title">📊 Mis Hábitos</span><button class="btn btn-primary btn-sm" style="padding:2px 10px;font-size:0.7rem" onclick="App.renderScreen('habits')">Gestionar →</button></div>
            ${habits.length === 0
                ? `<div style="font-size:0.8rem;color:var(--text-muted);margin-top:6px">Sin hábitos configurados</div>`
                : habits.map(h => `<div style="display:flex;justify-content:space-between;align-items:center;padding:6px 0;border-bottom:1px solid var(--border-glass)">
                    <span style="font-size:0.85rem">${h.icon} ${h.name} <span style="color:var(--text-muted);font-size:0.7rem">(${h.unit}, meta ${h.target})</span></span>
                    <div style="display:flex;gap:4px;align-items:center">
                        <span style="font-size:0.65rem;padding:2px 6px;border-radius:8px;background:${h.active ? 'rgba(0,210,160,0.15)' : 'var(--bg-glass)'};color:${h.active ? 'var(--accent-green)' : 'var(--text-muted)'}">${h.active ? 'activo' : 'pausado'}</span>
                        <button class="btn btn-sm" style="padding:2px 4px;font-size:0.65rem;color:var(--accent-red);background:none" onclick="DB.removeCustomHabit('${h.id}');App.renderScreen('settings')">✕</button>
                    </div>
                  </div>`).join('')}
        </div>

        <div class="card" style="margin-top:16px">
            <div class="card-header">
                <span class="card-title">💊 Suplementos</span>
                <button class="btn btn-primary btn-sm" style="padding:2px 10px;font-size:0.7rem" onclick="App.showAddSupplementModal()">+ Añadir</button>
            </div>
            ${['morning', 'meal', 'night'].map(block => {
                const blockLabels = { morning: '🌅 Mañana', meal: '🍳 Comida', night: '🌙 Noche' };
                const blockSupps = suppDefs.filter(s => s.block === block);
                if (blockSupps.length === 0) return '';
                return `<div style="margin-top:8px"><div style="font-size:0.7rem;color:var(--text-muted);margin-bottom:4px">${blockLabels[block]}</div>
                    ${blockSupps.map(s => `<div style="display:flex;justify-content:space-between;align-items:center;padding:4px 0">
                        <span style="font-size:0.82rem">${s.icon} ${s.name}</span>
                        <button class="btn btn-sm" style="padding:2px 4px;font-size:0.65rem;color:var(--accent-red);background:none" onclick="App._deleteSupp('${s.id}')">✕</button>
                    </div>`).join('')}
                </div>`;
            }).join('')}
            ${suppDefs.length !== DB.SUPPLEMENT_DEFS.length ? `<button class="btn btn-secondary btn-block btn-sm" style="margin-top:10px;font-size:0.7rem" onclick="App._resetSupps()">↩ Restaurar predeterminados</button>` : ''}
        </div>

        ${isCloud ? `<div class="card" style="margin-top:16px">
            <div class="card-header"><span class="card-title">👤 Mi Cuenta</span><span style="font-size:0.7rem;color:var(--accent-green)">● Conectado</span></div>
            <div style="font-size:0.8rem;color:var(--text-secondary);margin:8px 0">📧 ${Cloud.user.email}</div>
            <button class="btn btn-secondary btn-block btn-sm" onclick="App.cloudSync()" style="margin-bottom:6px">🔄 Sincronizar ahora</button>
            <div id="settings-sync-status" style="text-align:center;font-size:0.7rem;color:var(--text-muted);margin-bottom:8px"></div>
            <button class="btn btn-block btn-sm" onclick="AuthUI.doLogout()" style="background:none;border:1px solid rgba(255,71,87,0.3);color:var(--accent-red)">Cerrar sesión</button>
        </div>` : ''}
        <div class="card" style="margin-top:16px"><div class="card-header"><span class="card-title">📦 Datos</span></div>
            <button class="btn btn-secondary btn-block btn-sm" onclick="App.exportData()" style="margin-bottom:8px">📥 Exportar JSON</button>
            <button class="btn btn-secondary btn-block btn-sm" onclick="document.getElementById('import-input').click()">📤 Importar</button>
            <input type="file" accept=".json" id="import-input" style="display:none" onchange="App.importData(event)"></div>
        <div class="card" style="margin-top:8px"><button class="btn btn-secondary btn-block btn-sm" onclick="DB.loadDemoData();App.showToast('Demo cargada!','success');App.renderScreen('progress')">📊 Cargar datos demo (30 días)</button></div>
        <button class="btn btn-danger btn-block btn-sm" style="margin-top:16px" onclick="if(confirm('⚠️ Borrar TODOS los datos?')){DB.clearAll();location.reload()}">🗑️ Borrar datos</button>`;
};
App.init_settings = function () { };

App._deleteSupp = function (suppId) {
    if (!confirm('¿Eliminar este suplemento?')) return;
    DB.removeSupplementDef(suppId);
    App.renderScreen('settings');
    App.showToast('🗑️ Suplemento eliminado', 'info');
};

App._resetSupps = function () {
    if (!confirm('¿Restaurar suplementos predeterminados? Se perderán los cambios.')) return;
    DB.resetSupplementDefs();
    App.renderScreen('settings');
    App.showToast('↩ Suplementos restaurados', 'success');
};

App.showAddSupplementModal = function () {
    App.openModal(`<div class="modal-handle"></div><h2 class="modal-title">💊 Agregar suplemento</h2>
        <div class="grid-2">
            <div class="form-group"><label class="form-label">Ícono</label><input class="form-input" id="ns-icon" value="💊" style="font-size:1.2rem;text-align:center"></div>
            <div class="form-group"><label class="form-label">Nombre</label><input class="form-input" id="ns-name" placeholder="Ej: Vitamina D"></div>
        </div>
        <div class="form-group"><label class="form-label">Bloque</label>
            <select class="form-input" id="ns-block">
                <option value="morning">🌅 Al despertar (ayunas)</option>
                <option value="meal">🍳 Con comida</option>
                <option value="night">🌙 Noche</option>
            </select>
        </div>
        <div class="toggle-container" style="margin-bottom:16px">
            <input type="checkbox" id="ns-fasting" class="toggle-input">
            <label for="ns-fasting" class="toggle-label">✅ Se puede tomar en ayunas</label>
        </div>
        <button class="btn btn-primary btn-block" onclick="App._saveNewSupp()">Guardar</button>`);
};

App._saveNewSupp = function () {
    const name = document.getElementById('ns-name')?.value?.trim();
    if (!name) { App.showToast('Ingresa un nombre', 'error'); return; }
    DB.addSupplementDef({
        name,
        icon: document.getElementById('ns-icon')?.value?.trim() || '💊',
        block: document.getElementById('ns-block')?.value || 'meal',
        fastingOk: document.getElementById('ns-fasting')?.checked || false,
        tip: '',
    });
    App.closeModal();
    App.showToast('💊 Suplemento agregado!', 'success');
    App.renderScreen('settings');
};

App.cloudSync = async function () {
    const el = document.getElementById('settings-sync-status');
    if (el) el.textContent = '⏳ Sincronizando...';
    const ok = await Cloud.forceSync();
    if (el) el.textContent = ok ? '✅ Sincronizado ' + new Date().toLocaleTimeString() : '❌ Error';
};

App.saveSettingsForm = function () {
    DB.saveSettings({ apiKey: document.getElementById('s-api')?.value || '', dailyCalorieGoal: parseInt(document.getElementById('s-cal')?.value) || 2000, dailyProteinGoal: parseInt(document.getElementById('s-prot')?.value) || 140 });
    App.showToast('✅ Guardado!', 'success');
};

App.exportData = function () {
    const d = DB.exportData(), b = new Blob([d], { type: 'application/json' }), u = URL.createObjectURL(b);
    const a = document.createElement('a'); a.href = u; a.download = `fittracker-${DB._today()}.json`; a.click(); URL.revokeObjectURL(u);
};

App.importData = function (event) {
    const file = event.target.files[0]; if (!file) return;
    const r = new FileReader();
    r.onload = e => { if (DB.importData(e.target.result)) { App.showToast('📤 Importado!', 'success'); App.renderScreen('dashboard'); } else { App.showToast('❌ Error', 'error'); } };
    r.readAsText(file);
};

// Boot is now controlled by auth.js (AuthUI.init → App.init)
