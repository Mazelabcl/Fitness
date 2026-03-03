/* ========================================
   FitTracker — Gamification System
   ======================================== */

const Gamification = {
    ACHIEVEMENTS: [
        { id: 'first_log', name: 'Primer Paso', desc: 'Registra tu primer dato', icon: '🎯', check: () => DB.getBodyMetrics(1).length > 0 || DB.getMealsForDate().length > 0 },
        { id: 'streak_3', name: 'En Racha', desc: '3 días seguidos', icon: '🔥', check: () => DB.getStreakData().currentStreak >= 3 },
        { id: 'streak_7', name: 'Una Semana', desc: '7 días seguidos', icon: '⭐', check: () => DB.getStreakData().currentStreak >= 7 },
        { id: 'streak_14', name: 'Imparable', desc: '14 días seguidos', icon: '💪', check: () => DB.getStreakData().currentStreak >= 14 },
        { id: 'streak_30', name: 'Máquina', desc: '30 días seguidos', icon: '🏆', check: () => DB.getStreakData().currentStreak >= 30 },
        { id: 'supps_perfect', name: 'Disciplinado', desc: 'Todos los suplementos en 1 día', icon: '💊', check: () => DB.getSupplementCompletionForDate().percentage === 100 },
        { id: 'fast_16', name: 'Guerrero', desc: 'Ayuno de 16+ horas', icon: '⏱️', check: () => DB.getFasting().history.some(h => h.durationHours >= 16) },
        { id: 'fast_24', name: 'Espartano', desc: 'Ayuno de 24+ horas', icon: '🛡️', check: () => DB.getFasting().history.some(h => h.durationHours >= 24) },
        { id: 'protein_goal', name: 'Proteína Max', desc: 'Meta de proteína alcanzada', icon: '🥩', check: () => DB.getDailyNutritionSummary().protein >= DB.getSettings().dailyProteinGoal },
        { id: 'photo_first', name: 'Fotógrafo', desc: 'Primera comida con foto', icon: '📸', check: () => DB.getMealsForDate().length > 0 },
        { id: 'zero_treats', name: 'Voluntad de Hierro', desc: 'Un día sin treats', icon: '🧘', check: () => { const t = DB.getDailyTreatSummary(); return t.count === 0 && DB.getMealsForDate().length > 0; } },
    ],

    BLOCK_CELEBRATIONS: {
        morning: {
            titles: ['🌅 ¡Bloque Mañana Completo!', '☀️ ¡Despertar de Campeón!', '🌅 ¡Arrancaste perfecto!', '💥 ¡Energía matutina activada!'],
            tips: [
                '🦠 Probiotix + Cordyceps en ayunas = combo de energía + digestión. Gut sano = mejor ánimo.',
                '🍄 Cordyceps aumenta la producción de ATP (energía celular). Atletas de élite lo usan para resistencia aeróbica.',
                '🦠 El 70% de tu sistema inmune está en tu intestino. Los probióticos son tu primera línea de defensa.',
                '🍄 Los monjes tibetanos descubrieron el Cordyceps cuando notaron que sus yaks tenían más energía al comerlo en las montañas.',
                '🦠 Los probióticos producen vitaminas B y K en tu intestino. ¡Tu microbioma es como una fábrica interna!',
                '☀️ Tomar suplementos a la misma hora cada día crea un hábito neurológico. Tu cerebro ya asocia esta rutina con energía.',
                '🍄 Cordyceps mejora la utilización de oxígeno hasta un 7%. Más oxígeno = mejor rendimiento en el gym.',
                '🧠 El eje intestino-cerebro es bidireccional: bacterias sanas producen el 95% de tu serotonina.',
            ]
        },
        meal: {
            titles: ['🍳 ¡Bloque Comida Completo!', '💪 ¡Nutrición Completa!', '🔥 ¡Arsenal Nutritivo Activado!', '⚡ ¡Fuel Premium Cargado!'],
            tips: [
                '🐟 Omega 3 + Multivitamínico con comida = absorción máxima. Las vitaminas liposolubles necesitan grasa.',
                '✨ El colágeno que tomaste tarda 4-8 semanas en mostrar resultados. ¡La constancia es clave!',
                '🌿 Spirulina es 65% proteína completa. NASA la estudia como alimento para misiones espaciales.',
                '💪 La creatina no solo es para músculo — estudios muestran mejora cognitiva de 5-15% en tareas de memoria.',
                '🐟 Tu cerebro es 60% grasa. El DHA del Omega 3 es el bloque constructor principal de la materia gris.',
                '✨ Desde los 25 años pierdes ~1% de colágeno al año. A los 40, has perdido ~15%. ¡Estás compensando!',
                '🌿 La ficocianina de la spirulina es un potente antioxidante y antiinflamatorio natural.',
                '💊 Las vitaminas del grupo B se agotan con estrés. Tu multi las repone para mantener energía y concentración.',
            ]
        },
        night: {
            titles: ['🌙 ¡Bloque Noche Completo!', '😴 ¡Preparado para Dormir!', '🌟 ¡Noche de Recuperación!', '✨ ¡Modo Reparación Activado!'],
            tips: [
                '🧲 Magnesio + Triptófano → Serotonina → Melatonina. Activaste tu cascada natural del sueño.',
                '🍄 Reishi reduce cortisol (estrés). Cortisol bajo = mejor quema de grasa nocturna.',
                '🦁 Melena de León estimula el NGF mientras duermes. Tu cerebro se repara y fortalece.',
                '😴 El triptófano es aminoácido esencial que solo obtienes de la dieta. Materia prima para serotonina asegurada.',
                '🍄 El Reishi se llama "hongo de la inmortalidad" en la medicina china. Lleva 2000+ años de uso documentado.',
                '🦁 Estudios muestran que Melena de León puede estimular la regeneración de nervios periféricos dañados.',
                '🧲 El magnesio activa 300+ enzimas en tu cuerpo. Sin él, tus músculos no pueden relajarse correctamente.',
                '🌙 Tu hormona de crecimiento se libera durante el sueño profundo. Estos suplementos optimizan esa fase.',
            ]
        }
    },

    checkAchievements() {
        const unlocked = DB._get(DB.KEYS.ACHIEVEMENTS) || [];
        const newlyUnlocked = [];
        this.ACHIEVEMENTS.forEach(ach => {
            if (!unlocked.includes(ach.id)) {
                try { if (ach.check()) { unlocked.push(ach.id); newlyUnlocked.push(ach); } } catch { }
            }
        });
        if (newlyUnlocked.length > 0) DB._set(DB.KEYS.ACHIEVEMENTS, unlocked);
        return newlyUnlocked;
    },

    getAchievementStatus() {
        const unlocked = DB._get(DB.KEYS.ACHIEVEMENTS) || [];
        return this.ACHIEVEMENTS.map(ach => ({ ...ach, unlocked: unlocked.includes(ach.id) }));
    },

    getCelebrationForBlock(blockName) {
        const block = this.BLOCK_CELEBRATIONS[blockName];
        if (!block) return null;
        const title = block.titles[Math.floor(Math.random() * block.titles.length)];
        // Track shown tips to avoid repeats
        const shownKey = `ft_shown_tips_${blockName}`;
        let shown = [];
        try { shown = JSON.parse(localStorage.getItem(shownKey)) || []; } catch { }
        const availableIndices = block.tips.map((_, i) => i).filter(i => !shown.includes(i));
        let tipIdx;
        if (availableIndices.length === 0) {
            shown = [];
            tipIdx = Math.floor(Math.random() * block.tips.length);
        } else {
            tipIdx = availableIndices[Math.floor(Math.random() * availableIndices.length)];
        }
        shown.push(tipIdx);
        localStorage.setItem(shownKey, JSON.stringify(shown));
        return { title, tip: block.tips[tipIdx], blockName };
    },

    getMotivationalMessage(completionPct) {
        if (completionPct === 100) return ['¡Día perfecto! 💯', '¡Eres una máquina! 🔥', '¡Completaste todo! 🏆'][Math.floor(Math.random() * 3)];
        if (completionPct >= 75) return '¡Casi completo! 💪 Sigue así';
        if (completionPct >= 50) return 'Vas por la mitad, ¡no pares! 🚀';
        if (completionPct > 0) return 'Buen comienzo, ¡sigue! ✨';
        return '¡Empieza tu día! 🎯';
    }
};
