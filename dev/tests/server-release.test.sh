#!/usr/bin/env bash
set -euo pipefail
script=$(cd "$(dirname "$0")/../tools" && pwd)/server-release.sh
fixture=$(mktemp -d /tmp/aigcf-release-XXXXXXXX)
trap '[[ "$fixture" == /tmp/aigcf-release-* ]] && rm -rf -- "$fixture"' EXIT
mkdir "$fixture/package"
root="$fixture/server"
function remote() {
    bash "$script" "$root" "$@"
}
function package_release() {
    printf '{"version":"%s"}\n' "$1" > "$fixture/package/manifest.json"
    tar -czf "$fixture/archive.tgz" -C "$fixture/package" .
}
function upload() {
    cp "$fixture/archive.tgz" "$root/incoming-$1.tgz"
}
first=v0.1.0-1111111111111111
second=v0.1.0-2222222222222222
third=v0.1.0-3333333333333333
[[ "$(remote status none)" == uninitialized ]]
package_release first
remote reserve "$first"
upload "$first"
remote activate "$first" "$(sha256sum "$fixture/archive.tgz" | cut -d ' ' -f 1)"
remote confirm "$first"
[[ "$(readlink "$root/current")" == "releases/$first" ]]
package_release second
remote reserve "$second"
if remote reserve "$third"; then exit 1; fi
upload "$second"
remote activate "$second" "$(sha256sum "$fixture/archive.tgz" | cut -d ' ' -f 1)"
remote confirm "$second"
[[ "$(readlink "$root/previous")" == "releases/$first" ]]
hash=$(remote rollback none)
[[ "$hash" == "$(sha256sum "$root/current/manifest.json" | cut -d ' ' -f 1)" ]]
[[ "$(readlink "$root/current")" == "releases/$first" ]]
package_release third
remote reserve "$third"
upload "$third"
if remote activate "$third" aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa; then exit 1; fi
[[ "$(readlink "$root/current")" == "releases/$first" ]]
remote cancel "$third"
remote reserve "$third"
upload "$third"
remote activate "$third" "$(sha256sum "$fixture/archive.tgz" | cut -d ' ' -f 1)"
remote revert "$third"
[[ "$(readlink "$root/current")" == "releases/$first" ]]
[[ ! -e "$root/pending" && -e "$root/releases/$third/manifest.json" ]]
remote status none
printf 'Local release lifecycle checks passed.\n'
