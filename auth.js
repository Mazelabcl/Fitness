/* ========================================
   FitTracker — Auth UI Controller
   Clean login/register for end users
   ======================================== */

const AuthUI = {
    async init() {
        // If Supabase is not configured (admin hasn't set CONFIG), go straight to offline
        if (!Cloud.isConfigured()) {
            this.showApp();
            return;
        }

        if (Cloud.init()) {
            // Try to restore existing session
            const session = await Cloud.getSession();
            if (session) {
                this.showApp();
                return;
            }
            this.showAuth();
        } else {
            this.showApp(); // Fallback to offline
        }
    },

    showAuth() {
        document.getElementById('auth-screen').style.display = 'flex';
        document.getElementById('app').style.display = 'none';
        this.hideError();
    },

    showLoading(msg) {
        document.getElementById('auth-form').style.display = 'none';
        const el = document.getElementById('auth-loading');
        el.style.display = 'block';
        const label = el.querySelector('div:last-child');
        if (label && msg) label.textContent = msg;
    },

    hideLoading() {
        document.getElementById('auth-form').style.display = 'block';
        document.getElementById('auth-loading').style.display = 'none';
    },

    showError(msg) {
        const el = document.getElementById('auth-error');
        if (el) { el.textContent = msg; el.style.display = 'block'; }
    },

    hideError() {
        const el = document.getElementById('auth-error');
        if (el) el.style.display = 'none';
    },

    async login() {
        const email = document.getElementById('auth-email')?.value?.trim();
        const password = document.getElementById('auth-password')?.value;
        if (!email || !password) { this.showError('Completa email y contraseña'); return; }

        this.showLoading('Iniciando sesión...');
        try {
            await Cloud.login(email, password);
            this.showApp();
        } catch (e) {
            this.hideLoading();
            const msg = e.message.includes('Invalid login') ? 'Email o contraseña incorrectos' :
                e.message.includes('Email not confirmed') ? 'Confirma tu email primero (revisa tu bandeja)' :
                    e.message;
            this.showError(msg);
        }
    },

    async register() {
        const email = document.getElementById('auth-email')?.value?.trim();
        const password = document.getElementById('auth-password')?.value;
        if (!email || !password) { this.showError('Completa email y contraseña'); return; }
        if (password.length < 6) { this.showError('Mínimo 6 caracteres en la contraseña'); return; }

        this.showLoading('Creando cuenta...');
        try {
            const data = await Cloud.register(email, password);
            if (data.session) {
                // Auto-confirmed
                this.showApp();
            } else {
                // Email confirmation required — try logging in directly in case confirmation is disabled
                try {
                    await Cloud.login(email, password);
                    this.showApp();
                    return;
                } catch (_) { /* confirmation truly required, show message */ }
                this.hideLoading();
                document.getElementById('auth-form').innerHTML = `
                    <div style="text-align:center;padding:20px">
                        <div style="font-size:3rem;margin-bottom:12px">📧</div>
                        <div style="font-weight:700;font-size:1.1rem;margin-bottom:8px">¡Cuenta creada!</div>
                        <div style="color:var(--text-secondary);font-size:0.85rem;margin-bottom:8px">
                            Revisa tu email <strong>${email}</strong> y haz clic en el enlace de confirmación.
                        </div>
                        <div style="font-size:0.75rem;color:var(--text-muted);margin-bottom:20px;padding:8px;background:rgba(255,255,255,0.05);border-radius:8px">
                            💡 Si el link no funciona, ve a tu proyecto en Supabase → Authentication → Settings → Email y desactiva "Confirm email"
                        </div>
                        <button class="btn btn-primary btn-block" onclick="location.reload()">Ya confirmé / Iniciar sesión</button>
                    </div>
                `;
            }
        } catch (e) {
            this.hideLoading();
            const msg = e.message.includes('already registered') ? 'Este email ya está registrado' :
                e.message;
            this.showError(msg);
        }
    },

    async forgotPassword() {
        const email = document.getElementById('auth-email')?.value?.trim();
        if (!email) { this.showError('Escribe tu email primero'); return; }

        this.showLoading('Enviando...');
        try {
            await Cloud.resetPassword(email);
            this.hideLoading();
            document.getElementById('auth-form').innerHTML = `
                <div style="text-align:center;padding:20px">
                    <div style="font-size:3rem;margin-bottom:12px">📧</div>
                    <div style="font-weight:700;font-size:1.1rem;margin-bottom:8px">Email enviado</div>
                    <div style="color:var(--text-secondary);font-size:0.85rem;margin-bottom:20px">
                        Si existe una cuenta con <strong>${email}</strong>, recibirás un enlace para restablecer tu contraseña.
                    </div>
                    <button class="btn btn-primary btn-block" onclick="location.reload()">Volver al login</button>
                </div>
            `;
        } catch (e) {
            this.hideLoading();
            this.showError(e.message);
        }
    },

    showApp() {
        document.getElementById('auth-screen').style.display = 'none';
        document.getElementById('app').style.display = 'block';
        App.init();

        // Show cloud badge if logged in
        if (Cloud.user) {
            const existing = document.getElementById('cloud-badge');
            if (existing) existing.remove();
            const badge = document.createElement('div');
            badge.id = 'cloud-badge';
            badge.className = 'cloud-badge';
            badge.innerHTML = `<span style="font-size:0.65rem">☁️</span>`;
            badge.title = Cloud.user.email;
            badge.onclick = () => AuthUI.showAccountMenu();
            document.querySelector('.top-bar-right')?.prepend(badge);
        }
    },

    showAccountMenu() {
        App.openModal(`<div class="modal-handle"></div>
            <h2 class="modal-title">👤 Mi Cuenta</h2>
            <div class="card" style="padding:12px;margin-bottom:12px">
                <div style="font-size:0.75rem;color:var(--text-muted)">Email</div>
                <div style="font-weight:600;font-size:0.95rem">${Cloud.user?.email || ''}</div>
            </div>
            <button class="btn btn-primary btn-block btn-sm" onclick="AuthUI.syncNow()">🔄 Sincronizar ahora</button>
            <div id="sync-status" style="text-align:center;font-size:0.75rem;color:var(--text-muted);margin:8px 0"></div>
            <button class="btn btn-block btn-sm" onclick="AuthUI.doLogout()" style="background:none;border:1px solid rgba(255,71,87,0.3);color:var(--accent-red);margin-top:8px">Cerrar sesión</button>
            <div style="text-align:center;margin-top:12px;font-size:0.6rem;color:var(--text-muted)">v${CONFIG.VERSION}</div>
        `);
    },

    async syncNow() {
        const status = document.getElementById('sync-status');
        if (status) status.textContent = '⏳ Sincronizando...';
        const ok = await Cloud.forceSync();
        if (status) status.textContent = ok ? '✅ Sincronizado ' + new Date().toLocaleTimeString() : '❌ Error al sincronizar';
    },

    async doLogout() {
        await Cloud.logout();
        App.closeModal();
        location.reload();
    }
};

// ========== AUTO-INIT ==========
document.addEventListener('DOMContentLoaded', () => {
    AuthUI.init();
});
