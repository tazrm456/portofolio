const STORAGE_KEY = "tazrm_jadwal_v2";
const DAYS_SENIN_SABTU = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

const initialData = {
  trackTitles: {
    track1: "IELTS",
    track2: "belajar SNBT"
  },
  tasks: [],
  schedules: [],
  lessons: [],
  daily: [],
  study: [],
  colleges: [],
  accounts: [],
  resources: [],
  goals: []
};

const COLLECTION_MAP = {
  task: "tasks",
  schedule: "schedules",
  lesson: "lessons",
  daily: "daily",
  study: "study",
  college: "colleges",
  account: "accounts",
  resource: "resources",
  goal: "goals"
};

let data = loadData();
let selectedDayFilter = "Semua";
let activeModal = null;
let editingId = null;

function loadData() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return structuredClone(initialData);
    const parsed = JSON.parse(saved);
    return {
      ...structuredClone(initialData),
      ...parsed,
      trackTitles: {
        ...structuredClone(initialData.trackTitles),
        ...(parsed.trackTitles || {})
      },
      lessons: Array.isArray(parsed.lessons) ? parsed.lessons : structuredClone(initialData.lessons)
    };
  } catch {
    return structuredClone(initialData);
  }
}

function saveData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  renderAll();
}

function escapeHTML(value = "") {
  return String(value).replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  })[c]);
}

function safeURL(url) {
  try {
    const parsed = new URL(url);
    return ["http:", "https:"].includes(parsed.protocol) ? escapeHTML(parsed.href) : "#";
  } catch {
    return "#";
  }
}

function toast(msg) {
  const el = document.getElementById("toast");
  if (!el) return;
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.remove("show"), 2400);
}

function empty(msg) {
  return `<div class="empty-state">${escapeHTML(msg)}</div>`;
}

function rowActions(type, id) {
  return `
    <div class="item-actions">
      <button type="button" class="text-button" data-edit-type="${type}" data-edit-id="${id}">Edit</button>
      <button type="button" class="text-button danger" data-delete-type="${type}" data-delete-id="${id}">Delete</button>
    </div>`;
}

function getStudySlot(st) {
  if (st.slot === "track1" || st.slot === "track2") return st.slot;
  return st.track === "IELTS" ? "track1" : "track2";
}

function renderAll() {
  const t1Title = data.trackTitles?.track1 || "IELTS";
  const t2Title = data.trackTitles?.track2 || "AS Level";

  const title1El = document.getElementById("trackTitle1");
  const title2El = document.getElementById("trackTitle2");
  if (title1El) title1El.textContent = t1Title;
  if (title2El) title2El.textContent = t2Title;

  const statLabel1El = document.getElementById("statTrack1Label");
  const statLabel2El = document.getElementById("statTrack2Label");
  if (statLabel1El) statLabel1El.textContent = `${t1Title} Progress`;
  if (statLabel2El) statLabel2El.textContent = `${t2Title} Progress`;

  const t1Items = data.study.filter(st => getStudySlot(st) === "track1");
  const t2Items = data.study.filter(st => getStudySlot(st) === "track2");

  const t1Total = t1Items.length;
  const t1Done = t1Items.filter(st => st.status === "Selesai").length;
  const t1Ratio = t1Total > 0 ? t1Done / t1Total : 0;
  const t1Pct = (t1Ratio * 100).toFixed(1).replace(".", ",");

  const t2Total = t2Items.length;
  const t2Done = t2Items.filter(st => st.status === "Selesai").length;
  const t2Ratio = t2Total > 0 ? t2Done / t2Total : 0;
  const t2Pct = (t2Ratio * 100).toFixed(1).replace(".", ",");

  if (document.getElementById("statIelts")) document.getElementById("statIelts").textContent = `${t1Pct}%`;
  if (document.getElementById("statIeltsSub")) document.getElementById("statIeltsSub").textContent = `${t1Done} / ${t1Total} selesai`;
  if (document.getElementById("statALevel")) document.getElementById("statALevel").textContent = `${t2Pct}%`;
  if (document.getElementById("statALevelSub")) document.getElementById("statALevelSub").textContent = `${t2Done} / ${t2Total} selesai`;
  if (document.getElementById("statSchedule")) document.getElementById("statSchedule").textContent = data.schedules.filter(s => s.status !== "Selesai" && s.status !== "BATAL").length;
  if (document.getElementById("statColleges")) document.getElementById("statColleges").textContent = data.colleges.length;
  if (document.getElementById("scheduleCount")) document.getElementById("scheduleCount").textContent = data.schedules.length;
  if (document.getElementById("ieltsPill")) document.getElementById("ieltsPill").textContent = `${t1Pct}%`;
  if (document.getElementById("aLevelPill")) document.getElementById("aLevelPill").textContent = `${t2Pct}%`;

  // Schedule (Overview & Page)
  const scheduleHtml = data.schedules.map(s => `
    <div class="task-row ${s.status === "Selesai" ? "done" : ""}">
      <div class="task-copy">
        <strong>${escapeHTML(s.title)}</strong>
        <small>${escapeHTML(s.urgency)} · ${escapeHTML(s.status)}${s.due ? " · " + escapeHTML(s.due) : ""}${s.notes ? " · " + escapeHTML(s.notes) : ""}</small>
      </div>
      ${rowActions("schedule", s.id)}
    </div>`).join("") || empty("Belum ada jadwal jangka panjang.");
  if (document.getElementById("dashboardSchedule")) {
    document.getElementById("dashboardSchedule").innerHTML = data.schedules.slice(0, 5).map(s => `
      <div class="task-row"><div class="task-copy"><strong>${escapeHTML(s.title)}</strong><small>${escapeHTML(s.urgency)} · ${escapeHTML(s.status)}</small></div></div>`).join("") || empty("Kosong.");
  }
  if (document.getElementById("allSchedule")) {
    document.getElementById("allSchedule").innerHTML = scheduleHtml;
  }

  // Tugas
  if (document.getElementById("allTasks")) {
    document.getElementById("allTasks").innerHTML = data.tasks.map(t => `
      <div class="task-row ${t.status === "Selesai" ? "done" : ""}">
        <div class="task-copy"><strong>${escapeHTML(t.title)}</strong><small>${escapeHTML(t.status)}${t.deadline ? " · " + escapeHTML(t.deadline) : ""}</small></div>
        ${rowActions("task", t.id)}
      </div>`).join("") || empty("Belum ada tugas.");
  }

  // Jadwal Pelajaran Senin–Sabtu (pada #dailyList) & Daily Schedule (pada #dashboardDaily)
  const filteredLessons = selectedDayFilter === "Semua"
    ? data.lessons
    : data.lessons.filter(l => l.day === selectedDayFilter);

  const sortedLessons = filteredLessons.slice().sort((a, b) => {
    const dDiff = DAYS_SENIN_SABTU.indexOf(a.day) - DAYS_SENIN_SABTU.indexOf(b.day);
    return dDiff !== 0 ? dDiff : String(a.time).localeCompare(String(b.time));
  });

  if (document.getElementById("dailyList")) {
    document.getElementById("dailyList").innerHTML = sortedLessons.map(l => `
      <div class="resource-row">
        <div class="resource-info">
          <strong>${escapeHTML(l.day)} · ${escapeHTML(l.time)} — ${escapeHTML(l.subject)}</strong>
          <small>${escapeHTML(l.room || "Senin–Sabtu")}${l.notes ? " · " + escapeHTML(l.notes) : ""}</small>
        </div>
        ${rowActions("lesson", l.id)}
      </div>`).join("") || empty("Belum ada jadwal pelajaran untuk hari ini.");
  }

  if (document.getElementById("dashboardDaily")) {
    document.getElementById("dashboardDaily").innerHTML = data.lessons.slice(0, 4).map(l => `
      <div class="resource-row"><div class="resource-info"><strong>${escapeHTML(l.day)} · ${escapeHTML(l.subject)}</strong><small>${escapeHTML(l.time)}</small></div></div>`).join("") || empty("Kosong.");
  }

  // Academic Summary (Dashboard + Tab Academic)
  const academicBars = `
    <div class="project-mini">
      <div class="project-mini-head"><strong>${escapeHTML(t1Title)} (${t1Done}/${t1Total} Selesai)</strong><span>${t1Pct}%</span></div>
      <div class="progress-track"><span style="width:${(t1Ratio * 100).toFixed(1)}%"></span></div>
    </div>
    <div class="project-mini">
      <div class="project-mini-head"><strong>${escapeHTML(t2Title)} (${t2Done}/${t2Total} Selesai)</strong><span>${t2Pct}%</span></div>
      <div class="progress-track"><span style="width:${(t2Ratio * 100).toFixed(1)}%"></span></div>
    </div>`;
  if (document.getElementById("dashboardAcademic")) document.getElementById("dashboardAcademic").innerHTML = academicBars;
  if (document.getElementById("ieltsSummary")) {
    document.getElementById("ieltsSummary").innerHTML = `
      <div class="project-mini">
        <div class="project-mini-head"><strong>${escapeHTML(t1Title)} · Total: ${t1Total} · Selesai: ${t1Done}</strong><span>${t1Pct}%</span></div>
        <div class="progress-track"><span style="width:${(t1Ratio * 100).toFixed(1)}%"></span></div>
      </div>`;
  }
  if (document.getElementById("aLevelSummary")) {
    document.getElementById("aLevelSummary").innerHTML = `
      <div class="project-mini">
        <div class="project-mini-head"><strong>${escapeHTML(t2Title)} · Total: ${t2Total} · Selesai: ${t2Done}</strong><span>${t2Pct}%</span></div>
        <div class="progress-track"><span style="width:${(t2Ratio * 100).toFixed(1)}%"></span></div>
      </div>`;
  }

  if (document.getElementById("ieltsList")) {
    document.getElementById("ieltsList").innerHTML = t1Items.map(st => `
      <div class="resource-row"><div class="resource-info"><strong>Hari ${escapeHTML(st.day)} — ${escapeHTML(st.topic)}</strong><small>${escapeHTML(st.phase)} · ${escapeHTML(st.status)}${st.notes ? " · " + escapeHTML(st.notes) : ""}</small></div>${rowActions("study", st.id)}</div>`).join("") || empty(`Belum ada log di ${t1Title}.`);
  }
  if (document.getElementById("aLevelList")) {
    document.getElementById("aLevelList").innerHTML = t2Items.map(st => `
      <div class="resource-row"><div class="resource-info"><strong>Hari ${escapeHTML(st.day)} — ${escapeHTML(st.topic)}</strong><small>${escapeHTML(st.phase)} · ${escapeHTML(st.status)}${st.notes ? " · " + escapeHTML(st.notes) : ""}</small></div>${rowActions("study", st.id)}</div>`).join("") || empty(`Belum ada log di ${t2Title}.`);
  }

  // Future Target (Daftar Kuliah)
  if (document.getElementById("collegesGrid")) {
    document.getElementById("collegesGrid").innerHTML = data.colleges.map(c => `
      <article class="project-card">
        <div class="project-card-top"><span class="project-symbol">◎</span><span class="status-pill">${escapeHTML(c.period || "Cek jadwal")}</span></div>
        <h3>${escapeHTML(c.name)}</h3>
        <p>${escapeHTML(c.docs || "Dokumen standar")}</p>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-top:12px;">
          <a href="${safeURL(c.url)}" target="_blank" rel="noopener noreferrer" class="text-button">Buka Link ↗</a>
          ${rowActions("college", c.id)}
        </div>
      </article>`).join("") || empty("Belum ada daftar kuliah.");
  }

  // Digital Library
  if (document.getElementById("resourcesList")) {
    document.getElementById("resourcesList").innerHTML = data.resources.map(r => `
      <div class="resource-row">
        <div class="resource-icon">↗</div>
        <div class="resource-info"><strong>${escapeHTML(r.title)}</strong><small>${escapeHTML(r.type)} · ${escapeHTML(r.url)}</small></div>
        <a href="${safeURL(r.url)}" target="_blank" rel="noopener noreferrer">Open ↗</a>
        ${rowActions("resource", r.id)}
      </div>`).join("") || empty("Belum ada resource.");
  }

  // Personal Space: Accounts & Goals
  if (document.getElementById("accountsList")) {
    document.getElementById("accountsList").innerHTML = data.accounts.map(a => `
      <div class="resource-row">
        <div class="resource-info">
          <strong>${escapeHTML(a.name)}</strong>
          <small>User: ${escapeHTML(a.username || "-")} · Pass: <span data-pass-id="${a.id}">${a.password ? "••••••••" : "(belum diisi)"}</span></small>
        </div>
        <button type="button" class="text-button" data-toggle-pass="${a.id}">Show</button>
        ${rowActions("account", a.id)}
      </div>`).join("") || empty("Belum ada akun.");
  }

  if (document.getElementById("goalsList")) {
    document.getElementById("goalsList").innerHTML = data.goals.map(g => `
      <div class="goal-row"><span>${escapeHTML(g.title)}</span><small>${escapeHTML(g.deadline)}</small>${rowActions("goal", g.id)}</div>`).join("") || empty("Belum ada goal.");
  }
}

function getFields(type) {
  const t1Title = data.trackTitles?.track1 || "IELTS";
  const t2Title = data.trackTitles?.track2 || "AS Level";

  return {
    task: [["title", "Nama tugas", "text", true], ["status", "Status", "select", false, ["Belum", "Dalam Proses", "Selesai"]], ["deadline", "Deadline", "text", false]],
    schedule: [["title", "Agenda / Tugas", "text", true], ["status", "Status", "select", false, ["Belum dimulai", "Dalam Proses", "Selesai", "BATAL"]], ["urgency", "Urgensi", "select", false, ["Prioritas Utama", "Sangat Penting", "Lumayan Penting", "Tambahan"]], ["due", "Waktu selesai", "text", false], ["notes", "Catatan", "textarea", false]],
    lesson: [["day", "Hari (Senin–Sabtu)", "select", true, DAYS_SENIN_SABTU], ["time", "Jam (mis. 07.00-08.30)", "text", true], ["subject", "Mata pelajaran", "text", true], ["room", "Ruang / Keterangan", "text", false], ["notes", "Catatan", "text", false]],
    daily: [["time", "Jam (mis. 19.00-20.30)", "text", true], ["opt1", "Opsi aktivitas 1", "text", false], ["opt2", "Opsi aktivitas 2", "text", false], ["opt3", "Opsi aktivitas 3", "text", false]],
    study: [["slot", "Judul / Track", "select-slot", true, [{ value: "track1", label: t1Title }, { value: "track2", label: t2Title }]], ["phase", "Subjek / Fase", "text", true], ["day", "Hari ke-", "number", true], ["topic", "Materi / Topik", "text", true], ["status", "Status", "select", false, ["Belum", "Dalam Proses", "Selesai"]], ["notes", "Catatan review / error log", "textarea", false]],
    college: [["name", "Universitas / Beasiswa", "text", true], ["period", "Pembukaan pendaftaran", "text", false], ["docs", "Dokumen dibutuhkan", "textarea", false], ["url", "Link resmi (https://...)", "url", false]],
    account: [["name", "Nama platform / layanan", "text", true], ["username", "Username / Email", "text", false], ["password", "Password", "password", false]],
    resource: [["title", "Resource name", "text", true], ["url", "URL (https://...)", "url", true], ["type", "Type", "select", false, ["Website", "Project", "Document", "Reference"]]],
    goal: [["title", "Goal", "text", true], ["deadline", "Target / deadline", "text", false]]
  }[type] || [];
}

function openModal(type, itemId = null) {
  activeModal = type;
  editingId = itemId;
  const col = COLLECTION_MAP[type];
  const existing = itemId !== null ? data[col]?.find(x => x.id === Number(itemId)) : null;

  document.getElementById("modalEyebrow").textContent = existing ? `EDIT ${type.toUpperCase()}` : `NEW ${type.toUpperCase()}`;
  document.getElementById("modalTitle").textContent = existing ? "Edit entry" : "Tambah entry";
  document.getElementById("deleteEntryBtn").style.display = existing ? "inline-flex" : "none";

  document.getElementById("modalFields").innerHTML = getFields(type).map(([name, label, kind, req, opts]) => {
    let rawVal = existing ? (existing[name] ?? "") : "";
    if (!existing && type === "lesson" && name === "day") {
      rawVal = selectedDayFilter !== "Semua" ? selectedDayFilter : "Senin";
    }
    if (existing && type === "study" && name === "slot") {
      rawVal = getStudySlot(existing);
    }
    const val = escapeHTML(rawVal);

    if (kind === "textarea") return `<div class="field"><label>${label}</label><textarea name="${name}" ${req ? "required" : ""}>${val}</textarea></div>`;
    if (kind === "select-slot") {
      return `<div class="field"><label>${label}</label><select name="${name}">${opts.map(o =>
        `<option value="${escapeHTML(o.value)}" ${String(rawVal) === o.value ? "selected" : ""}>${escapeHTML(o.label)}</option>`
      ).join("")}</select></div>`;
    }
    if (kind === "select") {
      return `<div class="field"><label>${label}</label><select name="${name}">${opts.map(o =>
        `<option value="${escapeHTML(o)}" ${val === escapeHTML(o) ? "selected" : ""}>${escapeHTML(o)}</option>`
      ).join("")}</select></div>`;
    }
    return `<div class="field"><label>${label}</label><input name="${name}" type="${kind}" value="${val}" ${req ? "required" : ""} /></div>`;
  }).join("");

  document.getElementById("modalBackdrop").classList.add("open");
}

function closeModal() {
  document.getElementById("modalBackdrop").classList.remove("open");
  document.getElementById("entryForm").reset();
  activeModal = null;
  editingId = null;
}

function deleteEntry(type, id) {
  if (!confirm("Hapus entry ini?")) return;
  const col = COLLECTION_MAP[type];
  data[col] = data[col].filter(x => x.id !== Number(id));
  closeModal();
  saveData();
  toast("Entry dihapus.");
}

function renameTrack(slotKey) {
  const current = data.trackTitles?.[slotKey] || "";
  const next = prompt("Masukkan judul baru untuk bagian ini:", current);
  if (next === null) return;
  const trimmed = next.trim();
  if (!trimmed) {
    toast("Judul tidak boleh kosong.");
    return;
  }
  data.trackTitles = { ...(data.trackTitles || {}), [slotKey]: trimmed };
  saveData();
  toast("Judul diperbarui.");
}

function navigate(page) {
  document.querySelectorAll(".page-section").forEach(s => s.classList.toggle("active", s.id === `page-${page}`));
  document.querySelectorAll(".nav-item[data-page]").forEach(b => b.classList.toggle("active", b.dataset.page === page));
  const active = document.querySelector(`.nav-item[data-page="${page}"]`);
  document.getElementById("pageCrumb").textContent = active ? active.textContent.trim() : "Overview";
  document.getElementById("sidebar").classList.remove("open");
}

document.addEventListener("click", e => {
  const renameBtn = e.target.closest("[data-rename-track]");
  if (renameBtn) {
    renameTrack(renameBtn.dataset.renameTrack);
    return;
  }

  const dayBtn = e.target.closest("[data-day-filter]");
  if (dayBtn) {
    selectedDayFilter = dayBtn.dataset.dayFilter;
    document.querySelectorAll("[data-day-filter]").forEach(btn => {
      const active = btn.dataset.dayFilter === selectedDayFilter;
      btn.classList.toggle("button-primary", active);
      btn.classList.toggle("button-secondary", !active);
    });
    renderAll();
    return;
  }

  const nav = e.target.closest("[data-page]"); if (nav) navigate(nav.dataset.page);
  const go = e.target.closest("[data-goto]"); if (go) navigate(go.dataset.goto);
  const act = e.target.closest("[data-action]"); if (act) openModal(act.dataset.action.replace("new-", ""));
  const ed = e.target.closest("[data-edit-id]"); if (ed) openModal(ed.dataset.editType, Number(ed.dataset.editId));
  const del = e.target.closest("[data-delete-id]"); if (del) deleteEntry(del.dataset.deleteType, Number(del.dataset.deleteId));
  const tp = e.target.closest("[data-toggle-pass]");
  if (tp) {
    const id = Number(tp.dataset.togglePass);
    const acc = data.accounts.find(a => a.id === id);
    const span = document.querySelector(`[data-pass-id="${id}"]`);
    if (acc && span) {
      const showing = tp.textContent === "Hide";
      span.textContent = showing ? (acc.password ? "••••••••" : "(belum diisi)") : (acc.password || "(belum diisi)");
      tp.textContent = showing ? "Show" : "Hide";
    }
  }
});

document.getElementById("entryForm").addEventListener("submit", e => {
  e.preventDefault();
  if (!activeModal) return;
  const item = Object.fromEntries(new FormData(e.currentTarget).entries());
  if (activeModal === "study") {
    const slotKey = item.slot === "track2" ? "track2" : "track1";
    item.slot = slotKey;
    item.track = data.trackTitles?.[slotKey] || (slotKey === "track1" ? "IELTS" : "AS Level");
  }
  const col = COLLECTION_MAP[activeModal];
  if (editingId !== null) {
    data[col] = data[col].map(x => x.id === Number(editingId) ? { ...x, ...item } : x);
    toast("Entry diperbarui.");
  } else {
    data[col].push({ id: Date.now(), ...item });
    toast("Entry ditambahkan.");
  }
  closeModal();
  saveData();
});

document.getElementById("deleteEntryBtn")?.addEventListener("click", () => { if (activeModal && editingId !== null) deleteEntry(activeModal, editingId); });
document.getElementById("closeModal").addEventListener("click", closeModal);
document.getElementById("cancelModal").addEventListener("click", closeModal);
document.getElementById("modalBackdrop").addEventListener("click", e => { if (e.target.id === "modalBackdrop") closeModal(); });
document.getElementById("menuToggle").addEventListener("click", () => document.getElementById("sidebar").classList.toggle("open"));
document.getElementById("themeToggle").addEventListener("click", toggleTheme);
document.getElementById("settingsTheme").addEventListener("click", toggleTheme);
function toggleTheme() {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = next;
  localStorage.setItem("tazrm_theme", next);
}
document.getElementById("exportData").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "tazrm-workspace-backup.json"; a.click();
});
document.getElementById("resetData").addEventListener("click", () => {
  if (!confirm("Reset semua data ke default spreadsheet?")) return;
  data = structuredClone(initialData); saveData(); toast("Data direset.");
});
const savedTheme = localStorage.getItem("tazrm_theme");
if (savedTheme) document.documentElement.dataset.theme = savedTheme;
renderAll();
