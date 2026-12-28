# 💚 Lifesign-Watcher (`v2.2`)

**Personal Digital Legacy & Wellness Check-In App** — available for **macOS**, **Android**, **iPhone / iPad**, and **Web** in **5 languages** (*English, Nederlands, Français, Deutsch, Español*).

Designed to be calm, reassuring, and effortless to use **without any technical knowledge**, featuring an extra-large full-screen green **`✔ YES, EVERYTHING IS OK`** button and **100% Zero-Knowledge AES-256 encryption**.

---

## 🎯 What Is Lifesign-Watcher Used For?

Many people live alone — singles, seniors, expats, or independent individuals who do not have someone next to them every day. At the same time, everyone carries important **practical and digital baggage**:

* 🔐 **Safe combinations, physical key locations, and important household documents**
* 💻 **Passwords, PIN codes, master keys, crypto wallets, and encrypted USB drives**
* ✍️ **A personally signed letter or handwritten will instructions** (photo, scan, or PDF)
* 🐾 **Urgent care instructions for pets**, plants, or home maintenance
* ⚖️ **Notary details, insurance policies, bank accounts, and subscriptions to cancel**
* 💌 **Personal farewell messages and practical wishes**

While you are alive and well, you naturally want to keep this sensitive information **completely private**. Yet if you pass away or become permanently incapacitated, a chosen **trusted person (beneficiary)** needs this information to handle your affairs properly and respectfully.

**Lifesign-Watcher solves this dilemma:**
1. **Periodic Life-Sign Check-In:** At an interval you choose yourself (*multiple times a day, daily, weekly, or monthly*), the app shows a clear, senior-friendly full-screen prompt asking if everything is okay. One tap on the giant green **`✔ YES, EVERYTHING IS OK`** button resets your timer — nothing is sent.
2. **Automatic Action Only If You Stop Responding:**
   * **Step 1 — Gentle Wellness Check (e.g. after 7 days of no response):** Your trusted contact first receives a plain wellness-check email asking them to check on you (for example, in case you are in the hospital or lost your phone) — **without** revealing any secret codes or letters yet.
   * **Step 2 — Encrypted Personal Dossier (e.g. after 14 days of no response):** Only if you still have not confirmed after the second waiting period does the Cloud Watcher automatically email your encrypted personal dossier (`LifeSign_Dossier.html`) to your beneficiary, including plain-language legal guidance regarding inheritance rules and estate tax obligations.
3. **100% Private While You Live (Zero-Knowledge):** Your letter and optional signed scan stay readable in a folder you choose on your own device, and are encrypted locally on your device (`AES-256-GCM`) using your personal Decryption Key (`LS-XXXX-XXXX-XXXX`) *before* ever reaching the Cloud Watcher. **Nobody — not even the server or administrator — can ever read a single word of your letter without your physical Decryption Key Card.**

---

## 📲 Install & Use Directly

### 1. 📱 iPhone, iPad & Web App (Free, no App Store required)
1. Open **Safari** on your iPhone or iPad and go to:  
   👉 **https://stevenverdood-bot.github.io/Lifesign-Watcher/**
2. Tap the **Share** button in Safari (*square with upward arrow* `⬆`).
3. Choose **"Add to Home Screen"** and tap **Add**.
4. A dedicated **Lifesign-Watcher** app icon now appears on your Home Screen and opens full-screen like a native app!

### 2. 🍎 macOS App (Apple Silicon Mac)
* Download **[Lifesign-Watcher-macOS.zip](https://github.com/stevenverdood-bot/Lifesign-Watcher/releases/latest/download/Lifesign-Watcher-macOS.zip)** from [Releases](https://github.com/stevenverdood-bot/Lifesign-Watcher/releases/latest).
* Unzip the file and drag **`Lifesign-Watcher.app`** into your **`Applications`** folder.

### 3. 🤖 Android App (`.apk`)
* Download **[Lifesign-Watcher-Android.apk](https://github.com/stevenverdood-bot/Lifesign-Watcher/releases/latest/download/Lifesign-Watcher-Android.apk)** from [Releases](https://github.com/stevenverdood-bot/Lifesign-Watcher/releases/latest) and open the file on your Android phone or tablet to install it.

---

## ✨ Key Features

* **🌍 5 Languages Built In:** Switch the entire app instantly between **English, Dutch, French, German, and Spanish** — and even choose a separate language specifically for the emails sent to your beneficiary.
* **🟢 Senior-Friendly Full-Screen Check-In Button:** Extra-large typography, high contrast, and a giant green **`✔ YES, EVERYTHING IS OK`** button designed so anyone — including elderly or non-technical users — can confirm with ease.
* **⏰ Flexible Check-In Schedules & Low-Battery Alert:** Choose check-ins **2 or 3 times per day, daily, weekly, or monthly** at your preferred times, plus an optional **low-battery check-in pop-up** (e.g. at `10%` or `5%` battery) so you can confirm before your phone powers off.
* **☁️ Works 24/7 — Even If Your Phone Battery Dies or Your Mac Is Off:** Paired with a free (`€ 0/month`) 24/7 Cloud Watcher that monitors your countdown clock independently and delivers the emails even when all your devices are offline.
* **🔄 Multi-Device Sync:** Link your Mac at home and your Android phone or iPhone on the go using a single Sync Code. Confirming **"Everything is OK"** on your phone while at work automatically updates your Mac at home as well.
* **📍 Optional Last-Known GPS Location in Letter 1 (`v2.2`):** On **Android** and **iPhone / Web App**, optionally attach your last known GPS coordinates + a 1-click **Google Maps link** (`timestamp`, `accuracy`, and `battery %`) to **Letter 1 (Wellness Check)** — including an optional **Android Background / Walking GPS mode** that updates your position every 15 minutes and right before your battery dies, so loved ones can find you quickly if something happens outdoors or in a remote area.
* **👥 Separate & Multiple Beneficiaries for Letter 1 & Letter 2 (`v2.1`):** Choose different trusted contacts for **Letter 1 (Wellness Check)** — e.g. neighbours or nearby friends — and **Letter 2 (Encrypted Legacy Dossier)** — e.g. family heirs and/or your notary — with support for adding **multiple email addresses** to each letter.
* **✍️ Load Your Own Signed Letter / Scan & Personal Will Sample (`v2.0`):**
  * View, customize, and print a clear sample of a **Personal Handwritten Will & Signed Letter** (including plain-language legal notes on holographic wills).
  * Attach a **photo, scan, or PDF with your real handwritten signature** (or import a `.txt` letter) — automatically encrypted with AES-256 inside your dossier.
* **⚖️ Legal & Inheritance Tax Disclaimer for Beneficiaries:** Automatically informs the recipient in clear, non-legalistic language that accessing a deceased person's home, safe, or assets is subject to national inheritance laws and mandatory estate/tax declarations.
* **🧪 Safe Test Mode:** Preview all pop-ups, sample letters, and send a real encrypted test email exclusively to your own email address at any time without alarming your beneficiary.

---

## 📖 Documentation in This Repository

* [HANDLEIDING.md](HANDLEIDING.md) — Step-by-step user guide (Dutch; full 5-language help is built directly into Tab 1 & the `?` Help menu inside the app)
* [cloud-wachter/CLOUD_WACHTER_OPZETTEN.md](cloud-wachter/CLOUD_WACHTER_OPZETTEN.md) — Instructions for optionally hosting your own private, free (`€ 0/month`) Google Spreadsheet Cloud Watcher

---

**Concept & Created by:** © 2026 **Steven Verdood** — All rights reserved.
