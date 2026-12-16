#!/command/with-contenv bash
# shellcheck shell=bash

set -e

log_info 'Checking paths ...'

# Ensure /data is mounted
if [ ! -d '/data' ]; then
	log_fatal '/data is not mounted! Check your docker configuration.'
fi

# Create required folders
mkdir -p \
	/data/angie \
	/data/custom_ssl \
	/data/logs \
	/data/access \
	/data/angie/default_host \
	/data/angie/default_www \
	/data/angie/proxy_host \
	/data/angie/redirection_host \
	/data/angie/stream \
	/data/angie/dead_host \
	/data/angie/acme \
	/data/acme \
	/data/letsencrypt-acme-challenge \
	/run/angie \
	/tmp/angie/body \
	/var/log/angie \
	/var/lib/angie/cache/public \
	/var/lib/angie/cache/private \
	/var/cache/angie/proxy_temp \
	/var/lib/logrotate

touch /var/log/angie/error.log || true
chmod 777 /var/log/angie/error.log || true
chmod -R 777 /var/cache/angie || true
chmod 644 /etc/logrotate.d/angie-proxy-manager

# angie has not been started yet, so any pid file here is stale. Remove it,
# otherwise a pid file owned by another user stops angie starting as PUID:PGID
rm -f /run/angie/angie.pid /run/angie/*.sock
