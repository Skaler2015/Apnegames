#!/bin/sh
# Builds the upload file: tools/make_zip.sh  ->  apnegames.zip (open it inside public_html)
cd "$(dirname "$0")/../site" && rm -f ../apnegames.zip && mkdir -p storage/sessions storage/tmp
find . -type f ! -path './app/config.php' ! -path './storage/sessions/*' ! -path './storage/tmp/*' ! -name '*.log' | sort | zip -q -X -9 ../apnegames.zip -@ && ls -la ../apnegames.zip
