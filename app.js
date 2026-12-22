const DUE_SOON_DAYS = 7;                    
const DAY_MS = 24 * 60 * 60 * 1000;

const STATUS_LABELS = {
  todo: "To do",
  in_progress: "In progress",
  client_review: "Client review",
  blocked: "Blocked",
  done: "Done",
};

const PRIORITY_RANK = { urgent: 0, high: 1, normal: 2, low: 3 };

const PRIORITY_CLASS = {
  urgent: "font-medium uppercase italic tracking-wide text-[12px] text-overdue",
  high: "font-serif italic text-[14px] text-ink",
  normal: "text-ink-soft",
  low: "font-serif italic text-[14px] text-faint",
};

const GROUPS = {
  late:  { label: "Late",          question: "What's late?",          hint: "Past due and not done" },
  stuck: { label: "Stuck",         question: "What's stuck?",         hint: "Blocked or with the client" },
  soon:  { label: "Due this week", question: "What's due this week?", hint: `Due in the next ${DUE_SOON_DAYS} days` },
  later: { label: "Later",         question: "Still open",            hint: "Not due soon" },
  done:  { label: "Done",          question: "Finished",              hint: "Completed work" },
};
const CARD_KEYS = ["late", "stuck", "soon"];          
const SECTION_ORDER = ["late", "stuck", "soon", "later"];
const MODES = [
  ["normal", "Normal"],
  ["empty", "Empty"],
  ["overloaded", "Overloaded"],
];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const ROW_GRID = "md:grid md:grid-cols-[minmax(0,1fr)_150px_90px_90px_84px] md:items-center md:gap-4";


const state = {
  today: "",      
  rawItems: [],   
  items: [],      
  people: {},     
  mode: "normal",
  filters: { group: null, client: "", owner: "", query: "" },
};


const $ = (id) => document.getElementById(id);

function esc(text) {
  return String(text ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[c]);
}


function parseDay(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}


function daysBetween(from, to) {
  return Math.round((parseDay(to) - parseDay(from)) / DAY_MS);
}

function formatDay(iso) {        
  const d = parseDay(iso);
  return `${MONTHS[d.getMonth()]} ${d.getDate()}`;
}

function formatLong(iso) {       
  const d = parseDay(iso);
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

function personName(initials) {
  return state.people[initials]?.name ?? initials;
}

function clientNames(list) {
  return [...new Set(list.map((item) => item.client))];
}


function groupOf(item) {
  if (item.status === "done") return "done";
  const days = daysBetween(state.today, item.due);
  if (days < 0) return "late";
  if (item.status === "blocked" || item.status === "client_review") return "stuck";
  if (days <= DUE_SOON_DAYS) return "soon";
  return "later";
}

function passesFilters(item, query) {
  const { client, owner } = state.filters;
  if (client && item.client !== client) return false;
  if (owner && !item.owners.includes(owner)) return false;
  if (query) {
    const text = `${item.id} ${item.title} ${item.client} ${item.brand} ${item.type}`.toLowerCase();
    if (!text.includes(query)) return false;
  }
  return true;
}

function sortRows(rows, group) {
  const rank = (row) => PRIORITY_RANK[row.item.priority] ?? 9;
  rows.sort((a, b) => {
    const byDue = a.item.due.localeCompare(b.item.due);
    if (group === "late") return byDue || rank(a) - rank(b);   
    return rank(a) - rank(b) || byDue;                          
  });
}


function applyMode(raw, mode) {
  if (mode === "empty") return [];
  if (mode === "overloaded") {
    return [1, 2, 3, 4, 5].flatMap((copy) =>
      raw.map((item) =>
        copy === 1
          ? item
          : { ...item, id: `${item.id}-${copy}`, title: `${item.title} (test copy ${copy})` }
      )
    );
  }
  return raw;
}


function render() {
  const query = state.filters.query.trim().toLowerCase();
  const matched = state.items
    .filter((item) => passesFilters(item, query))
    .map((item) => ({ item, group: groupOf(item) }));

  const counts = { late: 0, stuck: 0, soon: 0, later: 0, done: 0 };
  matched.forEach((row) => { counts[row.group] += 1; });

  renderSubtitle();
  renderModeSwitch();
  renderThemeToggle();
  renderClientNav();
  renderCards(counts);
  syncControls();
  renderList(matched);
  renderResultCount(matched);
}

function renderSubtitle() {
  const clients = clientNames(state.items).length;
  $("subtitle").textContent = `${state.items.length} items across ${clients} clients · as of ${formatLong(state.today)}`;
}

function renderModeSwitch() {
  $("mode-switch").innerHTML = MODES.map(([key, label]) => {
    const on = state.mode === key;
    return `
      <button type="button" data-mode="${key}" aria-pressed="${on}"
        class="border-l border-rule px-3 py-1.5 first:border-l-0 ${on ? "bg-ink text-page" : "text-ink-soft hover:text-ink"}">${label}</button>`;
  }).join("");
}

function renderThemeToggle() {
  const dark = document.documentElement.classList.contains("dark");
  $("theme-toggle").textContent = dark ? "Light theme" : "Dark theme";
}

function renderClientNav() {
  const counts = {};
  state.items.forEach((item) => { counts[item.client] = (counts[item.client] ?? 0) + 1; });

  $("client-nav").innerHTML = clientNames(state.items).map((name) => {
    const on = state.filters.client === name;
    return `
      <button type="button" data-client="${esc(name)}" aria-pressed="${on}"
        class="flex items-center justify-between rounded px-2 py-1.5 text-left text-[13px] ${on ? "bg-page font-medium text-ink" : "text-ink-soft hover:text-ink"}">
        <span>${esc(name)}</span>
        <span class="text-xs text-muted">${counts[name]}</span>
      </button>`;
  }).join("");
}

function renderCards(counts) {
  $("cards").innerHTML = CARD_KEYS.map((key) => {
    const g = GROUPS[key];
    const on = state.filters.group === key;
    const hot = key === "late" && counts.late > 0;
    return `
      <button type="button" data-group="${key}" aria-pressed="${on}"
        class="rounded-md border p-4 text-left transition ${on ? "border-accent bg-sidebar" : "border-rule hover:border-muted"}">
        <span class="block font-serif text-[15px] italic text-ink-soft">${g.question}</span>
        <span class="mt-1 block font-serif text-[40px] leading-none ${hot ? "text-overdue" : "text-ink"}">${counts[key]}</span>
        <span class="mt-2 block text-xs text-muted">${g.hint}</span>
      </button>`;
  }).join("");
}


function syncControls() {
  const { group, client, owner, query } = state.filters;
  if ($("search").value !== query) $("search").value = query;
  $("client-filter").value = client;
  $("owner-filter").value = owner;
  const active = group || client || owner || query.trim();
  $("clear-filters").classList.toggle("hidden", !active);
}

function renderResultCount(matched) {
  const { group, client, owner, query } = state.filters;
  const shown = group ? matched.filter((r) => r.group === group).length : matched.length;
  const filtered = group || client || owner || query.trim();
  $("result-count").textContent = filtered ? `Showing ${shown} of ${state.items.length}` : "";
}

function renderList(matched) {
  const list = $("list");

  if (state.items.length === 0) {
    list.innerHTML = emptyBox("No work yet", "When items are added to data/work-items.json, they will show up here.");
    return;
  }

  const only = state.filters.group;
  const sections = [];

  for (const key of SECTION_ORDER) {
    if (only && only !== key) continue;
    const rows = matched.filter((r) => r.group === key);
    if (rows.length === 0) continue;
    sortRows(rows, key);
    sections.push(sectionHtml(key, rows));
  }

  if (!only) {
    const done = matched.filter((r) => r.group === "done");
    if (done.length) {
      sortRows(done, "done");
      sections.push(doneHtml(done));
    }
  }

  list.innerHTML = sections.length
    ? sections.join("")
    : emptyBox("Nothing matches", "Try clearing the filters.");
}

function sectionHtml(key, rows) {
  const g = GROUPS[key];
  const heading = key === "late" ? "text-overdue" : "text-ink";
  return `
    <section class="mt-8 first:mt-0">
      <div class="flex items-baseline justify-between gap-4 border-b border-rule pb-2">
        <h2 class="font-serif text-[20px] ${heading}">
          ${g.label} <span class="font-sans text-xs text-muted">${rows.length}</span>
        </h2>
        <p class="hidden text-xs italic text-muted sm:block">${g.hint}</p>
      </div>
      <ul>${rows.map(renderRow).join("")}</ul>
    </section>`;
}

function doneHtml(rows) {
  return `
    <details class="mt-8">
      <summary class="cursor-pointer border-b border-rule pb-2 text-[10px] uppercase tracking-[0.14em] text-muted hover:text-ink">
        Done · ${rows.length}
      </summary>
      <ul>${rows.map(renderRow).join("")}</ul>
    </details>`;
}

function renderRow({ item, group }) {
  const days = daysBetween(state.today, item.due);
  const done = group === "done";
  const late = group === "late";

  const titleClass = done ? "text-faint line-through" : "text-ink";
  const dueClass = late ? "text-overdue" : done ? "text-faint" : "text-muted";
  const dueNote = done ? "" : days < 0 ? `${-days}d late` : days === 0 ? "due today" : "";
  const owners = item.owners
    .map((i) => `<span title="${esc(personName(i))}">${esc(i)}</span>`)
    .join(" · ");

  return `
    <li class="relative border-b border-rule py-3 pl-4 md:py-2.5 md:pl-5 ${ROW_GRID}">
      ${late ? '<span class="absolute inset-y-0 left-0 w-[3px] bg-overdue" aria-hidden="true"></span>' : ""}

      <div class="min-w-0">
        <p class="break-words text-[13.5px] leading-snug ${titleClass}">${esc(item.title)}</p>
        <p class="mt-0.5 text-xs text-ink-soft">
          <span class="font-mono text-[10.5px] text-faint">${esc(item.id)}</span>
          <span class="text-faint"> · </span>${esc(item.client)}
          <span class="text-faint"> · </span>${esc(item.brand)}
          <span class="text-faint"> · </span>${esc(item.type)}
        </p>
      </div>

      <div class="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 md:mt-0 md:contents">
        <span class="status" data-status="${esc(item.status)}">${STATUS_LABELS[item.status] ?? esc(item.status)}</span>
        <span class="${PRIORITY_CLASS[item.priority] ?? ""}">${esc(item.priority)}</span>
        <span class="text-[12px] tracking-wide text-ink-soft">${owners}</span>
        <span class="font-serif text-[13px] italic ${dueClass} md:text-right">
          ${formatDay(item.due)}
          ${dueNote ? `<span class="block font-sans text-[10px] not-italic uppercase tracking-[0.1em]">${dueNote}</span>` : ""}
        </span>
      </div>
    </li>`;
}

function emptyBox(title, text) {
  return `
    <div class="mt-10 rounded-md border border-dashed border-rule p-10 text-center">
      <p class="font-serif text-2xl">${esc(title)}</p>
      <p class="mt-2 text-sm text-ink-soft">${esc(text)}</p>
    </div>`;
}


function renderFilterSelects() {
  $("client-filter").innerHTML =
    `<option value="">All clients</option>` +
    clientNames(state.rawItems).map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join("");

  const owners = [...new Set(state.rawItems.flatMap((item) => item.owners))];
  $("owner-filter").innerHTML =
    `<option value="">All owners</option>` +
    owners.map((i) => `<option value="${esc(i)}">${esc(personName(i))} (${esc(i)})</option>`).join("");
}


function bindEvents() {
  $("cards").addEventListener("click", (e) => {
    const card = e.target.closest("[data-group]");
    if (!card) return;
    const key = card.dataset.group;
    state.filters.group = state.filters.group === key ? null : key;
    render();
  });

  $("client-nav").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-client]");
    if (!btn) return;
    const name = btn.dataset.client;
    state.filters.client = state.filters.client === name ? "" : name;
    render();
  });

  $("search").addEventListener("input", (e) => {
    state.filters.query = e.target.value;
    render();
  });

  $("client-filter").addEventListener("change", (e) => {
    state.filters.client = e.target.value;
    render();
  });

  $("owner-filter").addEventListener("change", (e) => {
    state.filters.owner = e.target.value;
    render();
  });

  $("clear-filters").addEventListener("click", () => {
    state.filters = { group: null, client: "", owner: "", query: "" };
    render();
  });

  $("mode-switch").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-mode]");
    if (btn) setMode(btn.dataset.mode);
  });

  $("theme-toggle").addEventListener("click", toggleTheme);
}

function setMode(mode) {
  state.mode = mode;
  state.items = applyMode(state.rawItems, mode);

  const url = new URL(location.href);
  if (mode === "normal") url.searchParams.delete("state");
  else url.searchParams.set("state", mode);
  history.replaceState(null, "", url);

  render();
}

function toggleTheme() {
  const dark = document.documentElement.classList.toggle("dark");
  localStorage.setItem("theme", dark ? "dark" : "light");
  renderThemeToggle();
}


async function init() {
  const [workRes, peopleRes] = await Promise.all([
    fetch("data/work-items.json"),
    fetch("data/people-and-clients.json"),
  ]);
  if (!workRes.ok || !peopleRes.ok) throw new Error("Data files not found");

  const work = await workRes.json();
  const people = await peopleRes.json();

  state.today = work.today;
  state.rawItems = work.items;
  state.people = Object.fromEntries(people.people.map((p) => [p.initials, p]));

  const requested = new URLSearchParams(location.search).get("state");
  state.mode = MODES.some(([key]) => key === requested) ? requested : "normal";
  state.items = applyMode(state.rawItems, state.mode);

  renderFilterSelects();
  bindEvents();
  render();
}

init().catch((err) => {
  console.error(err);
  $("list").innerHTML = emptyBox(
    "Couldn't load the data",
    "Run the site from a local server (see below) instead of opening the file directly."
  );
});