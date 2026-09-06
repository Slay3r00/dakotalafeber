const GITHUB_USER = "Slay3r00";
const API_ROOT = `https://api.github.com/users/${GITHUB_USER}`;
const GITHUB_HEADERS = { Accept: "application/vnd.github+json" };
const ACTIVITY_LIMIT = 10;

const portfolioApp = document.getElementById("portfolio-app");
const portfolioWindowBody = portfolioApp?.querySelector(".portfolio-window-body");
const portfolioIcon = document.getElementById("desktop-portfolio-icon");
const taskbarApp = document.getElementById("taskbar-app");
const startButton = document.getElementById("start-button");
const startMenu = document.getElementById("start-menu");
const portfolioTitlebar = document.getElementById("portfolio-titlebar");
const portfolioIconContainer = portfolioIcon?.closest(".desktop-icons");

if (portfolioApp) portfolioApp.inert = true;
if (startMenu) startMenu.inert = true;

function setStartMenu(open) {
  startMenu?.classList.toggle("open", open);
  startMenu?.setAttribute("aria-hidden", String(!open));
  startButton?.setAttribute("aria-expanded", String(open));
  if (startMenu) startMenu.inert = !open;
}

function openPortfolio() {
  portfolioApp?.classList.remove("is-closed", "is-minimized");
  portfolioApp?.setAttribute("aria-hidden", "false");
  if (portfolioApp) portfolioApp.inert = false;
  if (taskbarApp) {
    taskbarApp.hidden = false;
    taskbarApp.classList.add("active");
  }
  setStartMenu(false);
}

function minimizePortfolio() {
  portfolioApp?.classList.add("is-minimized");
  portfolioApp?.setAttribute("aria-hidden", "true");
  if (portfolioApp) portfolioApp.inert = true;
  taskbarApp?.classList.remove("active");
}

function closePortfolio() {
  portfolioApp?.classList.add("is-closed");
  portfolioApp?.classList.remove("is-minimized");
  portfolioApp?.setAttribute("aria-hidden", "true");
  if (portfolioApp) portfolioApp.inert = true;
  if (taskbarApp) taskbarApp.hidden = true;
  portfolioIcon?.focus();
}

function togglePortfolioMaximize() {
  const maximizing = !portfolioApp?.classList.contains("maximized");
  if (maximizing) {
    portfolioApp?.style.removeProperty("left");
    portfolioApp?.style.removeProperty("top");
    portfolioApp?.style.removeProperty("right");
    portfolioApp?.style.removeProperty("bottom");
    portfolioApp?.style.removeProperty("width");
    portfolioApp?.style.removeProperty("height");
  }
  portfolioApp?.classList.toggle("maximized", maximizing);
}

let iconDragged = false;
portfolioIcon?.addEventListener("click", (event) => {
  if (iconDragged) {
    event.preventDefault();
    event.stopPropagation();
    return;
  }
  portfolioIcon.classList.add("selected");
  if (window.matchMedia("(pointer: coarse)").matches) openPortfolio();
});
portfolioIcon?.addEventListener("dblclick", openPortfolio);
portfolioIcon?.addEventListener("keydown", (event) => {
  if (event.key === "Enter" || event.key === " ") openPortfolio();
});
document.querySelectorAll("[data-desktop-open]").forEach((button) => button.addEventListener("click", openPortfolio));
startButton?.addEventListener("click", () => setStartMenu(!startMenu?.classList.contains("open")));
taskbarApp?.addEventListener("click", () => portfolioApp?.classList.contains("is-minimized") ? openPortfolio() : minimizePortfolio());
document.querySelectorAll("[data-window-action]").forEach((button) => {
  button.addEventListener("click", () => {
    if (button.dataset.windowAction === "minimize") minimizePortfolio();
    if (button.dataset.windowAction === "close") closePortfolio();
    if (button.dataset.windowAction === "maximize") togglePortfolioMaximize();
  });
});

document.querySelector(".desktop-environment")?.addEventListener("pointerdown", (event) => {
  if (!event.target.closest(".desktop-icon, .desktop-taskbar, .start-menu")) {
    portfolioIcon?.classList.remove("selected");
    setStartMenu(false);
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && startMenu?.classList.contains("open")) {
    setStartMenu(false);
    startButton?.focus();
  }
});

portfolioTitlebar?.addEventListener("dblclick", (event) => {
  if (!event.target.closest("button")) togglePortfolioMaximize();
});

let dragState = null;
portfolioTitlebar?.addEventListener("pointerdown", (event) => {
  if (event.button !== 0 || event.target.closest("button") || portfolioApp?.classList.contains("maximized") || window.innerWidth < 800) return;
  const rect = portfolioApp.getBoundingClientRect();
  dragState = { x: event.clientX, y: event.clientY, left: rect.left, top: rect.top, width: rect.width, height: rect.height };
  portfolioTitlebar.setPointerCapture(event.pointerId);
  portfolioApp.classList.add("is-dragging");
});

portfolioTitlebar?.addEventListener("pointermove", (event) => {
  if (!dragState) return;
  const nextLeft = Math.max(0, Math.min(window.innerWidth - dragState.width, dragState.left + event.clientX - dragState.x));
  const nextTop = Math.max(0, Math.min(window.innerHeight - 40 - 34, dragState.top + event.clientY - dragState.y));
  portfolioApp.style.left = `${nextLeft}px`;
  portfolioApp.style.top = `${nextTop}px`;
  portfolioApp.style.width = `${dragState.width}px`;
  portfolioApp.style.height = `${dragState.height}px`;
  portfolioApp.style.right = "auto";
  portfolioApp.style.bottom = "auto";
});

function endWindowDrag(event) {
  if (!dragState) return;
  dragState = null;
  portfolioApp?.classList.remove("is-dragging");
  if (event && portfolioTitlebar?.hasPointerCapture(event.pointerId)) portfolioTitlebar.releasePointerCapture(event.pointerId);
}
portfolioTitlebar?.addEventListener("pointerup", endWindowDrag);
portfolioTitlebar?.addEventListener("pointercancel", endWindowDrag);

const ICON_POSITION_KEY = "dakota-desktop-icon-position";
let iconDragState = null;

function clampIconPosition(x, y) {
  const width = portfolioIconContainer?.offsetWidth || 92;
  const height = portfolioIconContainer?.offsetHeight || 106;
  return {
    x: Math.max(4, Math.min(window.innerWidth - width - 4, x)),
    y: Math.max(4, Math.min(window.innerHeight - 40 - height - 4, y)),
  };
}

function placePortfolioIcon(x, y) {
  if (!portfolioIconContainer) return;
  const point = clampIconPosition(x, y);
  portfolioIconContainer.style.left = `${point.x}px`;
  portfolioIconContainer.style.top = `${point.y}px`;
}

try {
  const savedIconPosition = JSON.parse(localStorage.getItem(ICON_POSITION_KEY));
  if (Number.isFinite(savedIconPosition?.x) && Number.isFinite(savedIconPosition?.y)) {
    placePortfolioIcon(savedIconPosition.x, savedIconPosition.y);
  }
} catch (error) {
  // Keep the default desktop position when storage is unavailable or invalid.
}

portfolioIcon?.addEventListener("pointerdown", (event) => {
  if (event.button !== 0) return;
  const rect = portfolioIconContainer.getBoundingClientRect();
  iconDragged = false;
  iconDragState = { pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, left: rect.left, top: rect.top };
  portfolioIcon.setPointerCapture(event.pointerId);
});

portfolioIcon?.addEventListener("pointermove", (event) => {
  if (!iconDragState || iconDragState.pointerId !== event.pointerId) return;
  const dx = event.clientX - iconDragState.startX;
  const dy = event.clientY - iconDragState.startY;
  if (!iconDragged && Math.hypot(dx, dy) < 5) return;
  iconDragged = true;
  portfolioIcon.classList.add("is-dragging");
  placePortfolioIcon(iconDragState.left + dx, iconDragState.top + dy);
});

function endIconDrag(event) {
  if (!iconDragState || iconDragState.pointerId !== event.pointerId) return;
  if (portfolioIcon.hasPointerCapture(event.pointerId)) portfolioIcon.releasePointerCapture(event.pointerId);
  iconDragState = null;
  portfolioIcon.classList.remove("is-dragging");
  if (iconDragged && portfolioIconContainer) {
    const position = { x: portfolioIconContainer.offsetLeft, y: portfolioIconContainer.offsetTop };
    try { localStorage.setItem(ICON_POSITION_KEY, JSON.stringify(position)); } catch (error) {}
    window.setTimeout(() => { iconDragged = false; }, 250);
  }
}

portfolioIcon?.addEventListener("pointerup", endIconDrag);
portfolioIcon?.addEventListener("pointercancel", endIconDrag);
window.addEventListener("resize", () => {
  if (portfolioIconContainer) placePortfolioIcon(portfolioIconContainer.offsetLeft, portfolioIconContainer.offsetTop);
});

function updateDesktopClock() {
  const clock = document.getElementById("desktop-clock");
  if (clock) clock.textContent = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" }).format(new Date());
}
updateDesktopClock();
window.setInterval(updateDesktopClock, 30000);

if (window.location.hash) openPortfolio();

const fallbackRepos = [
  {
    name: "iLEAPP",
    description: "iOS Logs, Events, And Plist Parser",
    language: "Python",
    fork: true,
    stargazers_count: 0,
    html_url: "https://github.com/Slay3r00/iLEAPP",
    updated_at: "2026-08-10T02:16:43Z",
  },
  {
    name: "suiteDFIR",
    description: "A private, local digital forensics platform for mobile backup, extraction, and analysis.",
    language: "Python",
    fork: true,
    stargazers_count: 0,
    html_url: "https://github.com/Slay3r00/suiteDFIR",
    updated_at: "2026-08-03T03:17:17Z",
  },
  {
    name: "ileappMCP",
    description: "MCP server for iLEAPP.",
    language: null,
    fork: false,
    stargazers_count: 0,
    html_url: "https://github.com/Slay3r00/ileappMCP",
    updated_at: "2026-05-03T07:09:21Z",
  },
  {
    name: "iBackup-Tool",
    description: "Utility work for examining and handling iOS backups.",
    language: null,
    fork: true,
    stargazers_count: 1,
    html_url: "https://github.com/Slay3r00/iBackup-Tool",
    updated_at: "2026-01-20T20:00:00Z",
  },
  {
    name: "iOS-Toolkit",
    description: "Implementation of MVT for iOS.",
    language: null,
    fork: true,
    stargazers_count: 1,
    html_url: "https://github.com/Slay3r00/iOS-Toolkit",
    updated_at: "2026-01-20T19:59:00Z",
  },
  {
    name: "BinaryCookieParser",
    description: "Extract and parse data from Google Chrome Cookies.binarycookies files.",
    language: "Python",
    fork: false,
    stargazers_count: 2,
    html_url: "https://github.com/Slay3r00/BinaryCookieParser",
    updated_at: "2026-01-20T19:58:53Z",
  },
  {
    name: "PixelForensics",
    description: "Forensics-grade image metadata and provenance analysis for identifying infringing content.",
    language: "Python",
    fork: false,
    stargazers_count: 2,
    html_url: "https://github.com/Slay3r00/PixelForensics",
    updated_at: "2026-01-20T19:58:42Z",
  },
  {
    name: "OSX_Forensics",
    description: "A workspace for macOS forensic research and utilities.",
    language: "Python",
    fork: false,
    stargazers_count: 0,
    html_url: "https://github.com/Slay3r00/OSX_Forensics",
    updated_at: "2026-01-17T19:11:24Z",
  },
  {
    name: "git_good",
    description: "Git practice repository.",
    language: null,
    fork: false,
    stargazers_count: 0,
    html_url: "https://github.com/Slay3r00/git_good",
    updated_at: "2024-07-29T23:56:17Z",
  },
];

// Snapshot of the public event stream, shown until the live feed loads or when the API is unavailable.
const fallbackActivity = [
  {
    id: "13024195838",
    type: "WatchEvent",
    repo: { name: "kalink0/crush-forensics" },
    created_at: "2026-08-10T05:48:37Z",
    payload: { action: "started" },
  },
  {
    id: "13020839765",
    type: "PullRequestEvent",
    repo: { name: "abrignoni/iLEAPP" },
    created_at: "2026-08-10T03:54:00Z",
    payload: {
      action: "merged",
      number: 1734,
      pull_request: {
        title: "Oura: anchor parsing to the Oura container and report source files",
        html_url: "https://github.com/abrignoni/iLEAPP/pull/1734",
      },
    },
  },
  {
    id: "17242127685",
    type: "PushEvent",
    repo: { name: "Slay3r00/iLEAPP" },
    created_at: "2026-08-10T02:15:40Z",
    payload: {
      ref: "refs/heads/main",
      head: "29303c0f327576a18f17180d2b222fc512f3b2ca",
      before: "460a0f39bdb116fc90af59e4096ebfae7d9233de",
    },
  },
  {
    id: "13017794751",
    type: "IssuesEvent",
    repo: { name: "wazuh/wazuh" },
    created_at: "2026-08-10T01:55:00Z",
    payload: {
      action: "opened",
      issue: {
        number: 38272,
        title: "Vulnerability scanner: CTI delta update corrupts local content DB — post-update re-scan silently deletes all findings (4.14.7)",
        html_url: "https://github.com/wazuh/wazuh/issues/38272",
      },
    },
  },
];

const credentials = {
  isc2: {
    code: "ISC2-CC",
    initials: "CC",
    issuer: "ISC2",
    title: "Certified in Cybersecurity (CC)",
    detail: "Validates foundational knowledge across cybersecurity principles, governance, risk management, compliance, access controls, network security, and security operations.",
    meta: ["ISSUED JUN 2026", "EXPIRES JUN 2029", "CYBERSECURITY", "GRC"],
    url: "https://www.credly.com/badges/a97fb0a9-f112-4462-977b-678cb0203c21/linked_in_profile",
  },
  ecdfp: {
    code: "INE-ECDFP",
    initials: "INE",
    issuer: "INE",
    title: "Certified Digital Forensics Professional",
    detail: "Professional-level digital forensics credential covering evidence acquisition, forensic analysis, investigative workflows, and clear technical report writing.",
    meta: ["ISSUED JUL 2025", "CREDENTIAL 154073205", "DIGITAL FORENSICS", "REPORT WRITING"],
    url: "https://certs.ine.com/363b2b96-df73-4fdc-b6bb-1a6de5a023f7",
  },
  "cisco-dns": {
    code: "CISCO-DNS-CTF",
    initials: "DNS",
    issuer: "Cisco",
    title: "Offensive Security Capture the Flag — DNS Event",
    detail: "Challenge-based offensive security work focused on DNS investigation, enumeration, exploitation paths, and defensive understanding.",
    meta: ["ISSUED DEC 2024", "OFFENSIVE SECURITY", "CAPTURE THE FLAG", "DNS"],
  },
  "cisco-ceh": {
    code: "CISCO-EH",
    initials: "CEH",
    issuer: "Cisco",
    title: "Cisco Certificate in Ethical Hacking",
    detail: "Applied study in ethical hacking methods, offensive security concepts, and responsible vulnerability analysis.",
    meta: ["ISSUED DEC 2024", "ETHICAL HACKING", "OFFENSIVE SECURITY"],
  },
  aws: {
    code: "AWS-ACF",
    initials: "AW",
    issuer: "Amazon Web Services",
    title: "AWS Academy Graduate — AWS Academy Cloud Foundations",
    detail: "Foundational cloud fluency spanning AWS architecture, core services, security, pricing, and support.",
    meta: ["ISSUED MAY 2024", "CLOUD", "AWS ACADEMY GRADUATE"],
  },
  paloalto: {
    code: "PAN-CSF",
    initials: "CS",
    issuer: "Palo Alto Networks",
    title: "Cloud Security Fundamentals",
    detail: "Core practices for securing cloud environments, understanding modern threats, and applying cloud security controls.",
    meta: ["ISSUED APR 2024", "CREDENTIAL 308971836", "CLOUD SECURITY"],
  },
  uscc: {
    code: "USCC-CAMP",
    initials: "US",
    issuer: "USCC",
    title: "USCC Cyber Camp",
    detail: "Intensive hands-on cybersecurity training and challenge-based learning through the US Cyber Challenge program.",
    meta: ["ISSUED AUG 2024", "CYBER CAMP", "HANDS-ON"],
  },
  ncl: {
    code: "NCL-TEAM",
    initials: "NCL",
    issuer: "Cyber Skyline",
    title: "NCL Spring 2024 Team Game",
    detail: "Team-based National Cyber League competition credential demonstrating applied cybersecurity problem solving under challenge conditions.",
    meta: ["ISSUED MAY 2023", "CREDENTIAL AFFCQ5DFCE58", "VAPT", "TEAM GAME"],
  },
  "cisco-ethical-hacker": {
    code: "CISCO-EH-2024",
    initials: "EH",
    issuer: "Cisco",
    title: "Ethical Hacker",
    detail: "Training in ethical hacking methodology, vulnerability assessment, penetration testing, and responsible security practice.",
    meta: ["ISSUED APR 2024", "ETHICAL HACKING", "VAPT"],
  },
  "google-cloud": {
    code: "GOOGLE-GCE",
    initials: "GC",
    issuer: "Google",
    title: "Google Cloud Essentials",
    detail: "Foundational understanding of Google Cloud Platform services, cloud concepts, and practical cloud workflows.",
    meta: ["ISSUED APR 2024", "CREDENTIAL 8753305", "GOOGLE CLOUD PLATFORM"],
  },
  "cisco-it": {
    code: "CISCO-ITE",
    initials: "IT",
    issuer: "Cisco",
    title: "IT Essentials",
    detail: "Core technical knowledge of computer hardware, operating systems, networking, troubleshooting, and IT support workflows.",
    meta: ["ISSUED DEC 2023", "IT FUNDAMENTALS", "TROUBLESHOOTING"],
  },
};

const boot = document.querySelector(".boot-screen");
window.setTimeout(() => boot?.classList.add("done"), 850);

document.getElementById("copyright-year").textContent = new Date().getFullYear();

const timeElement = document.getElementById("local-time");
function updateTime() {
  const time = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Chicago",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(new Date());
  timeElement.textContent = `${time} CT`;
}
updateTime();
window.setInterval(updateTime, 1000);

const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        revealObserver.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.12, rootMargin: "0px 0px -6% 0px" },
);

document.querySelectorAll(".reveal").forEach((element, index) => {
  element.style.transitionDelay = `${Math.min(index % 3, 2) * 70}ms`;
  revealObserver.observe(element);
});

const header = document.querySelector(".site-header");
const progress = document.querySelector(".scroll-progress");
let lastScroll = 0;

function handleScroll() {
  const current = portfolioWindowBody?.scrollTop ?? window.scrollY;
  const max = portfolioWindowBody
    ? portfolioWindowBody.scrollHeight - portfolioWindowBody.clientHeight
    : document.documentElement.scrollHeight - window.innerHeight;
  progress.style.width = `${max > 0 ? (current / max) * 100 : 0}%`;
  header.classList.toggle("fixed", current > 100);
  header.classList.toggle("hidden", current > lastScroll && current > 500 && !document.body.classList.contains("menu-open"));
  lastScroll = current;
}

(portfolioWindowBody || window).addEventListener("scroll", handleScroll, { passive: true });

const menuButton = document.querySelector(".menu-toggle");
const mobileMenu = document.querySelector(".mobile-menu");

function setMenu(open) {
  menuButton.setAttribute("aria-expanded", String(open));
  mobileMenu.setAttribute("aria-hidden", String(!open));
  mobileMenu.classList.toggle("open", open);
  document.body.classList.toggle("menu-open", open);
  mobileMenu.inert = !open;
}
mobileMenu.inert = true;
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && mobileMenu.classList.contains("open")) {
    setMenu(false);
    menuButton.focus();
  }
});

menuButton.addEventListener("click", () => setMenu(!mobileMenu.classList.contains("open")));
mobileMenu.querySelectorAll("a").forEach((link) => link.addEventListener("click", () => setMenu(false)));

const themeButton = document.querySelector(".theme-toggle");
const themeColor = document.querySelector('meta[name="theme-color"]');

function applyTheme(light) {
  document.body.classList.toggle("light-mode", light);
  themeButton.setAttribute("aria-pressed", String(light));
  // The label names the theme currently showing.
  themeButton.querySelector(".theme-label").textContent = light ? "LIGHT" : "DARK";
  themeButton.querySelector(".theme-icon").textContent = light ? "◑" : "◐";
  themeColor?.setAttribute("content", light ? "#ece9df" : "#10100f");
}

// The inline script in index.html may already have restored a saved theme; sync the button to it.
applyTheme(document.body.classList.contains("light-mode"));

themeButton.addEventListener("click", () => {
  const light = !document.body.classList.contains("light-mode");
  applyTheme(light);
  try {
    localStorage.setItem("theme", light ? "light" : "raw");
  } catch (error) {
    // Storage can be unavailable in private windows; the toggle still works for this visit.
  }
});

const finePointer = window.matchMedia("(pointer: fine) and (prefers-reduced-motion: no-preference)").matches;
if (finePointer) {
  const cursor = document.querySelector(".cursor");
  let pointerX = window.innerWidth / 2;
  let pointerY = window.innerHeight / 2;
  let cursorX = pointerX;
  let cursorY = pointerY;

  window.addEventListener("mousemove", (event) => {
    pointerX = event.clientX;
    pointerY = event.clientY;
    const heroArt = document.querySelector(".hero-art");
    if ((portfolioWindowBody?.scrollTop ?? window.scrollY) < window.innerHeight && heroArt) {
      const dx = (event.clientX / window.innerWidth - 0.5) * 10;
      const dy = (event.clientY / window.innerHeight - 0.5) * 7;
      heroArt.style.transform = `scale(1.035) translate(${dx}px, ${dy}px)`;
    }
  });

  // CSS image cursors follow the pointer exactly, including inside dialog top layers.

  // Delegated so links rendered later (repo cards, activity rows) get the hover cursor too.
  document.addEventListener("mouseover", (event) => {
    if (event.target.closest("a, button, .tilt-card")) cursor.classList.add("hover");
  });
  document.addEventListener("mouseout", (event) => {
    const source = event.target.closest("a, button, .tilt-card");
    if (source && !source.contains(event.relatedTarget)) cursor.classList.remove("hover");
  });

  document.querySelectorAll(".magnetic").forEach((element) => {
    element.addEventListener("mousemove", (event) => {
      const box = element.getBoundingClientRect();
      const x = event.clientX - box.left - box.width / 2;
      const y = event.clientY - box.top - box.height / 2;
      element.style.transform = `translate(${x * 0.1}px, ${y * 0.1}px)`;
    });
    element.addEventListener("mouseleave", () => {
      element.style.transform = "translate(0, 0)";
    });
  });

  document.querySelectorAll(".tilt-card").forEach((card) => {
    card.addEventListener("mousemove", (event) => {
      const box = card.getBoundingClientRect();
      const rx = ((event.clientY - box.top) / box.height - 0.5) * -8;
      const ry = ((event.clientX - box.left) / box.width - 0.5) * 8;
      const baseRotation = card.classList.contains("forensic-window") ? "rotate(-2deg) " : "";
      card.style.transform = `${baseRotation}perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg)`;
    });
    card.addEventListener("mouseleave", () => {
      card.style.transform = card.classList.contains("forensic-window") ? "rotate(-2deg)" : "";
    });
  });
}

const repoGrid = document.getElementById("repo-grid");
let currentRepos = fallbackRepos;

function compactDate(dateValue) {
  if (!dateValue) return "ACTIVE";
  return new Intl.DateTimeFormat("en-US", { month: "short", year: "numeric" })
    .format(new Date(dateValue))
    .toUpperCase();
}

function languageColor(language) {
  const colors = {
    Python: "#ff4d18",
    JavaScript: "#f2d14d",
    TypeScript: "#4c8fe3",
    HTML: "#dc573b",
    CSS: "#8a70d6",
    Shell: "#55b978",
  };
  return colors[language] || "#8d8a80";
}

function makeRepoCard(repo, index) {
  const card = document.createElement("a");
  card.className = "repo-card";
  card.href = repo.html_url;
  card.target = "_blank";
  card.rel = "noreferrer";
  card.dataset.type = repo.fork ? "fork" : "original";

  const top = document.createElement("div");
  top.className = "repo-top";
  const type = document.createElement("span");
  type.textContent = `${String(index + 2).padStart(2, "0")} / ${repo.fork ? "COLLAB" : "ORIGINAL"}`;
  const arrow = document.createElement("span");
  arrow.className = "repo-arrow";
  arrow.textContent = "↗";
  top.append(type, arrow);

  const title = document.createElement("h3");
  title.textContent = repo.name;
  const description = document.createElement("p");
  description.textContent = repo.description || "A working repository from the public GitHub archive.";

  const meta = document.createElement("div");
  meta.className = "repo-meta";
  const language = document.createElement("span");
  const dot = document.createElement("i");
  dot.className = "language-dot";
  dot.style.background = languageColor(repo.language);
  language.append(dot, document.createTextNode(repo.language || "Tooling"));
  const stars = document.createElement("span");
  stars.textContent = `★ ${repo.stargazers_count || 0}`;
  const date = document.createElement("span");
  date.textContent = compactDate(repo.updated_at);
  meta.append(language, stars, date);

  card.append(top, title, description, meta);
  return card;
}

function renderRepos(repos) {
  repoGrid.replaceChildren();
  repos
    .filter((repo) => repo.name !== "git_good")
    .slice(0, 8)
    .forEach((repo, index) => repoGrid.append(makeRepoCard(repo, index)));
  document.getElementById("repo-count").textContent = `${String(repos.length).padStart(2, "0")} PUBLIC REPOSITORIES`;
  filterRepos();
}

function filterRepos() {
  const filter = document.querySelector(".repo-filter.active")?.dataset.filter || "all";
  const query = document.getElementById("repo-search").value.trim().toLowerCase();
  let visible = 0;
  document.querySelectorAll(".repo-card").forEach((card) => {
    const match = (filter === "all" || card.dataset.type === filter) && card.textContent.toLowerCase().includes(query);
    card.hidden = !match;
    card.classList.toggle("hidden", !match);
    if (match) visible++;
  });
  document.getElementById("repo-empty").hidden = visible > 0;
}
document.getElementById("repo-search").addEventListener("input", filterRepos);

function setFeedState(sectionId, state, text) {
  const indicator = document.querySelector(`#${sectionId} .api-state`);
  indicator.classList.remove("online", "offline");
  indicator.classList.add(state);
  indicator.querySelector("b").textContent = text;
}

async function loadGitHub() {
  renderRepos(fallbackRepos);
  try {
    const [profileResponse, repoResponse] = await Promise.all([
      fetch(API_ROOT, { headers: GITHUB_HEADERS }),
      fetch(`${API_ROOT}/repos?per_page=100&sort=updated`, { headers: GITHUB_HEADERS }),
    ]);
    if (!profileResponse.ok || !repoResponse.ok) throw new Error("GitHub rate limit or network error");
    const [profile, repos] = await Promise.all([profileResponse.json(), repoResponse.json()]);
    currentRepos = repos;
    renderRepos(currentRepos);
    document.getElementById("metric-repos").textContent = String(profile.public_repos).padStart(2, "0");
    document.getElementById("metric-followers").textContent = String(profile.followers).padStart(2, "0");
    setFeedState("work", "online", "LIVE FROM GITHUB API");
  } catch (error) {
    setFeedState("work", "offline", "CACHED GITHUB SNAPSHOT");
  }
}

document.querySelectorAll(".repo-filter").forEach((button) => {
  button.setAttribute("aria-pressed", String(button.classList.contains("active")));
  button.addEventListener("click", () => {
    document.querySelectorAll(".repo-filter").forEach((item) => {
      item.classList.remove("active");
      item.setAttribute("aria-pressed", "false");
    });
    button.classList.add("active");
    button.setAttribute("aria-pressed", "true");
    filterRepos();
  });
});

loadGitHub();

/* ---------- Recent activity (GitHub public event stream) ---------- */

const activityLog = document.getElementById("activity-log");

function relativeTime(dateValue) {
  const elapsed = Math.max(0, Date.now() - new Date(dateValue).getTime());
  const minutes = Math.round(elapsed / 60000);
  if (minutes < 1) return "JUST NOW";
  if (minutes < 60) return `${minutes} MIN AGO`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} ${hours === 1 ? "HOUR" : "HOURS"} AGO`;
  const days = Math.round(hours / 24);
  if (days < 31) return `${days} ${days === 1 ? "DAY" : "DAYS"} AGO`;
  const months = Math.round(days / 30);
  return `${months} ${months === 1 ? "MONTH" : "MONTHS"} AGO`;
}

function stampTime(dateValue) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    month: "short",
    day: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(dateValue));
  const part = (type) => parts.find((item) => item.type === type)?.value || "";
  return `${part("month")} ${part("day")} ${part("year")} · ${part("hour")}:${part("minute")} UTC`.toUpperCase();
}

function firstLine(text) {
  return String(text || "").split("\n")[0].trim();
}

function pullRequestNumber(event) {
  return event.payload?.number ?? event.payload?.pull_request?.number ?? null;
}

function describeEvent(event) {
  const repo = event.repo?.name || "";
  const repoUrl = `https://github.com/${repo}`;
  const payload = event.payload || {};
  const action = payload.action || "";

  switch (event.type) {
    case "PushEvent": {
      const branch = String(payload.ref || "").replace(/^refs\/heads\//, "") || "default branch";
      const commits = Array.isArray(payload.commits) ? payload.commits : [];
      const count = payload.size ?? payload.distinct_size ?? commits.length;
      const summary = count > 0 ? `${count} ${count === 1 ? "commit" : "commits"} to ${branch}` : `Pushed to ${branch}`;
      const message = firstLine(commits[0]?.message);
      const head = String(payload.head || "").slice(0, 7);
      const detail = message ? `${summary} · “${message}”` : head ? `${summary} · ${head}` : summary;
      const url = payload.before && payload.head
        ? `${repoUrl}/compare/${payload.before}...${payload.head}`
        : payload.head ? `${repoUrl}/commit/${payload.head}` : repoUrl;
      return { glyph: "↑", label: "PUSHED", detail, url };
    }
    case "PullRequestEvent": {
      const pr = payload.pull_request || {};
      const number = pullRequestNumber(event);
      const merged = action === "merged" || (action === "closed" && pr.merged);
      const labels = { opened: "PR OPENED", reopened: "PR REOPENED", closed: "PR CLOSED", synchronize: "PR UPDATED", ready_for_review: "PR READY" };
      return {
        glyph: merged ? "⇄" : "⇅",
        label: merged ? "PR MERGED" : labels[action] || "PULL REQUEST",
        detail: pr.title || (number ? `Pull request #${number}` : "Pull request"),
        url: pr.html_url || (number ? `${repoUrl}/pull/${number}` : `${repoUrl}/pulls`),
      };
    }
    case "PullRequestReviewEvent":
    case "PullRequestReviewCommentEvent": {
      const pr = payload.pull_request || {};
      const target = payload.review?.html_url || payload.comment?.html_url || pr.html_url || repoUrl;
      return {
        glyph: event.type === "PullRequestReviewEvent" ? "◉" : "✎",
        label: event.type === "PullRequestReviewEvent" ? "REVIEWED" : "REVIEW NOTE",
        detail: pr.title || (pr.number ? `Pull request #${pr.number}` : "Pull request"),
        url: target,
      };
    }
    case "IssuesEvent": {
      const issue = payload.issue || {};
      const labels = { opened: "ISSUE OPENED", closed: "ISSUE CLOSED", reopened: "ISSUE REOPENED" };
      return {
        glyph: "◎",
        label: labels[action] || "ISSUE",
        detail: issue.title || (issue.number ? `Issue #${issue.number}` : "Issue"),
        url: issue.html_url || `${repoUrl}/issues`,
      };
    }
    case "IssueCommentEvent": {
      const issue = payload.issue || {};
      return {
        glyph: "✎",
        label: "COMMENTED",
        detail: issue.title || (issue.number ? `Issue #${issue.number}` : "Issue"),
        url: payload.comment?.html_url || issue.html_url || repoUrl,
      };
    }
    case "CommitCommentEvent":
      return { glyph: "✎", label: "COMMENTED", detail: firstLine(payload.comment?.body) || "Commit comment", url: payload.comment?.html_url || repoUrl };
    case "CreateEvent": {
      if (payload.ref_type === "repository") {
        return { glyph: "＋", label: "NEW REPO", detail: firstLine(payload.description) || "Created a new repository", url: repoUrl };
      }
      const isTag = payload.ref_type === "tag";
      return {
        glyph: "＋",
        label: isTag ? "NEW TAG" : "NEW BRANCH",
        detail: payload.ref || "",
        url: isTag ? `${repoUrl}/releases/tag/${payload.ref}` : `${repoUrl}/tree/${payload.ref}`,
      };
    }
    case "DeleteEvent":
      return { glyph: "⌫", label: payload.ref_type === "tag" ? "TAG DELETED" : "BRANCH DELETED", detail: payload.ref || "", url: repoUrl };
    case "ForkEvent":
      return {
        glyph: "⑂",
        label: "FORKED",
        detail: payload.forkee?.full_name ? `Forked to ${payload.forkee.full_name}` : "Forked repository",
        url: payload.forkee?.html_url || repoUrl,
      };
    case "WatchEvent":
      return { glyph: "★", label: "STARRED", detail: "Starred this repository", url: repoUrl };
    case "ReleaseEvent": {
      const release = payload.release || {};
      return { glyph: "⬢", label: "RELEASED", detail: release.name || release.tag_name || "New release", url: release.html_url || `${repoUrl}/releases` };
    }
    case "PublicEvent":
      return { glyph: "◇", label: "WENT PUBLIC", detail: "Repository made public", url: repoUrl };
    case "MemberEvent":
      return { glyph: "◈", label: "COLLABORATOR", detail: payload.member?.login ? `${payload.member.login} ${action || "added"}` : "Collaborator update", url: repoUrl };
    case "GollumEvent":
      return { glyph: "▤", label: "WIKI", detail: payload.pages?.[0]?.title || "Wiki updated", url: payload.pages?.[0]?.html_url || `${repoUrl}/wiki` };
    default:
      return {
        glyph: "•",
        label: String(event.type || "EVENT").replace(/Event$/, "").replace(/([a-z])([A-Z])/g, "$1 $2").toUpperCase(),
        detail: action,
        url: repoUrl,
      };
  }
}

function makeActivityEntry(event, index) {
  const info = describeEvent(event);
  const [owner, ...rest] = String(event.repo?.name || "").split("/");
  const repoName = rest.join("/") || owner;

  const item = document.createElement("li");
  item.className = "activity-entry";

  const link = document.createElement("a");
  link.href = info.url;
  link.target = "_blank";
  link.rel = "noreferrer";

  const position = document.createElement("span");
  position.className = "activity-index";
  position.textContent = String(index + 1).padStart(2, "0");

  const when = document.createElement("div");
  when.className = "activity-time";
  const relative = document.createElement("time");
  relative.dateTime = event.created_at;
  relative.textContent = relativeTime(event.created_at);
  const stamp = document.createElement("span");
  stamp.textContent = stampTime(event.created_at);
  when.append(relative, stamp);

  const type = document.createElement("span");
  type.className = "activity-type";
  const glyph = document.createElement("i");
  glyph.setAttribute("aria-hidden", "true");
  glyph.textContent = info.glyph;
  type.append(glyph, document.createTextNode(info.label));

  const body = document.createElement("div");
  body.className = "activity-body";
  const title = document.createElement("strong");
  if (rest.length) {
    const ownerLabel = document.createElement("small");
    ownerLabel.textContent = `${owner} / `;
    title.append(ownerLabel);
  }
  title.append(document.createTextNode(repoName));
  const detail = document.createElement("p");
  detail.textContent = info.detail;
  body.append(title, detail);

  const arrow = document.createElement("span");
  arrow.className = "activity-arrow";
  arrow.setAttribute("aria-hidden", "true");
  arrow.textContent = "↗";

  link.append(position, when, type, body, arrow);
  item.append(link);
  return item;
}

function makeEmptyActivity() {
  const item = document.createElement("li");
  item.className = "activity-entry activity-empty";
  const box = document.createElement("div");
  const position = document.createElement("span");
  position.className = "activity-index";
  position.textContent = "--";
  const body = document.createElement("div");
  body.className = "activity-body";
  const title = document.createElement("strong");
  title.textContent = "Quiet channel.";
  const detail = document.createElement("p");
  detail.textContent = "No public events in the last 90 days. Private work doesn’t surface in the public stream.";
  body.append(title, detail);
  box.append(position, body);
  item.append(box);
  return item;
}

function renderActivity(events) {
  const visible = events.slice(0, ACTIVITY_LIMIT);
  activityLog.replaceChildren(...(visible.length ? visible.map(makeActivityEntry) : [makeEmptyActivity()]));
  document.getElementById("activity-count").textContent = `${String(events.length).padStart(2, "0")} EVENTS / LAST 90 DAYS`;
}

// The public events feed ships pull requests without titles, so look those up (a few at most).
async function enrichPullRequests(events) {
  const missing = new Map();
  events.forEach((event) => {
    const number = pullRequestNumber(event);
    if (event.type === "PullRequestEvent" && !event.payload?.pull_request?.title && number) {
      const key = `${event.repo.name}#${number}`;
      if (!missing.has(key)) missing.set(key, []);
      missing.get(key).push(event);
    }
  });

  await Promise.all([...missing.entries()].slice(0, 4).map(async ([key, matches]) => {
    const [repo, number] = key.split("#");
    try {
      const response = await fetch(`https://api.github.com/repos/${repo}/pulls/${number}`, { headers: GITHUB_HEADERS });
      if (!response.ok) return;
      const pr = await response.json();
      matches.forEach((event) => {
        event.payload.pull_request = { ...(event.payload.pull_request || {}), title: pr.title, html_url: pr.html_url, merged: pr.merged };
      });
    } catch (error) {
      // Leave the number-only label in place.
    }
  }));
}

async function loadActivity() {
  renderActivity(fallbackActivity);
  try {
    const response = await fetch(`${API_ROOT}/events/public?per_page=30`, { headers: GITHUB_HEADERS });
    if (!response.ok) throw new Error("GitHub rate limit or network error");
    const events = await response.json();
    if (!Array.isArray(events)) throw new Error("Unexpected events payload");
    await enrichPullRequests(events.slice(0, ACTIVITY_LIMIT));
    renderActivity(events);
    setFeedState("activity", "online", events.length ? "LIVE FROM GITHUB API" : "LIVE · NO PUBLIC EVENTS YET");
  } catch (error) {
    setFeedState("activity", "offline", "CACHED GITHUB SNAPSHOT");
  }
}

loadActivity();

const modal = document.getElementById("credential-modal");

function openCredential(key) {
  const record = credentials[key];
  if (!record) return;
  document.getElementById("modal-code").textContent = record.code;
  document.getElementById("modal-initials").textContent = record.initials;
  document.getElementById("modal-issuer").textContent = record.issuer;
  document.getElementById("modal-title").textContent = record.title;
  document.getElementById("modal-detail").textContent = record.detail;
  const meta = document.getElementById("modal-meta");
  meta.replaceChildren(...record.meta.map((item) => {
    const span = document.createElement("span");
    span.textContent = item;
    return span;
  }));
  const credentialLink = document.getElementById("modal-credential");
  const linkedinLink = document.getElementById("modal-linkedin");
  credentialLink.hidden = !record.url;
  credentialLink.href = record.url || "#";
  linkedinLink.classList.toggle("button-primary", !record.url);
  linkedinLink.classList.toggle("button-outline", Boolean(record.url));
  document.body.classList.add("modal-open");
  modal.showModal();
}

document.querySelectorAll(".credential-card").forEach((card) => {
  card.addEventListener("click", () => openCredential(card.dataset.credential));
});

function closeCredential() {
  modal.close();
  document.body.classList.remove("modal-open");
}

document.querySelector(".modal-close").addEventListener("click", closeCredential);
modal.addEventListener("click", (event) => {
  const rect = modal.getBoundingClientRect();
  const outside = event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom;
  if (outside) closeCredential();
});
modal.addEventListener("close", () => document.body.classList.remove("modal-open"));

const workflowStages = {
  acquire: { label: "01 / ACQUIRE", title: "Start with the source.", detail: "Bring mobile backups into a local case workspace. Keep the evidence and the analysis on your own machine.", nodes: ["iOS", "LOCAL CASE", "Android"] },
  parse: { label: "02 / PARSE", title: "Make artifacts readable.", detail: "Use iLEAPP and aLEAPP parsers to turn mobile artifacts into structured records that can be examined and compared.", nodes: ["Backups", "PARSERS", "Records"] },
  correlate: { label: "03 / CORRELATE", title: "Connect the evidence.", detail: "Examine timestamps and locations together to reconstruct sequences of events and build investigative context.", nodes: ["Timeline", "CONTEXT", "Location"] },
  report: { label: "04 / REPORT", title: "Make the findings clear.", detail: "Bring the analysis into a coherent case workflow so evidence can be reviewed, explained, and communicated.", nodes: ["Artifacts", "FINDINGS", "Case"] },
};
document.querySelectorAll("[data-stage]").forEach((button) => {
  button.addEventListener("click", () => {
    const stage = workflowStages[button.dataset.stage];
    document.querySelectorAll("[data-stage]").forEach((item) => {
      const selected = item === button;
      item.classList.toggle("active", selected);
      item.setAttribute("aria-pressed", String(selected));
    });
    document.querySelector(".workflow-label").textContent = stage.label;
    document.getElementById("workflow-title").textContent = stage.title;
    document.getElementById("workflow-description").textContent = stage.detail;
    document.querySelectorAll(".workflow-diagram span, .workflow-diagram b").forEach((node, index) => { node.textContent = stage.nodes[index]; });
  });
});

const credentialCategories = { isc2:"security", ecdfp:"forensics", "cisco-dns":"security", "cisco-ceh":"security", aws:"cloud", paloalto:"cloud", uscc:"security", ncl:"security", "cisco-ethical-hacker":"security", "google-cloud":"cloud", "cisco-it":"cloud" };
document.querySelectorAll("[data-category]").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll("[data-category]").forEach((item) => {
      item.classList.toggle("active", item === button);
      item.setAttribute("aria-pressed", String(item === button));
    });
    document.querySelectorAll(".credential-card").forEach((card) => {
      card.hidden = button.dataset.category !== "all" && credentialCategories[card.dataset.credential] !== button.dataset.category;
      if (!card.hidden) card.classList.add("visible");
    });
  });
});

const navObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    document.querySelectorAll(".desktop-nav a").forEach((link) => {
      if (link.hash === `#${entry.target.id}`) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  });
}, { rootMargin: "-15% 0px -65% 0px" });
document.querySelectorAll("main section[id]").forEach(section => navObserver.observe(section));
