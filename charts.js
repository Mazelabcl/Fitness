/* ========================================
   FitTracker — Charts Configuration
   ======================================== */

const Charts = {
    defaultOptions: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: { display: false },
            tooltip: {
                backgroundColor: 'rgba(18, 18, 26, 0.95)',
                titleColor: '#f0f0f5',
                bodyColor: '#8888a0',
                borderColor: 'rgba(255,255,255,0.08)',
                borderWidth: 1,
                cornerRadius: 8,
                padding: 10,
                titleFont: { family: 'Inter', weight: '600' },
                bodyFont: { family: 'Inter' },
            }
        },
        scales: {
            x: {
                grid: { color: 'rgba(255,255,255,0.04)' },
                ticks: { color: '#55556a', font: { family: 'Inter', size: 10 } },
                border: { display: false }
            },
            y: {
                grid: { color: 'rgba(255,255,255,0.04)' },
                ticks: { color: '#55556a', font: { family: 'Inter', size: 10 } },
                border: { display: false }
            }
        }
    },

    instances: {},

    destroy(id) {
        if (this.instances[id]) {
            this.instances[id].destroy();
            delete this.instances[id];
        }
    },

    createLineChart(canvasId, labels, datasets, options = {}) {
        this.destroy(canvasId);
        const canvas = document.getElementById(canvasId);
        if (!canvas) return null;

        const ctx = canvas.getContext('2d');
        const gradient = ctx.createLinearGradient(0, 0, 0, 180);
        gradient.addColorStop(0, datasets[0]?.bgColor || 'rgba(108, 92, 231, 0.3)');
        gradient.addColorStop(1, 'rgba(108, 92, 231, 0)');

        this.instances[canvasId] = new Chart(ctx, {
            type: 'line',
            data: {
                labels,
                datasets: datasets.map(ds => ({
                    label: ds.label || '',
                    data: ds.data,
                    borderColor: ds.color || '#6c5ce7',
                    backgroundColor: ds.fill !== false ? gradient : 'transparent',
                    fill: ds.fill !== false,
                    tension: 0.4,
                    pointRadius: 3,
                    pointBackgroundColor: ds.color || '#6c5ce7',
                    pointBorderWidth: 0,
                    borderWidth: 2,
                }))
            },
            options: { ...this.defaultOptions, ...options }
        });

        return this.instances[canvasId];
    },

    renderWeightChart(containerId, period = 30) {
        const metrics = DB.getBodyMetrics(period).reverse();
        if (metrics.length < 2) return null;
        const labels = metrics.map(m => { const d = m.date.split('-'); return `${d[2]}/${d[1]}`; });
        const data = metrics.map(m => m.weight).filter(Boolean);
        if (data.length < 2) return null;
        return this.createLineChart(containerId, labels, [{ data, label: 'Peso (kg)', color: '#6c5ce7' }]);
    },

    renderFatChart(containerId, period = 30) {
        const metrics = DB.getBodyMetrics(period).reverse();
        if (metrics.length < 2) return null;
        const labels = metrics.map(m => { const d = m.date.split('-'); return `${d[2]}/${d[1]}`; });
        const data = metrics.map(m => m.fatPct).filter(Boolean);
        if (data.length < 2) return null;
        return this.createLineChart(containerId, labels, [{ data, label: '% Grasa', color: '#f5a623', bgColor: 'rgba(245,166,35,0.3)' }]);
    },

    renderGlucoseChart(containerId, period = 30) {
        const readings = DB.getGlucoseReadings(period).reverse();
        if (readings.length < 2) return null;
        const labels = readings.map(r => { const d = r.date.split('-'); return `${d[2]}/${d[1]}`; });
        const data = readings.map(r => r.value);
        return this.createLineChart(containerId, labels, [{ data, label: 'Glucosa', color: '#00d2a0', bgColor: 'rgba(0,210,160,0.3)' }]);
    },

    renderCaloriesChart(containerId, days = 7) {
        const labels = [], cals = [];
        for (let i = days - 1; i >= 0; i--) {
            const d = new Date(); d.setDate(d.getDate() - i);
            const dateStr = d.toISOString().split('T')[0];
            const parts = dateStr.split('-');
            labels.push(`${parts[2]}/${parts[1]}`);
            cals.push(DB.getDailyNutritionSummary(dateStr).calories);
        }
        if (cals.every(c => c === 0)) return null;
        return this.createLineChart(containerId, labels, [
            { data: cals, label: 'Calorías', color: '#f5a623', bgColor: 'rgba(245,166,35,0.2)' }
        ]);
    },

    createBarChart(canvasId, labels, datasets, options = {}) {
        this.destroy(canvasId);
        const canvas = document.getElementById(canvasId);
        if (!canvas) return null;
        this.instances[canvasId] = new Chart(canvas.getContext('2d'), {
            type: 'bar',
            data: {
                labels,
                datasets: datasets.map(ds => ({
                    label: ds.label || '',
                    data: ds.data,
                    backgroundColor: ds.color || '#ff4757',
                    borderColor: ds.borderColor || 'transparent',
                    borderWidth: 1,
                    borderRadius: 4,
                    barPercentage: 0.6,
                }))
            },
            options: { ...this.defaultOptions, ...options }
        });
        return this.instances[canvasId];
    },

    renderTreatsChart(containerId, days = 14) {
        const labels = [], counts = [], cals = [];
        for (let i = days - 1; i >= 0; i--) {
            const d = new Date(); d.setDate(d.getDate() - i);
            const dateStr = d.toISOString().split('T')[0];
            labels.push(d.toLocaleDateString('es', { day: '2-digit', month: '2-digit' }));
            const ts = DB.getTreatsForDate(dateStr);
            counts.push(ts.length);
            cals.push(ts.reduce((s, t) => s + (t.calories || 0), 0));
        }
        if (counts.every(c => c === 0)) return null;
        return this.createBarChart(containerId, labels, [
            { data: cals, label: 'Treat kcal', color: 'rgba(255,71,87,0.7)' }
        ]);
    },

    renderExerciseChart(containerId, days = 14) {
        const labels = [], vols = [];
        for (let i = days - 1; i >= 0; i--) {
            const d = new Date(); d.setDate(d.getDate() - i);
            const dateStr = d.toISOString().split('T')[0];
            labels.push(d.toLocaleDateString('es', { day: '2-digit', month: '2-digit' }));
            const ex = DB.getDailyExerciseSummary(dateStr);
            vols.push(ex.calories || 0);
        }
        if (vols.every(v => v === 0)) return null;
        return this.createBarChart(containerId, labels, [
            { data: vols, label: 'Ejercicio kcal', color: 'rgba(79,172,254,0.7)' }
        ]);
    }
};
