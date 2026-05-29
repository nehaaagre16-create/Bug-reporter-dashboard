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

const bugTable = document.getElementById('bugTable');
const bugTableBody = document.getElementById('bugTableBody');
const emptyState = document.getElementById('emptyState');
const bugCount = document.getElementById('bugCount');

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
  return `<span class="badge badge-${severity}">${labels[severity]}</span>`;
}

function getStatusBadge(status) {
  const labels = { open: 'Open', 'in-progress': 'In Progress', resolved: 'Resolved', closed: 'Closed' };
  return `<span class="badge badge-${status}">${labels[status]}</span>`;
}

function formatDate(isoString) {
  const date = new Date(isoString);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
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
    bugTable.style.display = 'none';
    emptyState.classList.add('active');
    return;
  }

  bugTable.style.display = 'table';
  emptyState.classList.remove('active');

  bugTableBody.innerHTML = filtered.map(bug => `
    <tr>
      <td><code>${bug.id}</code></td>
      <td>
        <div class="bug-title">${escapeHtml(bug.title)}</div>
        <div class="bug-desc">${escapeHtml(bug.description)}</div>
      </td>
      <td>${getSeverityBadge(bug.severity)}</td>
      <td>${getStatusBadge(bug.status)}</td>
      <td>${formatDate(bug.createdAt)}</td>
      <td>
        <div class="actions">
          <button class="btn btn-sm btn-secondary" onclick="editBug('${bug.id}')">Edit</button>
          <button class="btn btn-sm btn-danger" onclick="deleteBug('${bug.id}')">Delete</button>
        </div>
      </td>
    </tr>
  `).join('');
}

function updateStats() {
  totalBugsEl.textContent = bugs.length;
  openBugsEl.textContent = bugs.filter(b => b.status === 'open').length;
  inProgressBugsEl.textContent = bugs.filter(b => b.status === 'in-progress').length;
  resolvedBugsEl.textContent = bugs.filter(b => b.status === 'resolved' || b.status === 'closed').length;
  criticalBugsEl.textContent = bugs.filter(b => b.severity === 'critical').length;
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

// Keyboard shortcut
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && modalOverlay.classList.contains('active')) {
    closeModal();
  }
  if (e.key === 'n' && e.ctrlKey && !modalOverlay.classList.contains('active')) {
    e.preventDefault();
    openModal(false);
  }
});

// ===== Init =====
loadDemoData();
renderBugs();

// Expose for inline onclick handlers
window.editBug = editBug;
window.deleteBug = deleteBug;
