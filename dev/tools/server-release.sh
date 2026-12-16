#!/usr/bin/env bash
# Protocol output is intentionally stable for the local deployment driver.
set -euo pipefail
root=$1
action=$2
id=$3
digest=${4:-none}
[[ "$root" =~ ^/([A-Za-z0-9_-]+/)+[A-Za-z0-9_-]+$ ]]
[[ "$id" == none || "$id" =~ ^v[0-9]+\.[0-9]+\.[0-9]+-[a-f0-9]{16}$ ]]
if [[ "$action" == status ]]; then
    if [[ ! -d "$root" ]]; then echo uninitialized; exit 0; fi
    cd "$root"
    printf 'current=%s\nprevious=%s\npending=%s\n' "$(readlink current || true)" "$(readlink previous || true)" "$(cat pending 2>/dev/null || true)"
    exit 0
fi
mkdir -p "$root/releases"
cd "$root"
exec 9>.release.lock
flock -n 9
function valid_link() {
    [[ "$1" =~ ^releases/v[0-9]+\.[0-9]+\.[0-9]+-[a-f0-9]{16}$ && -f "$1/manifest.json" ]]
}
function switch_link() {
    valid_link "$1"
    ln -s "$1" ".current-$$"
    mv -Tf ".current-$$" current
}
case "$action" in
    reserve)
        [[ ! -e pending && ! -e "releases/$id" ]]
        if [[ -e current || -L current ]]; then valid_link "$(readlink current)"; fi
        printf '%s' "$id" > pending
        readlink current > before || : > before
        ;;
    activate)
        [[ "$(cat pending)" == "$id" && ! -e "releases/$id" ]]
        [[ "$digest" =~ ^[a-f0-9]{64}$ ]]
        [[ "$(sha256sum "incoming-$id.tgz" | cut -d ' ' -f 1)" == "$digest" ]]
        mkdir "releases/$id"
        tar -xzf "incoming-$id.tgz" -C "releases/$id" --no-same-owner
        [[ -f "releases/$id/manifest.json" ]]
        switch_link "releases/$id"
        ;;
    confirm)
        [[ "$(cat pending)" == "$id" && "$(readlink current)" == "releases/$id" ]]
        old=$(cat before)
        if [[ -n "$old" ]]; then
            valid_link "$old"
            ln -s "$old" ".previous-$$"
            mv -Tf ".previous-$$" previous
        fi
        rm -- pending before "incoming-$id.tgz"
        ;;
    cancel|revert)
        [[ "$(cat pending)" == "$id" ]]
        if [[ "$(readlink current || true)" == "releases/$id" ]]; then
            old=$(cat before)
            if [[ -n "$old" ]]; then switch_link "$old"; else rm -- current; fi
        fi
        rm -f -- pending before "incoming-$id.tgz"
        # Retain failed release directories for diagnosis; never delete other releases.
        ;;
    rollback)
        [[ ! -e pending ]]
        old=$(readlink previous)
        now=$(readlink current)
        valid_link "$old"
        valid_link "$now"
        switch_link "$old"
        ln -s "$now" ".previous-$$"
        mv -Tf ".previous-$$" previous
        sha256sum current/manifest.json | cut -d ' ' -f 1
        ;;
    *) exit 2 ;;
esac
