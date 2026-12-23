/* =========================================================
   passkey — Cryptographic Engine, Entropy, HIBP & PBKDF2
   ========================================================= */

window.PasskeyCrypto = (function () {
    const CHARSETS = {
        uppercase: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
        lowercase: 'abcdefghijklmnopqrstuvwxyz',
        numbers: '0123456789',
        symbols: '!@#$%^&*()_+-=[]{}|;:,.<>?'
    };
    const SIMILAR_CHARS = new Set(['o', 'O', '0', 'i', 'I', 'l', '1']);

    /**
     * Cryptographically secure uniform random integer in [0, max).
     * Uses rejection sampling to eliminate modulo bias.
     */
    function getSecureRandomInt(max) {
        if (max <= 1) return 0;
        const array = new Uint32Array(1);
        const limit = Math.floor(0x100000000 / max) * max;
        let value;
        do {
            crypto.getRandomValues(array);
            value = array[0];
        } while (value >= limit);
        return value % max;
    }

    /**
     * Cryptographically secure Fisher-Yates shuffle.
     */
    function secureShuffle(arr) {
        const result = arr.slice();
        for (let i = result.length - 1; i > 0; i--) {
            const j = getSecureRandomInt(i + 1);
            const tmp = result[i];
            result[i] = result[j];
            result[j] = tmp;
        }
        return result;
    }

    function filterSimilar(str, excludeSimilar) {
        if (!excludeSimilar) return str;
        let out = '';
        for (let i = 0; i < str.length; i++) {
            if (!SIMILAR_CHARS.has(str[i])) out += str[i];
        }
        return out;
    }

    /**
     * Generate a cryptographically secure random password.
     */
    function generateRandomPassword(options) {
        const {
            length = 16,
            uppercase = true,
            lowercase = true,
            numbers = true,
            symbols = true,
            excludeSimilar = false,
            ensureAll = true
        } = options;

        const activeSets = [];
        if (uppercase) activeSets.push(filterSimilar(CHARSETS.uppercase, excludeSimilar));
        if (lowercase) activeSets.push(filterSimilar(CHARSETS.lowercase, excludeSimilar));
        if (numbers) activeSets.push(filterSimilar(CHARSETS.numbers, excludeSimilar));
        if (symbols) activeSets.push(filterSimilar(CHARSETS.symbols, excludeSimilar));

        const validSets = activeSets.filter(s => s.length > 0);
        if (validSets.length === 0) {
            return '';
        }

        const fullPool = validSets.join('');
        const chars = [];

        if (ensureAll && length >= validSets.length) {
            for (const set of validSets) {
                chars.push(set[getSecureRandomInt(set.length)]);
            }
        }

        while (chars.length < length) {
            chars.push(fullPool[getSecureRandomInt(fullPool.length)]);
        }

        return secureShuffle(chars).join('');
    }

    /**
     * Generate a Diceware-style memorable passphrase.
     */
    function generatePassphrase(options) {
        const {
            wordCount = 4,
            separator = '-',
            dictionary = 'english',
            capitalize = true,
            addNumber = true,
            addSymbol = false
        } = options;

        const wl = window.PasskeyWordlist;
        let pool;
        if (dictionary === 'arabic') {
            pool = wl.arabicLatin;
        } else if (dictionary === 'mixed') {
            pool = wl.english.concat(wl.arabicLatin);
        } else {
            pool = wl.english;
        }

        const words = [];
        for (let i = 0; i < wordCount; i++) {
            let word = pool[getSecureRandomInt(pool.length)];
            if (capitalize) {
                word = word.charAt(0).toUpperCase() + word.slice(1);
            }
            words.push(word);
        }

        let result = '';
        if (separator === 'number') {
            for (let i = 0; i < words.length; i++) {
                result += words[i];
                if (i < words.length - 1) {
                    result += String(getSecureRandomInt(10));
                }
            }
        } else {
            result = words.join(separator);
        }

        if (addNumber && separator !== 'number') {
            const num = getSecureRandomInt(90) + 10; // 10-99
            result += (separator === ' ' ? ' ' : separator) + num;
        }
        if (addSymbol) {
            const easySymbols = '!@#$%&*?';
            result += easySymbols[getSecureRandomInt(easySymbols.length)];
        }

        return result;
    }

    /**
     * Smart Phrase Transform — supports both Arabic and English phrases!
     */
    function generateSmartFromPhrase(phrase, useLeetspeak = true) {
        const map = window.PasskeyWordlist.arabicTranslitMap;
        const leet = { a: '@', e: '3', i: '1', o: '0', s: '$', t: '7' };
        const cleanWords = phrase.trim().split(/\s+/).filter(Boolean);
        if (cleanWords.length === 0) return '';

        const symbols = '!@#$%&*+=';
        const transformedParts = [];

        cleanWords.forEach((rawWord, idx) => {
            let latin = '';
            for (const ch of rawWord) {
                if (map[ch]) {
                    latin += map[ch];
                } else if (/[a-zA-Z0-9!@#$%^&*_\-+=]/.test(ch)) {
                    latin += ch;
                }
            }
            if (!latin) return;

            // Keep digits as-is; for words take smart slice (up to 4 chars) with alternating case
            if (/^\d+$/.test(latin)) {
                transformedParts.push(latin);
            } else {
                let slice = latin.length > 4 ? latin.slice(0, 3) + latin.slice(-1) : latin;
                slice = slice.charAt(0).toUpperCase() + slice.slice(1).toLowerCase();
                if (useLeetspeak) {
                    let out = slice[0];
                    for (let i = 1; i < slice.length; i++) {
                        const lower = slice[i].toLowerCase();
                        out += leet[lower] && (i % 2 === 1) ? leet[lower] : slice[i];
                    }
                    slice = out;
                }
                transformedParts.push(slice);
            }
            if (idx < cleanWords.length - 1) {
                const sym = symbols[(rawWord.charCodeAt(0) + idx) % symbols.length];
                transformedParts.push(sym);
            }
        });

        let password = transformedParts.join('');
        // Ensure strong baseline
        if (!/[A-Z]/.test(password)) password = 'P' + password;
        if (!/[a-z]/.test(password)) password += 'k';
        if (!/[0-9]/.test(password)) password += String(getSecureRandomInt(90) + 10);
        if (!/[^A-Za-z0-9]/.test(password)) password += symbols[getSecureRandomInt(symbols.length)];

        while (password.length < 12) {
            const extraPool = CHARSETS.uppercase + CHARSETS.lowercase + CHARSETS.numbers + '!@#$%&*';
            password += extraPool[getSecureRandomInt(extraPool.length)];
        }
        return password;
    }

    /**
     * Deterministic Stateless Vault: PBKDF2-SHA256(phrase, site) -> reproducible strong password.
     * Same phrase + same site ALWAYS produces the exact same strong password, zero storage!
     */
    async function generateDeterministicPassword(phrase, site, length = 16) {
        const enc = new TextEncoder();
        const saltStr = 'passkey-v2-stateless::' + site.trim().toLowerCase();

        const keyMaterial = await crypto.subtle.importKey(
            'raw',
            enc.encode(phrase),
            { name: 'PBKDF2' },
            false,
            ['deriveBits']
        );

        const derivedBits = await crypto.subtle.deriveBits(
            {
                name: 'PBKDF2',
                salt: enc.encode(saltStr),
                iterations: 120000,
                hash: 'SHA-256'
            },
            keyMaterial,
            512 // 64 bytes
        );

        const bytes = new Uint8Array(derivedBits);
        const sets = [
            filterSimilar(CHARSETS.uppercase, true),
            filterSimilar(CHARSETS.lowercase, true),
            filterSimilar(CHARSETS.numbers, true),
            '!@#$%^&*-_=+?'
        ];
        const fullPool = sets.join('');
        const targetLen = Math.max(8, Math.min(50, length));
        const chars = [];

        // Guarantee at least one from each set deterministically
        for (let i = 0; i < sets.length && chars.length < targetLen; i++) {
            chars.push(sets[i][bytes[i] % sets[i].length]);
        }
        for (let i = sets.length; i < targetLen; i++) {
            const b = bytes[i % bytes.length] ^ bytes[(i * 7 + 13) % bytes.length];
            chars.push(fullPool[b % fullPool.length]);
        }

        // Deterministic Fisher-Yates shuffle using remaining hash bytes
        for (let i = chars.length - 1; i > 0; i--) {
            const j = bytes[(i + 29) % bytes.length] % (i + 1);
            const tmp = chars[i];
            chars[i] = chars[j];
            chars[j] = tmp;
        }

        return chars.join('');
    }

    /**
     * Real Entropy & Strength Evaluator (properly calibrated 0-100%).
     */
    function evaluatePassword(password) {
        if (!password) {
            return {
                entropy: 0,
                score: 0,
                level: 'very-weak',
                crackSeconds: 0,
                hasUpper: false,
                hasLower: false,
                hasNumber: false,
                hasSymbol: false,
                hasMinLen: false,
                suggestions: []
            };
        }

        const hasUpper = /[A-Z]/.test(password);
        const hasLower = /[a-z]/.test(password);
        const hasNumber = /[0-9]/.test(password);
        const hasSymbol = /[^A-Za-z0-9]/.test(password);
        const hasMinLen = password.length >= 12;

        let poolSize = 0;
        if (hasLower) poolSize += 26;
        if (hasUpper) poolSize += 26;
        if (hasNumber) poolSize += 10;
        if (hasSymbol) poolSize += 32;
        if (poolSize === 0) poolSize = 26;

        // Base entropy
        let entropy = password.length * Math.log2(poolSize);

        const suggestions = [];
        if (password.length < 12) suggestions.push('sugLength');
        if (!hasUpper) suggestions.push('sugUpper');
        if (!hasLower) suggestions.push('sugLower');
        if (!hasNumber) suggestions.push('sugNum');
        if (!hasSymbol) suggestions.push('sugSym');

        // Deductions for weak patterns
        const uniqueRatio = new Set(password).size / password.length;
        if (uniqueRatio < 0.5 && password.length > 4) {
            entropy *= 0.65;
        }

        if (/(.)\1{2,}/.test(password)) {
            entropy = Math.max(0, entropy - 12);
            suggestions.push('sugRepeat');
        }

        const seqPattern = /(?:abc|bcd|cde|def|efg|fgh|ghi|hij|ijk|jkl|klm|lmn|mno|nop|opq|pqr|qrs|rst|stu|tuv|uvw|vwx|wxy|xyz|012|123|234|345|456|567|678|789|qwe|wer|ert|asd|sdf|zxc)/i;
        if (seqPattern.test(password)) {
            entropy = Math.max(0, entropy - 10);
            suggestions.push('sugSeq');
        }

        if (window.PasskeyWordlist.commonWeakList.has(password.toLowerCase())) {
            entropy = Math.min(entropy, 12);
            suggestions.unshift('sugCommon');
        }

        entropy = Math.round(entropy);

        // Estimated offline fast-hash attack speed: 10^10 guesses/sec (modern GPU rig)
        // Average time = 2^(entropy - 1) / 1e10
        const crackSeconds = entropy <= 1 ? 0 : Math.pow(2, entropy - 1) / 1e10;

        // Calibrated 5-level scale:
        // < 28 bits: very-weak (15%)
        // 28 - 44 bits: weak (35%)
        // 45 - 59 bits: medium (60%)
        // 60 - 79 bits: strong (82%)
        // >= 80 bits: very-strong (100%)
        let level, score;
        if (entropy < 28) {
            level = 'very-weak';
            score = Math.max(10, Math.round((entropy / 28) * 20));
        } else if (entropy < 45) {
            level = 'weak';
            score = 35;
        } else if (entropy < 60) {
            level = 'medium';
            score = 60;
        } else if (entropy < 80) {
            level = 'strong';
            score = 82;
        } else {
            level = 'very-strong';
            score = 100;
        }

        return {
            entropy,
            score,
            level,
            crackSeconds,
            hasUpper,
            hasLower,
            hasNumber,
            hasSymbol,
            hasMinLen,
            suggestions
        };
    }

    /**
     * Local SHA-1 hash for Have I Been Pwned k-Anonymity check.
     */
    async function sha1Hex(text) {
        const buffer = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(text));
        return Array.from(new Uint8Array(buffer))
            .map(b => b.toString(16).padStart(2, '0'))
            .join('')
            .toUpperCase();
    }

    /**
     * Check password against Have I Been Pwned using k-Anonymity.
     * Only the first 5 characters of the SHA-1 hash are sent over HTTPS.
     */
    async function checkHIBP(password) {
        const hash = await sha1Hex(password);
        const prefix = hash.slice(0, 5);
        const suffix = hash.slice(5);

        const response = await fetch(`https://api.pwnedpasswords.com/range/${prefix}`, {
            headers: { 'Add-Padding': 'true' }
        });
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }
        const text = await response.text();
        const lines = text.split(/\r?\n/);
        for (const line of lines) {
            const [hashSuffix, countStr] = line.split(':');
            if (hashSuffix && hashSuffix.trim().toUpperCase() === suffix) {
                return parseInt(countStr, 10) || 0;
            }
        }
        return 0;
    }

    return {
        getSecureRandomInt,
        generateRandomPassword,
        generatePassphrase,
        generateSmartFromPhrase,
        generateDeterministicPassword,
        evaluatePassword,
        checkHIBP
    };
})();
