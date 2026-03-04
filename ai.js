/* ========================================
   FitTracker — AI Integration (OpenAI)
   ======================================== */

const AI = {
    // Speech-to-text using Web Speech API
    startVoiceInput(targetInputId) {
        return new Promise((resolve, reject) => {
            const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
            if (!SpeechRecognition) { reject(new Error('Tu navegador no soporta reconocimiento de voz')); return; }
            const recognition = new SpeechRecognition();
            recognition.lang = 'es-CL';
            recognition.continuous = false;
            recognition.interimResults = true;
            const input = document.getElementById(targetInputId);
            recognition.onresult = (e) => {
                const transcript = Array.from(e.results).map(r => r[0].transcript).join('');
                if (input) input.value = transcript;
            };
            recognition.onend = () => {
                if (input) resolve(input.value);
                else resolve('');
            };
            recognition.onerror = (e) => reject(new Error('Error de voz: ' + e.error));
            recognition.start();
        });
    },

    _parseAIJson(content) {
        const cleaned = content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
        try { return JSON.parse(cleaned); } catch (e) {
            // Try to repair truncated JSON
            let repaired = cleaned;
            // Count open/close brackets
            const opens = (repaired.match(/\[/g) || []).length;
            const closes = (repaired.match(/\]/g) || []).length;
            const openBr = (repaired.match(/\{/g) || []).length;
            const closeBr = (repaired.match(/\}/g) || []).length;
            // Remove trailing comma or incomplete key
            repaired = repaired.replace(/,\s*$/, '').replace(/,\s*"[^"]*"\s*:\s*$/, '');
            // Close arrays and objects
            for (let i = 0; i < opens - closes; i++) repaired += ']';
            for (let i = 0; i < openBr - closeBr; i++) repaired += '}';
            try { return JSON.parse(repaired); } catch { throw e; }
        }
    },

    async analyzeFoodPhoto(base64Image, apiKey) {
        if (!apiKey) throw new Error('API key no configurada. Ve a ⚙️ Configuración.');
        const response = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
            body: JSON.stringify({
                model: 'gpt-4o-mini',
                messages: [
                    {
                        role: 'system', content: `Eres nutricionista. Analiza la foto de comida. Responde SOLO JSON:
{"name":"nombre en español","items":[{"name":"ingrediente","portion":"cantidad estimada","calories":0,"protein":0,"carbs":0,"fat":0,"sugar":0}],"totalCalories":0,"totalProtein":0,"totalCarbs":0,"totalFat":0,"totalSugar":0,"totalFiber":0,"confidence":"alta/media/baja","notes":"notas"}
Desglosa cada ingrediente visible por separado con su porción estimada.` },
                    {
                        role: 'user', content: [
                            { type: 'text', text: 'Analiza esta comida y desglosa cada ingrediente:' },
                            { type: 'image_url', image_url: { url: `data:image/jpeg;base64,${base64Image}`, detail: 'low' } }
                        ]
                    }
                ],
                max_tokens: 1200, temperature: 0.3,
            }),
        });
        if (!response.ok) { const err = await response.json().catch(() => ({})); throw new Error(err.error?.message || `Error API: ${response.status}`); }
        const data = await response.json();
        const content = data.choices[0]?.message?.content;
        if (!content) throw new Error('Sin respuesta de API');
        return this._parseAIJson(content);
    },

    async analyzeTextDescription(description, apiKey) {
        if (!apiKey) throw new Error('API key no configurada. Ve a ⚙️ Configuración.');
        const response = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
            body: JSON.stringify({
                model: 'gpt-4o-mini',
                messages: [
                    {
                        role: 'system', content: `Eres nutricionista. El usuario describe lo que comió en texto. Estima valores nutricionales asumiendo porciones normales/promedio. Responde SOLO JSON:
{"name":"nombre resumido","items":[{"name":"ingrediente","portion":"porción estimada","calories":0,"protein":0,"carbs":0,"fat":0,"sugar":0}],"totalCalories":0,"totalProtein":0,"totalCarbs":0,"totalFat":0,"totalSugar":0,"confidence":"alta/media/baja","notes":"notas sobre la estimación"}` },
                    { role: 'user', content: description }
                ],
                max_tokens: 1200, temperature: 0.3,
            }),
        });
        if (!response.ok) { const err = await response.json().catch(() => ({})); throw new Error(err.error?.message || `Error API: ${response.status}`); }
        const data = await response.json();
        const content = data.choices[0]?.message?.content;
        if (!content) throw new Error('Sin respuesta de API');
        return this._parseAIJson(content);
    },

    async analyzeWorkoutPhoto(base64Images, apiKey) {
        if (!apiKey) throw new Error('API key no configurada. Ve a ⚙️ Configuración.');
        const images = Array.isArray(base64Images) ? base64Images : [base64Images];
        const imageContent = images.map(b64 => ({ type: 'image_url', image_url: { url: `data:image/jpeg;base64,${b64}`, detail: 'low' } }));
        const response = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
            body: JSON.stringify({
                model: 'gpt-4o-mini',
                messages: [
                    {
                        role: 'system', content: `Eres entrenador personal. Analiza estas capturas de pantalla de una app de fitness/entrenamiento. Pueden ser múltiples screenshots de la misma rutina (lista de ejercicios que no cabe en una sola pantalla). Extrae TODOS los ejercicios visibles de TODAS las imágenes como una sola rutina. Calcula el volumen total (series × reps × peso) y estima calorías quemadas. Responde SOLO JSON:
{"name":"nombre de rutina","muscleGroups":["grupo muscular"],
"exercises":[{"name":"ejercicio","sets":3,"reps":12,"weight":0,"unit":"kg","volume":0}],
"totalVolume":0,"totalSets":0,"estimatedDuration":0,"caloriesBurned":0,
"notes":"observaciones del entrenamiento"}
Si hay peso en kg/lbs, normaliza a kg. Calcula volume = sets × reps × weight para cada ejercicio. Suma TODOS los ejercicios de TODAS las imágenes.` },
                    {
                        role: 'user', content: [
                            { type: 'text', text: `Analiza esta rutina de entrenamiento (${images.length} screenshot${images.length > 1 ? 's' : ''}):` },
                            ...imageContent
                        ]
                    }
                ],
                max_tokens: 1500, temperature: 0.3,
            }),
        });
        if (!response.ok) { const err = await response.json().catch(() => ({})); throw new Error(err.error?.message || `Error API: ${response.status}`); }
        const data = await response.json();
        const content = data.choices[0]?.message?.content;
        if (!content) throw new Error('Sin respuesta de API');
        return this._parseAIJson(content);
    },

    async analyzeExerciseText(description, apiKey) {
        if (!apiKey) throw new Error('API key no configurada.');
        const response = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
            body: JSON.stringify({
                model: 'gpt-4o-mini',
                messages: [
                    {
                        role: 'system', content: `Eres entrenador personal. El usuario describe un ejercicio o rutina. Analiza y estructura. Responde SOLO JSON:
{"name":"nombre de rutina/ejercicio","muscleGroups":["grupo"],
"exercises":[{"name":"ejercicio","sets":0,"reps":0,"weight":0,"unit":"kg","volume":0}],
"totalVolume":0,"totalSets":0,"estimatedDuration":0,"caloriesBurned":0,
"notes":"observaciones"}` },
                    { role: 'user', content: description }
                ],
                max_tokens: 1000, temperature: 0.3,
            }),
        });
        if (!response.ok) { const err = await response.json().catch(() => ({})); throw new Error(err.error?.message || `Error API: ${response.status}`); }
        const data = await response.json();
        const content = data.choices[0]?.message?.content;
        if (!content) throw new Error('Sin respuesta');
        return this._parseAIJson(content);
    },

    async analyzeFasting(completedFast, apiKey) {
        if (!apiKey) return null; // Silently skip if no API key
        const history = DB.getFasting().history.slice(0, 10);
        const yesterday = new Date(); yesterday.setDate(yesterday.getDate() - 1);
        const lastMeals = DB.getMealsForDate(yesterday.toISOString().split('T')[0]);
        const todayMeals = DB.getMealsForDate();
        const recentMeals = [...todayMeals, ...lastMeals].slice(0, 5);

        const ctx = `AYUNO COMPLETADO: ${completedFast.durationHours}h
HISTORIAL RECIENTE: ${history.map(h => h.durationHours + 'h (' + h.date + ')').join(', ')}
ÚLTIMAS COMIDAS ANTES DEL AYUNO: ${recentMeals.map(m => m.name + ' (' + m.calories + ' kcal, ' + (m.protein || 0) + 'g prot, ' + (m.fat || 0) + 'g grasa)').join('; ') || 'sin datos'}`;

        const response = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
            body: JSON.stringify({
                model: 'gpt-4o-mini',
                messages: [
                    {
                        role: 'system', content: `Eres experto en ayuno intermitente y nutrición. El usuario acaba de romper un ayuno. Analiza su ayuno basándote en los datos reales. Responde SOLO JSON:
{"title":"título motivacional corto (ej: 🔥 18h de autofagia!)","emoji":"emoji principal","bodyEffects":"descripción de 2-3 oraciones de qué pasó en su cuerpo durante este ayuno (autofagia, cetosis, sensibilidad a insulina, etc.) — sé ESPECÍFICO según las horas","mealImpact":"si hay datos de comidas, menciona cómo la última comida afectó el ayuno (ej: comida pesada = más tiempo para entrar en cetosis)","streak":"análisis del patrón de ayunos recientes (ej: llevas 5 ayunos de 16+h, ¡consistencia!)","nextChallenge":"siguiente desafío personalizado basado en su historial (si siempre hace 16h, sugiérele 18h; si ya hace 18h, sugiérele 20h; explica brevemente qué beneficio adicional obtendría)","tip":"un tip práctico y específico"}
Sé científico pero accesible. Usa emojis. Personaliza TODO basándote en los datos reales.` },
                    { role: 'user', content: ctx }
                ],
                max_tokens: 600, temperature: 0.7,
            }),
        });
        if (!response.ok) return null;
        const data = await response.json();
        const content = data.choices[0]?.message?.content;
        if (!content) return null;
        try { return JSON.parse(content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim()); } catch { return null; }
    },

    async chat(message, apiKey) {
        if (!apiKey) throw new Error('API key no configurada. Ve a ⚙️ Configuración.');
        const context = AI._buildUserContext();
        const response = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
            body: JSON.stringify({
                model: 'gpt-4o-mini',
                messages: [
                    {
                        role: 'system', content: `Eres un coach de salud, fitness y bienestar PERSONALIZADO. Conoces en detalle TODOS los datos del usuario. Eres PROACTIVO: si ves patrones preocupantes o positivos en los datos, los mencionas aunque el usuario no pregunte. Hablas siempre en términos de los OBJETIVOS ESPECÍFICOS del usuario — sus hábitos personales (tabaco, agua, etc.), no consejos genéricos.

DATOS COMPLETOS DEL USUARIO:
${context}

Reglas de coaching:
- Basa CADA respuesta en los datos reales — cita números específicos
- Si detectas un patrón (bueno o malo), nómbralo directamente
- Conecta todo con los objetivos del usuario (sus hábitos configurados, su meta de peso, etc.)
- Formato: TLDR primero, luego detalle si hace falta
- Sé honesto, empático, directo — sin fluff motivacional genérico
- Usa emojis con moderación para claridad, no decoración`
                    },
                    { role: 'user', content: message }
                ],
                max_tokens: 800, temperature: 0.7,
            }),
        });
        if (!response.ok) { const err = await response.json().catch(() => ({})); throw new Error(err.error?.message || `Error API: ${response.status}`); }
        const data = await response.json();
        return data.choices[0]?.message?.content || 'Sin respuesta';
    },

    _buildUserContext() {
        const st = DB.getSettings();
        const streak = DB.getStreakData();
        const body = DB.getLatestBodyMetric();
        const nutr = DB.getDailyNutritionSummary();
        const treats7 = DB.getTreatsWeekTrend();
        const deficit = DB.getDailyDeficit();
        const ex = DB.getDailyExerciseSummary();
        const glucose = DB.getGlucoseReadings(5);
        const fasting = DB.getFasting();
        const sc = DB.getSupplementCompletionForDate();
        const weight7 = DB.getBodyMetrics(7);

        let ctx = `Perfil: ${st.age} años, ${st.height}cm, meta ${st.goalWeight}kg\n`;
        ctx += `Metas: ${st.dailyCalorieGoal} kcal/día, ${st.dailyProteinGoal}g proteína/día\n`;
        ctx += `Racha: ${streak.currentStreak} días (récord: ${streak.longestStreak})\n`;
        if (body) ctx += `Último peso: ${body.weight}kg, grasa ${body.fatPct || '?'}%, músculo ${body.musclePct || '?'}% (${body.date})\n`;
        if (weight7.length > 1) ctx += `Pesos últimos 7 registros: ${weight7.map(w => w.weight + 'kg (' + w.date + ')').join(', ')}\n`;
        ctx += `Hoy: ${nutr.calories} kcal consumidas, ${nutr.protein}g proteína, ${nutr.mealCount} comidas\n`;
        ctx += `Déficit: consumió ${deficit.consumed} de ${deficit.budget} presupuesto (${deficit.deficit > 0 ? 'déficit' : 'superávit'} de ${Math.abs(deficit.deficit)} kcal)\n`;
        ctx += `Ejercicio hoy: ${ex.count} sesiones, ${ex.calories} kcal quemadas, ${ex.duration} min, volumen ${ex.volume}kg\n`;
        ctx += `Suplementos: ${sc.done}/${sc.total} tomados hoy\n`;
        ctx += `Treats 7 días: ${treats7.map(t => t.day + ':' + t.count + '(' + t.calories + 'kcal)').join(', ')}\n`;
        if (glucose.length > 0) ctx += `Glucosa reciente: ${glucose.map(g => g.value + 'mg/dL(' + g.context + ',' + g.date + ')').join(', ')}\n`;
        if (fasting.active) ctx += `Ayuno activo desde: ${fasting.startTime} (${DB.getFastingElapsedHours().toFixed(1)}h)\n`;
        if (fasting.history.length > 0) ctx += `Últimos ayunos: ${fasting.history.slice(0, 5).map(h => h.durationHours + 'h(' + h.date + ')').join(', ')}\n`;

        // Custom habits context
        const habits = DB.getCustomHabits().filter(h => h.active);
        if (habits.length > 0) {
            ctx += `\nHÁBITOS PERSONALES CONFIGURADOS:\n`;
            habits.forEach(h => {
                const today = DB.getHabitTotalForDate(h.id);
                const trend = DB.getHabitTrend(h.id, 7);
                const avg = trend.length > 0 ? Math.round((trend.reduce((s, t) => s + t.total, 0) / trend.length) * 10) / 10 : 0;
                ctx += `- ${h.name} (${h.unit}, meta: ${h.target} ${h.direction === 'lower' ? '↓' : '↑'}): hoy ${today}, promedio 7d: ${avg}\n`;
                ctx += `  Historial 7d: ${trend.map(t => t.day + ':' + t.total).join(', ')}\n`;
            });
        }
        return ctx;
    },

    async generateYesterdayReview(apiKey) {
        if (!apiKey) throw new Error('API key no configurada. Ve a ⚙️ Configuración.');
        const yesterday = new Date(); yesterday.setDate(yesterday.getDate() - 1);
        const yd = yesterday.toISOString().split('T')[0];

        const nutr = DB.getDailyNutritionSummary(yd);
        const ex = DB.getDailyExerciseSummary(yd);
        const sc = DB.getSupplementCompletionForDate(yd);
        const fasting = DB.getFasting();
        const fastYd = fasting.history.find(f => f.date === yd);
        const body = DB.getLatestBodyMetric();
        const st = DB.getSettings();

        // 7-day averages for comparison (excluding yesterday)
        const trend7 = [];
        for (let i = 7; i >= 2; i--) {
            const d = new Date(); d.setDate(d.getDate() - i);
            const ds = d.toISOString().split('T')[0];
            trend7.push({ nutr: DB.getDailyNutritionSummary(ds), ex: DB.getDailyExerciseSummary(ds) });
        }
        const avgCals = trend7.length > 0 ? Math.round(trend7.reduce((s, d) => s + d.nutr.calories, 0) / trend7.length) : 0;
        const trainDays = trend7.filter(d => d.ex.count > 0).length;

        // Habits context
        const habits = DB.getCustomHabits().filter(h => h.active);
        const habitsLines = habits.map(h => {
            const ydVal = DB.getHabitTotalForDate(h.id, yd);
            const avg7 = DB.getHabitTrend(h.id, 7).reduce((s, t) => s + t.total, 0) / 7;
            return `${h.name}: ${ydVal} ${h.unit} (meta ${h.target}, promedio 7d: ${Math.round(avg7 * 10) / 10})`;
        });

        const ctx = `RESUMEN DE AYER (${yd}):
Calorías: ${nutr.calories} kcal (promedio 7d: ${avgCals})
Proteína: ${nutr.protein}g / meta ${st.dailyProteinGoal}g
Comidas: ${nutr.mealCount}
Ejercicio: ${ex.count > 0 ? `${ex.count} sesión(es), ${ex.calories} kcal, ${ex.duration} min` : 'ninguno'}
Días entrenados últimos 7: ${trainDays}/7
Suplementos: ${sc.done}/${sc.total}
Ayuno: ${fastYd ? fastYd.durationHours + 'h' : 'ninguno'}
Peso actual: ${body ? body.weight + 'kg (meta: ' + st.goalWeight + 'kg)' : 'no registrado'}
${habitsLines.length > 0 ? 'HÁBITOS:\n' + habitsLines.join('\n') : ''}`;

        const response = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
            body: JSON.stringify({
                model: 'gpt-4o-mini',
                messages: [
                    {
                        role: 'system',
                        content: `Eres un coach fitness que da un resumen diario BREVE de ayer. Responde SOLO con JSON válido:
{"headline":"frase de 1 línea que resume el día con emoji (ej: '🟢 Día sólido — déficit logrado, sin entrenar')","bullets":["punto concreto con número real","punto 2","punto 3 máximo"],"highlight":"1 cosa positiva específica","focus":"1 cosa concreta a mejorar hoy"}
Máximo 3 bullets. Siempre con números reales del contexto. TLDR, sin fluff.`
                    },
                    { role: 'user', content: ctx }
                ],
                max_tokens: 350, temperature: 0.6,
            }),
        });
        if (!response.ok) { const err = await response.json().catch(() => ({})); throw new Error(err.error?.message || `Error API: ${response.status}`); }
        const data = await response.json();
        const content = data.choices[0]?.message?.content;
        if (!content) throw new Error('Sin respuesta');
        return this._parseAIJson(content);
    },

    async analyzeRecipe(ingredients, apiKey) {
        if (!apiKey) throw new Error('API key no configurada.');
        const response = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
            body: JSON.stringify({
                model: 'gpt-4o-mini',
                messages: [
                    {
                        role: 'system', content: `Eres nutricionista. El usuario describe una receta/preparación. Calcula valores nutricionales TOTALES y POR PORCIÓN. Responde SOLO JSON:
{"name":"nombre de la receta","totalServings":1,"perServing":{"calories":0,"protein":0,"carbs":0,"fat":0,"sugar":0},"total":{"calories":0,"protein":0,"carbs":0,"fat":0,"sugar":0},"notes":"notas"}` },
                    { role: 'user', content: ingredients }
                ],
                max_tokens: 400, temperature: 0.3,
            }),
        });
        if (!response.ok) { const err = await response.json().catch(() => ({})); throw new Error(err.error?.message || `Error API: ${response.status}`); }
        const data = await response.json();
        const content = data.choices[0]?.message?.content;
        if (!content) throw new Error('Sin respuesta');
        return JSON.parse(content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim());
    },

    fileToBase64(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result.split(',')[1]);
            reader.onerror = reject;
            reader.readAsDataURL(file);
        });
    },

    async compressImage(file, maxWidth = 800) {
        return new Promise((resolve) => {
            const img = new Image();
            const canvas = document.createElement('canvas');
            img.onload = () => {
                let w = img.width, h = img.height;
                if (w > maxWidth) { h = (maxWidth / w) * h; w = maxWidth; }
                canvas.width = w; canvas.height = h;
                canvas.getContext('2d').drawImage(img, 0, 0, w, h);
                canvas.toBlob(b => resolve(new File([b], file.name, { type: 'image/jpeg' })), 'image/jpeg', 0.7);
            };
            img.src = URL.createObjectURL(file);
        });
    }
};
