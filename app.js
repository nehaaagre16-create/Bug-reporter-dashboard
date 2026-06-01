// ===== Bug Store =====
let bugs = JSON.parse(localStorage.getItem('bugs')) || [];
let editingId = null;

// ===== Demo Data =====
function loadDemoData() {
  if (bugs.length === 0) {
    bugs = [
      {
        id: 'BUG-001',
        title: 'Login page crashes on Safari',
        description: 'When clicking the login button on Safari 15, the page throws a TypeError and becomes unresponsive.',
        severity: 'critical',
        status: 'open',
        reporter: 'Alice Chen',
        createdAt: new Date(Date.now() - 86400000 * 2).toISOString()
      },
      {
        id: 'BUG-002',
        title: 'Dark mode toggle not persisting',
        description: 'User preference for dark mode is lost after page refresh. Should store in localStorage.',
        severity: 'medium',
        status: 'in-progress',
        reporter: 'Bob Smith',
        createdAt: new Date(Date.now() - 86400000 * 5).toISOString()
      },
      {
        id: 'BUG-003',
        title: 'Profile image upload fails for PNGs',
        description: 'PNG images over 2MB fail to upload with no error message shown to user.',
        severity: 'high',
        status: 'resolved',
        reporter: 'Carol Jones',
        createdAt: new Date(Date.now() - 86400000 * 7).toISOString()
      },
      {
        id: 'BUG-004',
        title: 'Typo in footer copyright text',
        description: 'The footer says "Copyrigt" instead of "Copyright" on all pages.',
        severity: 'low',
        status: 'closed',
        reporter: 'David Lee',
        createdAt: new Date(Date.now() - 86400000 * 10).toISOString()
      },
      {
        id: 'BUG-005',
        title: 'API timeout on slow connections',
        description: 'Requests timeout after 5 seconds. Should increase timeout or show retry option.',
        severity: 'high',
        status: 'open',
        reporter: 'Eve Wilson',
        createdAt: new Date(Date.now() - 86400000 * 1).toISOString()
      }
    ];
    saveBugs();
  }
}

function saveBugs() {
  localStorage.setItem('bugs', JSON.stringify(bugs));
}

function generateId() {
  const num = bugs.length + 1;
  return `BUG-${String(num).padStart(3, '0')}`;
}

// ===== DOM Elements =====
const newBugBtn = document.getElementById('newBugBtn');
const modalOverlay = document.getElementById('modalOverlay');
const modalClose = document.getElementById('modalClose');
const cancelBtn = document.getElementById('cancelBtn');
const bugForm = document.getElementById('bugForm');
const modalTitle = document.getElementById('modalTitle');

const searchInput = document.getElementById('searchInput');
const severityFilter = document.getElementById('severityFilter');
const statusFilter = document.getElementById('statusFilter');
const clearFilters = document.getElementById('clearFilters');
const filterToggle = document.getElementById('filterToggle');
const filtersBar = document.getElementById('filtersBar');

const bugCards = document.getElementById('bugCards');
const emptyState = document.getElementById('emptyState');
const bugCount = document.getElementById('bugCount');

const sidebarCritical = document.getElementById('sidebarCritical');
const sidebarOpen = document.getElementById('sidebarOpen');

// ===== Stats Elements =====
const totalBugsEl = document.getElementById('totalBugs');
const openBugsEl = document.getElementById('openBugs');
const inProgressBugsEl = document.getElementById('inProgressBugs');
const resolvedBugsEl = document.getElementById('resolvedBugs');
const criticalBugsEl = document.getElementById('criticalBugs');

// ===== Modal Functions =====
function openModal(isEdit = false) {
  modalOverlay.classList.add('active');
  modalTitle.textContent = isEdit ? 'Edit Bug' : 'Report New Bug';
  document.body.style.overflow = 'hidden';
}

function closeModal() {
  modalOverlay.classList.remove('active');
  bugForm.reset();
  editingId = null;
  clearErrors();
  document.body.style.overflow = '';
}

// ===== Validation =====
function clearErrors() {
  document.querySelectorAll('.error-msg').forEach(el => el.classList.remove('show'));
  document.querySelectorAll('.form-group').forEach(el => el.classList.remove('has-error'));
}

function validateForm() {
  clearErrors();
  let valid = true;

  const title = document.getElementById('bugTitle');
  const severity = document.getElementById('bugSeverity');
  const description = document.getElementById('bugDescription');

  if (!title.value.trim()) {
    title.closest('.form-group').classList.add('has-error');
    document.getElementById('titleError').classList.add('show');
    valid = false;
  }

  if (!severity.value) {
    severity.closest('.form-group').classList.add('has-error');
    document.getElementById('severityError').classList.add('show');
    valid = false;
  }

  if (!description.value.trim()) {
    description.closest('.form-group').classList.add('has-error');
    document.getElementById('descError').classList.add('show');
    valid = false;
  }

  return valid;
}

// ===== Render Functions =====
function getSeverityBadge(severity) {
  const labels = { critical: 'Critical', high: 'High', medium: 'Medium', low: 'Low' };
  return `<span class="badge badge-severity-${severity}">${labels[severity]}</span>`;
}

function getStatusBadge(status) {
  const labels = { open: 'Open', 'in-progress': 'In Progress', resolved: 'Resolved', closed: 'Closed' };
  return `<span class="badge badge-status-${status}">${labels[status]}</span>`;
}

function getInitials(name) {
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
}

function formatDate(isoString) {
  const date = new Date(isoString);
  const now = new Date();
  const diff = now - date;
  const days = Math.floor(diff / 86400000);
  
  if (days === 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days} days ago`;
  if (days < 30) return `${Math.floor(days / 7)} weeks ago`;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function renderBugs() {
  const search = searchInput.value.toLowerCase();
  const sevFilter = severityFilter.value;
  const statFilter = statusFilter.value;

  let filtered = bugs.filter(bug => {
    const matchesSearch = bug.title.toLowerCase().includes(search) ||
                          bug.description.toLowerCase().includes(search) ||
                          bug.id.toLowerCase().includes(search);
    const matchesSeverity = !sevFilter || bug.severity === sevFilter;
    const matchesStatus = !statFilter || bug.status === statFilter;
    return matchesSearch && matchesSeverity && matchesStatus;
  });

  // Sort by created date desc
  filtered.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  updateStats();
  bugCount.textContent = `${filtered.length} bug${filtered.length !== 1 ? 's' : ''} found`;

  if (filtered.length === 0) {
    bugCards.style.display = 'none';
    emptyState.classList.add('active');
    return;
  }

  bugCards.style.display = 'flex';
  emptyState.classList.remove('active');

  bugCards.innerHTML = filtered.map(bug => `
    <div class="bug-card severity-${bug.severity}">
      <div class="bug-card-main">
        <div class="bug-card-header">
          <span class="bug-id">${bug.id}</span>
          ${getSeverityBadge(bug.severity)}
          ${getStatusBadge(bug.status)}
        </div>
        <div class="bug-title">${escapeHtml(bug.title)}</div>
        <div class="bug-description">${escapeHtml(bug.description)}</div>
        <div class="bug-meta">
          <div class="bug-reporter">
            <div class="reporter-avatar">${getInitials(bug.reporter || 'Anonymous')}</div>
            <span>${escapeHtml(bug.reporter || 'Anonymous')}</span>
          </div>
          <span class="bug-date">${formatDate(bug.createdAt)}</span>
        </div>
      </div>
      <div class="bug-card-actions">
        <button class="btn-card btn-card-solution" onclick="getSolution('${bug.id}')">
          💡 Solution
        </button>
        <button class="btn-card" onclick="editBug('${bug.id}')">
          ✏️ Edit
        </button>
        <button class="btn-card btn-card-delete" onclick="deleteBug('${bug.id}')">
          🗑️ Delete
        </button>
      </div>
    </div>
  `).join('');
}

function updateStats() {
  totalBugsEl.textContent = bugs.length;
  openBugsEl.textContent = bugs.filter(b => b.status === 'open').length;
  inProgressBugsEl.textContent = bugs.filter(b => b.status === 'in-progress').length;
  resolvedBugsEl.textContent = bugs.filter(b => b.status === 'resolved' || b.status === 'closed').length;
  criticalBugsEl.textContent = bugs.filter(b => b.severity === 'critical').length;
  
  // Update sidebar badges
  if (sidebarCritical) sidebarCritical.textContent = bugs.filter(b => b.severity === 'critical').length;
  if (sidebarOpen) sidebarOpen.textContent = bugs.filter(b => b.status === 'open').length;
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// ===== CRUD Operations =====
function addBug(bugData) {
  const bug = {
    id: generateId(),
    ...bugData,
    createdAt: new Date().toISOString()
  };
  bugs.push(bug);
  saveBugs();
  renderBugs();
}

function updateBug(id, bugData) {
  const index = bugs.findIndex(b => b.id === id);
  if (index !== -1) {
    bugs[index] = { ...bugs[index], ...bugData };
    saveBugs();
    renderBugs();
  }
}

function deleteBug(id) {
  if (confirm('Are you sure you want to delete this bug?')) {
    bugs = bugs.filter(b => b.id !== id);
    saveBugs();
    renderBugs();
  }
}

function editBug(id) {
  const bug = bugs.find(b => b.id === id);
  if (!bug) return;

  editingId = id;
  document.getElementById('bugTitle').value = bug.title;
  document.getElementById('bugSeverity').value = bug.severity;
  document.getElementById('bugStatus').value = bug.status;
  document.getElementById('bugDescription').value = bug.description;
  document.getElementById('bugReporter').value = bug.reporter || '';

  openModal(true);
}

// ===== Solution Feature =====
const solutionModalOverlay = document.getElementById('solutionModalOverlay');
const solutionModalClose = document.getElementById('solutionModalClose');
const solutionLoading = document.getElementById('solutionLoading');
const solutionResult = document.getElementById('solutionResult');
const rootCauseEl = document.getElementById('rootCause');
const suggestedFixEl = document.getElementById('suggestedFix');
const preventionTipsEl = document.getElementById('preventionTips');

function openSolutionModal() {
  solutionModalOverlay.classList.add('active');
  solutionLoading.style.display = 'block';
  solutionResult.style.display = 'none';
  document.body.style.overflow = 'hidden';
}

function closeSolutionModal() {
  solutionModalOverlay.classList.remove('active');
  document.body.style.overflow = '';
}

function generateSolution(bug) {
  const solutions = {
    'Intelligence Dashboard route shows "Company not found"': {
      rootCause: 'Paperclip\'s routing system prioritizes company slug matching over plugin page routes. When you navigate to /intelligence, Paperclip interprets "intelligence" as a company identifier rather than a plugin route path. The plugin page slot is registered with routePath "intelligence" but the company router intercepts the request first.',
      fix: `
        <ol>
          <li><strong>Change the routePath</strong> — Use a prefixed path like <code>/intelligence-dashboard</code> or <code>/project-intelligence</code> to avoid collision with company slugs</li>
          <li><strong>Update plugin manifest</strong> — In your plugin's <code>manifest.json</code> or worker registration, change:<br><code>routePath: "intelligence"</code> → <code>routePath: "intelligence-dashboard"</code></li>
          <li><strong>Rebuild and reinstall</strong> — Run <code>pnpm build</code> and reinstall the plugin</li>
          <li><strong>Update sidebar link</strong> — The sidebar link should point to the new route</li>
        </ol>
      `,
      prevention: [
        'Always use unique, descriptive route paths for plugin pages (e.g., "project-intelligence" instead of generic "intelligence")',
        'Avoid common words that could be company names as route paths',
        'Test plugin routes in isolation before deploying',
        'Document route naming conventions for your team'
      ]
    },
    'Login page crashes on Safari': {
      rootCause: 'Safari 15 has limited support for certain modern JavaScript features like optional chaining (?.) or specific CSS properties. The login button handler likely uses unsupported syntax that causes a TypeError.',
      fix: `
        <ol>
          <li>Check browser console for exact error message and line number</li>
          <li>Replace optional chaining with explicit null checks:<br><pre><code>// Before (may crash Safari)
const user = data?.user?.name;

// After (safe)
const user = data && data.user && data.user.name;</code></pre></li>
          <li>Add polyfills for missing features using <code>core-js</code> or <code>@babel/preset-env</code></li>
          <li>Test on Safari Technology Preview for early detection</li>
        </ol>
      `,
      prevention: [
        'Use Babel to transpile modern JS for older browsers',
        'Test on all target browsers (Chrome, Firefox, Safari, Edge) before release',
        'Use BrowserStack or similar for cross-browser testing',
        'Check caniuse.com before using new JavaScript/CSS features'
      ]
    },
    'Dark mode toggle not persisting': {
      rootCause: 'The dark mode preference is stored in component state (React useState or similar) which resets on page refresh. There is no localStorage or cookie persistence mechanism.',
      fix: `
        <ol>
          <li><strong>Save preference to localStorage</strong>:<br><pre><code>// On toggle
localStorage.setItem('theme', isDark ? 'dark' : 'light');

// On page load
const savedTheme = localStorage.getItem('theme') || 'light';
setDarkMode(savedTheme === 'dark');</code></pre></li>
          <li><strong>Apply theme before render</strong> — Read localStorage in <code>useEffect</code> or in <code>&lt;head&gt;</code> script to prevent flash</li>
          <li><strong>Sync with system preference</strong> — Listen to <code>prefers-color-scheme</code> media query as fallback</li>
        </ol>
      `,
      prevention: [
        'Always persist user preferences to localStorage or cookies',
        'Read saved preferences early in app lifecycle',
        'Provide system-preference fallback',
        'Test page refresh behavior for all user settings'
      ]
    },
    'Profile image upload fails for PNGs': {
      rootCause: 'The file upload handler likely has a size limit check but no proper error handling or user feedback. PNG files over 2MB hit the limit but the error is silently caught or not displayed.',
      fix: `
        <ol>
          <li><strong>Add client-side validation</strong> with clear error messages:<br><pre><code>if (file.size > 2 * 1024 * 1024) {
  setError('Image must be under 2MB. Your file: ' + 
    (file.size / 1024 / 1024).toFixed(1) + 'MB');
  return;
}</code></pre></li>
          <li><strong>Show upload progress</strong> — Add a progress bar so users know something is happening</li>
          <li><strong>Handle server errors</strong> — Catch and display backend validation errors</li>
          <li><strong>Add image compression</strong> — Use canvas or libraries like <code>browser-image-compression</code> to auto-resize</li>
        </ol>
      `,
      prevention: [
        'Always validate file size and type before upload',
        'Show clear error messages for every validation failure',
        'Add client-side image compression for large files',
        'Test edge cases: 0-byte files, corrupted files, extremely large files'
      ]
    },
    'API timeout on slow connections': {
      rootCause: 'The fetch/axios request uses a default timeout (often 0 or browser default ~300s) but your backend or proxy has a 5-second timeout. Slow connections trigger the backend timeout before data arrives.',
      fix: `
        <ol>
          <li><strong>Increase timeout</strong> on both client and server:<br><pre><code>// Client
fetch(url, { signal: AbortSignal.timeout(30000) });

// Server (Express)
server.timeout = 30000;</code></pre></li>
          <li><strong>Add retry logic</strong> with exponential backoff:<br><pre><code>async function fetchWithRetry(url, retries = 3) {
  for (let i = 0; i < retries; i++) {
    try { return await fetch(url); }
    catch (e) { if (i === retries - 1) throw e; }
    await new Promise(r => setTimeout(r, 1000 * Math.pow(2, i)));
  }
}</code></pre></li>
          <li><strong>Show user feedback</strong> — "Connection slow, retrying..." message</li>
          <li><strong>Implement request caching</strong> — Cache responses to reduce repeated requests</li>
        </ol>
      `,
      prevention: [
        'Set explicit timeouts on all network requests',
        'Implement retry logic with exponential backoff',
        'Show loading states and retry feedback to users',
        'Cache frequently accessed data to reduce network dependency',
        'Test on slow 3G connections using Chrome DevTools'
      ]
    },
    'Typo in footer copyright text': {
      rootCause: 'Simple human error during development — the text was typed incorrectly and not caught during code review or testing.',
      fix: `
        <ol>
          <li><strong>Fix the typo</strong> — Change "Copyrigt" to "Copyright" in the footer component</li>
          <li><strong>Search codebase</strong> — Run <code>grep -r "Copyrigt" .</code> to find all occurrences</li>
          <li><strong>Add spell check</strong> — Use IDE extensions like Code Spell Checker</li>
          <li><strong>Add visual regression tests</strong> — Tools like Percy or Chromatic catch text changes</li>
        </ol>
      `,
      prevention: [
        'Use spell check extensions in your IDE',
        'Add visual regression testing for UI components',
        'Have code reviews focus on text/content, not just logic',
        'Use a CMS or i18n files for all user-facing text'
      ]
    }
  };

  let solution = solutions[bug.title];
  
  if (!solution) {
    solution = {
      rootCause: `Based on the bug description, this appears to be a ${bug.severity}-severity issue related to ${bug.status} status. The root cause requires further investigation of the codebase, particularly around areas handling "${bug.title}".`,
      fix: `
        <ol>
          <li><strong>Reproduce the bug</strong> — Document exact steps to trigger the issue</li>
          <li><strong>Check logs</strong> — Look for error messages in browser console and server logs</li>
          <li><strong>Isolate the cause</strong> — Use debugging tools to find the exact line of failure</li>
          <li><strong>Implement fix</strong> — Make minimal changes to resolve the issue</li>
          <li><strong>Test thoroughly</strong> — Verify the fix works and doesn't break other features</li>
        </ol>
      `,
      prevention: [
        'Add automated tests for the affected functionality',
        'Improve error logging and monitoring',
        'Document the fix for future reference',
        'Consider adding input validation or guards'
      ]
    };
  }

  return solution;
}

function getSolution(id) {
  const bug = bugs.find(b => b.id === id);
  if (!bug) return;

  openSolutionModal();

  setTimeout(() => {
    const solution = generateSolution(bug);
    
    rootCauseEl.textContent = solution.rootCause;
    suggestedFixEl.innerHTML = solution.fix;
    
    preventionTipsEl.innerHTML = solution.prevention
      .map(tip => `<li>${tip}</li>`)
      .join('');

    solutionLoading.style.display = 'none';
    solutionResult.style.display = 'block';
  }, 1500);
}

solutionModalClose.addEventListener('click', closeSolutionModal);
solutionModalOverlay.addEventListener('click', (e) => {
  if (e.target === solutionModalOverlay) closeSolutionModal();
});

// ===== Event Listeners =====
newBugBtn.addEventListener('click', () => openModal(false));
modalClose.addEventListener('click', closeModal);
cancelBtn.addEventListener('click', closeModal);

modalOverlay.addEventListener('click', (e) => {
  if (e.target === modalOverlay) closeModal();
});

bugForm.addEventListener('submit', (e) => {
  e.preventDefault();
  if (!validateForm()) return;

  const bugData = {
    title: document.getElementById('bugTitle').value.trim(),
    severity: document.getElementById('bugSeverity').value,
    status: document.getElementById('bugStatus').value,
    description: document.getElementById('bugDescription').value.trim(),
    reporter: document.getElementById('bugReporter').value.trim() || 'Anonymous'
  };

  if (editingId) {
    updateBug(editingId, bugData);
  } else {
    addBug(bugData);
  }

  closeModal();
});

searchInput.addEventListener('input', renderBugs);
severityFilter.addEventListener('change', renderBugs);
statusFilter.addEventListener('change', renderBugs);

clearFilters.addEventListener('click', () => {
  searchInput.value = '';
  severityFilter.value = '';
  statusFilter.value = '';
  renderBugs();
});

filterToggle.addEventListener('click', () => {
  filtersBar.classList.toggle('active');
});

// Keyboard shortcuts
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (modalOverlay.classList.contains('active')) closeModal();
    if (solutionModalOverlay.classList.contains('active')) closeSolutionModal();
  }
  if (e.key === 'n' && e.ctrlKey && !modalOverlay.classList.contains('active')) {
    e.preventDefault();
    openModal(false);
  }
});

// ===== Sidebar Navigation =====
function initSidebar() {
  const navItems = document.querySelectorAll('.nav-item');
  
  navItems.forEach(item => {
    item.addEventListener('click', (e) => {
      e.preventDefault();
      
      // Update active state
      navItems.forEach(n => n.classList.remove('active'));
      item.classList.add('active');
      
      // Apply filter
      const filter = item.dataset.filter;
      applySidebarFilter(filter);
    });
  });
}

function applySidebarFilter(filter) {
  if (filter === 'all') {
    severityFilter.value = '';
    statusFilter.value = '';
  } else if (filter === 'critical') {
    severityFilter.value = 'critical';
    statusFilter.value = '';
  } else if (filter === 'open') {
    severityFilter.value = '';
    statusFilter.value = 'open';
  } else if (filter === 'resolved') {
    severityFilter.value = '';
    statusFilter.value = 'resolved';
  }
  
  renderBugs();
}

// ===== Theme Toggle =====
const themeToggle = document.getElementById('themeToggle');
const themeIcon = document.getElementById('themeIcon');

function initTheme() {
  const savedTheme = localStorage.getItem('bugReporterTheme') || 'dark';
  document.documentElement.setAttribute('data-theme', savedTheme);
  updateThemeIcon(savedTheme);
}

function toggleTheme() {
  const currentTheme = document.documentElement.getAttribute('data-theme') || 'dark';
  const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
  
  document.documentElement.setAttribute('data-theme', newTheme);
  localStorage.setItem('bugReporterTheme', newTheme);
  updateThemeIcon(newTheme);
}

function updateThemeIcon(theme) {
  if (themeIcon) {
    themeIcon.textContent = theme === 'dark' ? '🌙' : '☀️';
  }
}

if (themeToggle) {
  themeToggle.addEventListener('click', toggleTheme);
}

// Init theme on load
initTheme();

// ===== Init =====
loadDemoData();
renderBugs();
initSidebar();

// Expose for inline onclick handlers
window.getSolution = getSolution;
window.editBug = editBug;
window.deleteBug = deleteBug;
