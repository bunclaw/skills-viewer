const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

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
      
      skills.push({
        type: source.toLowerCase().replace(' ', '-'),
        source,
        name: data.name || item,
        description: data.description || '',
        emoji: emoji,
        os: [],
        bins: []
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
    .filters { display: flex; gap: 10px; margin-bottom: 20px; flex-wrap: wrap; }
    .filter-btn { padding: 10px 20px; background: #1a1a1a; border: 1px solid #333; border-radius: 8px; color: #888; cursor: pointer; transition: all 0.2s; font-size: 0.95rem; }
    .filter-btn:hover { border-color: #555; color: #fff; }
    .filter-btn.active { background: #2a2a2a; border-color: #5a5a5a; color: #fff; }
    .search-box { width: 100%; padding: 15px 20px; font-size: 1.1rem; background: #1a1a1a; border: 1px solid #333; border-radius: 10px; color: #fff; margin-bottom: 30px; }
    .search-box:focus { outline: none; border-color: #5a5a5a; }
    .stats { display: flex; gap: 20px; margin-bottom: 30px; flex-wrap: wrap; }
    .stat { background: #1a1a1a; padding: 15px 25px; border-radius: 8px; }
    .stat-value { font-size: 1.5rem; font-weight: bold; }
    .stat-label { color: #888; font-size: 0.9rem; }
    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(350px, 1fr)); gap: 20px; }
    .card { background: #1a1a1a; border: 1px solid #2a2a2a; border-radius: 12px; padding: 20px; transition: transform 0.2s, border-color 0.2s; }
    .card:hover { transform: translateY(-2px); border-color: #444; }
    .card-header { display: flex; align-items: center; gap: 12px; margin-bottom: 12px; }
    .emoji { font-size: 1.8rem; }
    .name { font-size: 1.2rem; font-weight: 600; }
    .description { color: #aaa; line-height: 1.5; margin-bottom: 15px; }
    .tags { display: flex; flex-wrap: wrap; gap: 8px; }
    .tag { background: #252525; padding: 4px 10px; border-radius: 4px; font-size: 0.8rem; color: #888; }
    .tag.source { color: #ff7b72; }
    .no-results { text-align: center; padding: 60px; color: #666; grid-column: 1 / -1; }
  </style>
</head>
<body>
  <div class="container">
    <h1>🍜 Agent Skills</h1>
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
  
  <script>
    const skills = ${JSON.stringify(skills)};
    const grid = document.getElementById('grid');
    const search = document.getElementById('search');
    const filters = document.getElementById('filters');
    let activeFilter = 'all';
    let searchQuery = '';
    
    function render(list) {
      if (list.length === 0) {
        grid.innerHTML = '<div class="no-results">No skills found</div>';
        return;
      }
      grid.innerHTML = list.map(s => \`
        <div class="card" data-name="\${s.name.toLowerCase()}" data-desc="\${(s.description || '').toLowerCase()}" data-source="\${s.source}">
          <div class="card-header">
            <span class="emoji">\${s.emoji}</span>
            <span class="name">\${s.name}</span>
          </div>
          <p class="description">\${s.description || ''}</p>
          <div class="tags">
            <span class="tag source">\${s.source}</span>
          </div>
        </div>
      \`).join('');
    }
    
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
console.log('Created skills-viewer.html with', skills.length, 'skills');
console.log('Sources:', sources);