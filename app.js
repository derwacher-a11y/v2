/**
 * Think Different Learner - Core Application Logic
 * Phase 4: Branding, UX-Feinschliff, Dashboard Features
 */

document.addEventListener('DOMContentLoaded', () => {
    loadSettings();
    AuthManager.init();
    initOverlaySystem();
    initPasswordStrength();
    initHapticFeedback();
});

/**
 * Persistenz-Engine Initialisierung (loadSettings)
 */
function loadSettings() {
    ThemeManager.init();
}

/* ==========================================================================
   Haptic Feedback & Micro-Interactions (Phase 4)
   ========================================================================== */
function initHapticFeedback() {
    // Global function available anywhere
    window.triggerHaptic = function() {
        if (navigator.vibrate) {
            navigator.vibrate(50); // Light vibration
        }
    };

    // Auto-bind haptic feedback to all clickable elements
    document.addEventListener('click', (e) => {
        const interactiveEl = e.target.closest('button, .nav-link, .color-btn, .quick-resume-bar, .pomodoro-widget');
        if (interactiveEl) {
            window.triggerHaptic();
        }
    });
}


/* ==========================================================================
   Theme Management (OS Design, Light/Dark, Zoom, Accent, LRS)
   ========================================================================== */
const ThemeManager = {
    init() {
        // 1. Read from localStorage
        const savedMode = localStorage.getItem('user_theme_mode') || 'light';
        const savedDesign = localStorage.getItem('user_os_design') || 'apple';
        const savedZoom = localStorage.getItem('user_zoom_factor') || '1.0';
        const savedAccent = localStorage.getItem('user_accent_color') || '#3b82f6';
        const savedLrs = localStorage.getItem('user_lrs_active') === 'true';

        // 2. Apply immediately to prevent flickering
        this.applyMode(savedMode);
        this.applyDesign(savedDesign);
        this.applyZoom(savedZoom);
        this.applyAccent(savedAccent);
        this.applyLrsState(savedLrs);

        // 3. Update UI Controls
        const toggleDark = document.getElementById('toggle-dark-mode');
        if (toggleDark) toggleDark.checked = (savedMode === 'dark');

        const toggleOs = document.getElementById('toggle-os-design');
        if (toggleOs) toggleOs.checked = (savedDesign === 'material');

        const sliderZoom = document.getElementById('zoom-slider');
        if (sliderZoom) sliderZoom.value = savedZoom;
        
        const toggleLrs = document.getElementById('toggle-lrs-mode');
        if (toggleLrs) toggleLrs.checked = savedLrs;
    },

    applyMode(mode) {
        document.documentElement.setAttribute('data-theme', mode);
        localStorage.setItem('user_theme_mode', mode);
    },

    applyDesign(design) {
        document.body.classList.remove('theme-apple', 'theme-material');
        document.body.classList.add(`theme-${design}`);
        localStorage.setItem('user_os_design', design);
    },

    applyZoom(zoomValue) {
        document.documentElement.style.setProperty('--zoom-factor', zoomValue);
        localStorage.setItem('user_zoom_factor', zoomValue);
        const display = document.getElementById('zoom-value-display');
        if (display) display.innerText = `${parseFloat(zoomValue).toFixed(1)}x`;
    },
    
    applyAccent(hexColor) {
        document.documentElement.style.setProperty('--color-accent', hexColor);
        localStorage.setItem('user_accent_color', hexColor);
        
        // Update active state on color buttons
        document.querySelectorAll('.color-btn').forEach(btn => {
            btn.classList.remove('active');
            if (btn.getAttribute('onclick').includes(hexColor)) {
                btn.classList.add('active');
            }
        });
    },
    
    applyLrsState(isActive) {
        const navItem = document.getElementById('nav-lrs');
        if (navItem) {
            navItem.style.display = isActive ? 'flex' : 'none';
        }
        localStorage.setItem('user_lrs_active', isActive);
    }
};

// Global Handlers for UI Toggles
window.toggleDarkMode = (isDark) => ThemeManager.applyMode(isDark ? 'dark' : 'light');
window.toggleOsDesign = (isMaterial) => ThemeManager.applyDesign(isMaterial ? 'material' : 'apple');
window.updateZoom = (val) => ThemeManager.applyZoom(val);
window.setAccentColor = (hexColor) => ThemeManager.applyAccent(hexColor);
window.toggleLrsMode = (isActive) => ThemeManager.applyLrsState(isActive);


/* ==========================================================================
   Authentication Management
   ========================================================================== */
const AuthManager = {
    init() {
        this.checkAuthStatus();
    },

    checkAuthStatus() {
        const currentUser = localStorage.getItem('tdl_user');
        const overlay = document.getElementById('auth-overlay');
        const displayUsername = document.getElementById('display-username');

        if (currentUser) {
            overlay.classList.remove('is-open');
            overlay.style.display = 'none';
            if (displayUsername) displayUsername.innerText = currentUser;
        } else {
            openOverlay('auth-overlay');
        }
    },

    async processAuth(username) {
        document.querySelectorAll('.auth-form').forEach(f => f.classList.remove('active'));
        document.querySelector('.auth-tabs').style.display = 'none';
        document.getElementById('auth-loading').classList.add('active');

        await new Promise(resolve => setTimeout(resolve, 1500));

        localStorage.setItem('tdl_user', username);
        const displayUsername = document.getElementById('display-username');
        if (displayUsername) displayUsername.innerText = username;

        closeAllOverlays();
        
        setTimeout(() => {
            document.getElementById('auth-loading').classList.remove('active');
            document.querySelector('.auth-tabs').style.display = 'flex';
            switchAuthTab('login');
            document.getElementById('form-login').reset();
            document.getElementById('form-register').reset();
            document.getElementById('pwd-fill').className = 'pwd-fill';
            document.getElementById('pwd-icon').className = 'pwd-icon unlocked';
        }, 500);
    }
};

window.switchAuthTab = (tabName) => {
    document.querySelectorAll('.auth-tab').forEach(t => t.classList.remove('active'));
    event.target.classList.add('active');
    document.querySelectorAll('.auth-form').forEach(f => f.classList.remove('active'));
    document.getElementById(`form-${tabName}`).classList.add('active');
};

window.handleLogin = (e) => {
    e.preventDefault();
    const user = document.getElementById('login-user').value;
    AuthManager.processAuth(user);
};

window.handleRegister = (e) => {
    e.preventDefault();
    const user = document.getElementById('reg-user').value;
    AuthManager.processAuth(user);
};

window.logoutUser = () => {
    localStorage.removeItem('tdl_user');
    closeAllOverlays();
    openOverlay('auth-overlay');
};


/* ==========================================================================
   Repaired Password Strength Logic
   ========================================================================== */
function initPasswordStrength() {
    const passInput = document.getElementById('reg-pass');
    const fill = document.getElementById('pwd-fill');
    const icon = document.getElementById('pwd-icon');

    if (!passInput || !fill || !icon) return;

    passInput.addEventListener('input', (e) => {
        const val = e.target.value;
        let score = 0;

        if (val.length > 0) score++; 
        if (val.length >= 8 && /[A-Z]/.test(val) && /[0-9]/.test(val)) score++; 
        if (score === 2 && /[^A-Za-z0-9]/.test(val)) score++; 

        fill.className = 'pwd-fill';
        icon.className = 'pwd-icon';

        if (score === 0) {
            icon.classList.add('unlocked');
        } else if (score === 1) {
            fill.classList.add('weak');
            icon.classList.add('unlocked');
        } else if (score === 2) {
            fill.classList.add('med');
            icon.classList.add('unlocked');
        } else if (score === 3) {
            fill.classList.add('strong');
            icon.classList.add('locked');
        }
    });
}


/* ==========================================================================
   Overlay System
   ========================================================================== */
window.openOverlay = (overlayId) => {
    const overlay = document.getElementById(overlayId);
    if (!overlay) return;
    overlay.style.display = 'flex';
    requestAnimationFrame(() => requestAnimationFrame(() => overlay.classList.add('is-open')));
};

window.closeAllOverlays = () => {
    const isLoggedIn = localStorage.getItem('tdl_user');

    document.querySelectorAll('.overlay-container.is-open').forEach(overlay => {
        if (overlay.id === 'auth-overlay' && !isLoggedIn) return;

        overlay.classList.remove('is-open');
        setTimeout(() => {
            if (!overlay.classList.contains('is-open')) overlay.style.display = 'none';
        }, 400); // Matched with transition timing
    });
};

function initOverlaySystem() {
    document.addEventListener('click', (event) => {
        if (event.target.classList.contains('overlay-container')) {
            closeAllOverlays();
        }
    });
}
