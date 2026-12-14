# Nasadenie Náš domov (GitHub Pages + Google)

Prihlásenie: Google účet (Števo = správca, Alžbetka = partner). Claude účet netreba.
Dáta: súkromný Google Sheet. Zálohy: každý deň o 3:00 na Google Drive (30 denných + mesačné).

## 1. Google Sheet
1. Na drive.google.com vytvor prázdny Google Sheet, napr. „Náš domov – dáta“.
2. Z adresy skopíruj ID (časť medzi `/d/` a `/edit`).

## 2. Apps Script (backend)
1. Na script.google.com → Nový projekt, názov „Náš domov“.
2. Vytvor súbory `Code.gs`, `Core.gs`, `Seed.gs` a vlož obsah:
   `backend/Code.gs`, `backend/Core.gs` a **Seed-sukromne.gs** (súkromný súbor, nie je v repozitári).
3. Nastavenia projektu → zapni „Zobraziť súbor manifestu appsscript.json“ a nahraď jeho obsah `backend/appsscript.json`.
4. Nastavenia projektu → Vlastnosti skriptu:
   - `SHEET_ID` = ID z kroku 1
   - `OWNER_EMAIL` = tvoj Gmail
   - `PARTNER_EMAIL` = Alžbetkin Gmail
   - `GOOGLE_CLIENT_ID` = doplníš po kroku 4
5. V editore vyber funkciu `setup` → Spustiť → povoľ prístupy.
   Vytvorí hárok verzií, nahrá tvoje dáta, priečinok „Náš domov – súkromné zálohy“ a dennú zálohu.
6. Nasadiť → Nové nasadenie → Webová aplikácia:
   Spustiť ako **Ja**, Prístup **Ktokoľvek**. Skopíruj URL končiacu `/exec`.
   (Prístup chráni overenie Google prihlásenia v kóde – pustí len dva zadané e-maily.)

## 3. GitHub
1. Kód je v repozitári `Projekty`, priečinok `nas-domov/`.
2. (hotovo – kód je nahraný)
3. Settings → Pages → Source: **GitHub Actions**.
4. Web bude na `https://stefankonkol.github.io/Projekty/`.

## 4. Google prihlásenie (OAuth klient)
1. console.cloud.google.com → nový projekt → APIs & Services → OAuth consent screen
   (External, pridaj oba e-maily ako testovacích používateľov alebo publikuj).
2. Credentials → Create credentials → OAuth client ID → Web application.
3. Authorized JavaScript origins: `https://stefankonkol.github.io`
4. Skopíruj Client ID → vlož do Apps Script vlastnosti `GOOGLE_CLIENT_ID`.

## 5. Prepojenie
V súbore `site/src/assets/config.js` (na GitHube ikonka ceruzky) doplň `endpoint` (URL z kroku 2.6)
a `googleClientId` (z kroku 4). Commit → za minútu je web aktualizovaný.

## Kontrola
Otvor web, prihlás sa → má sa zobraziť 128 výdavkov a sporenie podľa verzie 117.
Na mobile: v prehliadači „Pridať na plochu“.

Poznámka: po zmene Code.gs treba v Apps Script spraviť Nasadiť → Spravovať nasadenia → upraviť → Nová verzia (URL ostane).

## Ak GitHub Pages nejde (súkromný repozitár)
GitHub Pages pre súkromný repozitár vyžaduje platený GitHub Pro. Bezplatné možnosti:
- **Cloudflare Pages / Netlify**: pripoj repozitár, build príkaz nechaj prázdny,
  výstupný priečinok `nas-domov/site/src/assets`. Do OAuth origins potom daj ich adresu.
- alebo prepni repozitár na Public (súkromné dáta v ňom nie sú).
