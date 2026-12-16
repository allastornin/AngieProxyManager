#!/command/with-contenv bash
# shellcheck shell=bash

set -e
set +x

echo "
-------------------------------------
    _    ____  __  __
   / \  |  _ \|  \/  |
  / _ \ | |_) | |\/| |
 / ___ \|  __/| |  | |
/_/   \_\_|   |_|  |_|
 Angie Proxy Manager
-------------------------------------
User:  $APMUSER PUID:$PUID ID:$(id -u "$APMUSER") GROUP:$(id -g "$APMUSER")
Group: $APMGROUP PGID:$PGID ID:$(get_group_id "$APMGROUP")
-------------------------------------
"
