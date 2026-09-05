const GITHUB_USER = "Slay3r00";
const API_ROOT = `https://api.github.com/users/${GITHUB_USER}`;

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
  const current = window.scrollY;
  const max = document.documentElement.scrollHeight - window.innerHeight;
  progress.style.width = `${max > 0 ? (current / max) * 100 : 0}%`;
  header.classList.toggle("fixed", current > 100);
  header.classList.toggle("hidden", current > lastScroll && current > 500 && !document.body.classList.contains("menu-open"));
  lastScroll = current;
}

window.addEventListener("scroll", handleScroll, { passive: true });

const menuButton = document.querySelector(".menu-toggle");
const mobileMenu = document.querySelector(".mobile-menu");

function setMenu(open) {
  menuButton.setAttribute("aria-expanded", String(open));
  mobileMenu.setAttribute("aria-hidden", String(!open));
  mobileMenu.classList.toggle("open", open);
  document.body.classList.toggle("menu-open", open);
}

menuButton.addEventListener("click", () => setMenu(!mobileMenu.classList.contains("open")));
mobileMenu.querySelectorAll("a").forEach((link) => link.addEventListener("click", () => setMenu(false)));

const themeButton = document.querySelector(".theme-toggle");
themeButton.addEventListener("click", () => {
  const on = document.body.classList.toggle("light-mode");
  themeButton.setAttribute("aria-pressed", String(on));
  themeButton.querySelector(".theme-label").textContent = on ? "RAW" : "LIGHT";
  themeButton.querySelector(".theme-icon").textContent = on ? "◑" : "◐";
});

const finePointer = window.matchMedia("(pointer: fine)").matches;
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
    if (window.scrollY < window.innerHeight && heroArt) {
      const dx = (event.clientX / window.innerWidth - 0.5) * 10;
      const dy = (event.clientY / window.innerHeight - 0.5) * 7;
      heroArt.style.transform = `scale(1.035) translate(${dx}px, ${dy}px)`;
    }
  });

  function drawCursor() {
    cursorX += (pointerX - cursorX) * 0.18;
    cursorY += (pointerY - cursorY) * 0.18;
    cursor.style.left = `${cursorX}px`;
    cursor.style.top = `${cursorY}px`;
    requestAnimationFrame(drawCursor);
  }
  drawCursor();

  document.querySelectorAll("a, button, .tilt-card").forEach((element) => {
    element.addEventListener("mouseenter", () => cursor.classList.add("hover"));
    element.addEventListener("mouseleave", () => cursor.classList.remove("hover"));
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
}

function setApiState(state, text) {
  const indicator = document.querySelector(".api-state");
  indicator.classList.remove("online", "offline");
  indicator.classList.add(state);
  document.getElementById("api-status").textContent = text;
}

async function loadGitHub() {
  renderRepos(fallbackRepos);
  try {
    const [profileResponse, repoResponse] = await Promise.all([
      fetch(API_ROOT, { headers: { Accept: "application/vnd.github+json" } }),
      fetch(`${API_ROOT}/repos?per_page=100&sort=updated`, { headers: { Accept: "application/vnd.github+json" } }),
    ]);
    if (!profileResponse.ok || !repoResponse.ok) throw new Error("GitHub rate limit or network error");
    const [profile, repos] = await Promise.all([profileResponse.json(), repoResponse.json()]);
    currentRepos = repos;
    renderRepos(currentRepos);
    document.getElementById("metric-repos").textContent = String(profile.public_repos).padStart(2, "0");
    document.getElementById("metric-followers").textContent = String(profile.followers).padStart(2, "0");
    setApiState("online", "LIVE FROM GITHUB API");
  } catch (error) {
    setApiState("offline", "CACHED GITHUB SNAPSHOT");
  }
}

document.querySelectorAll(".repo-filter").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".repo-filter").forEach((item) => item.classList.remove("active"));
    button.classList.add("active");
    const filter = button.dataset.filter;
    document.querySelectorAll(".repo-card").forEach((card) => {
      card.classList.toggle("hidden", filter !== "all" && card.dataset.type !== filter);
    });
  });
});

loadGitHub();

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
  const link = document.getElementById("modal-link");
  link.href = record.url || "https://www.linkedin.com/in/dakota-lafeber2/details/certifications/";
  link.firstChild.textContent = record.url ? "Show credential " : "View on LinkedIn ";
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
