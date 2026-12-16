#!/bin/bash

if [ -t 1 ]; then
	export PS1="\e[1;34m[\e[1;33m\u@\e[1;32mdocker-\h\e[1;37m:\w\[\e[1;34m]\e[1;36m\\$ \e[0m"
fi

# Aliases
alias l='ls -lAsh --color'
alias ls='ls -C1 --color'
alias cp='cp -ip'
alias rm='rm -i'
alias mv='mv -i'
alias h='cd ~;clear;'

. /etc/os-release

echo -e -n '\E[1;34m'
figlet -w 120 "AngieProxyManager" 2>/dev/null || echo "AngieProxyManager"
echo -e "\E[1;36mVersion \E[1;32m${APM_BUILD_VERSION:-2.0.0-dev} (${APM_BUILD_COMMIT:-dev}) ${APM_BUILD_DATE:-0000-00-00}\E[1;36m, \E[1;32m$(angie -v 2>&1 | head -1)\E[1;36m, ${ID:-alpine} \E[1;32m${VERSION_ID:-unknown}\E[0m"
echo -e -n '\E[1;34m'
cat /built-for-arch 2>/dev/null || true
echo -e '\E[0m'
