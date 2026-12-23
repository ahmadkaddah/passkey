<div align="center">

# 🔑 passkey — مولد كلمات المرور الآمنة

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat&logo=javascript&logoColor=black)
![PWA](https://img.shields.io/badge/PWA-Offline_Ready-10b981?style=flat)
![Crypto](https://img.shields.io/badge/Web_Crypto_API-Secure-6366f1?style=flat)

[![Live Demo](https://img.shields.io/badge/▶_Live_Demo-Open-2ea44f?style=for-the-badge)](https://ahmadkaddah.github.io/passkey/)

<img src="assets/banner.svg" alt="passkey banner" width="800">

</div>

---

A 100% client-side, cryptographically secure password generator, passphrase builder, stateless PBKDF2 vault, entropy & crack-time analyzer, HIBP breach checker, and offline QR code generator — with full Arabic (RTL) & English (LTR) support.

مولد كلمات مرور آمنة يعمل محلياً بالكامل داخل متصفحك باستخدام `Web Crypto API`، مع حساب الإنتروبيا ووقت الكسر، وفحص التسريب بخصوصية تامة، وتوليد رموز QR، ودعم كامل للعمل بدون إنترنت (PWA).

## ✨ Features | المميزات

- **Cryptographically Secure (`crypto.getRandomValues`)**: Unbiased random generation with Fisher-Yates shuffling and guaranteed character-type inclusion.
- **Real Entropy & Crack Time**: Calculates bits of entropy and estimated offline crack time with live actionable feedback.
- **Syntax-Highlighted Display**: Color-codes letters, digits, and symbols so `0`/`O` and `1`/`l` are effortless to distinguish.
- **Quick Presets**: One-click modes for Standard (16), PIN (6 digits), Wi-Fi (20), Max Security (32), and Passphrase.
- **Diceware Passphrases**: Supports English, transliterated Arabic, and mixed wordlists with custom separators.
- **Secret Phrase Modes**:
  - **Smart Transform**: Converts Arabic or English phrases into strong passwords with optional Leetspeak.
  - **Deterministic Stateless Vault (`PBKDF2-SHA256`)**: Reproduces the exact same strong password from your secret phrase + site name without storing anything.
- **Have I Been Pwned (k-Anonymity)**: Checks breaches by hashing locally with SHA-1 and sending only the first 5 characters.
- **Offline QR Code Generator**: Zero-dependency SVG QR codes for passwords and Wi-Fi credentials (`WIFI:T:WPA;...`).
- **Bulk Generator & Privacy-First History**: Generate 5 passwords at once; masked session history with reveal, delete, and clear controls.
- **Dark/Light Theme, Bilingual (AR/EN), & PWA**: Works offline — only the breach check needs a connection.

### المميزات بالعربي

- **توليد آمن تشفيرياً (`crypto.getRandomValues`)** مع خلط Fisher-Yates وضمان تضمين أنواع الأحرف المختارة.
- **إنتروبيا ووقت كسر حقيقيان** مع ملاحظات فورية قابلة للتطبيق.
- **عرض ملوّن** يميّز الحروف والأرقام والرموز، فلا تختلط `0` مع `O` ولا `1` مع `l`.
- **أوضاع سريعة بضغطة واحدة**: قياسي (16)، PIN (6 أرقام)، Wi-Fi (20)، أقصى أمان (32)، وعبارة مرور.
- **عبارات Diceware** بالإنجليزية والعربية بحروف لاتينية ومزيج منهما، مع فواصل قابلة للتخصيص.
- **وضعا الجملة السرية**: تحويل ذكي للجمل العربية أو الإنجليزية إلى كلمات مرور قوية (مع Leetspeak اختياري)، وخزنة حتمية بلا تخزين (`PBKDF2-SHA256`) تعيد إنتاج كلمة المرور نفسها من جملتك السرية + اسم الموقع.
- **فحص التسريب Have I Been Pwned بخصوصية (k-Anonymity)**: تُجزّأ كلمة المرور محلياً بـ SHA-1 ولا يُرسل إلا أول 5 أحرف من التجزئة.
- **مولّد رموز QR بدون إنترنت** بصيغة SVG لكلمات المرور وبيانات Wi-Fi.
- **توليد جماعي وسجل يحترم الخصوصية**: 5 كلمات مرور دفعة واحدة، وسجل جلسة مخفي مع إظهار وحذف ومسح.
- **ثيم داكن/فاتح، عربي/إنجليزي، وPWA**: يعمل بدون إنترنت، عدا فحص التسريب الذي يحتاج اتصالاً.

## 📄 License | الترخيص

MIT — see [LICENSE](LICENSE).

رخصة MIT — شوف ملف [LICENSE](LICENSE).

---

<div align="center">

Made by [Ahmad Kaddah](https://github.com/ahmadkaddah) ✨

</div>
