/* =========================================================
   passkey v2 — Main Application Controller
   ========================================================= */

(function () {
    'use strict';

    const CryptoEngine = window.PasskeyCrypto;
    const I18N = window.PasskeyI18n;
    const QR = window.PasskeyQR;

    // Application State
    const state = {
        lang: localStorage.getItem('passkey_lang') || 'ar',
        theme: localStorage.getItem('passkey_theme') || 'dark',
        activeTab: 'random',
        phraseMode: 'smart',
        qrMode: 'password',
        outputMasked: false,
        saveHistory: true,
        history: [],
        revealedHistoryIdx: new Set(),
        currentPassword: '',
        currentQrSvg: ''
    };

    // DOM Elements
    const el = {
        html: document.documentElement,
        langToggle: document.getElementById('lang-toggle'),
        langLabel: document.getElementById('lang-label'),
        themeToggle: document.getElementById('theme-toggle'),
        themeIcon: document.getElementById('theme-icon'),

        passwordColored: document.getElementById('password-colored'),
        passwordOutput: document.getElementById('password-output'),
        toggleOutputVis: document.getElementById('toggle-output-visibility'),
        copyBtn: document.getElementById('copy-btn'),
        generateBtn: document.getElementById('generate-btn'),
        qrBtn: document.getElementById('qr-btn'),
        bulkBtn: document.getElementById('bulk-btn'),

        strengthText: document.getElementById('strength-text'),
        entropyValue: document.getElementById('entropy-value'),
        crackTimeValue: document.getElementById('crack-time-value'),
        strengthMeter: document.getElementById('strength-meter'),
        strengthSuggestion: document.getElementById('strength-suggestion'),

        presetChips: document.querySelectorAll('.preset-chip'),
        tabBtns: document.querySelectorAll('.tab-btn'),
        tabPanels: document.querySelectorAll('.tab-panel'),

        // Random options
        passwordLength: document.getElementById('password-length'),
        lengthValue: document.getElementById('length-value'),
        uppercase: document.getElementById('uppercase'),
        lowercase: document.getElementById('lowercase'),
        numbers: document.getElementById('numbers'),
        symbols: document.getElementById('symbols'),
        excludeSimilar: document.getElementById('exclude-similar'),
        ensureAll: document.getElementById('ensure-all'),

        // Passphrase options
        wordCount: document.getElementById('word-count'),
        wordCountValue: document.getElementById('word-count-value'),
        wordSeparator: document.getElementById('word-separator'),
        wordDict: document.getElementById('word-dict'),
        ppCapitalize: document.getElementById('pp-capitalize'),
        ppNumber: document.getElementById('pp-number'),
        ppSymbol: document.getElementById('pp-symbol'),

        // Secret Phrase
        phraseModeBtns: document.querySelectorAll('[data-phrase-mode]'),
        phraseModeDesc: document.getElementById('phrase-mode-desc'),
        secretPhrase: document.getElementById('secret-phrase'),
        siteFieldGroup: document.getElementById('site-field-group'),
        phraseSite: document.getElementById('phrase-site'),
        leetspeakOption: document.getElementById('leetspeak-option'),
        useLeetspeak: document.getElementById('use-leetspeak'),
        generateFromPhraseBtn: document.getElementById('generate-from-phrase'),

        // Checker & HIBP
        customPassword: document.getElementById('custom-password'),
        toggleCustomEye: document.getElementById('toggle-custom-eye'),
        badgeLen: document.getElementById('badge-len'),
        badgeUpper: document.getElementById('badge-upper'),
        badgeLower: document.getElementById('badge-lower'),
        badgeNum: document.getElementById('badge-num'),
        badgeSym: document.getElementById('badge-sym'),
        customStrengthText: document.getElementById('custom-strength-text'),
        customEntropyValue: document.getElementById('custom-entropy-value'),
        customCrackTime: document.getElementById('custom-crack-time'),
        customStrengthMeter: document.getElementById('custom-strength-meter'),
        customStrengthSuggestion: document.getElementById('custom-strength-suggestion'),
        hibpBtn: document.getElementById('hibp-check-btn'),
        hibpResult: document.getElementById('hibp-result'),

        // History
        saveHistoryToggle: document.getElementById('save-history-toggle'),
        clearHistoryBtn: document.getElementById('clear-history-btn'),
        passwordHistory: document.getElementById('password-history'),

        // Modals
        qrModal: document.getElementById('qr-modal'),
        qrModeBtns: document.querySelectorAll('[data-qr-mode]'),
        qrWifiFields: document.getElementById('qr-wifi-fields'),
        wifiSsid: document.getElementById('wifi-ssid'),
        qrContainer: document.getElementById('qr-container'),
        qrHint: document.getElementById('qr-hint'),
        qrDownloadBtn: document.getElementById('qr-download-btn'),

        bulkModal: document.getElementById('bulk-modal'),
        bulkList: document.getElementById('bulk-list'),
        bulkRefreshBtn: document.getElementById('bulk-refresh-btn'),

        toastContainer: document.getElementById('toast-container')
    };

    /* ---------------- Helpers ---------------- */
    function t(key, vars = {}) {
        const dict = I18N[state.lang] || I18N.ar;
        let str = dict[key] || key;
        for (const [k, v] of Object.entries(vars)) {
            str = str.replace(`{${k}}`, v);
        }
        return str;
    }

    function showToast(message, type = 'success') {
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        const iconMap = {
            success: 'fa-circle-check',
            warning: 'fa-triangle-exclamation',
            error: 'fa-circle-xmark'
        };
        toast.innerHTML = `<i class="fas ${iconMap[type] || iconMap.success}"></i><span></span>`;
        toast.querySelector('span').textContent = message;
        el.toastContainer.appendChild(toast);

        setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.transform = 'translateY(10px)';
            toast.style.transition = 'opacity 0.25s, transform 0.25s';
            setTimeout(() => toast.remove(), 260);
        }, 2400);
    }

    async function copyToClipboard(text) {
        if (!text) return;
        try {
            if (navigator.clipboard && window.isSecureContext) {
                await navigator.clipboard.writeText(text);
            } else {
                const ta = document.createElement('textarea');
                ta.value = text;
                ta.style.position = 'fixed';
                ta.style.opacity = '0';
                document.body.appendChild(ta);
                ta.select();
                document.execCommand('copy');
                ta.remove();
            }
            showToast(t('toastCopied'), 'success');
        } catch {
            showToast('Copy failed', 'error');
        }
    }

    function formatCrackTime(seconds) {
        if (seconds < 1) return t('crackInstant');
        if (seconds < 60) return t('crackSeconds', { n: Math.round(seconds) });
        const minutes = seconds / 60;
        if (minutes < 60) return t('crackMinutes', { n: Math.round(minutes) });
        const hours = minutes / 60;
        if (hours < 24) return t('crackHours', { n: Math.round(hours) });
        const days = hours / 24;
        if (days < 30) return t('crackDays', { n: Math.round(days) });
        const months = days / 30;
        if (months < 12) return t('crackMonths', { n: Math.round(months) });
        const years = days / 365.25;
        if (years < 100) return t('crackYears', { n: Math.round(years) });
        const centuries = years / 100;
        if (centuries < 10000) return t('crackCenturies', { n: Math.round(centuries) });
        return t('crackMillennia');
    }

    function updateSliderTrack(input) {
        const min = Number(input.min);
        const max = Number(input.max);
        const val = Number(input.value);
        const pct = ((val - min) / (max - min)) * 100;
        const dir = state.lang === 'ar' ? 'to left' : 'to right';
        input.style.background = `linear-gradient(${dir}, var(--brand-primary) 0%, var(--brand-accent) ${pct}%, var(--bg-input) ${pct}%, var(--bg-input) 100%)`;
    }

    /* ---------------- Syntax Highlighting ---------------- */
    function renderColoredPassword(password) {
        el.passwordColored.innerHTML = '';
        if (!password) return;

        if (state.outputMasked) {
            const span = document.createElement('span');
            span.className = 'ch-masked';
            span.textContent = '•'.repeat(Math.min(password.length, 28));
            el.passwordColored.appendChild(span);
            return;
        }

        const frag = document.createDocumentFragment();
        for (const ch of password) {
            const span = document.createElement('span');
            if (/[0-9]/.test(ch)) {
                span.className = 'ch-number';
            } else if (/[^A-Za-z0-9\s]/.test(ch)) {
                span.className = 'ch-symbol';
            } else {
                span.className = 'ch-letter';
            }
            span.textContent = ch;
            frag.appendChild(span);
        }
        el.passwordColored.appendChild(frag);
    }

    /* ---------------- Strength Display ---------------- */
    function renderStrength(password, targets) {
        const evalRes = CryptoEngine.evaluatePassword(password);

        const levelMeta = {
            'very-weak': { key: 'strengthVeryWeak', color: 'var(--color-very-weak)', cls: 'lvl-very-weak' },
            'weak': { key: 'strengthWeak', color: 'var(--color-weak)', cls: 'lvl-weak' },
            'medium': { key: 'strengthMedium', color: 'var(--color-medium)', cls: 'lvl-medium' },
            'strong': { key: 'strengthStrong', color: 'var(--color-strong)', cls: 'lvl-strong' },
            'very-strong': { key: 'strengthVeryStrong', color: 'var(--color-very-strong)', cls: 'lvl-very-strong' }
        };

        const meta = levelMeta[evalRes.level];
        targets.text.textContent = password ? t(meta.key) : '-';
        targets.text.className = `metric-value ${password ? meta.cls : ''}`;
        targets.entropy.textContent = `${evalRes.entropy} ${t('bitsUnit')}`;
        targets.crackTime.textContent = password ? formatCrackTime(evalRes.crackSeconds) : '-';
        targets.meter.style.width = password ? `${evalRes.score}%` : '0%';
        targets.meter.style.backgroundColor = meta.color;

        if (password && evalRes.suggestions.length > 0 && evalRes.level !== 'very-strong') {
            targets.suggestion.textContent = evalRes.suggestions.slice(0, 3).map(k => t(k)).join(' • ');
        } else {
            targets.suggestion.textContent = '';
        }

        return evalRes;
    }

    /* ---------------- Password Generation ---------------- */
    function setActivePassword(password, addToHistory = true) {
        if (!password) return;
        state.currentPassword = password;
        el.passwordOutput.value = password;
        renderColoredPassword(password);
        renderStrength(password, {
            text: el.strengthText,
            entropy: el.entropyValue,
            crackTime: el.crackTimeValue,
            meter: el.strengthMeter,
            suggestion: el.strengthSuggestion
        });
        if (addToHistory && state.saveHistory) {
            pushHistory(password);
        }
    }

    function generateCurrentMode(addToHistory = true) {
        let password = '';
        if (state.activeTab === 'passphrase') {
            password = CryptoEngine.generatePassphrase({
                wordCount: Number(el.wordCount.value),
                separator: el.wordSeparator.value,
                dictionary: el.wordDict.value,
                capitalize: el.ppCapitalize.checked,
                addNumber: el.ppNumber.checked,
                addSymbol: el.ppSymbol.checked
            });
        } else {
            password = CryptoEngine.generateRandomPassword({
                length: Number(el.passwordLength.value),
                uppercase: el.uppercase.checked,
                lowercase: el.lowercase.checked,
                numbers: el.numbers.checked,
                symbols: el.symbols.checked,
                excludeSimilar: el.excludeSimilar.checked,
                ensureAll: el.ensureAll.checked
            });
        }
        setActivePassword(password, addToHistory);
    }

    async function handlePhraseGeneration() {
        const phrase = el.secretPhrase.value.trim();
        if (!phrase) {
            showToast(t('toastEnterPhrase'), 'warning');
            el.secretPhrase.focus();
            return;
        }

        if (state.phraseMode === 'deterministic') {
            const site = el.phraseSite.value.trim();
            if (!site) {
                showToast(t('toastEnterSite'), 'warning');
                el.phraseSite.focus();
                return;
            }
            try {
                const derived = await CryptoEngine.generateDeterministicPassword(
                    phrase,
                    site,
                    Number(el.passwordLength.value)
                );
                setActivePassword(derived, true);
                showToast(t('toastGenerated'), 'success');
            } catch {
                showToast('Web Crypto requires HTTPS or localhost', 'error');
                return;
            }
        } else {
            const transformed = CryptoEngine.generateSmartFromPhrase(phrase, el.useLeetspeak.checked);
            setActivePassword(transformed, true);
            showToast(t('toastGenerated'), 'success');
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    /* ---------------- Presets ---------------- */
    function applyPreset(preset) {
        el.presetChips.forEach(c => c.classList.toggle('active', c.dataset.preset === preset));

        if (preset === 'passphrase') {
            switchTab('passphrase');
            el.wordCount.value = 4;
            el.wordCountValue.textContent = '4';
            el.wordSeparator.value = '-';
            el.ppCapitalize.checked = true;
            el.ppNumber.checked = true;
            updateSliderTrack(el.wordCount);
            generateCurrentMode(true);
            showToast(t('toastPresetApplied'), 'success');
            return;
        }

        switchTab('random');
        if (preset === 'standard') {
            el.passwordLength.value = 16;
            el.uppercase.checked = true;
            el.lowercase.checked = true;
            el.numbers.checked = true;
            el.symbols.checked = true;
            el.excludeSimilar.checked = false;
        } else if (preset === 'pin') {
            el.passwordLength.value = 6;
            el.uppercase.checked = false;
            el.lowercase.checked = false;
            el.numbers.checked = true;
            el.symbols.checked = false;
            el.excludeSimilar.checked = false;
        } else if (preset === 'wifi') {
            el.passwordLength.value = 20;
            el.uppercase.checked = true;
            el.lowercase.checked = true;
            el.numbers.checked = true;
            el.symbols.checked = false;
            el.excludeSimilar.checked = true;
        } else if (preset === 'max') {
            el.passwordLength.value = 32;
            el.uppercase.checked = true;
            el.lowercase.checked = true;
            el.numbers.checked = true;
            el.symbols.checked = true;
            el.excludeSimilar.checked = false;
        }

        el.lengthValue.textContent = el.passwordLength.value;
        updateSliderTrack(el.passwordLength);
        generateCurrentMode(true);
        showToast(t('toastPresetApplied'), 'success');
    }

    /* ---------------- Live Checker & HIBP ---------------- */
    function evaluateCustomInput() {
        const val = el.customPassword.value;
        el.hibpResult.classList.add('hidden');
        const res = renderStrength(val, {
            text: el.customStrengthText,
            entropy: el.customEntropyValue,
            crackTime: el.customCrackTime,
            meter: el.customStrengthMeter,
            suggestion: el.customStrengthSuggestion
        });

        el.badgeLen.classList.toggle('met', res.hasMinLen);
        el.badgeUpper.classList.toggle('met', res.hasUpper);
        el.badgeLower.classList.toggle('met', res.hasLower);
        el.badgeNum.classList.toggle('met', res.hasNumber);
        el.badgeSym.classList.toggle('met', res.hasSymbol);
    }

    async function runHIBPCheck() {
        const pwd = el.customPassword.value;
        if (!pwd) {
            showToast(t('toastEnterPassword'), 'warning');
            el.customPassword.focus();
            return;
        }

        el.hibpBtn.disabled = true;
        const span = el.hibpBtn.querySelector('span');
        span.textContent = t('hibpChecking');
        el.hibpResult.classList.add('hidden');

        try {
            const count = await CryptoEngine.checkHIBP(pwd);
            el.hibpResult.classList.remove('hidden', 'safe', 'pwned', 'error');
            if (count > 0) {
                el.hibpResult.classList.add('pwned');
                el.hibpResult.innerHTML = `<i class="fas fa-triangle-exclamation"></i><span></span>`;
                el.hibpResult.querySelector('span').textContent = t('hibpPwned', { count: count.toLocaleString() });
            } else {
                el.hibpResult.classList.add('safe');
                el.hibpResult.innerHTML = `<i class="fas fa-shield-check"></i><span></span>`;
                el.hibpResult.querySelector('span').textContent = t('hibpSafe');
            }
        } catch {
            el.hibpResult.classList.remove('hidden', 'safe', 'pwned', 'error');
            el.hibpResult.classList.add('error');
            el.hibpResult.innerHTML = `<i class="fas fa-wifi"></i><span></span>`;
            el.hibpResult.querySelector('span').textContent = t('hibpError');
        } finally {
            el.hibpBtn.disabled = false;
            span.textContent = t('hibpBtn');
        }
    }

    /* ---------------- QR Code Modal ---------------- */
    function renderQRCode() {
        let payload = state.currentPassword;
        if (state.qrMode === 'wifi') {
            const ssid = (el.wifiSsid.value || 'MyWiFi').replace(/([\\;,:"])/g, '\\$1');
            const pass = state.currentPassword.replace(/([\\;,:"])/g, '\\$1');
            payload = `WIFI:T:WPA;S:${ssid};P:${pass};;`;
            el.qrHint.textContent = t('qrWifiHint');
        } else {
            el.qrHint.textContent = t('qrPassHint');
        }

        const svg = QR.generateSVG(payload, 220);
        state.currentQrSvg = svg || '';
        el.qrContainer.innerHTML = svg || '<p style="color:#0f172a">Text too long for QR</p>';
    }

    function downloadQRSvg() {
        if (!state.currentQrSvg) return;
        const blob = new Blob([state.currentQrSvg], { type: 'image/svg+xml' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = state.qrMode === 'wifi' ? 'passkey-wifi-qr.svg' : 'passkey-qr.svg';
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
    }

    /* ---------------- Bulk Generator Modal ---------------- */
    function renderBulkPasswords() {
        el.bulkList.innerHTML = '';
        for (let i = 0; i < 5; i++) {
            const pwd = state.activeTab === 'passphrase'
                ? CryptoEngine.generatePassphrase({
                    wordCount: Number(el.wordCount.value),
                    separator: el.wordSeparator.value,
                    dictionary: el.wordDict.value,
                    capitalize: el.ppCapitalize.checked,
                    addNumber: el.ppNumber.checked,
                    addSymbol: el.ppSymbol.checked
                })
                : CryptoEngine.generateRandomPassword({
                    length: Number(el.passwordLength.value),
                    uppercase: el.uppercase.checked,
                    lowercase: el.lowercase.checked,
                    numbers: el.numbers.checked,
                    symbols: el.symbols.checked,
                    excludeSimilar: el.excludeSimilar.checked,
                    ensureAll: el.ensureAll.checked
                });

            const li = document.createElement('li');
            li.className = 'bulk-item';

            const span = document.createElement('span');
            span.className = 'history-pass-text';
            span.textContent = pwd;

            const actions = document.createElement('div');
            actions.className = 'history-actions';

            const useBtn = document.createElement('button');
            useBtn.type = 'button';
            useBtn.className = 'item-btn';
            useBtn.innerHTML = `<i class="fas fa-check"></i> ${t('useBtn')}`;
            useBtn.addEventListener('click', () => {
                setActivePassword(pwd, true);
                el.bulkModal.classList.add('hidden');
                showToast(t('toastUsed'), 'success');
            });

            const copyBtn = document.createElement('button');
            copyBtn.type = 'button';
            copyBtn.className = 'item-btn';
            copyBtn.innerHTML = `<i class="fas fa-copy"></i>`;
            copyBtn.title = t('copy');
            copyBtn.addEventListener('click', () => copyToClipboard(pwd));

            actions.append(useBtn, copyBtn);
            li.append(span, actions);
            el.bulkList.appendChild(li);
        }
    }

    /* ---------------- Privacy-First History (sessionStorage) ---------------- */
    function loadHistory() {
        try {
            const raw = sessionStorage.getItem('passkey_session_history');
            const parsed = raw ? JSON.parse(raw) : [];
            state.history = Array.isArray(parsed) ? parsed : [];
        } catch {
            state.history = [];
        }
        renderHistory();
    }

    function persistHistory() {
        try {
            sessionStorage.setItem('passkey_session_history', JSON.stringify(state.history));
        } catch {
            // ignore storage quota errors
        }
    }

    function pushHistory(password) {
        if (!password) return;
        state.history = state.history.filter(p => p !== password);
        state.history.unshift(password);
        state.history = state.history.slice(0, 8);
        state.revealedHistoryIdx.clear();
        persistHistory();
        renderHistory();
    }

    function renderHistory() {
        el.passwordHistory.innerHTML = '';
        if (state.history.length === 0) {
            const li = document.createElement('li');
            li.className = 'history-empty';
            li.textContent = t('historyEmpty');
            el.passwordHistory.appendChild(li);
            return;
        }

        state.history.forEach((pwd, idx) => {
            const isRevealed = state.revealedHistoryIdx.has(idx);
            const li = document.createElement('li');
            li.className = 'history-item';

            const span = document.createElement('span');
            span.className = 'history-pass-text';
            span.textContent = isRevealed ? pwd : '•'.repeat(Math.min(pwd.length, 18));

            const actions = document.createElement('div');
            actions.className = 'history-actions';

            const revealBtn = document.createElement('button');
            revealBtn.type = 'button';
            revealBtn.className = 'item-btn';
            revealBtn.title = isRevealed ? t('hide') : t('reveal');
            revealBtn.innerHTML = `<i class="fas ${isRevealed ? 'fa-eye-slash' : 'fa-eye'}"></i>`;
            revealBtn.addEventListener('click', () => {
                if (state.revealedHistoryIdx.has(idx)) {
                    state.revealedHistoryIdx.delete(idx);
                } else {
                    state.revealedHistoryIdx.add(idx);
                }
                renderHistory();
            });

            const useBtn = document.createElement('button');
            useBtn.type = 'button';
            useBtn.className = 'item-btn';
            useBtn.innerHTML = `<i class="fas fa-arrow-up"></i> ${t('useBtn')}`;
            useBtn.addEventListener('click', () => {
                setActivePassword(pwd, false);
                showToast(t('toastUsed'), 'success');
                window.scrollTo({ top: 0, behavior: 'smooth' });
            });

            const copyBtn = document.createElement('button');
            copyBtn.type = 'button';
            copyBtn.className = 'item-btn';
            copyBtn.title = t('copy');
            copyBtn.innerHTML = `<i class="fas fa-copy"></i>`;
            copyBtn.addEventListener('click', () => copyToClipboard(pwd));

            const delBtn = document.createElement('button');
            delBtn.type = 'button';
            delBtn.className = 'item-btn danger';
            delBtn.title = t('delete');
            delBtn.innerHTML = `<i class="fas fa-xmark"></i>`;
            delBtn.addEventListener('click', () => {
                state.history.splice(idx, 1);
                state.revealedHistoryIdx.clear();
                persistHistory();
                renderHistory();
            });

            actions.append(revealBtn, useBtn, copyBtn, delBtn);
            li.append(span, actions);
            el.passwordHistory.appendChild(li);
        });
    }

    /* ---------------- Tabs, Theme & Language ---------------- */
    function switchTab(tabName) {
        state.activeTab = tabName;
        el.tabBtns.forEach(btn => {
            const active = btn.dataset.tab === tabName;
            btn.classList.toggle('active', active);
            btn.setAttribute('aria-selected', String(active));
        });
        el.tabPanels.forEach(panel => {
            panel.classList.toggle('active', panel.id === `panel-${tabName}`);
        });
    }

    function applyTheme(theme) {
        state.theme = theme;
        el.html.setAttribute('data-theme', theme);
        el.themeIcon.className = theme === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
        localStorage.setItem('passkey_theme', theme);
    }

    function applyLanguage(lang) {
        state.lang = lang;
        el.html.lang = lang;
        el.html.dir = lang === 'ar' ? 'rtl' : 'ltr';
        el.langLabel.textContent = lang === 'ar' ? 'EN' : 'عربي';
        document.title = t('appTitle');
        localStorage.setItem('passkey_lang', lang);

        document.querySelectorAll('[data-i18n]').forEach(node => {
            node.textContent = t(node.dataset.i18n);
        });
        document.querySelectorAll('[data-i18n-placeholder]').forEach(node => {
            node.placeholder = t(node.dataset.i18nPlaceholder);
        });

        // Re-render dynamic texts
        updateSliderTrack(el.passwordLength);
        updateSliderTrack(el.wordCount);
        el.phraseModeDesc.textContent = state.phraseMode === 'deterministic' ? t('phraseDetDesc') : t('phraseSmartDesc');
        if (state.currentPassword) {
            renderStrength(state.currentPassword, {
                text: el.strengthText,
                entropy: el.entropyValue,
                crackTime: el.crackTimeValue,
                meter: el.strengthMeter,
                suggestion: el.strengthSuggestion
            });
        }
        evaluateCustomInput();
        renderHistory();
    }

    /* ---------------- Event Listeners ---------------- */
    function bindEvents() {
        el.themeToggle.addEventListener('click', () => {
            applyTheme(state.theme === 'dark' ? 'light' : 'dark');
        });

        el.langToggle.addEventListener('click', () => {
            applyLanguage(state.lang === 'ar' ? 'en' : 'ar');
        });

        el.toggleOutputVis.addEventListener('click', () => {
            state.outputMasked = !state.outputMasked;
            el.toggleOutputVis.querySelector('i').className = state.outputMasked ? 'fas fa-eye-slash' : 'fas fa-eye';
            renderColoredPassword(state.currentPassword);
        });

        el.copyBtn.addEventListener('click', () => copyToClipboard(state.currentPassword));
        el.generateBtn.addEventListener('click', () => generateCurrentMode(true));

        el.presetChips.forEach(chip => {
            chip.addEventListener('click', () => applyPreset(chip.dataset.preset));
        });

        el.tabBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                switchTab(btn.dataset.tab);
                if (btn.dataset.tab === 'random' || btn.dataset.tab === 'passphrase') {
                    generateCurrentMode(false);
                }
            });
        });

        // Random options
        el.passwordLength.addEventListener('input', () => {
            el.lengthValue.textContent = el.passwordLength.value;
            updateSliderTrack(el.passwordLength);
            generateCurrentMode(false);
        });

        const charCheckboxes = [el.uppercase, el.lowercase, el.numbers, el.symbols];
        charCheckboxes.forEach(cb => {
            cb.addEventListener('change', () => {
                if (!charCheckboxes.some(c => c.checked)) {
                    cb.checked = true;
                    showToast(t('toastMinOneOption'), 'warning');
                    return;
                }
                generateCurrentMode(false);
            });
        });

        [el.excludeSimilar, el.ensureAll].forEach(cb => {
            cb.addEventListener('change', () => generateCurrentMode(false));
        });

        // Passphrase options
        el.wordCount.addEventListener('input', () => {
            el.wordCountValue.textContent = el.wordCount.value;
            updateSliderTrack(el.wordCount);
            generateCurrentMode(false);
        });

        [el.wordSeparator, el.wordDict, el.ppCapitalize, el.ppNumber, el.ppSymbol].forEach(ctrl => {
            ctrl.addEventListener('change', () => generateCurrentMode(false));
        });

        // Secret phrase mode
        el.phraseModeBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                state.phraseMode = btn.dataset.phraseMode;
                el.phraseModeBtns.forEach(b => b.classList.toggle('active', b === btn));
                const isDet = state.phraseMode === 'deterministic';
                el.siteFieldGroup.classList.toggle('hidden', !isDet);
                el.leetspeakOption.classList.toggle('hidden', isDet);
                el.phraseModeDesc.textContent = isDet ? t('phraseDetDesc') : t('phraseSmartDesc');
            });
        });

        el.generateFromPhraseBtn.addEventListener('click', handlePhraseGeneration);

        // Live Checker & HIBP
        el.customPassword.addEventListener('input', evaluateCustomInput);
        el.toggleCustomEye.addEventListener('click', () => {
            const isPass = el.customPassword.type === 'password';
            el.customPassword.type = isPass ? 'text' : 'password';
            el.toggleCustomEye.querySelector('i').className = isPass ? 'fas fa-eye-slash' : 'fas fa-eye';
        });
        el.hibpBtn.addEventListener('click', runHIBPCheck);

        // History controls
        el.saveHistoryToggle.addEventListener('change', () => {
            state.saveHistory = el.saveHistoryToggle.checked;
        });

        el.clearHistoryBtn.addEventListener('click', () => {
            state.history = [];
            state.revealedHistoryIdx.clear();
            sessionStorage.removeItem('passkey_session_history');
            renderHistory();
            showToast(t('historyCleared'), 'success');
        });

        // QR Modal
        el.qrBtn.addEventListener('click', () => {
            renderQRCode();
            el.qrModal.classList.remove('hidden');
        });

        el.qrModeBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                state.qrMode = btn.dataset.qrMode;
                el.qrModeBtns.forEach(b => b.classList.toggle('active', b === btn));
                el.qrWifiFields.classList.toggle('hidden', state.qrMode !== 'wifi');
                renderQRCode();
            });
        });

        el.wifiSsid.addEventListener('input', renderQRCode);
        el.qrDownloadBtn.addEventListener('click', downloadQRSvg);

        // Bulk Modal
        el.bulkBtn.addEventListener('click', () => {
            renderBulkPasswords();
            el.bulkModal.classList.remove('hidden');
        });
        el.bulkRefreshBtn.addEventListener('click', renderBulkPasswords);

        // Close modals
        document.querySelectorAll('[data-close-modal]').forEach(btn => {
            btn.addEventListener('click', () => {
                document.getElementById(btn.dataset.closeModal).classList.add('hidden');
            });
        });

        [el.qrModal, el.bulkModal].forEach(modal => {
            modal.addEventListener('click', e => {
                if (e.target === modal) modal.classList.add('hidden');
            });
        });

        // Keyboard shortcuts
        document.addEventListener('keydown', e => {
            const tag = document.activeElement?.tagName;
            const isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

            if (e.key === 'Escape') {
                el.qrModal.classList.add('hidden');
                el.bulkModal.classList.add('hidden');
                return;
            }
            if (!isTyping && e.code === 'Space' && el.qrModal.classList.contains('hidden') && el.bulkModal.classList.contains('hidden')) {
                e.preventDefault();
                generateCurrentMode(true);
            }
        });
    }

    /* ---------------- PWA Service Worker ---------------- */
    function registerPWA() {
        if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
            navigator.serviceWorker.register('./sw.js').catch(() => {});
        }
    }

    /* ---------------- Init ---------------- */
    document.addEventListener('DOMContentLoaded', () => {
        applyTheme(state.theme);
        applyLanguage(state.lang);
        loadHistory();
        bindEvents();
        generateCurrentMode(true);
        registerPWA();
    });
})();
