/* ========================================
   FitTracker — Supabase Integration
   Auth + Cloud Sync (bidirectional merge)
   ======================================== */

const Cloud = {
    client: null,
    user: null,
    _syncTimer: null,
    _syncPending: false,

    init() {
        if (!CONFIG.SUPABASE_URL || !CONFIG.SUPABASE_ANON_KEY) return false;
        try {
            this.client = supabase.createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY);
            return true;
        } catch (e) {
            console.error('Supabase init error:', e);
            return false;
        }
    },

    isConfigured() {
        return !!(CONFIG.SUPABASE_URL && CONFIG.SUPABASE_ANON_KEY);
    },

    // ========== AUTH ==========
    async register(email, password) {
        if (!this.client) throw new Error('Cloud no configurado');
        const { data, error } = await this.client.auth.signUp({
            email,
            password,
            options: {
                // Use the current app URL so confirmation links work on any domain (Replit, custom, etc.)
                emailRedirectTo: window.location.origin
            }
        });
        if (error) throw new Error(error.message);
        this.user = data.user;
        return data;
    },

    async login(email, password) {
        if (!this.client) throw new Error('Cloud no configurado');
        const { data, error } = await this.client.auth.signInWithPassword({ email, password });
        if (error) throw new Error(error.message);
        this.user = data.user;
        await this.pullData();
        return data;
    },

    async logout() {
        if (!this.client) return;
        await this.client.auth.signOut();
        this.user = null;
    },

    async getSession() {
        if (!this.client) return null;
        const { data } = await this.client.auth.getSession();
        if (data?.session?.user) {
            this.user = data.session.user;
            // Pull cloud data on every session restore — this is what keeps devices in sync
            await this.pullData();
        }
        return data?.session;
    },

    async resetPassword(email) {
        if (!this.client) throw new Error('Cloud no configurado');
        const { error } = await this.client.auth.resetPasswordForEmail(email, {
            redirectTo: window.location.origin
        });
        if (error) throw new Error(error.message);
    },

    // ========== DATA SYNC ==========

    // Pull cloud data and MERGE into localStorage (non-destructive)
    async pullData() {
        if (!this.client || !this.user) return false;
        try {
            const { data, error } = await this.client
                .from('user_data')
                .select('data, updated_at')
                .eq('user_id', this.user.id)
                .single();

            if (error && error.code !== 'PGRST116') {
                console.error('Pull error:', error);
                return false;
            }

            if (data?.data) {
                this._mergeCloudIntoLocal(data.data);
                console.log('✅ Data pulled and merged from cloud');
                return true;
            }
            return false;
        } catch (e) {
            console.error('Pull error:', e);
            return false;
        }
    },

    // Push all localStorage data → cloud
    async pushData() {
        if (!this.client || !this.user) return false;
        try {
            const payload = {};
            Object.values(DB.KEYS).forEach(key => {
                const v = localStorage.getItem(key);
                if (v) payload[key] = v;
            });

            const { error } = await this.client
                .from('user_data')
                .upsert({
                    user_id: this.user.id,
                    data: payload,
                    updated_at: new Date().toISOString()
                }, { onConflict: 'user_id' });

            if (error) {
                console.error('Push error:', error);
                return false;
            }
            console.log('✅ Data pushed to cloud');
            return true;
        } catch (e) {
            console.error('Push error:', e);
            return false;
        }
    },

    // Bidirectional: pull (merge) → push merged result
    async forceSync() {
        clearTimeout(this._syncTimer);
        this._syncPending = false;
        const pulled = await this.pullData();
        const pushed = await this.pushData();
        return pulled || pushed;
    },

    // Debounced push — called after every DB._set()
    schedulePush() {
        if (!this.client || !this.user) return;
        this._syncPending = true;
        clearTimeout(this._syncTimer);
        this._syncTimer = setTimeout(() => {
            if (this._syncPending) {
                this._syncPending = false;
                this.pushData();
            }
        }, 3000);
    },

    // ========== MERGE LOGIC ==========
    // Merges cloud data into localStorage without destroying local data.
    // Strategy: take the UNION of all entries from both sources.
    _mergeCloudIntoLocal(cloudData) {
        const savedApiKey = DB.getSettings().apiKey;

        Object.entries(cloudData).forEach(([key, cloudStr]) => {
            if (!cloudStr) return;
            const localStr = localStorage.getItem(key);

            if (!localStr) {
                // Nothing local — take cloud as-is
                localStorage.setItem(key, cloudStr);
                return;
            }

            try {
                const merged = this._mergeValue(key, cloudStr, localStr);
                localStorage.setItem(key, merged);
            } catch (e) {
                // On any parse error, prefer the cloud version (more likely authoritative)
                console.warn('Merge error for key', key, '— using cloud version:', e);
                localStorage.setItem(key, cloudStr);
            }
        });

        // Always preserve local API key (never synced to cloud for security)
        const merged = DB.getSettings();
        if (!merged.apiKey && savedApiKey) {
            DB.saveSettings({ apiKey: savedApiKey });
        }
    },

    _mergeValue(key, cloudStr, localStr) {
        const cloud = JSON.parse(cloudStr);
        const local = JSON.parse(localStr);

        // --- Date-keyed objects: { "2026-03-04": [...] } ---
        // Used by: meals, treats, exercises, habits, supplements
        if (this._isDateKeyed(cloud) && this._isDateKeyed(local)) {
            const merged = { ...cloud };
            for (const [date, entries] of Object.entries(local)) {
                if (!merged[date]) {
                    merged[date] = entries;
                    continue;
                }
                if (Array.isArray(entries) && Array.isArray(merged[date])) {
                    // Union by id
                    const ids = new Set(merged[date].map(e => e.id).filter(Boolean));
                    const newEntries = entries.filter(e => !ids.has(e.id));
                    merged[date] = [...merged[date], ...newEntries];
                } else if (typeof entries === 'object' && !Array.isArray(entries)) {
                    // Supplements format: { suppId: timestamp } — union keys
                    merged[date] = { ...entries, ...merged[date] }; // cloud wins per supp (more recent toggle)
                }
            }
            return JSON.stringify(merged);
        }

        // --- Fasting: { active, startTime, history: [...] } ---
        if (cloud && typeof cloud === 'object' && Array.isArray(cloud.history)) {
            const cloudHist = cloud.history || [];
            const localHist = local.history || [];
            const seen = new Set(cloudHist.map(h => h.date + '_' + h.durationHours));
            const extra = localHist.filter(h => !seen.has(h.date + '_' + h.durationHours));
            const history = [...cloudHist, ...extra]
                .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
                .slice(0, 30);
            // Active state: take the one that has an active fast (either device might have started one)
            const active = cloud.active || local.active;
            const startTime = cloud.active ? cloud.startTime : (local.active ? local.startTime : null);
            return JSON.stringify({ active, startTime, history });
        }

        // --- Simple arrays: body_metrics, glucose, recipes ---
        if (Array.isArray(cloud) && Array.isArray(local)) {
            const ids = new Set(cloud.map(e => e.id || e.timestamp).filter(Boolean));
            const extra = local.filter(e => !ids.has(e.id || e.timestamp));
            const merged = [...cloud, ...extra];
            if (merged.length && merged[0]?.date) {
                merged.sort((a, b) => (b.date || b.timestamp || '').localeCompare(a.date || a.timestamp || ''));
            }
            return JSON.stringify(merged);
        }

        // --- Settings object ---
        if (key === DB.KEYS.SETTINGS) {
            // Merge: local wins for most fields (user's active device preferences)
            const mergedSettings = { ...cloud, ...local };
            // Take the richer custom habits list
            if (cloud.customHabits && local.customHabits) {
                mergedSettings.customHabits = local.customHabits.length >= cloud.customHabits.length
                    ? local.customHabits : cloud.customHabits;
            }
            // Take the richer supplement defs (if user customized on one device)
            if (cloud.supplementDefs && local.supplementDefs) {
                mergedSettings.supplementDefs = local.supplementDefs.length >= cloud.supplementDefs.length
                    ? local.supplementDefs : cloud.supplementDefs;
            }
            return JSON.stringify(mergedSettings);
        }

        // --- Streaks: take the max values ---
        if (key === DB.KEYS.STREAKS) {
            return JSON.stringify({
                currentStreak: Math.max(cloud.currentStreak || 0, local.currentStreak || 0),
                longestStreak: Math.max(cloud.longestStreak || 0, local.longestStreak || 0),
                lastLogDate: (cloud.lastLogDate || '') > (local.lastLogDate || '')
                    ? cloud.lastLogDate : local.lastLogDate
            });
        }

        // Default: cloud wins (achievements etc.)
        return cloudStr;
    },

    // Returns true if the object's keys look like dates: "2026-03-04"
    _isDateKeyed(obj) {
        if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return false;
        const keys = Object.keys(obj);
        if (keys.length === 0) return false;
        return keys.slice(0, 5).every(k => /^\d{4}-\d{2}-\d{2}$/.test(k));
    }
};
