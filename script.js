const passwordOutput = document.getElementById('password-output');
const copyBtn = document.getElementById('copy-btn');
const generateBtn = document.getElementById('generate-btn');
const passwordLength = document.getElementById('password-length');
const lengthValue = document.getElementById('length-value');
const uppercaseCheckbox = document.getElementById('uppercase');
const lowercaseCheckbox = document.getElementById('lowercase');
const numbersCheckbox = document.getElementById('numbers');
const symbolsCheckbox = document.getElementById('symbols');
const excludeSimilarCheckbox = document.getElementById('exclude-similar');
const memorableCheckbox = document.getElementById('memorable');
const secretPhraseInput = document.getElementById('secret-phrase');
const generateFromPhraseBtn = document.getElementById('generate-from-phrase');
const passwordHistory = document.getElementById('password-history');
const strengthMeter = document.getElementById('strength-meter');
const strengthText = document.getElementById('strength-text');
const strengthSuggestion = document.getElementById('strength-suggestion');
const copyNotification = document.getElementById('copy-notification');
const customPassword = document.getElementById('custom-password');
const testPasswordBtn = document.getElementById('test-password-btn');
const customStrengthMeter = document.getElementById('custom-strength-meter');
const customStrengthText = document.getElementById('custom-strength-text');
const customStrengthSuggestion = document.getElementById('custom-strength-suggestion');

const uppercaseChars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const lowercaseChars = 'abcdefghijklmnopqrstuvwxyz';
const numberChars = '0123456789';
const symbolChars = '!@#$%^&*()_+-=[]{}|;:,.<>?';
const similarChars = 'oO0iIl1';

const memorableWords = {
    nouns: ['Tiger', 'Lion', 'Eagle', 'River', 'Mountain', 'Ocean', 'Forest', 'Desert', 'Moon', 'Star', 'Sun', 'Cloud', 'Rain', 'Snow', 'Wind', 'Fire', 'Earth', 'Water', 'Book', 'Pen'],
    verbs: ['Run', 'Jump', 'Swim', 'Fly', 'Climb', 'Dance', 'Sing', 'Read', 'Write', 'Play', 'Work', 'Sleep', 'Eat', 'Drink', 'Think', 'Dream', 'Create', 'Build', 'Destroy', 'Love'],
    adjectives: ['Happy', 'Sad', 'Angry', 'Calm', 'Brave', 'Shy', 'Clever', 'Silly', 'Strong', 'Weak', 'Fast', 'Slow', 'Hot', 'Cold', 'Big', 'Small', 'Tall', 'Short', 'Rich', 'Poor']
};

document.addEventListener('DOMContentLoaded', () => {
    lengthValue.textContent = passwordLength.value;

    loadPasswordHistory();

    generatePassword();

    updateRangeBackground();
});

passwordLength.addEventListener('input', () => {
    lengthValue.textContent = passwordLength.value;
    updateRangeBackground();
});

generateBtn.addEventListener('click', () => {
    generatePassword();
    animateButton(generateBtn);
});

copyBtn.addEventListener('click', copyPassword);

generateFromPhraseBtn.addEventListener('click', () => {
    generatePasswordFromPhrase();
    animateButton(generateFromPhraseBtn);
});

testPasswordBtn.addEventListener('click', () => {
    const password = customPassword.value.trim();
    if (password) {
        evaluatePasswordStrength(password, customStrengthMeter, customStrengthText, customStrengthSuggestion);
        animateButton(testPasswordBtn);
    } else {
        alert('الرجاء إدخال كلمة مرور للاختبار');
    }
});

[uppercaseCheckbox, lowercaseCheckbox, numbersCheckbox, symbolsCheckbox].forEach(checkbox => {
    checkbox.addEventListener('change', () => {
        if (![uppercaseCheckbox, lowercaseCheckbox, numbersCheckbox, symbolsCheckbox].some(cb => cb.checked)) {
            checkbox.checked = true;
            alert('يجب تحديد نوع واحد على الأقل من الأحرف');
        }
    });
});

memorableCheckbox.addEventListener('change', () => {
    const options = document.querySelectorAll('.option:not(:last-child)');
    options.forEach(option => {
        option.style.opacity = memorableCheckbox.checked ? '0.5' : '1';
        option.style.pointerEvents = memorableCheckbox.checked ? 'none' : 'auto';
    });
});

function updateRangeBackground() {
    const value = passwordLength.value;
    lengthValue.textContent = value;

    if (parseInt(value) < 12) {
        passwordLength.className = 'range-weak';
    } else if (parseInt(value) < 16) {
        passwordLength.className = 'range-medium';
    } else {
        passwordLength.className = 'range-strong';
    }

    const percentage = (passwordLength.value - passwordLength.min) / (passwordLength.max - passwordLength.min) * 100;
    passwordLength.style.background = `linear-gradient(to right, var(--accent-color) 0%, var(--accent-color) ${percentage}%, #ddd ${percentage}%, #ddd 100%)`;
}

function generatePassword() {
    let password = '';

    if (memorableCheckbox.checked) {
        password = generateMemorablePassword();
    } else {
        let firstChar = '';

        let firstCharSet = '';
        if (uppercaseCheckbox.checked) firstCharSet += uppercaseChars;
        if (lowercaseCheckbox.checked) firstCharSet += lowercaseChars;
        if (firstCharSet === '') firstCharSet = lowercaseChars;
        const firstCharIndex = Math.floor(Math.random() * firstCharSet.length);
        firstChar = firstCharSet[firstCharIndex];
        password += firstChar;
        let charset = '';
        if (uppercaseCheckbox.checked) charset += uppercaseChars;
        if (lowercaseCheckbox.checked) charset += lowercaseChars;
        if (numbersCheckbox.checked) charset += numberChars;
        if (symbolsCheckbox.checked) charset += symbolChars;

        if (excludeSimilarCheckbox.checked) {
            for (let i = 0; i < similarChars.length; i++) {
                charset = charset.replace(similarChars[i], '');
            }
        }

        const length = parseInt(passwordLength.value);
        for (let i = 1; i < length; i++) {
            const randomIndex = Math.floor(Math.random() * charset.length);
            password += charset[randomIndex];
        }
    }
    if (!/^[a-zA-Z]/.test(password)) {
        const randomLetter = (Math.random() > 0.5 ? uppercaseChars : lowercaseChars)[Math.floor(Math.random() * 26)];
        password = randomLetter + password.substring(1);
    }

    passwordOutput.value = password;
    evaluatePasswordStrength(password, strengthMeter, strengthText, strengthSuggestion);
    savePasswordToHistory(password);
}

function generateMemorablePassword() {
    const adjective = memorableWords.adjectives[Math.floor(Math.random() * memorableWords.adjectives.length)];
    const noun = memorableWords.nouns[Math.floor(Math.random() * memorableWords.nouns.length)];
    const number = Math.floor(Math.random() * 100);
    const symbol1 = symbolChars[Math.floor(Math.random() * symbolChars.length)];
    const symbol2 = symbolChars[Math.floor(Math.random() * symbolChars.length)];
    return `${adjective}${symbol1}${number}${noun}${symbol2}`;
}

function generatePasswordFromPhrase() {
    const phrase = secretPhraseInput.value.trim();

    if (!phrase) {
        alert('الرجاء إدخال جملة سرية');
        return;
    }

    let password = '';
    const words = phrase.split(' ');
    for (let i = 0; i < words.length; i++) {
        const word = words[i];

        if (word.length > 0) {
            if (i === 0) {
                let foundLetter = false;
                for (let j = 0; j < word.length; j++) {
                    if (/[a-zA-Z]/.test(word[j])) {
                        password += word[j];
                        foundLetter = true;
                        break;
                    }
                }
                if (!foundLetter) {
                    const randomLetter = lowercaseChars[Math.floor(Math.random() * lowercaseChars.length)];
                    password += randomLetter;
                }
                if (word.length > 2 && foundLetter) {
                    const midChar = word[Math.floor(word.length / 2)];
                    password += midChar;
                }

                if (word.length > 1 && foundLetter) {
                    password += word[word.length - 1];
                }
            } else {
            }
        }
    }
    if (!/^[a-zA-Z]/.test(password)) {
        const randomLetter = lowercaseChars[Math.floor(Math.random() * lowercaseChars.length)];
        password = randomLetter + password.substring(1);
    }

    if (password.length < 8) {
        password += symbolChars[Math.floor(Math.random() * symbolChars.length)];
        password += Math.floor(Math.random() * 10);
    }

    passwordOutput.value = password;
    evaluatePasswordStrength(password, strengthMeter, strengthText, strengthSuggestion);
    savePasswordToHistory(password);
}

function evaluatePasswordStrength(password, meterElement, textElement, suggestionElement) {
    let strength = 0;
    const suggestions = [];

    if (password.length < 8) {
        strength = 0;
        suggestions.push('زيادة طول كلمة المرور إلى 8 أحرف على الأقل');
    } else {
        strength += Math.min(10, Math.floor(password.length / 5) * 5);
    }

    if (/[A-Z]/.test(password)) strength += 10;
    else suggestions.push('إضافة حرف كبير على الأقل');

    if (/[a-z]/.test(password)) strength += 10;
    else suggestions.push('إضافة حرف صغير على الأقل');

    if (/[0-9]/.test(password)) strength += 10;
    else suggestions.push('إضافة رقم على الأقل');

    if (/[^A-Za-z0-9]/.test(password)) strength += 15;
    else suggestions.push('إضافة رمز خاص على الأقل');

    if (/(.)\1\1/.test(password)) {
        strength -= 10;
        suggestions.push('تجنب تكرار نفس الحرف أكثر من مرتين متتاليتين');
    }

    if (/(?:abc|bcd|cde|def|efg|fgh|ghi|hij|ijk|jkl|klm|lmn|mno|nop|opq|pqr|qrs|rst|stu|tuv|uvw|vwx|wxy|xyz|012|123|234|345|456|567|678|789)/i.test(password)) {
        strength -= 5;
        suggestions.push('تجنب استخدام تسلسلات الأحرف أو الأرقام المتتالية');
    }

    let strengthClass = '';
    let strengthDescription = '';

    if (strength < 30) {
        strengthClass = 'weak';
        strengthDescription = 'ضعيفة';
        meterElement.style.width = '25%';
        meterElement.style.backgroundColor = 'var(--danger-color)';
    } else if (strength < 50) {
        strengthClass = 'medium';
        strengthDescription = 'متوسطة';
        meterElement.style.width = '50%';
        meterElement.style.backgroundColor = 'var(--warning-color)';
    } else if (strength < 75) {
        strengthClass = 'strong';
        strengthDescription = 'قوية';
        meterElement.style.width = '75%';
        meterElement.style.backgroundColor = 'var(--accent-color)';
    } else {
        strengthClass = 'very-strong';
        strengthDescription = 'ممتازة';
        meterElement.style.width = '100%';
        meterElement.style.backgroundColor = 'var(--success-color)';
    }

    textElement.textContent = strengthDescription;
    textElement.className = strengthClass;

    if (suggestions.length > 0 && strength < 75) {
        suggestionElement.textContent = suggestions.join(' • ');
    } else {
        suggestionElement.textContent = '';
    }
}

function copyPassword() {
    if (!passwordOutput.value) return;

    const tempInput = document.createElement('textarea');
    tempInput.value = passwordOutput.value;
    document.body.appendChild(tempInput);
    tempInput.select();
    document.execCommand('copy');
    document.body.removeChild(tempInput);

    copyNotification.style.opacity = '1';
    copyNotification.style.transform = 'translateY(-20px)';
    setTimeout(() => {
        copyNotification.style.opacity = '0';
        copyNotification.style.transform = 'translateY(0)';
    }, 2000);

    animateButton(copyBtn);
}

function savePasswordToHistory(password) {
    if (!password) return;
    let history = [];
    try {
        history = JSON.parse(localStorage.getItem('passwordHistory') || '[]');
        if (!Array.isArray(history)) {
            history = [];
        }
    } catch (e) {
        console.error("خطأ في قراءة كلمات المرور السابقة:", e);
        history = [];
    }
    if (!history.includes(password)) {
        history.unshift(password);
    }
    history = history.slice(0, 5);
    try {
        localStorage.setItem('passwordHistory', JSON.stringify(history));
        console.log("تم حفظ كلمات المرور بنجاح:", history);
    } catch (e) {
        console.error("خطأ في حفظ كلمات المرور:", e);
    }
    displayPasswordHistory(history);
}

function loadPasswordHistory() {
    try {
        const historyString = localStorage.getItem('passwordHistory');
        console.log("بيانات كلمات المرور المخزنة:", historyString);

        let history = [];
        if (historyString) {
            history = JSON.parse(historyString);
            if (!Array.isArray(history)) {
                history = [];
            }
        }

        console.log("كلمات المرور المحملة:", history);
        displayPasswordHistory(history);
    } catch (e) {
        console.error("خطأ في تحميل كلمات المرور السابقة:", e);
        displayPasswordHistory([]);
    }
}

function displayPasswordHistory(history) {
    if (!passwordHistory) {
        console.error("عنصر passwordHistory غير موجود!");
        return;
    }
    passwordHistory.innerHTML = '';
    if (!history || history.length === 0) {
        const emptyMessage = document.createElement('p');
        emptyMessage.textContent = 'لا توجد كلمات مرور سابقة';
        emptyMessage.style.textAlign = 'center';
        emptyMessage.style.color = '#6c757d';
        emptyMessage.style.padding = '1rem';
        passwordHistory.appendChild(emptyMessage);
        return;
    }
    history.forEach(password => {
        const li = document.createElement('li');
        li.className = 'history-item';

        const passwordContainer = document.createElement('div');
        passwordContainer.className = 'password-container';

        const passwordText = document.createElement('span');
        passwordText.textContent = password;
        passwordText.className = 'password-text';
        passwordContainer.appendChild(passwordText);

        li.appendChild(passwordContainer);
        const buttonsContainer = document.createElement('div');
        buttonsContainer.className = 'history-buttons';

        const useBtn = document.createElement('button');
        useBtn.innerHTML = '<i class="fas fa-check"></i> استخدام';
        useBtn.title = 'استخدام كلمة المرور';
        useBtn.className = 'history-btn use-btn';
        useBtn.addEventListener('click', () => {
            passwordOutput.value = password;
            evaluatePasswordStrength(password, strengthMeter, strengthText, strengthSuggestion);
            animateButton(useBtn);
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });

        const copyHistoryBtn = document.createElement('button');
        copyHistoryBtn.innerHTML = '<i class="fas fa-copy"></i> نسخ';
        copyHistoryBtn.title = 'نسخ كلمة المرور';
        copyHistoryBtn.className = 'history-btn copy-btn';
        copyHistoryBtn.addEventListener('click', () => {
            const tempInput = document.createElement('textarea');
            tempInput.value = password;
            document.body.appendChild(tempInput);
            tempInput.select();
            document.execCommand('copy');
            document.body.removeChild(tempInput);

            copyNotification.style.opacity = '1';
            copyNotification.style.transform = 'translateY(-20px)';
            setTimeout(() => {
                copyNotification.style.opacity = '0';
                copyNotification.style.transform = 'translateY(0)';
            }, 2000);

            animateButton(copyHistoryBtn);
        });

        buttonsContainer.appendChild(useBtn);
        buttonsContainer.appendChild(copyHistoryBtn);
        li.appendChild(buttonsContainer);

        passwordHistory.appendChild(li);
    });
}

function animateButton(button) {
    button.classList.add('pulse');
    setTimeout(() => {
        button.classList.remove('pulse');
    }, 500);
}

customPassword.addEventListener('input', function (e) {
    const validChars = /^[a-zA-Z0-9!@#$%^&*()_+\-=\[\]{}|;:,.<>?]*$/;
    if (!validChars.test(e.target.value)) {
        e.target.value = e.target.value.replace(/[^a-zA-Z0-9!@#$%^&*()_+\-=\[\]{}|;:,.<>?]/g, '');
    }
});
