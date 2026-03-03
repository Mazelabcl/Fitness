/* ========================================
   FitTracker — Supabase Integration
   Auth + Cloud Sync
   ======================================== */

const Cloud = {
    client: null,
    user: null,
    _syncTimer: null,
    _syncPending: false,

    // Initialize Supabase client from CONFIG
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
        const { data, error } = await this.client.auth.signUp({ email, password });
        if (error) throw new Error(error.message);
        this.user = data.user;
        return data;
    },

    async login(email, password) {
        if (!this.client) throw new Error('Cloud no configurado');
        const { data, error } = await this.client.auth.signInWithPassword({ email, password });
        if (error) throw new Error(error.message);
        this.user = data.user;
        // Pull cloud data after login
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
        }
        return data?.session;
    },

    async resetPassword(email) {
        if (!this.client) throw new Error('Cloud no configurado');
        const { error } = await this.client.auth.resetPasswordForEmail(email);
        if (error) throw new Error(error.message);
    },

    // ========== DATA SYNC ==========

    // Pull all data from cloud → localStorage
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

            if (data && data.data) {
                const cloudData = data.data;
                const localSettings = DB.getSettings();
                Object.entries(cloudData).forEach(([key, value]) => {
                    localStorage.setItem(key, value);
                });
                // Preserve local API key if cloud doesn't have one
                const mergedSettings = DB.getSettings();
                if (!mergedSettings.apiKey && localSettings.apiKey) {
                    DB.saveSettings({ apiKey: localSettings.apiKey });
                }
                console.log('✅ Data pulled from cloud');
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

    // Debounced sync — called after every _set()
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

    // Force immediate sync
    async forceSync() {
        clearTimeout(this._syncTimer);
        this._syncPending = false;
        return await this.pushData();
    }
};
