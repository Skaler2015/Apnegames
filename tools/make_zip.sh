#!/bin/sh
# Builds the manual upload file tools/apnegames.zip (open it inside public_html)
cd "$(dirname "$0")/.." && rm -f tools/apnegames.zip && git ls-files .htaccess index.php app assets gamefiles storage | sort | zip -q -X -9 tools/apnegames.zip -@ && ls -la tools/apnegames.zip
