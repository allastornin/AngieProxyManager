# Test Suite

API tests are written with Cypress and run against a full stack: APM, a test
website on Angie, step-ca as the ACME server and CoreDNS, which sends
`_acme-challenge` lookups for the test domains to Angie's built-in DNS server. So
Let's Encrypt issuance (HTTP-01, DNS-01 and wildcards) is tested offline.

## Running the full stack

Build the image first (`./scripts/ci/frontend-build`, then
`docker build -f docker/Dockerfile -t angie-proxy-manager:unknown-ci-0000 .`) and run
one of the database stacks from the repository root:

```
./scripts/ci/fulltest-cypress sqlite cleanup
./scripts/ci/fulltest-cypress mysql cleanup
./scripts/ci/fulltest-cypress postgres cleanup
```

Results are written to `test/results`.

## Running against the dev stack

```
./scripts/start-dev
./scripts/cypress-dev
```

## Host Header Regression Test

Run `python3 test/host-header-smoke.py <built-image>` from the repository root.
The CI image build (`scripts/ci/test-and-build`) runs this check against the image
it builds. It creates a disposable APM container and renders a proxy host through
the backend's normal configuration generator, including a custom location. A
synthetic HTTPS upstream checks that the forwarded Host matches Origin and Referer,
and echoes the request method, path and body. Coverage includes HTTP and HTTPS,
explicit default and nonstandard ports, mixed-case names, IPv6 authorities, and
HTTP/1.0 without Host. It also uses a dynamic upstream counter to prove cache hits
and isolation between client authorities on ports 232 and 233. Requests and the
upstream run in a `python:3.12-slim` helper container that shares the tested
container's network namespace, so a remote Docker daemon needs no shared loopback
interface or published ports; all containers and their anonymous volumes are
removed on completion.

## VS Code

Editor settings are not committed to the repository, typically because each developer has their own settings. Below is a list of common setting that may help,
so feel free to try them or ignore them, you are a strong independent developer. You can add settings to either "user" or "workspace" but we recommend using
"workspace" as each project is different.

### ESLint

The ESLint extension only works on JavaScript files by default, so add the following to your workspace settings and reload VSCode.

```
"eslint.autoFixOnSave": true,
"eslint.validate": [
	{ "language": "javascript", "autoFix": true },
	"html"
]
```

> NOTE: If you've also set the editor.formatOnSave option to true in your settings.json, you'll need to add the following config to prevent running 2 formatting
> commands on save for JavaScript and TypeScript files:

```
"editor.formatOnSave": true,
"[javascript]": {
	"editor.formatOnSave": false,
},
"[javascriptreact]": {
	"editor.formatOnSave": false,
},
"[typescript]": {
	"editor.formatOnSave": false,
},
"[typescriptreact]": {
	"editor.formatOnSave": false,
},
```
