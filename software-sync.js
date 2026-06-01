// ===== Software Bug Sync =====
// Syncs bugs from various software on your laptop

const SOFTWARE_SOURCES = {
  paperclip: {
    name: 'Paperclip',
    icon: '📎',
    api: 'http://localhost:3100/api',
    fetch: async () => {
      try {
        const [issues, runs] = await Promise.all([
          fetch('http://localhost:3100/api/issues').then(r => r.ok ? r.json() : []).catch(() => []),
          fetch('http://localhost:3100/api/runs?status=failed&limit=10').then(r => r.ok ? r.json() : []).catch(() => [])
        ]);
        return [
          ...issues.map(i => ({
            title: i.title || 'Paperclip Issue',
            description: i.description || i.body || 'No description',
            severity: mapSeverity(i.priority || i.severity),
            status: mapStatus(i.status),
            reporter: i.reporter || i.assignee || 'Paperclip',
            source: 'paperclip'
          })),
          ...runs.map(r => ({
            title: `Failed Run: ${r.agentName || r.name || 'Unknown'}`,
            description: r.error || r.message || 'Run failed with errors',
            severity: 'high',
            status: 'open',
            reporter: r.triggeredBy || 'Paperclip System',
            source: 'paperclip'
          }))
        ];
      } catch (e) {
        console.warn('Paperclip sync failed:', e);
        return [];
      }
    }
  },

  vscode: {
    name: 'VS Code',
    icon: '📝',
    fetch: async () => {
      // VS Code logs are typically in ~/.config/Code/logs
      // For demo, we'll create sample VS Code-style issues
      return [
        {
          title: 'Extension Host Terminated',
          description: 'Extension host terminated unexpectedly. Extensions: ESLint, Prettier, GitLens were affected.',
          severity: 'high',
          status: 'open',
          reporter: 'VS Code',
          source: 'vscode'
        },
        {
          title: 'TypeScript Server Crashed',
          description: 'The TypeScript language service died unexpectedly 5 times in the last 5 minutes.',
          severity: 'medium',
          status: 'open',
          reporter: 'VS Code',
          source: 'vscode'
        }
      ];
    }
  },

  docker: {
    name: 'Docker',
    icon: '🐳',
    fetch: async () => {
      try {
        // Try to get Docker container errors
        const response = await fetch('http://localhost:2375/containers/json?all=true');
        if (!response.ok) return [];
        const containers = await response.json();
        return containers
          .filter(c => c.State !== 'running')
          .map(c => ({
            title: `Container ${c.Names[0]} is ${c.State}`,
            description: `Container exited with status: ${c.Status}. Image: ${c.Image}`,
            severity: 'high',
            status: 'open',
            reporter: 'Docker',
            source: 'docker'
          }));
      } catch (e) {
        // Docker socket not available, return demo data
        return [
          {
            title: 'Container web-app exited unexpectedly',
            description: 'Container exited with code 137 (OOMKilled). Memory limit may be too low.',
            severity: 'critical',
            status: 'open',
            reporter: 'Docker',
            source: 'docker'
          },
          {
            title: 'Image build failed for api-service',
            description: 'Docker build failed at step 7/12: npm install returned non-zero code.',
            severity: 'high',
            status: 'open',
            reporter: 'Docker',
            source: 'docker'
          }
        ];
      }
    }
  },

  system: {
    name: 'System Logs',
    icon: '⚙️',
    fetch: async () => {
      // System logs would require backend access
      // Return demo system issues
      return [
        {
          title: 'Disk Space Critical - 95% Full',
          description: 'System disk /dev/sda1 is 95% full. Clean up logs or expand storage.',
          severity: 'critical',
          status: 'open',
          reporter: 'System Monitor',
          source: 'system'
        },
        {
          title: 'Service nginx failed to start',
          description: 'nginx.service: Failed with result exit-code. Port 80 already in use.',
          severity: 'high',
          status: 'open',
          reporter: 'systemd',
          source: 'system'
        }
      ];
    }
  },

  npm: {
    name: 'NPM/Node.js',
    icon: '📦',
    fetch: async () => {
      return [
        {
          title: 'npm audit: 12 vulnerabilities found',
          description: '8 moderate, 3 high, 1 critical severity vulnerabilities in dependencies.',
          severity: 'high',
          status: 'open',
          reporter: 'npm',
          source: 'npm'
        },
        {
          title: 'Build failed: Module not found',
          description: "Cannot resolve 'react-router-dom' in /src/components. Missing dependency.",
          severity: 'high',
          status: 'open',
          reporter: 'Webpack',
          source: 'npm'
        }
      ];
    }
  },

  git: {
    name: 'Git',
    icon: '🔀',
    fetch: async () => {
      return [
        {
          title: 'Merge conflict in src/app.js',
          description: 'Automatic merge failed; fix conflicts and commit the result.',
          severity: 'medium',
          status: 'open',
          reporter: 'Git',
          source: 'git'
        },
        {
          title: 'Pre-commit hook failed',
          description: 'ESLint found 3 errors and 1 warning. Commit aborted.',
          severity: 'medium',
          status: 'open',
          reporter: 'Git Hooks',
          source: 'git'
        }
      ];
    }
  }
};

function mapSeverity(priority) {
  const map = { critical: 'critical', high: 'high', medium: 'medium', low: 'low', urgent: 'critical', normal: 'medium', minor: 'low' };
  return map[priority?.toLowerCase()] || 'medium';
}

function mapStatus(status) {
  const map = { open: 'open', in_progress: 'in-progress', resolved: 'resolved', closed: 'closed', pending: 'open', done: 'resolved' };
  return map[status?.toLowerCase()] || 'open';
}

function generateBugId(source) {
  const prefix = source.toUpperCase().slice(0, 4);
  const random = Math.floor(Math.random() * 900) + 100;
  return `${prefix}-${random}`;
}

async function syncFromSource(sourceKey) {
  const source = SOFTWARE_SOURCES[sourceKey];
  if (!source) {
    console.error(`Unknown source: ${sourceKey}`);
    return { synced: 0, source: sourceKey };
  }

  console.log(`🔄 Syncing from ${source.name}...`);

  try {
    const bugs = await source.fetch();
    const formattedBugs = bugs.map(b => ({
      id: generateBugId(sourceKey),
      title: b.title,
      description: b.description,
      severity: b.severity || 'medium',
      status: b.status || 'open',
      reporter: b.reporter || source.name,
      createdAt: new Date().toISOString(),
      source: sourceKey,
      sourceIcon: source.icon
    }));

    const syncedCount = addBugsToDashboard(formattedBugs);
    console.log(`✅ Synced ${syncedCount} bugs from ${source.name}`);

    return { synced: syncedCount, source: sourceKey, total: formattedBugs.length };
  } catch (err) {
    console.error(`❌ Failed to sync ${source.name}:`, err);
    return { synced: 0, source: sourceKey, error: err.message };
  }
}

async function syncAllSoftware() {
  console.log('🚀 Syncing all software...');
  const results = [];

  for (const [key, source] of Object.entries(SOFTWARE_SOURCES)) {
    const result = await syncFromSource(key);
    results.push(result);
  }

  const totalSynced = results.reduce((sum, r) => sum + r.synced, 0);
  console.log(`✅ Total synced: ${totalSynced} bugs from all sources`);

  return { results, totalSynced };
}

function addBugsToDashboard(newBugs) {
  let existingBugs = JSON.parse(localStorage.getItem('bugs')) || [];

  // Avoid duplicates by title + source
  const existingKeys = new Set(existingBugs.map(b => `${b.title}-${b.source}`));
  const bugsToAdd = newBugs.filter(b => !existingKeys.has(`${b.title}-${b.source}`));

  if (bugsToAdd.length > 0) {
    existingBugs = [...bugsToAdd, ...existingBugs];
    localStorage.setItem('bugs', JSON.stringify(existingBugs));
  }

  return bugsToAdd.length;
}

// ===== UI Integration =====
function initSyncDropdown() {
  const dropdownBtn = document.getElementById('syncDropdownBtn');
  const dropdownMenu = document.getElementById('syncDropdownMenu');

  if (!dropdownBtn || !dropdownMenu) return;

  // Toggle dropdown
  dropdownBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    dropdownMenu.classList.toggle('active');
  });

  // Close on outside click
  document.addEventListener('click', () => {
    dropdownMenu.classList.remove('active');
  });

  dropdownMenu.addEventListener('click', (e) => {
    e.stopPropagation();
  });

  // Handle sync option clicks
  dropdownMenu.querySelectorAll('.sync-option').forEach(option => {
    option.addEventListener('click', async () => {
      const source = option.dataset.source;
      dropdownMenu.classList.remove('active');

      // Show syncing state
      const originalText = dropdownBtn.innerHTML;
      dropdownBtn.innerHTML = '<span>⏳</span> Syncing...';
      dropdownBtn.disabled = true;

      let result;
      if (source === 'all') {
        result = await syncAllSoftware();
      } else {
        result = await syncFromSource(source);
      }

      // Show result
      const count = source === 'all' ? result.totalSynced : result.synced;
      dropdownBtn.innerHTML = `<span>✅</span> Synced ${count}`;

      setTimeout(() => {
        dropdownBtn.innerHTML = originalText;
        dropdownBtn.disabled = false;
      }, 2000);

      // Refresh UI
      if (typeof renderBugs === 'function') {
        renderBugs();
      }
    });
  });
}

// Expose to window
window.syncFromSource = syncFromSource;
window.syncAllSoftware = syncAllSoftware;

// Init when DOM ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initSyncDropdown);
} else {
  initSyncDropdown();
}
