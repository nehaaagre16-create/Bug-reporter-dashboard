// ===== Paperclip Bug Sync =====
// Fetches issues from Paperclip and syncs them to Bug Reporter Dashboard

const PAPERCLIP_API = 'http://localhost:3100/api';

// Severity mapping from Paperclip to Bug Reporter
function mapSeverity(paperclipPriority) {
  const map = {
    'critical': 'critical',
    'high': 'high',
    'medium': 'medium',
    'low': 'low',
    'urgent': 'critical',
    'normal': 'medium',
    'minor': 'low'
  };
  return map[paperclipPriority?.toLowerCase()] || 'medium';
}

// Status mapping
function mapStatus(paperclipStatus) {
  const map = {
    'open': 'open',
    'in_progress': 'in-progress',
    'resolved': 'resolved',
    'closed': 'closed',
    'pending': 'open',
    'done': 'resolved'
  };
  return map[paperclipStatus?.toLowerCase()] || 'open';
}

// Fetch issues from Paperclip
async function fetchPaperclipIssues() {
  try {
    const response = await fetch(`${PAPERCLIP_API}/issues`);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const issues = await response.json();
    return issues || [];
  } catch (err) {
    console.warn('Could not fetch Paperclip issues:', err.message);
    return [];
  }
}

// Fetch agent errors/run logs
async function fetchPaperclipErrors() {
  try {
    const response = await fetch(`${PAPERCLIP_API}/runs?status=failed&limit=10`);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const runs = await response.json();
    return runs || [];
  } catch (err) {
    console.warn('Could not fetch Paperclip errors:', err.message);
    return [];
  }
}

// Convert Paperclip issue to bug format
function convertToBug(issue, source = 'paperclip') {
  const now = new Date().toISOString();
  
  return {
    id: `PAPERCLIP-${issue.id || Date.now()}`,
    title: issue.title || issue.name || 'Unknown Issue',
    description: issue.description || issue.error || issue.message || 'No description provided',
    severity: mapSeverity(issue.priority || issue.severity),
    status: mapStatus(issue.status),
    reporter: issue.reporter || issue.assignee || 'Paperclip System',
    createdAt: issue.createdAt || issue.created_at || now,
    source: source,
    paperclipId: issue.id
  };
}

// Sync bugs to localStorage
function syncBugsToDashboard(newBugs) {
  let existingBugs = JSON.parse(localStorage.getItem('bugs')) || [];
  
  // Filter out existing Paperclip bugs to avoid duplicates
  const existingIds = new Set(existingBugs.map(b => b.paperclipId).filter(Boolean));
  
  // Add only new bugs
  const bugsToAdd = newBugs.filter(b => !existingIds.has(b.paperclipId));
  
  if (bugsToAdd.length > 0) {
    existingBugs = [...bugsToAdd, ...existingBugs];
    localStorage.setItem('bugs', JSON.stringify(existingBugs));
    console.log(`✅ Synced ${bugsToAdd.length} new bugs from Paperclip`);
    return bugsToAdd.length;
  } else {
    console.log('ℹ️ No new bugs to sync');
    return 0;
  }
}

// Main sync function
async function syncPaperclipBugs() {
  console.log('🔄 Syncing Paperclip bugs...');
  
  const [issues, errors] = await Promise.all([
    fetchPaperclipIssues(),
    fetchPaperclipErrors()
  ]);
  
  const issueBugs = issues.map(i => convertToBug(i, 'paperclip-issue'));
  const errorBugs = errors.map(e => convertToBug(e, 'paperclip-error'));
  
  const allBugs = [...issueBugs, ...errorBugs];
  
  const syncedCount = syncBugsToDashboard(allBugs);
  
  return {
    synced: syncedCount,
    total: allBugs.length,
    issues: issueBugs.length,
    errors: errorBugs.length
  };
}

// Auto-sync on page load
if (typeof window !== 'undefined') {
  window.syncPaperclipBugs = syncPaperclipBugs;
  window.fetchPaperclipIssues = fetchPaperclipIssues;
  
  // Auto-sync when dashboard loads
  document.addEventListener('DOMContentLoaded', () => {
    setTimeout(() => {
      syncPaperclipBugs().then(result => {
        console.log('Paperclip sync result:', result);
        if (result.synced > 0 && typeof renderBugs === 'function') {
          renderBugs();
        }
      });
    }, 2000);
  });
  
  // Add sync button to UI
  function addSyncButton() {
    const headerActions = document.querySelector('.header-actions');
    if (headerActions && !document.getElementById('syncBtn')) {
      const syncBtn = document.createElement('button');
      syncBtn.id = 'syncBtn';
      syncBtn.className = 'btn-filter';
      syncBtn.innerHTML = '<span>🔄</span> Sync Paperclip';
      syncBtn.addEventListener('click', async () => {
        syncBtn.disabled = true;
        syncBtn.innerHTML = '<span>⏳</span> Syncing...';
        
        const result = await syncPaperclipBugs();
        
        syncBtn.innerHTML = `<span>✅</span> Synced ${result.synced}`;
        setTimeout(() => {
          syncBtn.disabled = false;
          syncBtn.innerHTML = '<span>🔄</span> Sync Paperclip';
        }, 2000);
        
        if (result.synced > 0 && typeof renderBugs === 'function') {
          renderBugs();
        }
      });
      
      headerActions.insertBefore(syncBtn, headerActions.firstChild);
    }
  }
  
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', addSyncButton);
  } else {
    addSyncButton();
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { syncPaperclipBugs, fetchPaperclipIssues, convertToBug };
}
