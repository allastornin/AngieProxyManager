# Development image: Angie (with the ACME module) + Node.js, the backend and
# frontend are mounted from the host and run with nodemon / vite.
ARG ANGIE_IMAGE=docker.angie.software/angie:1.12.6
FROM ${ANGIE_IMAGE}
LABEL maintainer="Angie Proxy Manager"

SHELL ["/bin/bash", "-o", "pipefail", "-c"]

ENV SUPPRESS_NO_CONFIG_WARNING=1 \
	S6_BEHAVIOUR_IF_STAGE2_FAILS=1 \
	S6_CMD_WAIT_FOR_SERVICES_MAXTIME=0 \
	S6_FIX_ATTRS_HIDDEN=1 \
	S6_KILL_FINISH_MAXTIME=10000 \
	S6_VERBOSITY=2 \
	NODE_OPTIONS="--openssl-legacy-provider"

RUN apk add --no-cache \
		bash ca-certificates curl g++ jq libcap logrotate make moreutils \
		nodejs openssl python3 shadow tar tzdata xz yarn \
	&& echo "fs.file-max = 65535" > /etc/sysctl.conf \
	&& rm -rf /etc/angie/http.d /etc/angie/stream.d /etc/angie/angie.conf

COPY rootfs /

COPY scripts/install-s6 /tmp/install-s6
RUN rm -f /etc/angie/conf.d/production.conf.template \
	&& chmod 644 /etc/logrotate.d/angie-proxy-manager \
	&& /tmp/install-s6 "${TARGETPLATFORM}" \
	&& rm -f /tmp/install-s6 \
	&& setcap 'cap_net_bind_service=+ep' "$(readlink -f /usr/sbin/angie)"

WORKDIR /root

EXPOSE 80 81 443 53/udp
ENTRYPOINT [ "/init" ]
CMD []
