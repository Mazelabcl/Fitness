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
        // Gather all user data for context
        const context = AI._buildUserContext();
        const response = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
            body: JSON.stringify({
                model: 'gpt-4o-mini',
                messages: [
                    {
                        role: 'system', content: `Eres un coach de salud y fitness personalizado. Tienes acceso a TODOS los datos del usuario. Responde en español naturalmente, con emojis. Sé directo, útil y motivador. Da consejos basados en los datos reales.

DATOS DEL USUARIO:
${context}

Reglas:
- Basa tus respuestas en los datos reales del usuario
- Si detectas patrones (buenos o malos), menciónalos
- Da consejos específicos y accionables
- Sé honesto pero empático
- Usa los datos para personalizar cada respuesta
- Si no tienes datos suficientes para responder algo, dilo`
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
        return ctx;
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
