const fs = require('fs');
const path = require('path');

const skillsDir = path.join(process.env.HOME, '.openclaw/lib/node_modules/openclaw/skills');

function parseFrontmatter(content) {
  const match = content.match(/^---\n([\s\S]*?)\n---/);
  if (!match) return {};
  
  const lines = match[1].split('\n');
  const data = {};
  let key = null;
  let value = '';
  
  for (const line of lines) {
    if (line.match(/^\s*$/)) continue;
    const colonIndex = line.indexOf(':');
    if (colonIndex > -1 && !line.startsWith(' ') && !line.startsWith('\t')) {
      if (key) data[key] = value.trim();
      key = line.slice(0, colonIndex).trim();
      value = line.slice(colonIndex + 1).trim();
    } else {
      value += '\n' + line;
    }
  }
  if (key) data[key] = value.trim();
  return data;
}

function scanSkills(dir, source, emoji) {
  const skills = [];
  if (!fs.existsSync(dir)) return skills;
  
  fs.readdirSync(dir).forEach(item => {
    const skillPath = path.join(dir, item, 'SKILL.md');
    if (fs.existsSync(skillPath)) {
      const content = fs.readFileSync(skillPath, 'utf-8');
      const data = parseFrontmatter(content);
      const body = content.replace(/^---[\s\S]*?---/, '').trim();
      
      skills.push({
        type: source.toLowerCase().replace(' ', '-'),
        source,
        name: data.name || item,
        description: data.description || '',
        emoji: emoji,
        os: [],
        bins: [],
        fullContent: body.substring(0, 2000)
      });
    }
  });
  return skills;
}

const skills = [
  ...scanSkills(skillsDir, 'OpenClaw', '🍜'),
  ...scanSkills(path.join(process.env.HOME, '.cursor/skills-cursor'), 'Cursor', '📝'),
  ...scanSkills(path.join(process.env.HOME, '.claude/skills'), 'Claude Code', '🧠')
];

const sources = [...new Set(skills.map(s => s.source))];
const lastUpdated = new Date().toLocaleString();

const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Agent Skills</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #0f0f0f; color: #e0e0e0; min-height: 100vh; }
    .container { max-width: 1200px; margin: 0 auto; padding: 40px 20px; }
    h1 { font-size: 2.5rem; margin-bottom: 10px; }
    .subtitle { color: #888; margin-bottom: 30px; }
    .reload-btn { display: inline-flex; align-items: center; gap: 6px; padding: 6px 12px; background: #1c1c1c; border: 1px solid #333; border-radius: 6px; color: #888; cursor: pointer; font-size: 0.85rem; margin-left: 15px; transition: all 0.2s; }
    .reload-btn:hover { background: #2c2c2c; color: #fff; border-color: #555; }
    .reload-btn svg { width: 14px; height: 14px; }
    .header-row { display: flex; align-items: center; flex-wrap: wrap; gap: 10px; }
    .last-updated { color: #666; font-size: 0.85rem; margin-left: auto; }
    .filters { display: flex; gap: 10px; margin-bottom: 20px; flex-wrap: wrap; }
    .filter-btn { padding: 8px 16px; background: #1c1c1c; border: 1px solid #333; border-radius: 6px; color: #888; cursor: pointer; transition: all 0.2s; font-size: 0.9rem; }
    .filter-btn:hover { border-color: #555; color: #fff; }
    .filter-btn.active { background: #2c2c2c; border-color: #555; color: #fff; }
    .search-box { width: 100%; padding: 12px 16px; font-size: 1rem; background: #1c1c1c; border: 1px solid #333; border-radius: 8px; color: #fff; margin-bottom: 30px; }
    .search-box:focus { outline: none; border-color: #555; }
    .stats { display: flex; gap: 15px; margin-bottom: 30px; flex-wrap: wrap; }
    .stat { background: #1c1c1c; padding: 12px 20px; border-radius: 8px; border: 1px solid #333; }
    .stat-value { font-size: 1.3rem; font-weight: 600; }
    .stat-label { color: #666; font-size: 0.85rem; }
    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(350px, 1fr)); gap: 20px; }
    .card { background: #1c1c1c; border: 1px solid #333; border-radius: 10px; padding: 20px; transition: all 0.2s; cursor: pointer; }
    .card:hover { transform: translateY(-2px); border-color: #555; }
    .card-header { display: flex; align-items: center; gap: 12px; margin-bottom: 12px; }
    .emoji { font-size: 1.6rem; }
    .name { font-size: 1.1rem; font-weight: 600; }
    .description { color: #999; line-height: 1.5; margin-bottom: 15px; font-size: 0.95rem; }
    .tags { display: flex; flex-wrap: wrap; gap: 8px; }
    .tag { background: #252525; padding: 4px 10px; border-radius: 4px; font-size: 0.8rem; color: #777; }
    .tag.source { color: #ff8a70; }
    .no-results { text-align: center; padding: 60px; color: #555; grid-column: 1 / -1; }
    
    /* Modal */
    .modal-overlay { position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,0.8); display: flex; align-items: center; justify-content: center; z-index: 1000; opacity: 0; visibility: hidden; transition: all 0.2s; }
    .modal-overlay.active { opacity: 1; visibility: visible; }
    .modal { background: #1c1c1c; border: 1px solid #333; border-radius: 12px; max-width: 700px; width: 90%; max-height: 80vh; overflow-y: auto; transform: scale(0.95); transition: transform 0.2s; }
    .modal-overlay.active .modal { transform: scale(1); }
    .modal-header { display: flex; align-items: center; gap: 12px; padding: 20px; border-bottom: 1px solid #333; }
    .modal-emoji { font-size: 2rem; }
    .modal-title { font-size: 1.5rem; font-weight: 600; }
    .modal-close { margin-left: auto; background: none; border: none; color: #666; font-size: 1.5rem; cursor: pointer; padding: 5px; }
    .modal-close:hover { color: #fff; }
    .modal-body { padding: 20px; }
    .modal-description { font-size: 1.1rem; color: #fff; margin-bottom: 20px; line-height: 1.6; }
    .modal-content { background: #151515; padding: 16px; border-radius: 8px; font-size: 0.9rem; color: #999; white-space: pre-wrap; line-height: 1.6; max-height: 400px; overflow-y: auto; }
    .modal-tags { display: flex; gap: 8px; margin-top: 20px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header-row">
      <h1>🍜 Agent Skills</h1>
      <button class="reload-btn" onclick="location.reload()" title="Reload to see new skills">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M23 4v6h-6M1 20v-6h6M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>
        </svg>
        Reload
      </button>
      <span class="last-updated">Updated: ${lastUpdated}</span>
    </div>
    <p class="subtitle">Skills from your AI agents</p>
    
    <div class="filters" id="filters">
      <button class="filter-btn active" data-filter="all">All</button>
      ${sources.map(s => `<button class="filter-btn" data-filter="${s}">${s}</button>`).join('')}
    </div>
    
    <input type="text" class="search-box" placeholder="Search skills..." id="search">
    
    <div class="stats">
      <div class="stat"><div class="stat-value">${skills.filter(s => s.source === 'OpenClaw').length}</div><div class="stat-label">OpenClaw</div></div>
      <div class="stat"><div class="stat-value">${skills.filter(s => s.source === 'Cursor').length}</div><div class="stat-label">Cursor</div></div>
      <div class="stat"><div class="stat-value">${skills.filter(s => s.source === 'Claude Code').length}</div><div class="stat-label">Claude Code</div></div>
      <div class="stat"><div class="stat-value">${skills.length}</div><div class="stat-label">Total</div></div>
    </div>
    
    <div class="grid" id="grid"></div>
  </div>
  
  <div class="modal-overlay" id="modal">
    <div class="modal">
      <div class="modal-header">
        <span class="modal-emoji" id="modal-emoji"></span>
        <span class="modal-title" id="modal-title"></span>
        <button class="modal-close" onclick="closeModal()">×</button>
      </div>
      <div class="modal-body">
        <p class="modal-description" id="modal-description"></p>
        <div class="modal-content" id="modal-content"></div>
        <div class="modal-tags" id="modal-tags"></div>
      </div>
    </div>
  </div>
  
  <script>
    const skills = ${JSON.stringify(skills)};
    const grid = document.getElementById('grid');
    const search = document.getElementById('search');
    const filters = document.getElementById('filters');
    const modal = document.getElementById('modal');
    let activeFilter = 'all';
    let searchQuery = '';
    
    function render(list) {
      if (list.length === 0) {
        grid.innerHTML = '<div class="no-results">No skills found</div>';
        return;
      }
      grid.innerHTML = list.map(s => \`
        <div class="card" onclick="showModal(\${skills.indexOf(s)})">
          <div class="card-header">
            <span class="emoji">\${s.emoji}</span>
            <span class="name">\${s.name}</span>
          </div>
          <p class="description">\${s.description || 'Click to see details...'}</p>
          <div class="tags">
            <span class="tag source">\${s.source}</span>
          </div>
        </div>
      \`).join('');
    }
    
    window.showModal = function(index) {
      const s = skills[index];
      document.getElementById('modal-emoji').textContent = s.emoji;
      document.getElementById('modal-title').textContent = s.name;
      document.getElementById('modal-description').textContent = s.description || 'No description';
      document.getElementById('modal-content').textContent = s.fullContent || 'No additional content';
      document.getElementById('modal-tags').innerHTML = '<span class="tag source">' + s.source + '</span>';
      modal.classList.add('active');
      document.body.style.overflow = 'hidden';
    };
    
    window.closeModal = function() {
      modal.classList.remove('active');
      document.body.style.overflow = '';
    };
    
    modal.addEventListener('click', function(e) {
      if (e.target === modal) closeModal();
    });
    
    document.addEventListener('keydown', function(e) {
      if (e.key === 'Escape') closeModal();
    });
    
    function filter() {
      let list = skills;
      
      if (activeFilter !== 'all') {
        list = list.filter(s => s.source === activeFilter);
      }
      
      if (searchQuery) {
        list = list.filter(s => 
          s.name.toLowerCase().includes(searchQuery) || 
          (s.description || '').toLowerCase().includes(searchQuery)
        );
      }
      
      render(list);
    }
    
    filters.addEventListener('click', e => {
      if (e.target.classList.contains('filter-btn')) {
        document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
        e.target.classList.add('active');
        activeFilter = e.target.dataset.filter;
        filter();
      }
    });
    
    search.addEventListener('input', e => {
      searchQuery = e.target.value.toLowerCase();
      filter();
    });
    
    render(skills);
  </script>
</body>
</html>`;

fs.writeFileSync(path.join(process.env.HOME, '.openclaw/workspace/skills-viewer.html'), html);
console.log('Created skills-viewer.html');