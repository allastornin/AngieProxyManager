#!/command/with-contenv bash
# shellcheck shell=bash

set -e

log_info "Configuring $APMUSER user ..."

if id -u "$APMUSER" 2>/dev/null; then
	# user already exists
	usermod -u "$PUID" "$APMUSER"
else
	# Add user
	useradd -o -u "$PUID" -U -d "$APMHOME" -s /bin/false "$APMUSER"
fi

log_info "Configuring $APMGROUP group ..."
if [ "$(get_group_id "$APMGROUP")" = '' ]; then
	# Add group. This will not set the id properly if it's already taken
	groupadd -f -g "$PGID" "$APMGROUP"
else
	groupmod -o -g "$PGID" "$APMGROUP"
fi

# Set the group ID and check it
groupmod -o -g "$PGID" "$APMGROUP"
if [ "$(get_group_id "$APMGROUP")" != "$PGID" ]; then
	echo "ERROR: Unable to set group id properly"
	exit 1
fi

# Set the group against the user and check it
usermod -G "$PGID" "$APMGROUP"
if [ "$(id -g "$APMUSER")" != "$PGID" ] ; then
	echo "ERROR: Unable to set group against the user properly"
	exit 1
fi

# Home for user
mkdir -p "$APMHOME"
chown -R "$PUID:$PGID" "$APMHOME"
