/* ============================================================
   Quran Class Tracker — Midnight Glow
   Complete offline-first app with Capacitor Android support
   ============================================================ */

(() => {
  'use strict';

  const DB_NAME = 'quran_class_tracker_v1';
  const DB_STORE = 'state';
  const LS_KEY = 'quran_class_tracker_state_v1';

  const DAY_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const DAY_NARROW = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  const MONTH_NAMES = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  const REASONS = ['Sick', 'Internet', 'Travel', 'Teacher Off'];

  const MESH_THEMES = {
    ocean: { label: 'Ocean', dot: '#28B7E8', c1: '#0A5BD8', c2: '#28B7E8', c3: '#DDE6F5' },
    ember: { label: 'Ember', dot: '#FF6A3D', c1: '#C71F3F', c2: '#FF6A3D', c3: '#E9A0B0' },
    violet: { label: 'Violet', dot: '#7B72F5', c1: '#241A78', c2: '#7B72F5', c3: '#D79AA0' },
    gold: { label: 'Gold', dot: '#D08A1D', c1: '#7A4B10', c2: '#D08A1D', c3: '#5F7FB5' }
  };

  const STATUS_META = {
    attended: { label: 'Attended', symbol: '✓', color: '#D9FF63' },
    missed: { label: 'Missed', symbol: '✗', color: '#FF5A3C' },
    makeup: { label: 'Makeup', symbol: '↻', color: '#FFB224' },
    holiday: { label: 'Holiday', symbol: '☾', color: '#8A90A2' }
  };

  /* -------------------- Thin SVG Icons (Lucide stroke 1.5) -------------------- */
  const ICONS = {
    bell: '<svg viewBox="0 0 24 24" class="icon"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>',
    video: '<svg viewBox="0 0 24 24" class="icon icon-sm"><rect x="2" y="6" width="14" height="12" rx="2"/><path d="m22 8-6 4 6 4V8z"/></svg>',
    check: '<svg viewBox="0 0 24 24" class="icon"><polyline points="20 6 9 17 4 12"/></svg>',
    x: '<svg viewBox="0 0 24 24" class="icon"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
    moon: '<svg viewBox="0 0 24 24" class="icon"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>',
    makeup: '<svg viewBox="0 0 24 24" class="icon"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>',
    pencil: '<svg viewBox="0 0 24 24" class="icon icon-sm"><path d="M17 3a2.83 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>',
    plus: '<svg viewBox="0 0 24 24" class="icon icon-sm"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>',
    chevLeft: '<svg viewBox="0 0 24 24" class="icon icon-sm"><polyline points="15 18 9 12 15 6"/></svg>',
    chevRight: '<svg viewBox="0 0 24 24" class="icon icon-sm"><polyline points="9 18 15 12 9 6"/></svg>',
    share: '<svg viewBox="0 0 24 24" class="icon icon-sm"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>',
    download: '<svg viewBox="0 0 24 24" class="icon icon-sm"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>'
  };

  /* -------------------- Timezone-Free Date Helpers -------------------- */
  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function toDateStr(d) {
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  }

  function parseDateStr(str) {
    const [y, m, d] = str.split('-').map(Number);
    return new Date(y, m - 1, d, 12, 0, 0, 0);
  }

  function todayStr() {
    return toDateStr(new Date());
  }

  function addDays(dateStr, delta) {
    const d = parseDateStr(dateStr);
    d.setDate(d.getDate() + delta);
    return toDateStr(d);
  }

  /** Single shared ISO weekday helper: 1 = Mon ... 7 = Sun */
  function getIsoWeekday(dateStr) {
    const js = parseDateStr(dateStr).getDay(); // 0 = Sun ... 6 = Sat
    return js === 0 ? 7 : js;
  }

  function formatTime12(hhmm) {
    if (!hhmm || !hhmm.includes(':')) return { time: '5:00', ampm: 'PM', full: '5:00 PM' };
    const [hRaw, mRaw] = hhmm.split(':').map(Number);
    const ampm = hRaw >= 12 ? 'PM' : 'AM';
    const h = hRaw % 12 || 12;
    const t = `${h}:${pad2(mRaw)}`;
    return { time: t, ampm, full: `${t} ${ampm}` };
  }

  function formatShortDate(dateStr) {
    const d = parseDateStr(dateStr);
    const wd = DAY_SHORT[getIsoWeekday(dateStr) - 1];
    return `${wd}, ${d.getDate()} ${MONTH_NAMES[d.getMonth()].slice(0, 3)}`;
  }

  function formatHijri(dateStr, offsetDays = 0) {
    const d = parseDateStr(addDays(dateStr, offsetDays));
    try {
      const fmt = new Intl.DateTimeFormat('en-u-ca-islamic', {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      });
      return fmt.format(d);
    } catch {
      return '';
    }
  }

  function formatHijriMonth(year, monthIdx, offsetDays = 0) {
    const d = new Date(year, monthIdx, 15, 12, 0, 0);
    d.setDate(d.getDate() + offsetDays);
    try {
      const fmt = new Intl.DateTimeFormat('en-u-ca-islamic', {
        month: 'long',
        year: 'numeric'
      });
      return fmt.format(d);
    } catch {
      return '';
    }
  }

  function getMondayOfWeek(dateStr) {
    const iso = getIsoWeekday(dateStr);
    return addDays(dateStr, -(iso - 1));
  }

  function daysInMonth(year, monthIdx) {
    return new Date(year, monthIdx + 1, 0).getDate();
  }

  /* Deterministic positive 32-bit int for Android notification IDs */
  function hashNotificationId(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return Math.abs(h % 2000000000) + 1;
  }

  function resolveJoinUrl(raw) {
    const val = String(raw || '').trim();
    if (!val) return '';
    // If user typed a phone number (e.g. +92 334 3322874), open WhatsApp directly
    const digitsOnly = val.replace(/[^\d]/g, '');
    if (/^[+\d][\d\s()-]{6,}$/.test(val) && digitsOnly.length >= 7) {
      return `https://wa.me/${digitsOnly}`;
    }
    if (/^(https?:|whatsapp:|tel:)/i.test(val)) return val;
    return `https://${val}`;
  }

  function escapeHtml(str) {
    return String(str || '').replace(/[&<>"']/g, ch => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[ch]);
  }

  /* -------------------- Default State & Seed Data -------------------- */
  function createSeedState() {
    const today = todayStr();
    const y = Number(today.slice(0, 4));
    const m = Number(today.slice(5, 7)) - 1;
    const firstOfMonth = `${y}-${pad2(m + 1)}-01`;
    const students = [
      {
        id: 'stu_ali',
        name: 'Ali',
        mesh: 'ocean',
        teacher: 'Ustadh Bilal',
        classLink: 'https://wa.me/923343322874',
        activeDays: [1, 2, 3, 4, 5], // Mon–Fri
        classTime: '17:00',
        isArchived: false,
        scheduleHistory: [
          { effectiveFrom: '2020-01-01', activeDays: [1, 2, 3, 4, 5], classTime: '17:00' }
        ]
      },
      {
        id: 'stu_sara',
        name: 'Sara',
        mesh: 'violet',
        teacher: 'Ustadh Bilal',
        classLink: 'https://wa.me/923343322874',
        activeDays: [1, 3, 4, 6], // Mon, Wed, Thu, Sat
        classTime: '17:30',
        isArchived: false,
        scheduleHistory: [
          { effectiveFrom: '2020-01-01', activeDays: [1, 3, 4, 6], classTime: '17:30' }
        ]
      }
    ];

    // Seed gentle sample records for the current month before today
    const records = {};
    const maxDay = Number(today.slice(8, 10));
    for (let day = 1; day < maxDay; day++) {
      const ds = `${y}-${pad2(m + 1)}-${pad2(day)}`;
      const iso = getIsoWeekday(ds);
      if (students[0].activeDays.includes(iso)) {
        let status = 'attended';
        let note = '';
        let reason = '';
        if (day === 3) { status = 'missed'; reason = 'Internet'; note = 'Power outage'; }
        else if (day === 10) { status = 'holiday'; note = 'Teacher off'; }
        else if (day === 11) { status = 'attended'; note = 'Surah Yaseen v. 1–12'; }
        records[`${students[0].id}_${ds}`] = {
          id: `${students[0].id}_${ds}`,
          studentId: students[0].id,
          date: ds,
          status,
          reason,
          note,
          updatedAt: Date.now()
        };
      }
      if (students[1].activeDays.includes(iso)) {
        let status = 'attended';
        let note = '';
        let reason = '';
        if (day === 6) { status = 'missed'; reason = 'Sick'; note = 'Fever'; }
        else if (day === 8) { status = 'makeup'; note = 'Made up missed class'; }
        else if (day === 10) { status = 'holiday'; note = 'Teacher off'; }
        records[`${students[1].id}_${ds}`] = {
          id: `${students[1].id}_${ds}`,
          studentId: students[1].id,
          date: ds,
          status,
          reason,
          note,
          updatedAt: Date.now()
        };
      }
    }

    return {
      version: 1,
      students,
      records,
      remindersSent: {}, // key: `${studentId}_${date}_${type}` -> timestamp
      settings: {
        theme: 'dark',
        preClassEnabled: true,
        missedRemindersEnabled: true,
        autoMissedHour: 22,
        hijriOffsetDays: 0,
        monthlyTarget: 20
      },
      firstUsed: firstOfMonth
    };
  }

  /* -------------------- IndexedDB Persistence -------------------- */
  let state = null;
  let dbPromise = null;

  function openDb() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve) => {
      if (!window.indexedDB) { resolve(null); return; }
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(DB_STORE)) {
          db.createObjectStore(DB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    });
    return dbPromise;
  }

  async function loadState() {
    try {
      const db = await openDb();
      if (db) {
        const saved = await new Promise((resolve) => {
          const tx = db.transaction(DB_STORE, 'readonly');
          const req = tx.objectStore(DB_STORE).get('app');
          req.onsuccess = () => resolve(req.result || null);
          req.onerror = () => resolve(null);
        });
        if (saved && Array.isArray(saved.students)) return saved;
      }
    } catch { /* fall through */ }

    try {
      const raw = localStorage.getItem(LS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.students)) return parsed;
      }
    } catch { /* ignore */ }

    return createSeedState();
  }

  async function saveState() {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify(state));
    } catch { /* ignore quota */ }
    try {
      const db = await openDb();
      if (db) {
        await new Promise((resolve) => {
          const tx = db.transaction(DB_STORE, 'readwrite');
          tx.objectStore(DB_STORE).put(state, 'app');
          tx.oncomplete = () => resolve();
          tx.onerror = () => resolve();
        });
      }
    } catch { /* ignore */ }
    syncNativeNotifications();
  }

  /* -------------------- Schedule & Math Helpers -------------------- */
  function getScheduleForDate(student, dateStr) {
    const hist = Array.isArray(student.scheduleHistory) ? [...student.scheduleHistory] : [];
    hist.sort((a, b) => a.effectiveFrom.localeCompare(b.effectiveFrom));
    let active = null;
    for (const entry of hist) {
      if (entry.effectiveFrom <= dateStr) active = entry;
    }
    if (active) {
      return {
        activeDays: Array.isArray(active.activeDays) ? active.activeDays : [],
        classTime: active.classTime || student.classTime || '17:00'
      };
    }
    return {
      activeDays: Array.isArray(student.activeDays) ? student.activeDays : [],
      classTime: student.classTime || '17:00'
    };
  }

  function isStudentScheduledOn(student, dateStr) {
    if (student.isArchived) return false;
    const sched = getScheduleForDate(student, dateStr);
    return sched.activeDays.includes(getIsoWeekday(dateStr));
  }

  function getNextScheduledDate(student, fromDateStr) {
    for (let i = 1; i <= 14; i++) {
      const ds = addDays(fromDateStr, i);
      if (isStudentScheduledOn(student, ds)) return ds;
    }
    return null;
  }

  function getRecord(studentId, dateStr) {
    return state.records[`${studentId}_${dateStr}`] || null;
  }

  function getMonthStats(student, year, monthIdx) {
    const today = todayStr();
    const totalDays = daysInMonth(year, monthIdx);
    let scheduled = 0;
    let attended = 0;
    let missed = 0;
    let makeup = 0;
    let holiday = 0;

    for (let d = 1; d <= totalDays; d++) {
      const ds = `${year}-${pad2(monthIdx + 1)}-${pad2(d)}`;
      const isDue = isStudentScheduledOn(student, ds);
      const rec = getRecord(student.id, ds);

      if (rec) {
        if (rec.status === 'holiday') {
          holiday++;
          continue;
        }
        if (rec.status === 'makeup') {
          makeup++;
          continue;
        }
        if (rec.status === 'attended') attended++;
        if (rec.status === 'missed') missed++;
      }

      if (isDue && ds <= today) {
        scheduled++;
      }
    }

    const denom = Math.max(scheduled, attended + missed);
    const pct = denom > 0 ? Math.round((attended / denom) * 100) : null;
    return { scheduled: denom, attended, missed, makeup, holiday, pct };
  }

  function activeStudents() {
    return state.students.filter(s => !s.isArchived);
  }

  /* -------------------- Capacitor Native Notifications Bridge -------------------- */
  function getCapacitor() {
    return window.Capacitor || null;
  }

  function buildPendingReminders() {
    const list = [];
    const today = todayStr();
    const now = new Date();
    const students = activeStudents();

    if (state.settings.preClassEnabled) {
      for (let i = 0; i < 7; i++) {
        const ds = addDays(today, i);
        for (const s of students) {
          if (!isStudentScheduledOn(s, ds)) continue;
          const rec = getRecord(s.id, ds);
          if (rec && (rec.status === 'holiday' || rec.status === 'attended')) continue;
          const sched = getScheduleForDate(s, ds);
          const [h, m] = sched.classTime.split(':').map(Number);
          const trigger = parseDateStr(ds);
          trigger.setHours(h, m, 0, 0);
          trigger.setMinutes(trigger.getMinutes() - 5);
          if (trigger.getTime() > now.getTime() + 15000) {
            list.push({
              key: `${s.id}_${ds}_pre`,
              id: hashNotificationId(`${s.id}_${ds}_pre`),
              title: 'Quran Class in 5 Minutes',
              body: `${s.name}'s Quran class starts in 5 minutes—get your Quran and notebook ready.`,
              at: trigger,
              type: 'pre_class',
              studentName: s.name,
              date: ds
            });
          }
        }
      }
    }

    // Strict max 2 reminders per missed class: Day +1 and Day +2 ONLY
    if (state.settings.missedRemindersEnabled) {
      for (const rec of Object.values(state.records)) {
        if (rec.status !== 'missed') continue;
        const s = state.students.find(x => x.id === rec.studentId && !x.isArchived);
        if (!s) continue;
        const d1 = addDays(rec.date, 1);
        const d2 = addDays(rec.date, 2);

        const t1 = parseDateStr(d1);
        t1.setHours(10, 0, 0, 0);
        if (t1.getTime() > now.getTime() && !state.remindersSent[`${s.id}_${rec.date}_d1`]) {
          list.push({
            key: `${s.id}_${rec.date}_d1`,
            id: hashNotificationId(`${s.id}_${rec.date}_d1`),
            title: 'Missed Quran Class',
            body: `You missed ${s.name}'s Quran class yesterday (${formatShortDate(rec.date)}).`,
            at: t1,
            type: 'missed_day1',
            studentName: s.name,
            date: rec.date
          });
        }

        const t2 = parseDateStr(d2);
        t2.setHours(10, 0, 0, 0);
        if (t2.getTime() > now.getTime() && !state.remindersSent[`${s.id}_${rec.date}_d2`]) {
          list.push({
            key: `${s.id}_${rec.date}_d2`,
            id: hashNotificationId(`${s.id}_${rec.date}_d2`),
            title: 'Final Reminder: Missed Class',
            body: `Final reminder: ${s.name}'s missed class from 2 days ago (${formatShortDate(rec.date)}) still needs a makeup.`,
            at: t2,
            type: 'missed_day2',
            studentName: s.name,
            date: rec.date
          });
        }
      }
    }

    list.sort((a, b) => a.at.getTime() - b.at.getTime());
    return list;
  }

  async function syncNativeNotifications() {
    const cap = getCapacitor();
    const LN = cap && cap.Plugins && cap.Plugins.LocalNotifications;
    if (!LN) return;
    try {
      const pending = await LN.getPending();
      if (pending && pending.notifications && pending.notifications.length) {
        await LN.cancel({ notifications: pending.notifications.map(n => ({ id: n.id })) });
      }
      const next = buildPendingReminders().slice(0, 40);
      if (!next.length) return;
      await LN.schedule({
        notifications: next.map(r => ({
          id: r.id,
          title: r.title,
          body: r.body,
          schedule: { at: r.at },
          smallIcon: 'ic_stat_icon'
        }))
      });
    } catch { /* ignore if permission not granted yet */ }
  }

  async function requestNotificationPermission() {
    const cap = getCapacitor();
    const LN = cap && cap.Plugins && cap.Plugins.LocalNotifications;
    if (LN) {
      try {
        const res = await LN.requestPermissions();
        if (res.display === 'granted') {
          await syncNativeNotifications();
          showSnackbar('Android reminders enabled');
        } else {
          showSnackbar('Allow notifications in Android settings');
        }
        return;
      } catch { /* fallback */ }
    }
    if ('Notification' in window) {
      try {
        const perm = await Notification.requestPermission();
        showSnackbar(perm === 'granted' ? 'Browser reminders enabled' : 'Notifications blocked');
      } catch {
        showSnackbar('Notifications unavailable here');
      }
    } else {
      showSnackbar('Reminders work natively inside the Android APK');
    }
  }

  /* -------------------- UI State -------------------- */
  const ui = {
    tab: 'today',
    selectedDate: todayStr(),
    calYear: Number(todayStr().slice(0, 4)),
    calMonth: Number(todayStr().slice(5, 7)) - 1,
    reportYear: Number(todayStr().slice(0, 4)),
    reportMonth: Number(todayStr().slice(5, 7)) - 1,
    reportMode: 'grid' // 'grid' | 'table'
  };

  let snackbarTimer = null;
  let undoSnapshot = null;

  function showSnackbar(message, undoFn = null) {
    const el = document.getElementById('snackbar');
    const textEl = document.getElementById('snackbar-text');
    const btn = document.getElementById('snackbar-action');
    textEl.textContent = message;
    clearTimeout(snackbarTimer);

    if (undoFn) {
      undoSnapshot = undoFn;
      btn.classList.remove('hidden');
      btn.onclick = async () => {
        if (undoSnapshot) {
          await undoSnapshot();
          undoSnapshot = null;
        }
        el.classList.add('hidden');
      };
    } else {
      undoSnapshot = null;
      btn.classList.add('hidden');
      btn.onclick = null;
    }

    el.classList.remove('hidden');
    snackbarTimer = setTimeout(() => {
      el.classList.add('hidden');
    }, 5000);
  }

  function openSheet(html) {
    document.getElementById('sheet-body').innerHTML = html;
    document.getElementById('sheet-backdrop').classList.remove('hidden');
    document.getElementById('sheet-container').classList.remove('hidden');
  }

  function closeSheet() {
    document.getElementById('sheet-backdrop').classList.add('hidden');
    document.getElementById('sheet-container').classList.add('hidden');
  }

  /* -------------------- Attendance Mutations -------------------- */
  async function setAttendance(studentId, dateStr, status, extra = {}) {
    const key = `${studentId}_${dateStr}`;
    const prev = state.records[key] ? { ...state.records[key] } : null;

    if (prev && prev.status === status && !extra.force) {
      delete state.records[key];
      await saveState();
      render();
      showSnackbar('Entry cleared', async () => {
        state.records[key] = prev;
        await saveState();
        render();
      });
      return;
    }

    state.records[key] = {
      id: key,
      studentId,
      date: dateStr,
      status,
      reason: extra.reason !== undefined ? extra.reason : (status === 'missed' ? (prev?.reason || '') : ''),
      note: extra.note !== undefined ? extra.note : (prev?.note || ''),
      updatedAt: Date.now()
    };

    // Cancel pending missed-class alerts if updated away from missed
    if (status !== 'missed') {
      state.remindersSent[`${studentId}_${dateStr}_d1`] = Date.now();
      state.remindersSent[`${studentId}_${dateStr}_d2`] = Date.now();
    } else {
      delete state.remindersSent[`${studentId}_${dateStr}_d1`];
      delete state.remindersSent[`${studentId}_${dateStr}_d2`];
    }

    await saveState();
    render();
    showSnackbar(`Marked ${STATUS_META[status].label}`, async () => {
      if (prev) state.records[key] = prev;
      else delete state.records[key];
      await saveState();
      render();
    });
  }

  async function bulkSetScheduled(dateStr, status) {
    const scheduled = activeStudents().filter(s => isStudentScheduledOn(s, dateStr));
    if (!scheduled.length) return;
    const backup = {};
    for (const s of scheduled) {
      const key = `${s.id}_${dateStr}`;
      backup[key] = state.records[key] ? { ...state.records[key] } : null;
      // Preserve existing note & never silently overwrite Holiday
      if (backup[key] && backup[key].status === 'holiday') continue;
      state.records[key] = {
        id: key,
        studentId: s.id,
        date: dateStr,
        status,
        reason: status === 'missed' ? (backup[key]?.reason || '') : '',
        note: backup[key]?.note || '',
        updatedAt: Date.now()
      };
      if (status !== 'missed') {
        state.remindersSent[`${s.id}_${dateStr}_d1`] = Date.now();
        state.remindersSent[`${s.id}_${dateStr}_d2`] = Date.now();
      }
    }
    await saveState();
    render();
    showSnackbar(`All scheduled marked ${STATUS_META[status].label}`, async () => {
      for (const [k, v] of Object.entries(backup)) {
        if (v) state.records[k] = v;
        else delete state.records[k];
      }
      await saveState();
      render();
    });
  }

  /* -------------------- Render Engine -------------------- */
  function render() {
    document.body.classList.toggle('theme-light', state.settings.theme === 'light');
    document.querySelectorAll('.nav-item').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tab === ui.tab);
    });

    const main = document.getElementById('main-content');
    if (ui.tab === 'today') main.innerHTML = renderTodayView();
    else if (ui.tab === 'report') main.innerHTML = renderReportView();
    else if (ui.tab === 'students') main.innerHTML = renderStudentsView();
    else main.innerHTML = renderSettingsView();

    bindCurrentViewEvents();
    if (ui.tab === 'report') {
      requestAnimationFrame(() => drawReportPreview());
    }
  }

  /* ---------- TODAY VIEW ---------- */
  function renderTodayView() {
    const today = todayStr();
    const sel = ui.selectedDate;
    const students = activeStudents();
    const dueToday = students.filter(s => isStudentScheduledOn(s, sel));
    const offToday = students.filter(s => !isStudentScheduledOn(s, sel));
    const pendingRem = buildPendingReminders();
    const hijri = formatHijri(sel, state.settings.hijriOffsetDays);

    // Week strip (Mon–Sun containing selected date)
    const mon = getMondayOfWeek(sel);
    const weekDaysHtml = Array.from({ length: 7 }, (_, i) => {
      const ds = addDays(mon, i);
      const dayNum = Number(ds.slice(8, 10));
      const isToday = ds === today;
      const isSel = ds === sel;
      let dotClass = '';
      for (const s of students) {
        const r = getRecord(s.id, ds);
        if (r?.status === 'missed') { dotClass = 'has-missed'; break; }
        if (r?.status === 'makeup') dotClass = 'has-makeup';
        else if (r?.status === 'attended' && !dotClass) dotClass = 'has-attended';
      }
      return `
        <button class="week-day ${isToday ? 'is-today' : ''} ${isSel ? 'is-selected' : ''}" data-pick-date="${ds}" aria-label="${formatShortDate(ds)}">
          <span class="wd-name">${DAY_SHORT[i].slice(0, 3)}</span>
          <span class="wd-num">${dayNum}</span>
          <span class="week-dot ${dotClass}"></span>
        </button>
      `;
    }).join('');

    // Hero next/primary class time
    const firstDue = dueToday[0];
    const heroSched = firstDue ? getScheduleForDate(firstDue, sel) : null;
    const timeObj = heroSched ? formatTime12(heroSched.classTime) : { time: '--:--', ampm: '', full: '' };
    const joinLink = firstDue?.classLink || '';

    // Student mesh cards
    let cardsHtml = '';
    if (!students.length) {
      cardsHtml = `
        <div class="panel" style="text-align:center; padding:28px 20px;">
          <p style="margin:0; font-weight:600;">Add your first student to start tracking.</p>
          <button class="pill-btn pill-blue" data-open-add-student="1">${ICONS.plus} Add student</button>
        </div>
      `;
    } else if (!dueToday.length) {
      cardsHtml = `
        <div class="panel" style="text-align:center; padding:24px 18px;">
          <p style="margin:0; font-weight:600;">No scheduled classes on ${formatShortDate(sel)}</p>
          <span class="muted-text">Tap a sibling below to log a makeup or extra class.</span>
        </div>
      `;
    } else {
      cardsHtml = dueToday.map(s => {
        const sched = getScheduleForDate(s, sel);
        const t = formatTime12(sched.classTime);
        const rec = getRecord(s.id, sel);
        const st = rec?.status || '';
        const notePreview = rec?.note ? `<div class="mesh-note-preview">${escapeHtml(rec.note)}</div>` : '';
        return `
          <article class="mesh-card mesh-${s.mesh || 'ocean'}">
            <div class="mesh-scrim"></div>
            <div class="mesh-content">
              <div class="mesh-head">
                <div>
                  <h2 class="mesh-name">${escapeHtml(s.name)}</h2>
                  <div class="mesh-meta">${t.full}${s.teacher ? ` · ${escapeHtml(s.teacher)}` : ''}</div>
                  ${notePreview}
                </div>
                <button class="frost-circle" data-edit-day="${sel}" aria-label="Edit note for ${escapeHtml(s.name)}">
                  ${ICONS.pencil}
                </button>
              </div>
              <div class="mesh-actions">
                <div class="action-slot">
                  <button class="status-circle ${st === 'attended' ? 'selected-attended' : ''}" data-log="${s.id}|${sel}|attended" aria-label="Mark ${escapeHtml(s.name)} attended">
                    ${ICONS.check}
                  </button>
                  <span class="action-label">Attended</span>
                </div>
                <div class="action-slot">
                  <button class="status-circle ${st === 'missed' ? 'selected-missed' : ''}" data-log="${s.id}|${sel}|missed" aria-label="Mark ${escapeHtml(s.name)} missed">
                    ${ICONS.x}
                  </button>
                  <span class="action-label">Missed</span>
                </div>
                <div class="action-slot">
                  <button class="status-circle ${st === 'holiday' ? 'selected-holiday' : ''}" data-log="${s.id}|${sel}|holiday" aria-label="Mark ${escapeHtml(s.name)} holiday">
                    ${ICONS.moon}
                  </button>
                  <span class="action-label">Holiday</span>
                </div>
              </div>
            </div>
          </article>
        `;
      }).join('');
    }

    // Bulk buttons only when 2+ students are scheduled today
    const bulkHtml = dueToday.length >= 2 ? `
      <div class="bulk-row">
        <button class="pill-btn pill-white" data-bulk="attended">All Attended</button>
        <button class="frost-btn" style="min-height:48px; font-size:15px;" data-bulk="missed">All Missed</button>
      </div>
    ` : '';

    // Off-day sibling quiet line
    let offDayHtml = '';
    if (offToday.length) {
      const desc = offToday.map(s => {
        const next = getNextScheduledDate(s, sel);
        if (!next) return `${escapeHtml(s.name)} · Paused`;
        return `${escapeHtml(s.name)} · Next ${DAY_SHORT[getIsoWeekday(next) - 1]}`;
      }).join('  |  ');
      offDayHtml = `
        <button class="offday-banner" data-edit-day="${sel}">
          <span>No class today: <strong>${desc}</strong></span>
          <span>${ICONS.plus}</span>
        </button>
      `;
    }

    // Monthly totals tiles with Doto numerals
    const totalsHtml = students.length ? `
      <div class="totals-grid ${students.length === 1 ? 'single' : ''}">
        ${students.map(s => {
          const st = getMonthStats(s, ui.calYear, ui.calMonth);
          const pctLabel = st.pct === null ? '—' : `${st.pct}%`;
          const fillW = st.pct === null ? 0 : st.pct;
          const dotColor = MESH_THEMES[s.mesh || 'ocean']?.dot || '#3B7DF0';
          return `
            <div class="total-tile">
              <div class="total-tile-top">
                <span class="total-tile-name">
                  <span class="student-dot" style="background:${dotColor};"></span>
                  ${escapeHtml(s.name)}
                </span>
                <span class="total-tile-pct">${pctLabel}</span>
              </div>
              <div class="dot-num total-tile-num">${st.attended}<span style="opacity:.45;font-size:20px;">/${st.scheduled || 0}</span></div>
              <div class="progress-track"><div class="progress-fill" style="width:${fillW}%;"></div></div>
            </div>
          `;
        }).join('')}
      </div>
    ` : '';

    // Calendar Panel
    const calHtml = renderCalendarPanel(students, ui.calYear, ui.calMonth);

    return `
      <header class="top-header">
        <div>
          <div class="header-date">${formatShortDate(sel)}${sel === today ? ' · Today' : ''}</div>
          ${hijri ? `<div class="header-hijri">${hijri}</div>` : ''}
        </div>
        <button class="frost-circle" id="open-bell-btn" aria-label="Reminders">
          ${ICONS.bell}
          ${pendingRem.length ? '<span class="bell-badge"></span>' : ''}
        </button>
      </header>

      <div class="week-strip" role="group" aria-label="Week selector">${weekDaysHtml}</div>

      ${heroSched ? `
        <div class="hero-time-row">
          <div class="hero-time-group">
            <span class="hero-label">${dueToday.length > 1 ? 'Next Class' : 'Class Time'}</span>
            <div class="dot-num hero-time">${timeObj.time}<span class="hero-ampm">${timeObj.ampm}</span></div>
          </div>
          ${joinLink ? `
            <a class="frost-btn" href="${escapeHtml(resolveJoinUrl(joinLink))}" target="_blank" rel="noopener noreferrer" style="text-decoration:none;">
              ${ICONS.video} Call on WhatsApp
            </a>
          ` : ''}
        </div>
      ` : ''}

      ${bulkHtml}
      ${cardsHtml}
      ${offDayHtml}
      ${totalsHtml}
      ${calHtml}
    `;
  }

  function renderCalendarPanel(students, year, monthIdx) {
    const today = todayStr();
    const firstStr = `${year}-${pad2(monthIdx + 1)}-01`;
    const leadingBlanks = getIsoWeekday(firstStr) - 1; // Mon=0
    const count = daysInMonth(year, monthIdx);

    let cells = '';
    for (let i = 0; i < leadingBlanks; i++) {
      cells += `<div class="cal-cell empty" aria-hidden="true"></div>`;
    }

    for (let d = 1; d <= count; d++) {
      const ds = `${year}-${pad2(monthIdx + 1)}-${pad2(d)}`;
      const isToday = ds === today;
      const anyScheduled = students.some(s => isStudentScheduledOn(s, ds));

      const segs = students.map(s => {
        const rec = getRecord(s.id, ds);
        if (rec) {
          const meta = STATUS_META[rec.status];
          return `<span class="cal-seg st-${rec.status}" title="${escapeHtml(s.name)}: ${meta.label}">${meta.symbol}</span>`;
        }
        if (!isStudentScheduledOn(s, ds)) {
          return `<span class="cal-seg st-blank" title="${escapeHtml(s.name)}: Off day"></span>`;
        }
        return `<span class="cal-seg st-unlogged"></span>`;
      }).join('');

      cells += `
        <button class="cal-cell ${isToday ? 'is-today' : ''} ${!anyScheduled ? 'off-all' : ''}" data-edit-day="${ds}" aria-label="${formatShortDate(ds)}">
          <span class="cal-day-num">${d}</span>
          <div class="cal-segs ${students.length >= 3 ? 'stacked' : ''}">${segs}</div>
        </button>
      `;
    }

    const stuLegend = students.map((s, idx) => {
      const dot = MESH_THEMES[s.mesh || 'ocean']?.dot || '#3B7DF0';
      const pos = students.length === 2 ? (idx === 0 ? ' (L)' : ' (R)') : '';
      return `<span class="legend-item"><span class="student-dot" style="background:${dot};"></span>${escapeHtml(s.name)}${pos}</span>`;
    }).join('');

    return `
      <section class="calendar-panel" aria-label="Monthly calendar">
        <div class="cal-header">
          <h3 class="cal-title">${MONTH_NAMES[monthIdx]} ${year}</h3>
          <div class="cal-nav">
            <button class="cal-nav-btn" id="cal-prev" aria-label="Previous month">${ICONS.chevLeft}</button>
            <button class="cal-nav-btn" id="cal-next" aria-label="Next month">${ICONS.chevRight}</button>
          </div>
        </div>
        <div class="cal-weekdays">
          ${DAY_NARROW.map(d => `<span>${d}</span>`).join('')}
        </div>
        <div class="cal-grid">${cells}</div>
        <div class="cal-legend">
          <span class="legend-item"><span class="legend-swatch" style="background:var(--lime);">✓</span>Attended</span>
          <span class="legend-item"><span class="legend-swatch" style="background:var(--coral);">✗</span>Missed</span>
          <span class="legend-item"><span class="legend-swatch" style="background:var(--amber);">↻</span>Makeup</span>
          <span class="legend-item"><span class="legend-swatch" style="background:var(--slate);">☾</span>Holiday</span>
          ${stuLegend}
        </div>
      </section>
    `;
  }

  /* ---------- REPORT VIEW ---------- */
  function renderReportView() {
    const label = `${MONTH_NAMES[ui.reportMonth]} ${ui.reportYear}`;
    return `
      <header class="top-header">
        <div>
          <h1 class="screen-title">Report</h1>
          <div class="header-hijri">Exportable 2160px PNG · Midnight Glow</div>
        </div>
      </header>

      <div class="row-between">
        <div class="segmented" style="padding:2px;">
          <button class="cal-nav-btn" id="rep-prev" aria-label="Previous month" style="border:none;background:transparent;">${ICONS.chevLeft}</button>
          <span style="padding:0 10px; font-size:14px; font-weight:600; display:flex; align-items:center;">${label}</span>
          <button class="cal-nav-btn" id="rep-next" aria-label="Next month" style="border:none;background:transparent;">${ICONS.chevRight}</button>
        </div>
        <div class="segmented">
          <button class="seg-btn ${ui.reportMode === 'grid' ? 'active' : ''}" data-rep-mode="grid">Grid</button>
          <button class="seg-btn ${ui.reportMode === 'table' ? 'active' : ''}" data-rep-mode="table">Table</button>
        </div>
      </div>

      <div class="report-preview-wrap">
        <canvas id="report-canvas"></canvas>
      </div>

      <div class="bulk-row">
        <button class="pill-btn pill-blue" id="btn-share-png">${ICONS.share} Share PNG</button>
        <button class="pill-btn pill-ghost" id="btn-save-png">${ICONS.download} Save PNG</button>
      </div>
    `;
  }

  /* ---------- STUDENTS VIEW ---------- */
  function renderStudentsView() {
    const students = activeStudents();
    const listHtml = students.length ? students.map(s => {
      const daysTxt = s.activeDays.length
        ? s.activeDays.slice().sort((a, b) => a - b).map(d => DAY_SHORT[d - 1]).join(', ')
        : 'Paused · No scheduled days';
      const t = formatTime12(s.classTime).full;
      return `
        <article class="mesh-card mesh-${s.mesh || 'ocean'}" style="padding:18px 20px;">
          <div class="mesh-scrim"></div>
          <div class="mesh-content" style="gap:10px;">
            <div class="mesh-head">
              <div>
                <h2 class="mesh-name">${escapeHtml(s.name)}</h2>
                <div class="mesh-meta">${daysTxt} · ${t}</div>
                ${s.teacher ? `<div class="mesh-meta" style="opacity:.85;">${escapeHtml(s.teacher)}</div>` : ''}
              </div>
              <button class="frost-circle" data-edit-student="${s.id}" aria-label="Edit ${escapeHtml(s.name)}">${ICONS.pencil}</button>
            </div>
          </div>
        </article>
      `;
    }).join('') : `
      <div class="panel" style="text-align:center;">
        <p style="margin:0;">No students yet.</p>
      </div>
    `;

    return `
      <header class="top-header">
        <div>
          <h1 class="screen-title">Students</h1>
          <div class="header-hijri">Custom weekly schedule per student</div>
        </div>
      </header>
      ${listHtml}
      <button class="pill-btn pill-blue" data-open-add-student="1" style="width:100%;">${ICONS.plus} Add student</button>
    `;
  }

  /* ---------- SETTINGS VIEW ---------- */
  function renderSettingsView() {
    const st = state.settings;
    return `
      <header class="top-header">
        <div>
          <h1 class="screen-title">Settings</h1>
          <div class="header-hijri">Reminders, calendar & offline backup</div>
        </div>
      </header>

      <div class="panel">
        <h2 class="panel-title">Reminders</h2>
        <div class="toggle-row">
          <div>
            <div style="font-weight:600; font-size:15px;">5-min pre-class alert</div>
            <div class="muted-text">Uses each student's own weekdays & time</div>
          </div>
          <button class="toggle-switch ${st.preClassEnabled ? 'on' : ''}" data-toggle="preClassEnabled" aria-label="Toggle 5 minute reminder"></button>
        </div>
        <div class="divider"></div>
        <div class="toggle-row">
          <div>
            <div style="font-weight:600; font-size:15px;">Missed-class follow-ups</div>
            <div class="muted-text">Strictly max 2 alerts: Day +1 & Day +2</div>
          </div>
          <button class="toggle-switch ${st.missedRemindersEnabled ? 'on' : ''}" data-toggle="missedRemindersEnabled" aria-label="Toggle missed class reminders"></button>
        </div>
        <button class="pill-btn pill-ghost" id="btn-enable-notif" style="width:100%;">Request / Verify Notification Permission</button>
      </div>

      <div class="panel">
        <h2 class="panel-title">Display & Calendar</h2>
        <div class="row-between">
          <div>
            <div style="font-weight:600; font-size:15px;">Theme</div>
            <div class="muted-text">Midnight Glow dark or Light</div>
          </div>
          <div class="segmented">
            <button class="seg-btn ${st.theme === 'dark' ? 'active' : ''}" data-theme="dark">Dark</button>
            <button class="seg-btn ${st.theme === 'light' ? 'active' : ''}" data-theme="light">Light</button>
          </div>
        </div>
        <div class="divider"></div>
        <div class="row-between">
          <div>
            <div style="font-weight:600; font-size:15px;">Hijri offset</div>
            <div class="muted-text">Adjust for local moon sighting</div>
          </div>
          <div class="segmented">
            ${[-1, 0, 1].map(v => `
              <button class="seg-btn ${st.hijriOffsetDays === v ? 'active' : ''}" data-hijri="${v}">${v > 0 ? '+' + v : v}</button>
            `).join('')}
          </div>
        </div>
      </div>

      <div class="panel">
        <h2 class="panel-title">Backup & Restore</h2>
        <button class="pill-btn pill-ghost" id="btn-export-json" style="width:100%;">${ICONS.download} Export JSON Backup</button>
        <button class="pill-btn pill-ghost" id="btn-import-json" style="width:100%;">Restore from JSON File</button>
        <button class="pill-btn pill-danger" id="btn-reset-demo" style="width:100%;">Reset Sample Data</button>
      </div>
    `;
  }

  /* -------------------- Sheets: Edit Day, Add/Edit Student, Reminders -------------------- */
  function openEditDaySheet(dateStr) {
    const students = activeStudents();
    const hijri = formatHijri(dateStr, state.settings.hijriOffsetDays);
    const body = students.map(s => {
      const rec = getRecord(s.id, dateStr);
      const curSt = rec?.status || '';
      const dot = MESH_THEMES[s.mesh || 'ocean']?.dot || '#3B7DF0';
      const due = isStudentScheduledOn(s, dateStr);
      return `
        <div class="panel" style="padding:14px; gap:10px; background:var(--panel-hi);">
          <div class="row-between">
            <span class="total-tile-name"><span class="student-dot" style="background:${dot};"></span>${escapeHtml(s.name)}</span>
            <span class="muted-text">${due ? 'Scheduled' : 'Off day'}</span>
          </div>
          <div class="reason-pills">
            ${['attended', 'missed', 'makeup', 'holiday'].map(st => `
              <button class="reason-pill ${curSt === st ? 'active' : ''}" data-sheet-st="${s.id}|${st}" style="${curSt === st ? `background:${STATUS_META[st].color};color:#0A0D1C;border-color:transparent;` : ''}">
                ${STATUS_META[st].symbol} ${STATUS_META[st].label}
              </button>
            `).join('')}
          </div>
          <div class="field-group" data-reason-wrap="${s.id}" style="${curSt === 'missed' ? '' : 'display:none;'}">
            <span class="field-label">Missed reason</span>
            <div class="reason-pills">
              ${REASONS.map(r => `
                <button class="reason-pill ${rec?.reason === r ? 'active' : ''}" data-sheet-reason="${s.id}|${r}">${r}</button>
              `).join('')}
            </div>
          </div>
          <input class="text-input" type="text" data-sheet-note="${s.id}" placeholder="Sabaq / lesson note (optional)" value="${escapeHtml(rec?.note || '')}" />
        </div>
      `;
    }).join('');

    openSheet(`
      <div class="row-between">
        <div>
          <h2 id="sheet-title" class="screen-title" style="font-size:20px;">Edit · ${formatShortDate(dateStr)}</h2>
          ${hijri ? `<div class="muted-text">${hijri}</div>` : ''}
        </div>
        <button class="frost-circle" id="sheet-close" style="background:var(--panel-hi);color:var(--text);">${ICONS.x}</button>
      </div>
      ${body}
      <button class="pill-btn pill-blue" id="sheet-save-day" style="width:100%;">Save Changes</button>
    `);

    const draft = {};
    students.forEach(s => {
      const r = getRecord(s.id, dateStr);
      draft[s.id] = { status: r?.status || '', reason: r?.reason || '', note: r?.note || '' };
    });

    document.getElementById('sheet-close').onclick = closeSheet;
    document.querySelectorAll('[data-sheet-st]').forEach(btn => {
      btn.onclick = () => {
        const [sid, st] = btn.dataset.sheetSt.split('|');
        draft[sid].status = draft[sid].status === st ? '' : st;
        // Re-render button state inline
        document.querySelectorAll(`[data-sheet-st^="${sid}|"]`).forEach(b => {
          const bSt = b.dataset.sheetSt.split('|')[1];
          const active = draft[sid].status === bSt;
          b.classList.toggle('active', active);
          b.style.background = active ? STATUS_META[bSt].color : '';
          b.style.color = active ? '#0A0D1C' : '';
          b.style.borderColor = active ? 'transparent' : '';
        });
        const rWrap = document.querySelector(`[data-reason-wrap="${sid}"]`);
        if (rWrap) rWrap.style.display = draft[sid].status === 'missed' ? '' : 'none';
      };
    });

    document.querySelectorAll('[data-sheet-reason]').forEach(btn => {
      btn.onclick = () => {
        const [sid, r] = btn.dataset.sheetReason.split('|');
        draft[sid].reason = draft[sid].reason === r ? '' : r;
        document.querySelectorAll(`[data-sheet-reason^="${sid}|"]`).forEach(b => {
          b.classList.toggle('active', draft[sid].reason === b.dataset.sheetReason.split('|')[1]);
        });
      };
    });

    document.getElementById('sheet-save-day').onclick = async () => {
      for (const s of students) {
        const noteEl = document.querySelector(`[data-sheet-note="${s.id}"]`);
        const note = noteEl ? noteEl.value.trim() : '';
        const key = `${s.id}_${dateStr}`;
        if (!draft[s.id].status) {
          delete state.records[key];
        } else {
          state.records[key] = {
            id: key,
            studentId: s.id,
            date: dateStr,
            status: draft[s.id].status,
            reason: draft[s.id].status === 'missed' ? draft[s.id].reason : '',
            note,
            updatedAt: Date.now()
          };
          if (draft[s.id].status !== 'missed') {
            state.remindersSent[`${s.id}_${dateStr}_d1`] = Date.now();
            state.remindersSent[`${s.id}_${dateStr}_d2`] = Date.now();
          }
        }
      }
      await saveState();
      closeSheet();
      render();
      showSnackbar('Day updated');
    };
  }

  function openStudentSheet(studentId = null) {
    const existing = studentId ? state.students.find(s => s.id === studentId) : null;
    const others = activeStudents().filter(s => !existing || s.id !== existing.id);
    const today = todayStr();

    const draft = {
      name: existing?.name || '',
      teacher: existing?.teacher || '',
      classLink: existing?.classLink || '',
      mesh: existing?.mesh || 'ocean',
      classTime: existing?.classTime || '17:00',
      activeDays: existing ? [...existing.activeDays] : [1, 2, 3, 4, 5],
      effectiveFrom: today
    };

    const copyBtn = others.length ? `
      <button class="frost-btn" id="btn-copy-sched" style="min-height:42px; align-self:flex-start; background:var(--panel-hi); color:var(--text);">
        Copy schedule from ${escapeHtml(others[0].name)}
      </button>
    ` : '';

    openSheet(`
      <div class="row-between">
        <h2 id="sheet-title" class="screen-title" style="font-size:20px;">${existing ? 'Edit Student' : 'Add Student'}</h2>
        <button class="frost-circle" id="sheet-close" style="background:var(--panel-hi);color:var(--text);">${ICONS.x}</button>
      </div>

      <div class="field-group">
        <label class="field-label" for="stu-name">Student name</label>
        <input id="stu-name" class="text-input" type="text" placeholder="e.g., Ali" value="${escapeHtml(draft.name)}" />
      </div>

      <div class="field-group">
        <span class="field-label">Card mesh theme</span>
        <div class="mesh-picker">
          ${Object.entries(MESH_THEMES).map(([k, v]) => `
            <button class="mesh-opt mesh-${k} ${draft.mesh === k ? 'active' : ''}" data-mesh="${k}" type="button">${v.label}</button>
          `).join('')}
        </div>
      </div>

      <div class="field-group">
        <span class="field-label">Class days (Mon–Sun)</span>
        <div class="weekday-picker-wrap">
          <div class="weekday-picker">
            ${DAY_NARROW.map((lbl, idx) => {
              const iso = idx + 1;
              return `<button type="button" class="day-chip ${draft.activeDays.includes(iso) ? 'active' : ''}" data-iso="${iso}" aria-label="${DAY_SHORT[idx]}">${lbl}</button>`;
            }).join('')}
          </div>
        </div>
        <span id="days-helper" class="muted-text">${draft.activeDays.length ? draft.activeDays.slice().sort((a,b)=>a-b).map(d => DAY_SHORT[d-1]).join(', ') : 'Paused · No scheduled days'}</span>
      </div>

      ${copyBtn}

      <div class="row-between" style="align-items:flex-end;">
        <div class="field-group" style="flex:1;">
          <label class="field-label" for="stu-time">Class time</label>
          <input id="stu-time" class="text-input" type="time" value="${draft.classTime}" />
        </div>
        ${existing ? `
          <div class="field-group" style="flex:1;">
            <label class="field-label" for="stu-eff">Changes apply from</label>
            <input id="stu-eff" class="text-input" type="date" value="${today}" />
          </div>
        ` : ''}
      </div>

      <div class="field-group">
        <label class="field-label" for="stu-teacher">Teacher name (optional)</label>
        <input id="stu-teacher" class="text-input" type="text" placeholder="e.g., Ustadh Bilal" value="${escapeHtml(draft.teacher)}" />
      </div>

      <div class="field-group">
        <label class="field-label" for="stu-link">WhatsApp number or class link</label>
        <input id="stu-link" class="text-input" type="url" placeholder="+92 334 3322874 or https://wa.me/..." value="${escapeHtml(draft.classLink)}" />
      </div>

      <button class="pill-btn pill-blue" id="sheet-save-stu" style="width:100%;">${existing ? 'Save Student' : 'Add Student'}</button>
      ${existing ? `<button class="pill-btn pill-danger" id="sheet-archive-stu" style="width:100%;">Archive Student (keeps past reports)</button>` : ''}
    `);

    const syncDayHelper = () => {
      const h = document.getElementById('days-helper');
      if (h) h.textContent = draft.activeDays.length
        ? draft.activeDays.slice().sort((a, b) => a - b).map(d => DAY_SHORT[d - 1]).join(', ')
        : 'Paused · No scheduled days';
    };

    document.getElementById('sheet-close').onclick = closeSheet;
    document.querySelectorAll('[data-mesh]').forEach(btn => {
      btn.onclick = () => {
        draft.mesh = btn.dataset.mesh;
        document.querySelectorAll('[data-mesh]').forEach(b => b.classList.toggle('active', b.dataset.mesh === draft.mesh));
      };
    });

    document.querySelectorAll('[data-iso]').forEach(btn => {
      btn.onclick = () => {
        const iso = Number(btn.dataset.iso);
        if (draft.activeDays.includes(iso)) {
          draft.activeDays = draft.activeDays.filter(x => x !== iso);
          btn.classList.remove('active');
        } else {
          draft.activeDays.push(iso);
          btn.classList.add('active');
        }
        syncDayHelper();
      };
    });

    const copyEl = document.getElementById('btn-copy-sched');
    if (copyEl && others.length) {
      copyEl.onclick = () => {
        draft.activeDays = [...others[0].activeDays];
        draft.classTime = others[0].classTime;
        document.getElementById('stu-time').value = draft.classTime;
        document.querySelectorAll('[data-iso]').forEach(b => {
          b.classList.toggle('active', draft.activeDays.includes(Number(b.dataset.iso)));
        });
        syncDayHelper();
        showSnackbar(`Copied from ${others[0].name}`);
      };
    }

    document.getElementById('sheet-save-stu').onclick = async () => {
      const name = document.getElementById('stu-name').value.trim();
      if (!name) { showSnackbar('Please enter a student name'); return; }
      const time = document.getElementById('stu-time').value || '17:00';
      const teacher = document.getElementById('stu-teacher').value.trim();
      const classLink = document.getElementById('stu-link').value.trim();
      const eff = document.getElementById('stu-eff')?.value || today;

      if (existing) {
        existing.name = name;
        existing.mesh = draft.mesh;
        existing.teacher = teacher;
        existing.classLink = classLink;
        existing.activeDays = [...draft.activeDays].sort((a, b) => a - b);
        existing.classTime = time;
        existing.scheduleHistory = Array.isArray(existing.scheduleHistory) ? existing.scheduleHistory : [];
        const idx = existing.scheduleHistory.findIndex(e => e.effectiveFrom === eff);
        const entry = { effectiveFrom: eff, activeDays: [...existing.activeDays], classTime: time };
        if (idx >= 0) existing.scheduleHistory[idx] = entry;
        else existing.scheduleHistory.push(entry);
      } else {
        const id = 'stu_' + Date.now();
        const sortedDays = [...draft.activeDays].sort((a, b) => a - b);
        state.students.push({
          id,
          name,
          mesh: draft.mesh,
          teacher,
          classLink,
          activeDays: sortedDays,
          classTime: time,
          isArchived: false,
          scheduleHistory: [{ effectiveFrom: '2020-01-01', activeDays: sortedDays, classTime: time }]
        });
      }

      await saveState();
      closeSheet();
      render();
      showSnackbar(existing ? 'Student updated' : 'Student added');
    };

    const archBtn = document.getElementById('sheet-archive-stu');
    if (archBtn && existing) {
      archBtn.onclick = async () => {
        existing.isArchived = true;
        await saveState();
        closeSheet();
        render();
        showSnackbar(`${existing.name} archived`);
      };
    }
  }

  function openBellSheet() {
    const list = buildPendingReminders();
    const items = list.length ? list.slice(0, 12).map(r => `
      <div class="panel" style="padding:12px 14px; background:var(--panel-hi); gap:4px;">
        <div class="row-between">
          <strong style="font-size:14px;">${escapeHtml(r.title)}</strong>
          <span class="status-chip ${r.type === 'pre_class' ? 'attended' : 'missed'}" style="font-size:10px;">
            ${r.type === 'pre_class' ? '5 min' : (r.type === 'missed_day1' ? 'Day +1' : 'Day +2')}
          </span>
        </div>
        <div class="muted-text" style="color:var(--text); opacity:.88;">${escapeHtml(r.body)}</div>
        <div class="muted-text">${r.at.toLocaleString()}</div>
      </div>
    `).join('') : `<div class="muted-text">No upcoming reminders queued right now.</div>`;

    openSheet(`
      <div class="row-between">
        <h2 id="sheet-title" class="screen-title" style="font-size:20px;">Upcoming Reminders</h2>
        <button class="frost-circle" id="sheet-close" style="background:var(--panel-hi);color:var(--text);">${ICONS.x}</button>
      </div>
      <div class="muted-text">Missed classes are capped strictly at 2 reminders (Day +1 and Day +2) and stop automatically once logged.</div>
      ${items}
    `);
    document.getElementById('sheet-close').onclick = closeSheet;
  }

  /* -------------------- 2160px Baked-Gradient PNG Export -------------------- */
  function roundRectPath(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function wrapLines(ctx, text, maxWidth) {
    const words = String(text || '').split(/\s+/);
    const lines = [];
    let cur = '';
    for (const w of words) {
      const test = cur ? cur + ' ' + w : w;
      if (ctx.measureText(test).width > maxWidth && cur) {
        lines.push(cur);
        cur = w;
      } else {
        cur = test;
      }
    }
    if (cur) lines.push(cur);
    return lines.length ? lines : [''];
  }

  function buildReportCanvas(year, monthIdx, mode) {
    const W = 2160;
    const students = activeStudents();
    const count = daysInMonth(year, monthIdx);
    const monthTitle = `${MONTH_NAMES[monthIdx]} ${year}`;
    const hijriTitle = formatHijriMonth(year, monthIdx, state.settings.hijriOffsetDays);
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');

    if (mode === 'grid') {
      const firstStr = `${year}-${pad2(monthIdx + 1)}-01`;
      const lead = getIsoWeekday(firstStr) - 1;
      const rows = Math.ceil((lead + count) / 7);
      const cellH = students.length >= 3 ? 210 : 185;
      const footerH = 260 + Math.ceil(students.length / 2) * 140;
      const H = 400 + 80 + rows * (cellH + 18) + footerH;
      canvas.width = W;
      canvas.height = H;

      // Baked Midnight Glow background
      ctx.fillStyle = '#03040F';
      ctx.fillRect(0, 0, W, H);
      const glow = ctx.createRadialGradient(W * 0.25, 0, 80, W * 0.25, 0, 1400);
      glow.addColorStop(0, '#7FB0FF');
      glow.addColorStop(0.28, '#3B7DF0');
      glow.addColorStop(0.58, '#16266B');
      glow.addColorStop(1, '#03040F');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, W, 900);

      // Header text
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 88px Urbanist, sans-serif';
      ctx.fillText(monthTitle, 110, 175);
      ctx.fillStyle = 'rgba(255,255,255,0.82)';
      ctx.font = '500 44px Urbanist, sans-serif';
      ctx.fillText(`${hijriTitle ? hijriTitle + ' · ' : ''}Quran Class Attendance Report`, 110, 245);

      // Student tags
      let sx = 110;
      ctx.font = '600 38px Urbanist, sans-serif';
      students.forEach((s, idx) => {
        const dot = MESH_THEMES[s.mesh || 'ocean']?.dot || '#3B7DF0';
        const pos = students.length === 2 ? (idx === 0 ? ' (Left)' : ' (Right)') : '';
        const lbl = `${s.name}${pos}`;
        const tw = ctx.measureText(lbl).width + 95;
        roundRectPath(ctx, sx, 285, tw, 64, 32);
        ctx.fillStyle = 'rgba(255,255,255,0.16)';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(sx + 34, 317, 13, 0, Math.PI * 2);
        ctx.fillStyle = dot;
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText(lbl, sx + 64, 330);
        sx += tw + 24;
      });

      // Calendar Container
      const gridX = 100;
      const gridW = W - 200;
      const colW = (gridW - 6 * 18) / 7;
      roundRectPath(ctx, gridX - 30, 395, gridW + 60, 95 + rows * (cellH + 18) + 40, 48);
      ctx.fillStyle = '#070A18';
      ctx.fill();
      ctx.strokeStyle = 'rgba(123,114,245,0.45)';
      ctx.lineWidth = 4;
      ctx.stroke();

      // Weekdays
      ctx.font = '700 36px Urbanist, sans-serif';
      ctx.fillStyle = '#98A0BC';
      ctx.textAlign = 'center';
      DAY_SHORT.forEach((d, i) => {
        ctx.fillText(d.toUpperCase(), gridX + i * (colW + 18) + colW / 2, 465);
      });

      // Date cells
      for (let d = 1; d <= count; d++) {
        const slot = lead + (d - 1);
        const r = Math.floor(slot / 7);
        const c = slot % 7;
        const cx = gridX + c * (colW + 18);
        const cy = 500 + r * (cellH + 18);
        const ds = `${year}-${pad2(monthIdx + 1)}-${pad2(d)}`;

        roundRectPath(ctx, cx, cy, colW, cellH, 26);
        ctx.fillStyle = '#11162B';
        ctx.fill();

        ctx.fillStyle = '#FFFFFF';
        ctx.font = '700 36px Urbanist, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(String(d), cx + colW / 2, cy + 48);

        const segY = cy + 66;
        const segH = cellH - 84;
        const pad = 14;
        const innerW = colW - pad * 2;
        if (students.length <= 2) {
          const sw = students.length === 2 ? (innerW - 8) / 2 : innerW;
          students.forEach((s, idx) => {
            const rec = getRecord(s.id, ds);
            const x = cx + pad + idx * (sw + 8);
            roundRectPath(ctx, x, segY, sw, segH, 16);
            if (rec) {
              ctx.fillStyle = STATUS_META[rec.status].color;
              ctx.fill();
              ctx.fillStyle = '#0A0D1C';
              ctx.font = '800 44px Urbanist, sans-serif';
              ctx.fillText(STATUS_META[rec.status].symbol, x + sw / 2, segY + segH / 2 + 16);
            } else if (!isStudentScheduledOn(s, ds)) {
              ctx.strokeStyle = 'rgba(152,160,188,0.22)';
              ctx.lineWidth = 2;
              ctx.stroke();
            } else {
              ctx.fillStyle = 'rgba(255,255,255,0.05)';
              ctx.fill();
            }
          });
        } else {
          const sh = (segH - (students.length - 1) * 6) / students.length;
          students.forEach((s, idx) => {
            const rec = getRecord(s.id, ds);
            const y = segY + idx * (sh + 6);
            roundRectPath(ctx, cx + pad, y, innerW, sh, 10);
            if (rec) {
              ctx.fillStyle = STATUS_META[rec.status].color;
              ctx.fill();
              ctx.fillStyle = '#0A0D1C';
              ctx.font = '800 24px Urbanist, sans-serif';
              ctx.fillText(STATUS_META[rec.status].symbol, cx + colW / 2, y + sh / 2 + 9);
            } else {
              ctx.fillStyle = 'rgba(255,255,255,0.04)';
              ctx.fill();
            }
          });
        }
      }

      // Legend
      ctx.textAlign = 'left';
      const legY = 500 + rows * (cellH + 18) + 80;
      let lx = 110;
      ctx.font = '600 34px Urbanist, sans-serif';
      Object.values(STATUS_META).forEach(m => {
        roundRectPath(ctx, lx, legY - 30, 38, 38, 10);
        ctx.fillStyle = m.color;
        ctx.fill();
        ctx.fillStyle = '#0A0D1C';
        ctx.textAlign = 'center';
        ctx.font = '800 24px Urbanist, sans-serif';
        ctx.fillText(m.symbol, lx + 19, legY - 2);
        ctx.textAlign = 'left';
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '600 34px Urbanist, sans-serif';
        ctx.fillText(m.label, lx + 52, legY + 2);
        lx += ctx.measureText(m.label).width + 115;
      });

      // Student summary tiles
      const cardW = (W - 220 - 30) / 2;
      students.forEach((s, i) => {
        const st = getMonthStats(s, year, monthIdx);
        const col = i % 2;
        const row = Math.floor(i / 2);
        const bx = 110 + col * (cardW + 30);
        const by = legY + 55 + row * 145;
        roundRectPath(ctx, bx, by, cardW, 120, 28);
        ctx.fillStyle = '#151B36';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.1)';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = MESH_THEMES[s.mesh || 'ocean']?.dot || '#3B7DF0';
        ctx.beginPath();
        ctx.arc(bx + 42, by + 60, 14, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#FFFFFF';
        ctx.font = '700 42px Urbanist, sans-serif';
        ctx.fillText(s.name, bx + 74, by + 56);
        ctx.fillStyle = '#98A0BC';
        ctx.font = '500 30px Urbanist, sans-serif';
        const pctTxt = st.pct === null ? '—' : `${st.pct}%`;
        ctx.fillText(`${st.attended} Att · ${st.missed} Miss · ${st.makeup} Mk · ${pctTxt}`, bx + 74, by + 98);
      });
    } else {
      // TABLE MODE — wrapped notes, navy rows, totals footer
      ctx.font = '500 32px Urbanist, sans-serif';
      const rowsData = [];
      for (let d = 1; d <= count; d++) {
        const ds = `${year}-${pad2(monthIdx + 1)}-${pad2(d)}`;
        const anyRec = students.some(s => getRecord(s.id, ds));
        const anyDue = students.some(s => isStudentScheduledOn(s, ds));
        if (!anyRec && !anyDue) continue;
        const notes = students.map(s => {
          const r = getRecord(s.id, ds);
          if (!r) return '';
          const parts = [];
          if (r.reason) parts.push(`${s.name}: ${r.reason}`);
          if (r.note) parts.push(r.note);
          return parts.join(' — ');
        }).filter(Boolean).join(' | ');
        const lines = wrapLines(ctx, notes || '—', 580);
        const rh = Math.max(82, lines.length * 42 + 34);
        rowsData.push({ ds, d, lines, rh });
      }

      const bodyH = rowsData.reduce((acc, r) => acc + r.rh, 0);
      const H = 380 + 90 + bodyH + 170;
      canvas.width = W;
      canvas.height = Math.max(H, 1000);

      ctx.fillStyle = '#03040F';
      ctx.fillRect(0, 0, W, canvas.height);
      const glow = ctx.createRadialGradient(W * 0.25, 0, 80, W * 0.25, 0, 1400);
      glow.addColorStop(0, '#7FB0FF');
      glow.addColorStop(0.32, '#3B7DF0');
      glow.addColorStop(0.62, '#16266B');
      glow.addColorStop(1, '#03040F');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, W, 650);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 84px Urbanist, sans-serif';
      ctx.fillText(`${monthTitle} · Summary Table`, 110, 175);
      ctx.fillStyle = 'rgba(255,255,255,0.82)';
      ctx.font = '500 42px Urbanist, sans-serif';
      ctx.fillText(`${students.map(s => s.name).join(' & ')}${hijriTitle ? ' · ' + hijriTitle : ''}`, 110, 245);

      const tx = 100;
      const tw = W - 200;
      let y = 320;

      // Table Header
      roundRectPath(ctx, tx, y, tw, 86, 22);
      ctx.fillStyle = '#222A48';
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 34px Urbanist, sans-serif';
      ctx.fillText('Date', tx + 32, y + 54);
      ctx.fillText('Day', tx + 230, y + 54);
      const stuColW = Math.min(340, (tw - 960) / Math.max(students.length, 1));
      students.forEach((s, idx) => {
        ctx.fillText(s.name, tx + 380 + idx * stuColW, y + 54);
      });
      ctx.fillText('Notes / Sabaq', tx + 380 + students.length * stuColW + 20, y + 54);
      y += 96;

      rowsData.forEach((row, rIdx) => {
        roundRectPath(ctx, tx, y, tw, row.rh - 6, 14);
        ctx.fillStyle = rIdx % 2 === 0 ? '#151B36' : '#0E1328';
        ctx.fill();

        const wd = DAY_SHORT[getIsoWeekday(row.ds) - 1];
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '600 32px Urbanist, sans-serif';
        ctx.fillText(`${pad2(row.d)} ${MONTH_NAMES[monthIdx].slice(0, 3)}`, tx + 32, y + 50);
        ctx.fillStyle = '#98A0BC';
        ctx.fillText(wd, tx + 230, y + 50);

        students.forEach((s, idx) => {
          const rec = getRecord(s.id, row.ds);
          const sx = tx + 380 + idx * stuColW;
          if (rec) {
            const meta = STATUS_META[rec.status];
            roundRectPath(ctx, sx, y + 18, 220, 48, 24);
            ctx.fillStyle = meta.color;
            ctx.fill();
            ctx.fillStyle = '#0A0D1C';
            ctx.font = '700 26px Urbanist, sans-serif';
            ctx.fillText(`${meta.symbol} ${meta.label}`, sx + 22, y + 51);
          } else {
            ctx.fillStyle = '#5B6478';
            ctx.font = '500 28px Urbanist, sans-serif';
            ctx.fillText(isStudentScheduledOn(s, row.ds) ? '—' : 'Off day', sx + 12, y + 50);
          }
        });

        ctx.fillStyle = 'rgba(255,255,255,0.88)';
        ctx.font = '500 30px Urbanist, sans-serif';
        const nx = tx + 380 + students.length * stuColW + 20;
        row.lines.forEach((ln, li) => {
          ctx.fillText(ln, nx, y + 50 + li * 40);
        });
        y += row.rh;
      });

      // Totals footer row
      y += 14;
      roundRectPath(ctx, tx, y, tw, 100, 22);
      ctx.fillStyle = '#1E2850';
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 36px Urbanist, sans-serif';
      ctx.fillText('TOTALS', tx + 32, y + 62);
      students.forEach((s, idx) => {
        const st = getMonthStats(s, year, monthIdx);
        const pct = st.pct === null ? '—' : `${st.pct}%`;
        ctx.fillStyle = '#D9FF63';
        ctx.fillText(`${st.attended}/${st.scheduled} (${pct})`, tx + 380 + idx * stuColW, y + 62);
      });
    }

    return canvas;
  }

  function drawReportPreview() {
    const dest = document.getElementById('report-canvas');
    if (!dest) return;
    const src = buildReportCanvas(ui.reportYear, ui.reportMonth, ui.reportMode);
    dest.width = src.width;
    dest.height = src.height;
    dest.getContext('2d').drawImage(src, 0, 0);
  }

  async function exportReportPng(shouldShare) {
    const canvas = buildReportCanvas(ui.reportYear, ui.reportMonth, ui.reportMode);
    const filename = `Quran-Report-${MONTH_NAMES[ui.reportMonth]}-${ui.reportYear}-${ui.reportMode}.png`;
    const dataUrl = canvas.toDataURL('image/png');
    const base64 = dataUrl.split(',')[1];

    const cap = getCapacitor();
    const FS = cap && cap.Plugins && cap.Plugins.Filesystem;
    const Share = cap && cap.Plugins && cap.Plugins.Share;

    if (FS) {
      try {
        const saved = await FS.writeFile({
          path: filename,
          data: base64,
          directory: 'CACHE'
        });
        if (shouldShare && Share) {
          await Share.share({
            title: filename,
            url: saved.uri,
            dialogTitle: 'Share Quran Class Report'
          });
          return;
        }
        await FS.writeFile({ path: filename, data: base64, directory: 'DOCUMENTS' });
        showSnackbar(`Saved ${filename} to Documents`);
        return;
      } catch { /* fallback to web */ }
    }

    canvas.toBlob(async (blob) => {
      if (!blob) return;
      if (shouldShare && navigator.canShare) {
        const file = new File([blob], filename, { type: 'image/png' });
        if (navigator.canShare({ files: [file] })) {
          try {
            await navigator.share({ files: [file], title: filename });
            return;
          } catch { /* cancelled or fallback */ }
        }
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      showSnackbar(`Exported ${filename}`);
    }, 'image/png');
  }

  /* -------------------- Event Binding -------------------- */
  function bindCurrentViewEvents() {
    document.querySelectorAll('[data-pick-date]').forEach(el => {
      el.onclick = () => {
        ui.selectedDate = el.dataset.pickDate;
        ui.calYear = Number(ui.selectedDate.slice(0, 4));
        ui.calMonth = Number(ui.selectedDate.slice(5, 7)) - 1;
        render();
      };
    });

    document.querySelectorAll('[data-log]').forEach(btn => {
      btn.onclick = () => {
        const [sid, ds, st] = btn.dataset.log.split('|');
        setAttendance(sid, ds, st);
      };
    });

    document.querySelectorAll('[data-bulk]').forEach(btn => {
      btn.onclick = () => bulkSetScheduled(ui.selectedDate, btn.dataset.bulk);
    });

    document.querySelectorAll('[data-edit-day]').forEach(btn => {
      btn.onclick = () => openEditDaySheet(btn.dataset.editDay);
    });

    document.querySelectorAll('[data-open-add-student]').forEach(btn => {
      btn.onclick = () => openStudentSheet(null);
    });

    document.querySelectorAll('[data-edit-student]').forEach(btn => {
      btn.onclick = () => openStudentSheet(btn.dataset.editStudent);
    });

    const bell = document.getElementById('open-bell-btn');
    if (bell) bell.onclick = openBellSheet;

    const cp = document.getElementById('cal-prev');
    if (cp) cp.onclick = () => {
      ui.calMonth--;
      if (ui.calMonth < 0) { ui.calMonth = 11; ui.calYear--; }
      render();
    };
    const cn = document.getElementById('cal-next');
    if (cn) cn.onclick = () => {
      ui.calMonth++;
      if (ui.calMonth > 11) { ui.calMonth = 0; ui.calYear++; }
      render();
    };

    const rp = document.getElementById('rep-prev');
    if (rp) rp.onclick = () => {
      ui.reportMonth--;
      if (ui.reportMonth < 0) { ui.reportMonth = 11; ui.reportYear--; }
      render();
    };
    const rn = document.getElementById('rep-next');
    if (rn) rn.onclick = () => {
      ui.reportMonth++;
      if (ui.reportMonth > 11) { ui.reportMonth = 0; ui.reportYear++; }
      render();
    };

    document.querySelectorAll('[data-rep-mode]').forEach(btn => {
      btn.onclick = () => { ui.reportMode = btn.dataset.repMode; render(); };
    });

    const sp = document.getElementById('btn-share-png');
    if (sp) sp.onclick = () => exportReportPng(true);
    const sv = document.getElementById('btn-save-png');
    if (sv) sv.onclick = () => exportReportPng(false);

    document.querySelectorAll('[data-toggle]').forEach(btn => {
      btn.onclick = async () => {
        const k = btn.dataset.toggle;
        state.settings[k] = !state.settings[k];
        await saveState();
        render();
      };
    });

    document.querySelectorAll('[data-theme]').forEach(btn => {
      btn.onclick = async () => {
        state.settings.theme = btn.dataset.theme;
        await saveState();
        render();
      };
    });

    document.querySelectorAll('[data-hijri]').forEach(btn => {
      btn.onclick = async () => {
        state.settings.hijriOffsetDays = Number(btn.dataset.hijri);
        await saveState();
        render();
      };
    });

    const enNotif = document.getElementById('btn-enable-notif');
    if (enNotif) enNotif.onclick = requestNotificationPermission;

    const exJson = document.getElementById('btn-export-json');
    if (exJson) exJson.onclick = () => {
      const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `quran-tracker-backup-${todayStr()}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      showSnackbar('Backup JSON exported');
    };

    const imJson = document.getElementById('btn-import-json');
    if (imJson) imJson.onclick = () => document.getElementById('restore-file-input').click();

    const rst = document.getElementById('btn-reset-demo');
    if (rst) rst.onclick = async () => {
      state = createSeedState();
      await saveState();
      render();
      showSnackbar('Sample data restored');
    };
  }

  /* -------------------- Bootstrap -------------------- */
  async function init() {
    state = await loadState();

    document.querySelectorAll('.nav-item').forEach(btn => {
      btn.onclick = () => {
        ui.tab = btn.dataset.tab;
        render();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      };
    });

    document.getElementById('sheet-backdrop').onclick = closeSheet;

    document.getElementById('restore-file-input').onchange = async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const parsed = JSON.parse(await file.text());
        if (!Array.isArray(parsed.students) || typeof parsed.records !== 'object') {
          showSnackbar('Invalid backup file');
          return;
        }
        state = parsed;
        await saveState();
        render();
        showSnackbar('Backup restored');
      } catch {
        showSnackbar('Could not read JSON file');
      } finally {
        e.target.value = '';
      }
    };

    render();
    syncNativeNotifications();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
