# Gratis Centrale Cloud-Wachter Opzetten & Updaten (`v1.3`)

## Bestaande Cloud-Wachter bijwerken naar `v1.3` (30 seconden — uw webadres blijft hetzelfde!)
1. Open uw bestaande Google Spreadsheet (`Lifesign-Watcher`) op uw `lifesign.watcher@gmail.com` account en klik bovenaan op **Uitbreidingen** &rarr; **Apps Script**.
2. Dubbelklik op uw Mac op **[centrale_google_wachter.txt](file:///Users/stevenverdood/Library/CloudStorage/ProtonDrive-steven.verdood@proton.me-folder/Gemini/PrivateLife/Lifesign-Watcher/cloud-wachter/centrale_google_wachter.txt)**, kopieer alles (`Cmd + A` en `Cmd + C`), vervang de oude code in Apps Script (`Cmd + A` en `Cmd + V`) en klik op **Opslaan** 💾.
3. Klik rechtsboven op **Implementeren** &rarr; **Implementaties beheren** (*Manage deployments*).
4. Klik rechtsboven in dat venster op het **potloodje ✏️ (Bewerken)**, kies bij *Versie* voor **Nieuwe versie** (*New version*) en klik op **Implementeren**.  
   *(Klaar! Uw bestaande Web-app URL blijft exact hetzelfde.)*

---

> **Waarom blokkeerde Google het losse script zonder "Geavanceerd"-knop?**
> Op nieuwe Gmail-accounts blokkeert Google losse scripts die toegang vragen tot uw volledige Google Drive (`DriveApp`), zeker wanneer er meerdere Google-accounts tegelijk in dezelfde browser zijn ingelogd.
>
> **De oplossing:** Het vernieuwde script gebruikt **géén Google Drive-rechten meer**, maar draait veilig binnen **één enkele Google Spreadsheet (`@OnlyCurrentDoc`)**! Daardoor laat Google het wél direct toe.

---

## Zo zet u het nu in 4 simpele stappen aan (3 minuten)

### Stap 1: Open een Privévenster / Incognitovenster en open één Google Spreadsheet
1. Open in uw browser een **Privévenster / Incognitovenster** *(zodat geen ander Google-account in de weg zit)* en log enkel in met uw gratis `lifesign...` Gmail-account.
2. Ga naar **https://sheets.google.com** en klik op **Lege spreadsheet (+)**.
3. Geef de spreadsheet linksboven gerust de naam `Lifesign-Watcher Centrale Kluizen`.
4. Klik in het menu bovenaan op **Uitbreidingen** (*Extensions*) &rarr; **Apps Script**.

### Stap 2: Plak de nieuwe Cloud-Wachter code
1. Dubbelklik op uw Mac op het vernieuwde bestand **[centrale_google_wachter.txt](file:///Users/stevenverdood/Library/CloudStorage/ProtonDrive-steven.verdood@proton.me-folder/Gemini/PrivateLife/Lifesign-Watcher/cloud-wachter/centrale_google_wachter.txt)**, selecteer alles (`Cmd + A`) en kopieer (`Cmd + C`).
2. Verwijder op het Apps Script-scherm het kleine standaardtekstje (`function myFunction() {}`) en plak (`Cmd + V`) de nieuwe code.
3. Klik bovenaan op het **Opslaan-icoontje** 💾.

### Stap 3: Klik op Uitvoeren & geef toestemming
1. Controleer bovenaan naast **▷ Uitvoeren** of **`startCentraleWachter`** geselecteerd staat, en klik op **▷ Uitvoeren**.
2. Klik op **Rechten controleren** &rarr; kies uw Gmail-account:
   * Omdat dit script nu veilig beperkt is tot alleen deze ene spreadsheet (`@OnlyCurrentDoc`), verschijnt nu wél ofwel meteen het scherm **Toestaan** (*Allow*), óf het waarschuwingsscherm waarop linksonder het kleine grijze woordje **Geavanceerd** (*Advanced*) staat &rarr; **Ga naar Naamloos project (onveilig)** &rarr; **Doorgaan / Toestaan**.
3. Onderaan ziet u nu: `Lifesign-Watcher Centrale Cloud-Wachter is ACTIEF!`.

### Stap 4: Zet de Web-link aan voor de Lifesign-Watcher App
1. Klik rechtsboven op de blauwe knop **Implementeren** (*Deploy*) &rarr; **Nieuwe implementatie** (*New deployment*).
2. Klik links naast *"Selecteer type"* op het **tandwieltje ⚙** en kies **Web-app**.
3. Stel in:
   * **Uitvoeren als:** *Ik*
   * **Wie heeft toegang:** **Iedereen** (*Anyone*)
4. Klik op **Implementeren** en kopieer de **Web-app URL** (`https://script.google.com/macros/s/.../exec`).

Plak die link onderaan in uw **Lifesign-Watcher** app bij **⚙ Cloud-Wachter verbinding** (of stuur hem hier in de chat zodat ik hem standaard voor u in de app inbak)!
