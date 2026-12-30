# Quran Class Tracker — Midnight Glow (Android APK)

## How to Build & Download Your `.apk` via GitHub Actions

1. **Create a new GitHub repository** at `https://github.com/new` (e.g., `quran-class-tracker`). Set it to Public or Private.
2. **Upload the extracted project files** (making sure `.github/workflows/build-apk.yml`, `package.json`, `capacitor.config.json`, and the `www/` folder sit at the root of the repository).
   - Via GitHub web UI: click **uploading an existing file** and drag the files/folders in, OR push via Git:
     ```bash
     git init
     git add .
     git commit -m "Initial Quran Class Tracker Midnight Glow"
     git branch -M main
     git remote add origin https://github.com/YOUR_USERNAME/quran-class-tracker.git
     git push -u origin main
     ```
3. **Wait for the build:** Open the **Actions** tab in your GitHub repository. You will see **Build Android APK** running automatically (takes ~3–5 minutes).
   - If it didn't start automatically, click **Build Android APK** → **Run workflow**.
4. **Download the `.apk`:** Once the workflow shows a green checkmark, click the run, scroll to **Artifacts**, and click **`QuranClassTracker-APK`**.
5. **Install on Android:** Unzip the downloaded artifact to get `QuranClassTracker.apk`, tap it on your phone, and allow **Install unknown apps** when prompted.

## Key Features Included
- **Midnight Glow** dark-first UI (with light theme toggle), mesh-gradient student cards, dot-matrix numerals (`Doto` + `Urbanist`), curved week strip, and solid blue action circles.
- **Per-Student Custom Weekdays** (`Mon–Sun` ISO integers `1–7`), independent class times, `"Copy schedule from sibling"`, and `scheduleHistory` so mid-month changes never break past records.
- **Exact Reminder Engine:** 5-minute pre-class notification + strictly capped **2 reminders** per missed class (`Day +1` and `Day +2`) using native Android `@capacitor/local-notifications`.
- **2160px Baked-Gradient PNG Export:** Combined Grid & Summary Table PNGs for all siblings, shareable directly to WhatsApp.
- **Offline Storage & Backup:** IndexedDB with JSON export/import and soft-delete student archiving.
