const tabs = [...document.querySelectorAll('[role="tab"]')];
const panels = [...document.querySelectorAll('[role="tabpanel"]')];

function activateTab(tab, moveFocus = false) {
  tabs.forEach((item) => {
    const active = item === tab;
    item.setAttribute('aria-selected', String(active));
    item.tabIndex = active ? 0 : -1;
    item.classList.toggle('active-link', active);
  });
  panels.forEach((panel) => {
    const active = panel.id === tab.dataset.tab;
    panel.hidden = !active;
    panel.classList.toggle('active-tab', active);
  });
  if (moveFocus) tab.focus();
}

tabs.forEach((tab, index) => {
  tab.addEventListener('click', () => activateTab(tab));
  tab.addEventListener('keydown', (event) => {
    let next = index;
    if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
    else if (event.key === 'ArrowLeft') next = (index - 1 + tabs.length) % tabs.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = tabs.length - 1;
    else return;
    event.preventDefault();
    activateTab(tabs[next], true);
  });
});

const sideMenu = document.getElementById('sidemenu');
const menuToggle = document.querySelector('.menu-toggle');
const menuClose = document.querySelector('.menu-close');
const menuBackdrop = document.querySelector('.menu-backdrop');
const mobileMenu = window.matchMedia('(max-width: 900px)');

function setMenuOpen(open, restoreFocus = false) {
  sideMenu.classList.toggle('is-open', open);
  menuBackdrop.classList.toggle('is-open', open);
  menuToggle.setAttribute('aria-expanded', String(open));
  menuToggle.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
  sideMenu.inert = mobileMenu.matches && !open;
  menuBackdrop.inert = !open;
  document.body.classList.toggle('menu-open', open);
  if (open) {
    requestAnimationFrame(() => {
      if (sideMenu.classList.contains('is-open')) menuClose.focus();
    });
  }
  else if (restoreFocus) menuToggle.focus();
}

function syncMenu() {
  setMenuOpen(false);
  sideMenu.inert = mobileMenu.matches;
}

syncMenu();
mobileMenu.addEventListener('change', syncMenu);

const navigationLinks = [...sideMenu.querySelectorAll('a[href^="#"]')];
const navigationSections = navigationLinks.map((link) => document.getElementById(link.hash.slice(1)));

function updateCurrentSection() {
  const readingLine = Math.min(window.innerHeight * 0.25, 160);
  let currentIndex = 0;
  navigationSections.forEach((section, index) => {
    if (section && section.getBoundingClientRect().top <= readingLine) currentIndex = index;
  });
  const atBottom = window.scrollY > 0 && window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
  if (atBottom) currentIndex = navigationLinks.length - 1;
  navigationLinks.forEach((link, index) => {
    if (index === currentIndex) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}

let sectionUpdatePending = false;
function scheduleSectionUpdate() {
  if (sectionUpdatePending) return;
  sectionUpdatePending = true;
  requestAnimationFrame(() => {
    updateCurrentSection();
    sectionUpdatePending = false;
  });
}
window.addEventListener('scroll', scheduleSectionUpdate, { passive: true });
window.addEventListener('resize', scheduleSectionUpdate);
window.addEventListener('load', scheduleSectionUpdate);
updateCurrentSection();

menuToggle.addEventListener('click', () => {
  const open = !sideMenu.classList.contains('is-open');
  setMenuOpen(open, !open);
});
menuClose.addEventListener('click', () => setMenuOpen(false, true));
menuBackdrop.addEventListener('click', () => setMenuOpen(false, true));
sideMenu.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => {
  setMenuOpen(false);
  const destination = document.getElementById(link.hash.slice(1))?.querySelector('h1, h2');
  if (!destination) return;
  destination.tabIndex = -1;
  requestAnimationFrame(() => destination.focus({ preventScroll: true }));
}));
document.addEventListener('keydown', (event) => {
  if (!sideMenu.classList.contains('is-open')) return;
  if (event.key === 'Escape') {
    setMenuOpen(false, true);
    return;
  }
  if (event.key !== 'Tab') return;

  const menuControls = [...sideMenu.querySelectorAll('a, button')].filter((item) => item.getClientRects().length);
  const first = menuControls[0];
  const last = menuControls.at(-1);
  if (!first || !last) return;
  if (event.shiftKey && (document.activeElement === first || !sideMenu.contains(document.activeElement))) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && (document.activeElement === last || !sideMenu.contains(document.activeElement))) {
    event.preventDefault();
    first.focus();
  }
});

const works = [...document.querySelectorAll('.work')];
const filterButtons = [...document.querySelectorAll('.filter-btn')];
const filterStatus = document.getElementById('filter-status');
const searchInput = document.getElementById('project-search');
const codeOnly = document.getElementById('code-only');
const emptyState = document.getElementById('project-empty');
const resetProjects = document.getElementById('reset-projects');
const clearFilters = document.getElementById('clear-filters');
let currentFilter = 'all';

function updateWorks() {
  const searchTerms = searchInput.value.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  let count = 0;
  works.forEach((work) => {
    const matchesCategory = currentFilter === 'all' || work.dataset.category.split(' ').includes(currentFilter);
    const matchesCode = !codeOnly.checked || work.dataset.visibility === 'public';
    const matchesSearch = searchTerms.every((term) => work.dataset.search.includes(term));
    const visible = matchesCategory && matchesCode && matchesSearch;
    work.hidden = !visible;
    if (visible) count += 1;
  });
  filterStatus.textContent = `Showing ${count} of ${works.length} project${works.length === 1 ? '' : 's'}.`;
  emptyState.hidden = count !== 0;
  clearFilters.hidden = searchTerms.length === 0 && !codeOnly.checked && currentFilter === 'all';
}

filterButtons.forEach((button) => {
  button.addEventListener('click', () => {
    currentFilter = button.dataset.filter;
    filterButtons.forEach((item) => {
      const active = item === button;
      item.classList.toggle('active', active);
      item.setAttribute('aria-pressed', String(active));
    });
    updateWorks();
  });
});
searchInput.addEventListener('input', updateWorks);
codeOnly.addEventListener('change', updateWorks);
function resetProjectFilters() {
  searchInput.value = '';
  codeOnly.checked = false;
  currentFilter = 'all';
  filterButtons.forEach((item) => {
    const active = item.dataset.filter === 'all';
    item.classList.toggle('active', active);
    item.setAttribute('aria-pressed', String(active));
  });
  updateWorks();
  searchInput.focus();
}
resetProjects.addEventListener('click', resetProjectFilters);
clearFilters.addEventListener('click', resetProjectFilters);
const projects = {
  syllabus: {
    category: 'AI academic planning tool',
    title: 'Syllabus SOS',
    challenge: 'Course documents can scatter assignment requirements and deadlines across PDFs, screenshots, and syllabi.',
    solution: 'Built a document-to-plan flow that extracts likely work, shows supporting references, and lets students review, edit, approve, or reject items before planning.',
    stack: 'React, FastAPI, PyMuPDF, Meta Muse Spark',
    outcome: 'Students can organize approved work in weekly and calendar views. Extracted dates still require human verification, especially for images.',
    link: 'https://syllabus-sos.vercel.app/',
    linkLabel: 'Open live app',
    codeLink: 'https://github.com/IrshadAlam-dev/syllabus-sos'
  },
  papertrail: {
    category: 'Local-first document tool',
    title: 'Papertrail PDF Q&A',
    challenge: 'Finding a specific answer in a long PDF is slow, and generated answers can be difficult to verify.',
    solution: 'Built a local PDF index with text extraction, OCR, document-scoped retrieval, and clickable page citations. An optional model can synthesize answers from retrieved passages.',
    stack: 'Python, SQLite, Apple NaturalLanguage, Vision, PDFKit',
    outcome: 'The app falls back to cited passages when no model is configured or a generated answer cannot be validated.',
    link: null
  },
  sparoo: {
    category: 'Full-stack auction application',
    title: 'SPAROO Online Auction',
    challenge: 'Timed auctions need coordinated listings, bids, wallet holds, winner selection, and administrator actions.',
    solution: 'Rebuilt an auction concept as a React frontend and Django REST application with MongoDB-backed listings, bidding, demo-coin accounting, and admin workflows.',
    stack: 'React, Tailwind CSS, Django REST Framework, MongoDB',
    outcome: 'The repository documents local buyer and admin flows plus automated checks. This is a demo-coin system, not a real-money payment product.',
    link: null
  },
  libaas: {
    category: 'E-commerce prototype',
    title: 'Alam Libaas',
    challenge: 'A storefront needs catalog browsing, cart state, checkout validation, and basic order management.',
    solution: 'Connected an HTML/CSS storefront to a Spring Boot backend with database-backed products, a session cart, cash-on-delivery checkout, and customer accounts.',
    stack: 'Java, Spring Boot, Thymeleaf, Spring Security, H2',
    outcome: 'The main catalog, cart, checkout, and authentication flows work locally. The project is an incomplete portfolio prototype, not a production store.',
    link: null
  },
  faith: {
    category: 'Local-first web application',
    title: 'Faith & Reflection',
    challenge: 'A personal record book should keep daily entries usable and recoverable without requiring an account.',
    solution: 'Built browser-local records with date-based editing, summaries, search, CSV and JSON export, backup restore, and storage recovery controls alongside learning pages.',
    stack: 'HTML, CSS, JavaScript, browser storage',
    outcome: 'Records stay in the browser profile, with backup and recovery tools. They are not encrypted or synced across devices.',
    link: null
  },
  clipquiz: {
    category: 'AI learning tool',
    title: 'ClipQuiz',
    challenge: 'Video-based learning can be passive and it is difficult to know what needs another review.',
    solution: 'Built a no-code flow that turns YouTube videos into personalized quizzes, smart feedback, and rewatch guidance.',
    stack: 'Google Opal',
    outcome: 'Creates a more active way to check understanding after watching a video.',
    link: 'https://opal.google/app/1VD_A4GF5WvSEHXLvcqS7ml8eiURBvBuN?shared',
    linkLabel: 'Open live demo',
    codeLink: 'https://github.com/IrshadAlam-dev/clipquiz'
  },
  sparklink: {
    category: 'Full-stack web application',
    title: 'SparkLink',
    challenge: 'Creators and professionals need a simple way to curate and share their most important links.',
    solution: 'Developed a link-in-bio builder with magic-link access, drag-and-drop editing, and customizable glassmorphism themes.',
    stack: 'React, Supabase, Tailwind CSS',
    outcome: 'Provides a polished, self-managed profile page with a live deployed demo.',
    link: 'https://sparklink-ten.vercel.app',
    linkLabel: 'Open live demo',
    codeLink: 'https://github.com/IrshadAlam-dev/SparkLink'
  },
  theatre: {
    category: 'Java full-stack application',
    title: 'Theatre Management System',
    challenge: 'Theatre bookings require consistent management of shows, seats, reservations, and payment records.',
    solution: 'Built a Spring Boot application for browsing shows, reserving seats, managing bookings, and tracking cash payments.',
    stack: 'Java, Spring Boot, Hibernate, MySQL, REST APIs',
    outcome: 'Demonstrates entity relationships, CRUD APIs, and database-backed booking workflows.',
    link: 'https://github.com/IrshadAlam-dev/theatre-management-system',
    linkLabel: 'View code'
  },
  assistant: {
    category: 'Python desktop application',
    title: 'Python Virtual Assistant',
    challenge: 'Everyday tasks, notes, reminders, and quick information lookups are often split across separate tools.',
    solution: 'Built a Python assistant with typed commands, local task and reminder persistence, notes, weather and news lookups, plus a Tkinter dashboard and optional voice input/output.',
    stack: 'Python, Tkinter, JSON, SpeechRecognition, pyttsx3',
    outcome: 'Core local task and note workflows work without API keys, with optional voice and network-powered lookups.',
    link: 'https://github.com/IrshadAlam-dev/python-virtual-assistant',
    linkLabel: 'View code'
  }
};

works.forEach((work) => {
  const key = work.querySelector('.case-study-button')?.dataset.project;
  const project = projects[key];
  work.dataset.search = [
    work.textContent,
    work.dataset.category,
    project?.challenge,
    project?.solution,
    project?.stack,
    project?.outcome
  ].filter(Boolean).join(' ').toLocaleLowerCase();
});
updateWorks();

const projectModal = document.getElementById('project-modal');
const modalClose = projectModal.querySelector('.modal-close');
const modalLink = document.getElementById('modal-link');
const modalLinkLabel = document.getElementById('modal-link-label');
const modalCodeLink = document.getElementById('modal-code-link');
const modalNote = document.getElementById('modal-note');
const copyProjectLink = document.getElementById('copy-project-link');
const projectLinkStatus = document.getElementById('project-link-status');
const modalProjectNav = document.getElementById('modal-project-nav');
const modalProjectPosition = document.getElementById('modal-project-position');
let previousProjectUrl = null;
let projectTrigger = null;
let activeProjectKey = null;

function visibleProjectKeys() {
  return works.filter((work) => !work.hidden).map((work) => work.querySelector('.case-study-button').dataset.project);
}

function projectKeyFromUrl() {
  const key = window.location.hash.slice('#project-'.length);
  return window.location.hash.startsWith('#project-') && Object.hasOwn(projects, key) ? key : null;
}

function showProject(key, focusClose = true) {
  const project = projects[key];
  if (!project) return;
  activeProjectKey = key;
  projectLinkStatus.textContent = '';
  for (const field of ['category', 'title', 'challenge', 'solution', 'stack', 'outcome']) {
    document.getElementById(`modal-${field}`).textContent = project[field];
  }
  modalLink.hidden = !project.link;
  modalCodeLink.hidden = !project.codeLink || project.codeLink === project.link;
  modalNote.hidden = Boolean(project.link || project.codeLink);
  if (project.link) {
    modalLink.href = project.link;
    modalLinkLabel.textContent = project.linkLabel || 'View project';
  }
  else modalLink.removeAttribute('href');
  if (project.codeLink) modalCodeLink.href = project.codeLink;
  else modalCodeLink.removeAttribute('href');
  const visibleKeys = visibleProjectKeys();
  const position = visibleKeys.indexOf(key);
  modalProjectNav.hidden = position < 0 || visibleKeys.length < 2;
  const positionText = position < 0 ? '' : `${position + 1} of ${visibleKeys.length}`;
  modalProjectPosition.textContent = positionText;
  modalProjectPosition.setAttribute('aria-label', `${positionText}: ${project.title}`);
  if (!projectModal.open) projectModal.showModal();
  projectModal.scrollTop = 0;
  if (focusClose) modalClose.focus();
}

function navigateProject(direction) {
  const visibleKeys = visibleProjectKeys();
  const position = visibleKeys.indexOf(activeProjectKey);
  if (position < 0 || visibleKeys.length < 2) return;
  const nextKey = visibleKeys[(position + direction + visibleKeys.length) % visibleKeys.length];
  window.history.replaceState(null, '', `#project-${nextKey}`);
  showProject(nextKey, false);
}

document.getElementById('previous-project').addEventListener('click', () => navigateProject(-1));
document.getElementById('next-project').addEventListener('click', () => navigateProject(1));

function syncProjectModal() {
  const key = projectKeyFromUrl();
  if (key) showProject(key);
  else if (projectModal.open) projectModal.close();
}

document.querySelectorAll('.case-study-button').forEach((button) => {
  button.addEventListener('click', () => {
    if (!Object.hasOwn(projects, button.dataset.project)) return;
    previousProjectUrl = window.location.href;
    projectTrigger = button;
    window.history.pushState(null, '', `#project-${button.dataset.project}`);
    syncProjectModal();
  });
});
document.querySelectorAll('.service-examples a[href^="#project-"]').forEach((link) => {
  link.addEventListener('click', (event) => {
    const key = link.hash.slice('#project-'.length);
    if (!Object.hasOwn(projects, key)) return;
    event.preventDefault();
    previousProjectUrl = window.location.href;
    projectTrigger = link;
    window.history.pushState(null, '', link.hash);
    syncProjectModal();
  });
});
modalClose.addEventListener('click', () => projectModal.close());
projectModal.addEventListener('click', (event) => {
  if (event.target === projectModal) projectModal.close();
});
projectModal.addEventListener('close', () => {
  if (projectKeyFromUrl()) window.history.replaceState(null, '', previousProjectUrl || '#portfolio');
  const returnButton = projectTrigger || document.querySelector(`.case-study-button[data-project="${activeProjectKey}"]`);
  if (returnButton && !returnButton.closest('[hidden]')) returnButton.focus();
  previousProjectUrl = null;
  projectTrigger = null;
  activeProjectKey = null;
  projectLinkStatus.textContent = '';
});
window.addEventListener('popstate', syncProjectModal);
window.addEventListener('hashchange', syncProjectModal);
copyProjectLink.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(window.location.href);
    projectLinkStatus.textContent = 'Case study link copied.';
  } catch {
    projectLinkStatus.textContent = 'Copy unavailable here. Use the link in your address bar.';
  }
});
syncProjectModal();

const contactForm = document.getElementById('contact-form');
const contactSubmit = document.getElementById('contact-submit');
const formStatus = document.getElementById('form-status');
const formEmailFallback = document.getElementById('form-email-fallback');
const copyMessageDraft = document.getElementById('copy-message-draft');

function contactEmailDraft() {
  const fields = new FormData(contactForm);
  const name = String(fields.get('Name') || '').trim();
  const email = String(fields.get('email') || '').trim();
  const message = String(fields.get('Message') || '').trim();
  return {
    subject: `Portfolio inquiry from ${name || 'a visitor'}`,
    body: `Name: ${name}\nEmail: ${email}\n\n${message}`
  };
}

function updateEmailFallback() {
  const draft = contactEmailDraft();
  formEmailFallback.href = `mailto:irshadalam7779@gmail.com?subject=${encodeURIComponent(draft.subject)}&body=${encodeURIComponent(draft.body)}`;
}

contactForm.addEventListener('input', () => {
  if (!formEmailFallback.hidden) updateEmailFallback();
});

contactForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  contactSubmit.disabled = true;
  contactSubmit.textContent = 'Sending…';
  formStatus.textContent = '';
  formStatus.className = 'form-status';
  formEmailFallback.hidden = true;
  copyMessageDraft.hidden = true;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  try {
    const response = await fetch(contactForm.action, {
      method: 'POST',
      body: new FormData(contactForm),
      headers: { Accept: 'application/json' },
      signal: controller.signal
    });
    if (!response.ok) throw new Error('Message could not be sent.');
    contactForm.reset();
    formStatus.textContent = 'Thanks — your message has been sent.';
    formStatus.classList.add('is-success');
  } catch {
    updateEmailFallback();
    formStatus.textContent = 'Your message was not sent. Open it in email or copy your draft.';
    formStatus.classList.add('is-error');
    formEmailFallback.hidden = false;
    copyMessageDraft.hidden = false;
  } finally {
    clearTimeout(timeout);
    contactSubmit.disabled = false;
    contactSubmit.textContent = 'Send message';
  }
});

copyMessageDraft.addEventListener('click', async () => {
  const { body } = contactEmailDraft();
  try {
    await navigator.clipboard.writeText(body);
    formStatus.textContent = 'Your message was not sent. Draft copied to clipboard.';
  } catch {
    formStatus.textContent = 'Your message was not sent. Copy the text above manually, then open email.';
  }
});

const copyEmailButton = document.querySelector('[data-copy-email]');
const emailCopyStatus = document.getElementById('email-copy-status');
copyEmailButton.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(copyEmailButton.dataset.copyEmail);
    emailCopyStatus.textContent = 'Email address copied to clipboard.';
  } catch {
    emailCopyStatus.textContent = 'Copy unavailable here. Select the email address above to copy it.';
  }
});

const backToTop = document.getElementById('back-to-top');
let scrollTicking = false;
function updateBackToTop() {
  backToTop.classList.toggle('is-visible', window.scrollY > 500);
}
window.addEventListener('scroll', () => {
  if (scrollTicking) return;
  scrollTicking = true;
  requestAnimationFrame(() => {
    updateBackToTop();
    scrollTicking = false;
  });
}, { passive: true });
updateBackToTop();
backToTop.addEventListener('click', () => {
  window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
});
document.getElementById('copyright-year').textContent = new Date().getFullYear();
