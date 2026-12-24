const GITHUB_USER = "Slay3r00";
const API_ROOT = `https://api.github.com/users/${GITHUB_USER}`;
const GITHUB_HEADERS = { Accept: "application/vnd.github+json" };

const portfolioWindowBody = document.querySelector('.portfolio-window-body');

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

function handleScroll() {
  const current = portfolioWindowBody?.scrollTop ?? window.scrollY;
  const max = portfolioWindowBody
    ? portfolioWindowBody.scrollHeight - portfolioWindowBody.clientHeight
    : document.documentElement.scrollHeight - window.innerHeight;
  progress.style.width = `${max > 0 ? (current / max) * 100 : 0}%`;
  header.classList.toggle("fixed", current > 100);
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
  window.addEventListener("mousemove", (event) => {
    if (document.documentElement.dataset.desktopMotion === 'reduced') return;
    const heroArt = document.querySelector(".hero-art");
    if ((portfolioWindowBody?.scrollTop ?? window.scrollY) < window.innerHeight && heroArt) {
      const dx = (event.clientX / window.innerWidth - 0.5) * 10;
      const dy = (event.clientY / window.innerHeight - 0.5) * 7;
      heroArt.style.transform = `scale(1.035) translate(${dx}px, ${dy}px)`;
    }
  });

  document.querySelectorAll(".magnetic").forEach((element) => {
    element.addEventListener("mousemove", (event) => {
      if (document.documentElement.dataset.desktopMotion === 'reduced') return;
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
      if (document.documentElement.dataset.desktopMotion === 'reduced') return;
      const box = card.getBoundingClientRect();
      const rx = ((event.clientY - box.top) / box.height - 0.5) * -8;
      const ry = ((event.clientX - box.left) / box.width - 0.5) * 8;
      card.style.transform = `perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg)`;
    });
    card.addEventListener("mouseleave", () => {
      card.style.transform = "";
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

function makeRepoCard(repo) {
  const card = document.createElement("a");
  card.className = "repo-card";
  card.href = repo.html_url;
  card.target = "_blank";
  card.rel = "noreferrer";
  card.dataset.type = repo.fork ? "fork" : "original";

  const arrow = document.createElement("span");
  arrow.className = "repo-arrow";
  arrow.setAttribute("aria-hidden", "true");
  arrow.textContent = "↗";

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
  const kind = document.createElement("span");
  kind.textContent = repo.fork ? "Collaboration" : "Original";
  meta.append(language, stars, date, kind);

  card.append(title, arrow, description, meta);
  return card;
}

function renderRepos(repos) {
  repoGrid.replaceChildren();
  repos
    .filter((repo) => repo.name !== "git_good")
    .slice(0, 8)
    .forEach((repo) => repoGrid.append(makeRepoCard(repo)));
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
  document.dispatchEvent(new CustomEvent('desktop:github', { detail: { repos: fallbackRepos, live: false } }));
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
    document.dispatchEvent(new CustomEvent('desktop:github', { detail: { profile, repos, live: true } }));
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

/* ---------- Merged contributions ---------- */
const MERGED_LIMIT = 6;
const MERGED_QUERY = `author:${GITHUB_USER} type:pr is:merged -user:${GITHUB_USER}`;

function makeMergedEntry({ title, html_url: url, repository_url: repository, pull_request: { merged_at: mergedAt } }) {
  const link = document.createElement("a");
  link.href = url;
  link.target = "_blank";
  link.rel = "noreferrer";
  const time = document.createElement("time");
  time.dateTime = mergedAt.slice(0, 10);
  time.textContent = new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "short", year: "numeric" }).format(new Date(mergedAt));
  const project = document.createElement("strong");
  project.textContent = repository.split("/").pop();
  const summary = document.createElement("span");
  summary.textContent = title;
  link.append(time, project, summary);
  const item = document.createElement("li");
  item.append(link);
  return item;
}

// index.html already holds a saved copy, so a failed request leaves something useful on the page.
async function loadMerged() {
  try {
    const query = new URLSearchParams({ q: MERGED_QUERY, sort: "created", per_page: "20" });
    const response = await fetch(`https://api.github.com/search/issues?${query}`, { headers: GITHUB_HEADERS });
    if (!response.ok) throw new Error("GitHub rate limit or network error");
    const { total_count: total, items } = await response.json();
    const latest = items
      .filter((item) => item.pull_request?.merged_at && item.html_url.startsWith("https://github.com/"))
      .sort((a, b) => b.pull_request.merged_at.localeCompare(a.pull_request.merged_at))
      .slice(0, MERGED_LIMIT);
    if (!latest.length) throw new Error("Unexpected search reply");
    document.getElementById("merged-list").replaceChildren(...latest.map(makeMergedEntry));
    document.getElementById("merged-count").textContent = `${total} MERGED · LATEST ${latest.length}`;
    document.getElementById("metric-merged").textContent = total;
    setFeedState("activity", "online", "LIVE FROM GITHUB API");
  } catch (error) {
    setFeedState("activity", "offline", "CACHED GITHUB SNAPSHOT");
  }
}

loadMerged();

const modal = document.getElementById("credential-modal");

// Each credential card in index.html holds its complete record; nothing is repeated here.
function openCredential(card) {
  const text = (selector) => card.querySelector(selector).textContent.trim();
  const { code, credentialId, url } = card.dataset;
  const [issued, expires] = text(".credential-year").split("—");
  const tags = [...card.querySelectorAll(".credential-record i")].map((item) => item.textContent);
  const facts = [`ISSUED ${issued}`, expires && `EXPIRES ${expires}`, credentialId && `CREDENTIAL ${credentialId}`, ...tags].filter(Boolean);
  document.getElementById("modal-code").textContent = code;
  document.getElementById("modal-initials").textContent = text(".credential-seal");
  document.getElementById("modal-issuer").textContent = text("em");
  document.getElementById("modal-title").textContent = text("strong");
  document.getElementById("modal-detail").textContent = text(".credential-record span");
  document.getElementById("modal-meta").replaceChildren(...facts.map((fact) => {
    const span = document.createElement("span");
    span.textContent = fact;
    return span;
  }));
  const credentialLink = document.getElementById("modal-credential");
  const linkedinLink = document.getElementById("modal-linkedin");
  credentialLink.hidden = !url;
  credentialLink.href = url || "#";
  linkedinLink.classList.toggle("button-primary", !url);
  linkedinLink.classList.toggle("button-outline", Boolean(url));
  document.body.classList.add("modal-open");
  modal.showModal();
}

document.querySelectorAll(".credential-card").forEach((card) => {
  card.addEventListener("click", () => openCredential(card));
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

const categoryButtons = document.querySelectorAll(".credential-filters [data-category]");
categoryButtons.forEach((button) => {
  button.addEventListener("click", () => {
    categoryButtons.forEach((item) => {
      item.classList.toggle("active", item === button);
      item.setAttribute("aria-pressed", String(item === button));
    });
    document.querySelectorAll(".credential-card").forEach((card) => {
      card.hidden = button.dataset.category !== "all" && card.dataset.category !== button.dataset.category;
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
