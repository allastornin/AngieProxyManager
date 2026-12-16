# This is a Dockerfile intended to be built using `docker buildx`
# for multi-arch support. Building with `docker build` may have unexpected results.

# This file assumes that the frontend has been built using ./scripts/ci/frontend-build

# Angie with the built-in ACME module (http_acme / stream_acme)
ARG ANGIE_IMAGE=docker.angie.software/angie:1.12.6

# ------------------------------------------------------------
# Backend dependencies, including the native modules
# (bcrypt, better-sqlite3, sqlite3) built against musl
# ------------------------------------------------------------
FROM ${ANGIE_IMAGE} AS backend-deps
RUN apk add --no-cache nodejs yarn python3 make g++
WORKDIR /app
COPY backend/package.json backend/yarn.lock ./
RUN yarn install --frozen-lockfile --production --network-timeout 600000 \
	&& yarn cache clean

# ------------------------------------------------------------
# Angie Proxy Manager
# ------------------------------------------------------------
FROM ${ANGIE_IMAGE}

ARG TARGETPLATFORM
ARG BUILD_VERSION
ARG BUILD_COMMIT
ARG BUILD_DATE

# See: https://github.com/just-containers/s6-overlay/blob/master/README.md
ENV SUPPRESS_NO_CONFIG_WARNING=1 \
	S6_BEHAVIOUR_IF_STAGE2_FAILS=1 \
	S6_CMD_WAIT_FOR_SERVICES_MAXTIME=0 \
	S6_FIX_ATTRS_HIDDEN=1 \
	S6_KILL_FINISH_MAXTIME=10000 \
	S6_VERBOSITY=1 \
	NODE_ENV=production \
	APM_BUILD_VERSION="${BUILD_VERSION}" \
	APM_BUILD_COMMIT="${BUILD_COMMIT}" \
	APM_BUILD_DATE="${BUILD_DATE}" \
	NODE_OPTIONS="--openssl-legacy-provider"

RUN apk add --no-cache \
		bash \
		ca-certificates \
		curl \
		jq \
		libcap \
		logrotate \
		nodejs \
		openssl \
		shadow \
		tar \
		tzdata \
		xz \
		yarn \
	&& echo "fs.file-max = 65535" > /etc/sysctl.conf

# s6 overlay
COPY docker/scripts/install-s6 /tmp/install-s6
RUN /tmp/install-s6 "${TARGETPLATFORM}" && rm -f /tmp/install-s6

# Replace the stock Angie configuration with ours
RUN rm -rf /etc/angie/http.d /etc/angie/stream.d /etc/angie/angie.conf

EXPOSE 80 81 443 53/udp

COPY backend       /app
COPY --from=backend-deps /app/node_modules /app/node_modules
COPY frontend/dist /app/frontend
COPY docker/rootfs /

WORKDIR /app

# Remove frontend service not required for prod, dev angie config as well.
# Angie may run as a non-root PUID: allow it to bind 80/443 and 53 (ACME DNS-01).
RUN rm -rf /etc/s6-overlay/s6-rc.d/user/contents.d/frontend /etc/angie/conf.d/dev.conf \
	&& chmod 644 /etc/logrotate.d/angie-proxy-manager \
	&& setcap 'cap_net_bind_service=+ep' "$(readlink -f /usr/sbin/angie)" \
	&& if echo "${BUILD_VERSION}" | grep -Eq '^[0-9]+\.[0-9]+\.[0-9]+'; then \
		sed -i -E "s/(\"version\": \")[^\"]*/\1${BUILD_VERSION}/" /app/package.json; \
	fi

VOLUME [ "/data" ]
ENTRYPOINT [ "/init" ]
CMD []

LABEL org.label-schema.schema-version="1.0" \
	org.label-schema.license="MIT" \
	org.label-schema.name="angie-proxy-manager" \
	org.label-schema.description="Docker container for managing Angie proxy hosts with a simple, powerful interface, with Let's Encrypt via Angie's built-in ACME module" \
	org.opencontainers.image.title="Angie Proxy Manager" \
	org.opencontainers.image.description="Angie reverse proxy with a web interface and Let's Encrypt certificates via Angie's ACME module" \
	org.opencontainers.image.source="https://github.com/allastornin/AngieProxyManager" \
	org.opencontainers.image.licenses="MIT"
