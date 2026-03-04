/* ========================================
   FitTracker — Data Layer (localStorage)
   ======================================== */

const DB = {
    KEYS: {
        SETTINGS: 'ft_settings',
        SUPPLEMENTS: 'ft_supplements',
        FASTING: 'ft_fasting',
        MEALS: 'ft_meals',
        TREATS: 'ft_treats',
        BODY_METRICS: 'ft_body_metrics',
        GLUCOSE: 'ft_glucose',
        STREAKS: 'ft_streaks',
        ACHIEVEMENTS: 'ft_achievements',
        RECIPES: 'ft_recipes',
        EXERCISES: 'ft_exercises',
        HABITS: 'ft_habits',
    },

    DEFAULT_SETTINGS: {
        apiKey: '',
        dailyCalorieGoal: 2000,
        dailyProteinGoal: 140,
        height: 177,
        goalWeight: 76,
        age: 40,
        setupComplete: false,
    },

    SUPPLEMENT_DEFS: [
        {
            id: 'probiotix', name: 'Probiotix High Potency', block: 'morning', fastingOk: true, icon: '🦠',
            tip: '¡Tus bacterias intestinales te lo agradecen! Los probióticos mejoran digestión y sistema inmune.'
        },
        {
            id: 'cordyceps', name: 'Cordyceps (gotas)', block: 'morning', fastingOk: true, icon: '🍄',
            tip: '¡Cordyceps boost! Mejora tu resistencia y energía celular. Atletas lo usan para rendir más.'
        },
        {
            id: 'multivitamin', name: 'Multi Factor Men', block: 'meal', fastingOk: false, icon: '💊',
            tip: 'Tu seguro nutritivo del día. Cubre micronutrientes que la dieta no siempre alcanza.'
        },
        {
            id: 'omega3', name: 'Omega 3', block: 'meal', fastingOk: false, icon: '🐟',
            tip: 'Omega 3 reduce inflamación y protege tu corazón. Tu cerebro es 60% grasa — dale la buena.'
        },
        {
            id: 'spirulina', name: 'Spirulina', block: 'meal', fastingOk: false, icon: '🌿',
            tip: '¡Superalimento! Spirulina desintoxica metales pesados y es 65% proteína vegetal.'
        },
        {
            id: 'collagen', name: 'Collagen High Potency', block: 'meal', fastingOk: false, icon: '✨',
            tip: 'Colágeno = piel, articulaciones y tendones. Después de los 30, tu producción natural baja.'
        },
        {
            id: 'creatina', name: 'Creatina (5g)', block: 'meal', fastingOk: false, icon: '💪',
            tip: 'Creatina aumenta fuerza y masa muscular. Es el suplemento deportivo más estudiado y seguro.'
        },
        {
            id: 'mag_triptofano', name: 'Magnesio + L-Triptófano', block: 'night', fastingOk: true, icon: '😴',
            tip: 'Triptófano → Serotonina → Melatonina. Estás preparando tu cuerpo para un sueño reparador.'
        },
        {
            id: 'reishi', name: 'Reishi (gotas)', block: 'night', fastingOk: true, icon: '🍄',
            tip: 'Reishi es el "hongo de la inmortalidad". Reduce cortisol (estrés) y fortalece inmunidad.'
        },
        {
            id: 'melena_leon', name: 'Melena de León (gotas)', block: 'night', fastingOk: true, icon: '🦁',
            tip: 'Melena de León estimula el NGF (factor de crecimiento nervioso). ¡Neuronas más fuertes!'
        },
    ],

    HABITS_PRESETS: [
        { id: 'smoking',    name: 'Cigarrillos',  icon: '🚬', unit: 'pitadas',   direction: 'lower',  defaultTarget: 10,   accentColor: 'orange' },
        { id: 'water',      name: 'Agua',          icon: '💧', unit: 'vasos',     direction: 'higher', defaultTarget: 8,    accentColor: 'blue'   },
        { id: 'alcohol',    name: 'Alcohol',       icon: '🍺', unit: 'unidades',  direction: 'lower',  defaultTarget: 0,    accentColor: 'yellow' },
        { id: 'steps',      name: 'Pasos',         icon: '👟', unit: 'pasos',     direction: 'higher', defaultTarget: 8000, accentColor: 'green'  },
        { id: 'meditation', name: 'Meditación',    icon: '🧘', unit: 'minutos',   direction: 'higher', defaultTarget: 10,   accentColor: 'purple' },
        { id: 'sleep',      name: 'Sueño',         icon: '😴', unit: 'horas',     direction: 'higher', defaultTarget: 8,    accentColor: 'indigo' },
        { id: 'mood',       name: 'Ánimo',         icon: '😊', unit: '/10',       direction: 'higher', defaultTarget: 7,    accentColor: 'pink'   },
        { id: 'screen',     name: 'Pantallas',     icon: '📱', unit: 'horas',     direction: 'lower',  defaultTarget: 2,    accentColor: 'red'    },
        { id: 'custom',     name: 'Personalizado', icon: '⭐', unit: 'veces',     direction: 'lower',  defaultTarget: 0,    accentColor: 'purple' },
    ],

    _today() { return new Date().toISOString().split('T')[0]; },
    _get(key) { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } },
    _set(key, value) {
        localStorage.setItem(key, JSON.stringify(value));
        this._autoBackup();
        // Sync to cloud if connected
        if (typeof Cloud !== 'undefined' && Cloud.client && Cloud.user) {
            Cloud.schedulePush();
        }
    },

    _autoBackup() {
        // Auto-backup every 5 minutes max
        const now = Date.now();
        if (this._lastBackup && now - this._lastBackup < 300000) return;
        this._lastBackup = now;
        try {
            const backup = {};
            Object.values(this.KEYS).forEach(key => { const v = localStorage.getItem(key); if (v) backup[key] = v; });
            localStorage.setItem('ft_backup', JSON.stringify(backup));
            localStorage.setItem('ft_backup_time', new Date().toISOString());
        } catch (e) { /* storage full */ }
    },

    restoreBackup() {
        try {
            const backup = JSON.parse(localStorage.getItem('ft_backup'));
            if (!backup) return false;
            Object.entries(backup).forEach(([key, val]) => localStorage.setItem(key, val));
            return true;
        } catch { return false; }
    },

    // --- Settings ---
    getSettings() { return { ...this.DEFAULT_SETTINGS, ...(this._get(this.KEYS.SETTINGS) || {}) }; },
    saveSettings(s) { this._set(this.KEYS.SETTINGS, { ...this.getSettings(), ...s }); },

    // --- Supplements ---
    getSupplementsForDate(date = this._today()) {
        return (this._get(this.KEYS.SUPPLEMENTS) || {})[date] || {};
    },

    toggleSupplement(suppId, date = this._today()) {
        const all = this._get(this.KEYS.SUPPLEMENTS) || {};
        if (!all[date]) all[date] = {};
        if (all[date][suppId]) { delete all[date][suppId]; }
        else { all[date][suppId] = new Date().toISOString(); }
        this._set(this.KEYS.SUPPLEMENTS, all);
        return !!all[date][suppId];
    },

    // --- Configurable Supplements ---
    getSupplementDefs() { return this.getSettings().supplementDefs || this.SUPPLEMENT_DEFS; },
    saveSupplementDefs(defs) { this.saveSettings({ supplementDefs: defs }); },
    addSupplementDef(supp) {
        const defs = [...this.getSupplementDefs()];
        supp.id = 'supp_' + Date.now();
        defs.push(supp);
        this.saveSupplementDefs(defs);
        return supp;
    },
    removeSupplementDef(suppId) { this.saveSupplementDefs(this.getSupplementDefs().filter(s => s.id !== suppId)); },
    resetSupplementDefs() { this.saveSettings({ supplementDefs: null }); },

    getSupplementCompletionForDate(date = this._today()) {
        const taken = this.getSupplementsForDate(date);
        const defs = this.getSupplementDefs();
        const total = defs.length;
        const done = defs.filter(s => taken[s.id]).length;
        return { done, total, percentage: total > 0 ? Math.round((done / total) * 100) : 0 };
    },

    getBlockCompletion(blockName, date = this._today()) {
        const taken = this.getSupplementsForDate(date);
        const blockSupps = this.getSupplementDefs().filter(s => s.block === blockName);
        const done = blockSupps.filter(s => taken[s.id]).length;
        return { done, total: blockSupps.length, complete: done === blockSupps.length && blockSupps.length > 0 };
    },

    // --- Fasting ---
    getFasting() { return this._get(this.KEYS.FASTING) || { active: false, history: [] }; },

    startFasting(customStartTime = null) {
        const fasting = this.getFasting();
        fasting.active = true;
        fasting.startTime = customStartTime || new Date().toISOString();
        this._set(this.KEYS.FASTING, fasting);
    },

    stopFasting(customEndTime = null) {
        const fasting = this.getFasting();
        let completedFast = null;
        if (fasting.active && fasting.startTime) {
            const start = new Date(fasting.startTime);
            const end = customEndTime ? new Date(customEndTime) : new Date();
            const durationHours = Math.round(((end - start) / 3600000) * 10) / 10;
            completedFast = { start: fasting.startTime, end: end.toISOString(), durationHours, date: this._today() };
            fasting.history.unshift(completedFast);
            if (fasting.history.length > 30) fasting.history = fasting.history.slice(0, 30);
        }
        fasting.active = false;
        fasting.startTime = null;
        this._set(this.KEYS.FASTING, fasting);
        return completedFast;
    },

    addManualFast(date, durationHours) {
        const fasting = this.getFasting();
        fasting.history.unshift({ start: null, end: null, durationHours, date, manual: true });
        if (fasting.history.length > 30) fasting.history = fasting.history.slice(0, 30);
        this._set(this.KEYS.FASTING, fasting);
    },

    getFastingElapsedHours() {
        const f = this.getFasting();
        if (!f.active || !f.startTime) return 0;
        return ((Date.now() - new Date(f.startTime).getTime()) / 3600000);
    },

    // --- Meals ---
    getMealsForDate(date = this._today()) { return (this._get(this.KEYS.MEALS) || {})[date] || []; },

    addMeal(meal, date = this._today()) {
        const all = this._get(this.KEYS.MEALS) || {};
        if (!all[date]) all[date] = [];
        meal.id = Date.now().toString();
        meal.timestamp = new Date().toISOString();
        all[date].push(meal);
        this._set(this.KEYS.MEALS, all);
        return meal;
    },

    updateMeal(mealId, updates, date = this._today()) {
        const all = this._get(this.KEYS.MEALS) || {};
        if (all[date]) {
            const idx = all[date].findIndex(m => m.id === mealId);
            if (idx >= 0) { all[date][idx] = { ...all[date][idx], ...updates }; this._set(this.KEYS.MEALS, all); }
        }
    },

    removeMeal(mealId, date = this._today()) {
        const all = this._get(this.KEYS.MEALS) || {};
        if (all[date]) { all[date] = all[date].filter(m => m.id !== mealId); this._set(this.KEYS.MEALS, all); }
    },

    getDailyNutritionSummary(date = this._today()) {
        const meals = this.getMealsForDate(date);
        const treats = this.getTreatsForDate(date);
        const allItems = [...meals, ...treats];
        return allItems.reduce((acc, m) => {
            acc.calories += m.calories || 0; acc.protein += m.protein || 0;
            acc.carbs += m.carbs || 0; acc.fat += m.fat || 0; acc.sugar += m.sugar || 0;
            return acc;
        }, { calories: 0, protein: 0, carbs: 0, fat: 0, sugar: 0, mealCount: meals.length, treatCount: treats.length });
    },

    // --- Treats ---
    getTreatsForDate(date = this._today()) { return (this._get(this.KEYS.TREATS) || {})[date] || []; },

    addTreat(treat, date = this._today()) {
        const all = this._get(this.KEYS.TREATS) || {};
        if (!all[date]) all[date] = [];
        treat.id = Date.now().toString();
        treat.timestamp = new Date().toISOString();
        all[date].push(treat);
        this._set(this.KEYS.TREATS, all);
        return treat;
    },

    removeTreat(treatId, date = this._today()) {
        const all = this._get(this.KEYS.TREATS) || {};
        if (all[date]) { all[date] = all[date].filter(t => t.id !== treatId); this._set(this.KEYS.TREATS, all); }
    },

    getDailyTreatSummary(date = this._today()) {
        const treats = this.getTreatsForDate(date);
        return treats.reduce((acc, t) => {
            acc.count++; acc.calories += t.calories || 0; acc.sugar += t.sugar || 0;
            return acc;
        }, { count: 0, calories: 0, sugar: 0 });
    },

    // --- Recipes ---
    getRecipes() { return this._get(this.KEYS.RECIPES) || []; },
    addRecipe(recipe) {
        const all = this.getRecipes();
        recipe.id = Date.now().toString();
        all.push(recipe);
        this._set(this.KEYS.RECIPES, all);
        return recipe;
    },
    removeRecipe(id) {
        const all = this.getRecipes().filter(r => r.id !== id);
        this._set(this.KEYS.RECIPES, all);
    },

    // --- Body Metrics ---
    getBodyMetrics(limit = 30) { return (this._get(this.KEYS.BODY_METRICS) || []).slice(0, limit); },

    addBodyMetric(entry) {
        const all = this._get(this.KEYS.BODY_METRICS) || [];
        entry.date = this._today();
        entry.timestamp = new Date().toISOString();
        const todayIdx = all.findIndex(e => e.date === this._today());
        if (todayIdx >= 0) { all[todayIdx] = { ...all[todayIdx], ...entry }; }
        else { all.unshift(entry); }
        this._set(this.KEYS.BODY_METRICS, all);
    },

    getLatestBodyMetric() { const all = this.getBodyMetrics(1); return all.length > 0 ? all[0] : null; },

    // --- Glucose ---
    getGlucoseReadings(limit = 30) { return (this._get(this.KEYS.GLUCOSE) || []).slice(0, limit); },

    addGlucoseReading(value, context = 'fasting', fastingHours = null) {
        const all = this._get(this.KEYS.GLUCOSE) || [];
        all.unshift({ value, context, fastingHours, date: this._today(), timestamp: new Date().toISOString(), id: Date.now().toString() });
        if (all.length > 90) all.length = 90;
        this._set(this.KEYS.GLUCOSE, all);
    },

    removeGlucoseReading(id) {
        let all = this._get(this.KEYS.GLUCOSE) || [];
        all = all.filter(r => r.id !== id && r.timestamp !== id);
        this._set(this.KEYS.GLUCOSE, all);
    },

    getGlucoseStatus(value, context) {
        if (context === 'fasting') {
            if (value < 70) return { label: 'Bajo', class: 'glucose-warning' };
            if (value <= 99) return { label: 'Normal', class: 'glucose-normal' };
            if (value <= 125) return { label: 'Elevado', class: 'glucose-warning' };
            return { label: 'Alto', class: 'glucose-high' };
        }
        if (value < 140) return { label: 'Normal', class: 'glucose-normal' };
        if (value <= 199) return { label: 'Elevado', class: 'glucose-warning' };
        return { label: 'Alto', class: 'glucose-high' };
    },

    // --- Streaks ---
    getStreakData() { return this._get(this.KEYS.STREAKS) || { currentStreak: 0, longestStreak: 0, lastLogDate: null }; },

    updateStreak() {
        const data = this.getStreakData();
        const today = this._today();
        if (data.lastLogDate === today) return data;
        const yesterday = new Date(); yesterday.setDate(yesterday.getDate() - 1);
        const yesterdayStr = yesterday.toISOString().split('T')[0];
        if (data.lastLogDate === yesterdayStr) data.currentStreak += 1;
        else if (data.lastLogDate !== today) data.currentStreak = 1;
        data.lastLogDate = today;
        if (data.currentStreak > data.longestStreak) data.longestStreak = data.currentStreak;
        this._set(this.KEYS.STREAKS, data);
        return data;
    },

    // --- Daily Completion (FIXED: granular tracking) ---
    getDailyCompletion(date = this._today()) {
        const tasks = [];
        const suppComp = this.getSupplementCompletionForDate(date);
        // Supplements count as partial progress
        const suppProgress = suppComp.done > 0;
        const suppComplete = suppComp.done === suppComp.total;
        tasks.push({ name: `Suplementos (${suppComp.done}/${suppComp.total})`, done: suppComplete, partial: suppProgress && !suppComplete, screen: 'supplements' });
        // Meals
        const nutrition = this.getDailyNutritionSummary(date);
        tasks.push({ name: 'Registrar comida', done: nutrition.mealCount > 0, screen: 'nutrition' });
        // Fasting (if active or completed today)
        const fasting = this.getFasting();
        const hasFastToday = fasting.active || fasting.history.some(h => h.date === date);
        tasks.push({ name: 'Ayuno', done: hasFastToday, screen: 'fasting' });

        const done = tasks.filter(t => t.done).length;
        const partial = tasks.filter(t => t.partial).length;
        const effectiveDone = done + (partial * 0.5);
        return { tasks, done, total: tasks.length, percentage: tasks.length > 0 ? Math.round((effectiveDone / tasks.length) * 100) : 0 };
    },

    // --- Exercises ---
    getExercisesForDate(date = this._today()) { return (this._get(this.KEYS.EXERCISES) || {})[date] || []; },
    addExercise(entry, date = this._today()) {
        const all = this._get(this.KEYS.EXERCISES) || {};
        if (!all[date]) all[date] = [];
        entry.id = Date.now().toString(); entry.timestamp = new Date().toISOString();
        all[date].push(entry); this._set(this.KEYS.EXERCISES, all); return entry;
    },
    removeExercise(id, date = this._today()) {
        const all = this._get(this.KEYS.EXERCISES) || {};
        if (all[date]) { all[date] = all[date].filter(e => e.id !== id); this._set(this.KEYS.EXERCISES, all); }
    },
    getDailyExerciseSummary(date = this._today()) {
        const exs = this.getExercisesForDate(date);
        return exs.reduce((acc, e) => {
            acc.count++; acc.calories += e.caloriesBurned || 0; acc.duration += e.duration || 0;
            acc.volume += e.totalVolume || 0;
            return acc;
        }, { count: 0, calories: 0, duration: 0, volume: 0 });
    },
    getDailyDeficit(date = this._today()) {
        const st = this.getSettings();
        const consumed = this.getDailyNutritionSummary(date).calories;
        const exerciseCals = this.getDailyExerciseSummary(date).calories;
        const budget = st.dailyCalorieGoal + exerciseCals;
        return { consumed, exerciseCals, budget, deficit: budget - consumed, bmr: st.dailyCalorieGoal };
    },
    getTreatsWeekTrend() {
        const trend = [];
        for (let i = 6; i >= 0; i--) {
            const d = new Date(); d.setDate(d.getDate() - i);
            const dateStr = d.toISOString().split('T')[0];
            const ts = this.getTreatsForDate(dateStr);
            trend.push({
                date: dateStr, day: d.toLocaleDateString('es', { weekday: 'short' }), count: ts.length,
                calories: ts.reduce((s, t) => s + (t.calories || 0), 0), sugar: ts.reduce((s, t) => s + (t.sugar || 0), 0)
            });
        }
        return trend;
    },

    // --- Export/Import ---
    exportData() {
        const data = {};
        Object.values(this.KEYS).forEach(key => { data[key] = this._get(key); });
        return JSON.stringify(data, null, 2);
    },
    importData(jsonStr) {
        try { const data = JSON.parse(jsonStr); Object.entries(data).forEach(([k, v]) => { if (v !== null) this._set(k, v); }); return true; } catch { return false; }
    },
    clearAll() {
        // Preserve API key and settings
        const settings = this.getSettings();
        Object.values(this.KEYS).forEach(key => localStorage.removeItem(key));
        if (settings.apiKey) this.saveSettings({ apiKey: settings.apiKey, dailyCalorieGoal: settings.dailyCalorieGoal, dailyProteinGoal: settings.dailyProteinGoal, setupComplete: true });
    },

    // --- Demo Data ---
    loadDemoData() {
        const today = new Date();
        for (let i = 30; i >= 0; i--) {
            const d = new Date(today); d.setDate(d.getDate() - i);
            const dateStr = d.toISOString().split('T')[0];
            // Weight trend: 90 -> 88.5 over 30 days
            const w = 90 - (i > 0 ? (30 - i) * 0.05 : 0) + (Math.random() * 0.6 - 0.3);
            this.addBodyMetricForDate({ weight: Math.round(w * 10) / 10, fatPct: Math.round((28 - i * 0.08 + Math.random() * 0.5) * 10) / 10, musclePct: Math.round((32 + i * 0.03 + Math.random() * 0.3) * 10) / 10 }, dateStr);
            // Meals
            const allMeals = this._get(this.KEYS.MEALS) || {};
            if (!allMeals[dateStr]) allMeals[dateStr] = [];
            const cal = 1800 + Math.floor(Math.random() * 400), pro = 100 + Math.floor(Math.random() * 60);
            allMeals[dateStr].push({ id: `demo_${i}_1`, name: 'Almuerzo', calories: Math.round(cal * 0.5), protein: Math.round(pro * 0.5), carbs: Math.round(cal * 0.1), fat: Math.round(cal * 0.03), sugar: Math.round(Math.random() * 10), timestamp: d.toISOString() });
            allMeals[dateStr].push({ id: `demo_${i}_2`, name: 'Cena', calories: Math.round(cal * 0.5), protein: Math.round(pro * 0.5), carbs: Math.round(cal * 0.08), fat: Math.round(cal * 0.025), sugar: Math.round(Math.random() * 8), timestamp: d.toISOString() });
            this._set(this.KEYS.MEALS, allMeals);
            // Glucose (every 2-3 days)
            if (i % 3 === 0) {
                const allG = this._get(this.KEYS.GLUCOSE) || [];
                allG.push({ value: 85 + Math.floor(Math.random() * 20), context: 'fasting', date: dateStr, timestamp: d.toISOString() });
                this._set(this.KEYS.GLUCOSE, allG);
            }
            // Treats (some days)
            if (Math.random() > 0.6) {
                const allT = this._get(this.KEYS.TREATS) || {};
                if (!allT[dateStr]) allT[dateStr] = [];
                allT[dateStr].push({ id: `treat_${i}`, name: ['Chocolate', 'Galleta', 'Yogurt', 'Flan'][Math.floor(Math.random() * 4)], calories: 100 + Math.floor(Math.random() * 200), sugar: 10 + Math.floor(Math.random() * 20), timestamp: d.toISOString() });
                this._set(this.KEYS.TREATS, allT);
            }
            // Exercise (most days)
            if (Math.random() > 0.4) {
                const allEx = this._get(this.KEYS.EXERCISES) || {};
                if (!allEx[dateStr]) allEx[dateStr] = [];
                const workouts = [
                    { name: 'Piernas Speediance', muscleGroups: ['Piernas', 'Glúteos'], exercises: [{ name: 'Estocadas', sets: 3, reps: 12, weight: 70, volume: 2520 }, { name: 'Sentadillas', sets: 3, reps: 12, weight: 80, volume: 2880 }, { name: 'Abdominales', sets: 3, reps: 15, weight: 0, volume: 0 }] },
                    { name: 'EMOM Kettlebell', muscleGroups: ['Full body'], exercises: [{ name: 'Kettlebell Snatch', sets: 12, reps: 20, weight: 15, volume: 3600 }] },
                    { name: 'Push Speediance', muscleGroups: ['Pecho', 'Hombros', 'Tríceps'], exercises: [{ name: 'Press Banca', sets: 4, reps: 10, weight: 60, volume: 2400 }, { name: 'Press Militar', sets: 3, reps: 10, weight: 40, volume: 1200 }, { name: 'Fondos', sets: 3, reps: 12, weight: 0, volume: 0 }] },
                    { name: 'Pull Speediance', muscleGroups: ['Espalda', 'Bíceps'], exercises: [{ name: 'Remo', sets: 4, reps: 10, weight: 50, volume: 2000 }, { name: 'Curl Bíceps', sets: 3, reps: 12, weight: 20, volume: 720 }] },
                ];
                const wk = workouts[Math.floor(Math.random() * workouts.length)];
                const vol = wk.exercises.reduce((s, e) => s + (e.volume || 0), 0);
                allEx[dateStr].push({ id: `ex_${i}`, name: wk.name, muscleGroups: wk.muscleGroups, exercises: wk.exercises, totalVolume: vol, caloriesBurned: 200 + Math.floor(Math.random() * 250), duration: 30 + Math.floor(Math.random() * 30), totalSets: wk.exercises.reduce((s, e) => s + e.sets, 0), source: 'demo', timestamp: d.toISOString() });
                this._set(this.KEYS.EXERCISES, allEx);
            }
        }
        // Fasting history
        const f = this.getFasting();
        for (let i = 25; i >= 0; i -= 3) {
            const d = new Date(today); d.setDate(d.getDate() - i);
            f.history.push({ start: null, end: null, durationHours: 14 + Math.floor(Math.random() * 6), date: d.toISOString().split('T')[0], manual: true });
        }
        this._set(this.KEYS.FASTING, f);
        // Streak
        this._set(this.KEYS.STREAKS, { currentStreak: 12, longestStreak: 12, lastLogDate: this._today() });
    },

    addBodyMetricForDate(entry, date) {
        const all = this._get(this.KEYS.BODY_METRICS) || [];
        entry.date = date; entry.timestamp = new Date().toISOString();
        const idx = all.findIndex(e => e.date === date);
        if (idx >= 0) all[idx] = { ...all[idx], ...entry }; else all.push(entry);
        all.sort((a, b) => b.date.localeCompare(a.date));
        this._set(this.KEYS.BODY_METRICS, all);
    },

    // --- Custom Habits ---
    getCustomHabits() { return this.getSettings().customHabits || []; },
    saveCustomHabits(habits) { this.saveSettings({ customHabits: habits }); },
    addCustomHabit(habit) {
        const habits = [...this.getCustomHabits()];
        habit.id = 'h_' + Date.now();
        habits.push(habit);
        this.saveCustomHabits(habits);
        return habit;
    },
    removeCustomHabit(habitId) { this.saveCustomHabits(this.getCustomHabits().filter(h => h.id !== habitId)); },
    updateCustomHabit(habitId, updates) {
        this.saveCustomHabits(this.getCustomHabits().map(h => h.id === habitId ? { ...h, ...updates } : h));
    },

    logHabitEntry(habitId, value, date = this._today()) {
        const all = this._get(this.KEYS.HABITS) || {};
        if (!all[date]) all[date] = {};
        if (!all[date][habitId]) all[date][habitId] = [];
        const entry = { id: Date.now().toString(), value: parseFloat(value) || 0, timestamp: new Date().toISOString() };
        all[date][habitId].push(entry);
        this._set(this.KEYS.HABITS, all);
        return entry;
    },
    removeHabitEntry(habitId, entryId, date = this._today()) {
        const all = this._get(this.KEYS.HABITS) || {};
        if (all[date]?.[habitId]) {
            all[date][habitId] = all[date][habitId].filter(e => e.id !== entryId);
            this._set(this.KEYS.HABITS, all);
        }
    },
    setHabitDayValue(habitId, value, date = this._today()) {
        // Replace entire day with one entry (for sleep, mood, steps etc.)
        const all = this._get(this.KEYS.HABITS) || {};
        if (!all[date]) all[date] = {};
        all[date][habitId] = [{ id: Date.now().toString(), value: parseFloat(value) || 0, timestamp: new Date().toISOString() }];
        this._set(this.KEYS.HABITS, all);
    },
    getHabitLogsForDate(date = this._today()) { return this._get(this.KEYS.HABITS)?.[date] || {}; },
    getHabitTotalForDate(habitId, date = this._today()) {
        const logs = this.getHabitLogsForDate(date);
        return Math.round(((logs[habitId] || []).reduce((s, e) => s + (e.value || 0), 0)) * 10) / 10;
    },
    getHabitTrend(habitId, days = 7) {
        const trend = [];
        for (let i = days - 1; i >= 0; i--) {
            const d = new Date(); d.setDate(d.getDate() - i);
            const dateStr = d.toISOString().split('T')[0];
            trend.push({ date: dateStr, day: d.toLocaleDateString('es', { weekday: 'short' }), total: this.getHabitTotalForDate(habitId, dateStr) });
        }
        return trend;
    },
    getActiveHabitsWithToday(date = this._today()) {
        return this.getCustomHabits().filter(h => h.active).map(h => ({ ...h, today: this.getHabitTotalForDate(h.id, date) }));
    },
};
