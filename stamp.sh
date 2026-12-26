#!/bin/sh
# Run before committing: marks the page's files with a version made from their contents.
cd "$(dirname "$0")" || exit 1
V=$(cat style.css card.js engine.js faces.js app.js | shasum | cut -c1-8)
sed -i '' -E "s/(style\.css|card\.js|engine\.js|faces\.js|app\.js)(\?v=[0-9a-f]+)?\"/\1?v=$V\"/" index.html
sed -i '' -E "s/^const VERSION = .*/const VERSION = '$V';/" sw.js
echo "$V"
