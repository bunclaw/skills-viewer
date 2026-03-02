#!/bin/bash
cd ~/.openclaw/workspace

# Get local IP
IP=$(/sbin/ifconfig en0 | grep inet | grep -v inet6 | awk '{print $2}')

# Generate HTML
node skills-viewer.js

# Start server in background
pkill -f "python3 -m http.server 8080" 2>/dev/null
python3 -m http.server 8080 &

sleep 1

echo "🎉 Skills Viewer running at: http://$IP:8080/skills-viewer.html"
