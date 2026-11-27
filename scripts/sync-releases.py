#!/usr/bin/env python3
"""Synchronize OpenCrawling GA and latest Nightly RC metadata from GitLab Releases into data/releases.json."""

from __future__ import annotations

import datetime as dt
import json
import os
import pathlib
import re
import sys
import urllib.error
import urllib.parse
import urllib.request
from typing import Any

GITLAB_HOST = os.environ.get("GITLAB_HOST", "https://gitlab.com").rstrip("/")
REPO = os.environ.get("OPENCRAWLING_REPO", "opencrawling-group/opencrawling")
ENCODED_REPO = urllib.parse.quote(REPO, safe="")
API_BASE = f"{GITLAB_HOST}/api/v4/projects/{ENCODED_REPO}"
ROOT_DIR = pathlib.Path(__file__).resolve().parent.parent
OUT_FILE = ROOT_DIR / "data" / "releases.json"

RC_TAG_RE = re.compile(r"^v\d+\.\d+\.\d+-rc(\.[0-9A-Za-z_-]+)?$", re.IGNORECASE)
SEMVER_RE = re.compile(r"^v?(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?$")


def http_get(url: str, accept: str = "application/json") -> bytes:
    headers = {
        "Accept": accept,
        "User-Agent": "opencrawling-website-release-sync",
    }
    token = os.environ.get("GITLAB_TOKEN")
    if token and url.startswith(GITLAB_HOST):
        headers["PRIVATE-TOKEN"] = token
    req = urllib.request.Request(url, headers=headers)
    with urllib.request.urlopen(req, timeout=30) as resp:
        return resp.read()


def http_head_size(url: str) -> int:
    headers = {"User-Agent": "opencrawling-website-release-sync"}
    token = os.environ.get("GITLAB_TOKEN")
    if token and url.startswith(GITLAB_HOST):
        headers["PRIVATE-TOKEN"] = token
    req = urllib.request.Request(url, headers=headers, method="HEAD")
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            val = resp.headers.get("Content-Length")
            return int(val) if val and val.isdigit() else 0
    except Exception:
        return 0


def gitlab_json(url: str) -> Any:
    return json.loads(http_get(url).decode("utf-8"))


def fetch_generic_package_metadata(version: str) -> dict[str, dict[str, Any]]:
    """Fetch file size and SHA-256 directly from GitLab Generic Package Registry for a version."""
    meta: dict[str, dict[str, Any]] = {}
    try:
        packages = gitlab_json(
            f"{API_BASE}/packages?package_type=generic&package_name=opencrawling&package_version={urllib.parse.quote(version, safe='')}&per_page=10"
        )
        for pkg in packages:
            if pkg.get("version") != version:
                continue
            pkg_id = pkg.get("id")
            if not pkg_id:
                continue
            files = gitlab_json(f"{API_BASE}/packages/{pkg_id}/package_files?per_page=100")
            for f in files:
                fname = f.get("file_name")
                if not fname:
                    continue
                meta[fname] = {
                    "size": int(f.get("size") or 0),
                    "sha256": (f.get("file_sha256") or "").lower() or None,
                }
    except Exception:
        pass
    return meta


def parse_semver(version: str) -> tuple[int, int, int, int, str]:
    match = SEMVER_RE.match(version or "")
    if not match:
        return (0, 0, 0, 0, "")
    major, minor, patch = int(match.group(1)), int(match.group(2)), int(match.group(3))
    pre = match.group(4) or ""
    is_ga = 1 if not pre else 0
    return (major, minor, patch, is_ga, pre)


def parse_sha256sums(links: list[dict[str, Any]]) -> dict[str, str]:
    sums: dict[str, str] = {}
    sums_asset = next((a for a in links if a.get("name") == "SHA256SUMS.txt"), None)
    if not sums_asset:
        return sums
    url = sums_asset.get("direct_asset_url") or sums_asset.get("url")
    if not url:
        return sums
    try:
        raw = http_get(url, accept="application/octet-stream").decode("utf-8", errors="replace")
        for line in raw.splitlines():
            parts = line.strip().split()
            if len(parts) >= 2 and re.fullmatch(r"[0-9a-fA-F]{64}", parts[0]):
                filename = parts[-1].lstrip("*")
                sums[pathlib.Path(filename).name] = parts[0].lower()
    except Exception:
        pass
    return sums


def classify_asset(name: str) -> tuple[str, str, int]:
    if name.startswith("opencrawling-platform-dist-") and name.endswith(".zip"):
        return ("distribution", "Full Platform Distribution (Runtime, Embedding, Admin UI, CLI)", 10)
    if name.startswith("opencrawling-runtime-dist-") and name.endswith(".zip"):
        return ("distribution", "Standalone Runtime & MCP Server Distribution", 11)
    if name.startswith("opencrawling-embedding-service-dist-") and name.endswith(".zip"):
        return ("distribution", "Stateless Embedding Service Distribution", 12)
    if name.startswith("opencrawling-admin-ui-dist-") and name.endswith(".zip"):
        return ("distribution", "Standalone Admin UI Static Bundle", 13)
    if name.startswith("opencrawling-cli-dist-") and name.endswith(".zip"):
        return ("distribution", "Standalone CLI Distribution (with launchers)", 14)
    if name.startswith("oc-cli-") and name.endswith(".jar"):
        return ("cli", "Standalone Executable CLI JAR (Java 25)", 20)
    if name.startswith("oc-java-client-sdk-") and name.endswith(".jar"):
        return ("sdk", "Java Client SDK JAR", 21)
    if name.startswith("opencrawling_sdk-") and name.endswith(".whl"):
        return ("python-sdk", "Python Client SDK Wheel (PyPI / PEP 561)", 22)
    if name.startswith("opencrawling_sdk-") and name.endswith(".tar.gz"):
        return ("python-sdk", "Python Client SDK Source Distribution (sdist)", 23)
    if name.startswith("OpenCrawling-User-and-Installation-Guide") and name.endswith(".pdf"):
        return ("docs", "User & Installation Guide (PDF)", 30)
    if name.startswith("OpenCrawling-Reference-Documentation-") and name.endswith(".pdf"):
        return ("docs", "Complete Reference Documentation (PDF)", 31)
    if name.startswith("docker-compose-") and name.endswith(".yml"):
        return ("compose", f"Docker Compose Stack ({name})", 40)
    return ("other", name, 99)


def asset_download_url(link: dict[str, Any]) -> str:
    return link.get("direct_asset_url") or link.get("url") or ""


def is_prerelease_tag(tag_name: str) -> bool:
    version = tag_name[1:] if tag_name.startswith("v") else tag_name
    return bool(RC_TAG_RE.match(tag_name or "")) or "-" in version


def build_release_entry(release: dict[str, Any], compare_base: str | None = None) -> dict[str, Any]:
    tag = release["tag_name"]
    version = tag[1:] if tag.startswith("v") else tag
    links_raw = (release.get("assets") or {}).get("links") or []
    link_by_name = {a["name"]: a for a in links_raw if a.get("name")}
    pkg_meta = fetch_generic_package_metadata(version)
    sha256_map = parse_sha256sums(links_raw)

    items: list[dict[str, Any]] = []
    for link in links_raw:
        name = link.get("name", "")
        if (
            not name
            or name.endswith(".sha256")
            or name.endswith(".sigstore.json")
            or name.endswith(".intoto.jsonl")
            or name.endswith(".asc")
            or name in {"SHA256SUMS.txt", "cosign.pub"}
        ):
            continue

        category, label, order = classify_asset(name)
        dl_url = asset_download_url(link)
        sha_asset = link_by_name.get(f"{name}.sha256")
        meta = pkg_meta.get(name, {})

        sha256 = sha256_map.get(name) or meta.get("sha256")
        if not sha256 and sha_asset:
            try:
                raw_sha = http_get(asset_download_url(sha_asset), accept="application/octet-stream").decode("utf-8", errors="replace").strip().split()
                if raw_sha and re.fullmatch(r"[0-9a-fA-F]{64}", raw_sha[0]):
                    sha256 = raw_sha[0].lower()
            except Exception:
                pass

        size_bytes = meta.get("size") or (http_head_size(dl_url) if dl_url else 0)
        sig_asset = link_by_name.get(f"{name}.sigstore.json")
        asc_asset = link_by_name.get(f"{name}.asc")

        items.append(
            {
                "name": name,
                "category": category,
                "label": label,
                "order": order,
                "sizeBytes": size_bytes,
                "downloadUrl": dl_url,
                "sha256": sha256,
                "sha256Url": asset_download_url(sha_asset) if sha_asset else None,
                "sigstoreUrl": asset_download_url(sig_asset) if sig_asset else None,
                "ascUrl": asset_download_url(asc_asset) if asc_asset else None,
            }
        )

    items.sort(key=lambda x: (x["order"], x["name"]))
    for item in items:
        item.pop("order", None)

    commit_sha = (release.get("commit") or {}).get("id", "")
    is_rc = is_prerelease_tag(tag)
    base_ver = version.split("-")[0]

    slsa_asset = next(
        (
            a
            for a in links_raw
            if a.get("name") == "multiple.intoto.jsonl" or a.get("name", "").endswith(".intoto.jsonl")
        ),
        None,
    )
    sums_asset = link_by_name.get("SHA256SUMS.txt")
    sums_sig = link_by_name.get("SHA256SUMS.txt.sigstore.json")
    cosign_pub = link_by_name.get("cosign.pub")

    release_url = (release.get("_links") or {}).get("self") or f"{GITLAB_HOST}/{REPO}/-/releases/{urllib.parse.quote(tag, safe='')}"
    compare_url = None
    if compare_base and commit_sha:
        compare_url = f"{GITLAB_HOST}/{REPO}/-/compare/{compare_base}...{commit_sha}"

    return {
        "version": version,
        "baseVersion": base_ver,
        "tag": tag,
        "name": release.get("name") or f"OpenCrawling {tag}",
        "prerelease": is_rc,
        "publishedAt": release.get("released_at") or release.get("created_at"),
        "commitSha": commit_sha,
        "shortSha": commit_sha[:8] if commit_sha else None,
        "releaseUrl": release_url,
        "compareUrl": compare_url,
        "dockerTag": version,
        "dockerRollingTag": "rc" if is_rc else "latest",
        "dockerSeriesTag": f"{base_ver}-rc" if is_rc else ".".join(base_ver.split(".")[:2]),
        "assets": items,
        "verification": {
            "sha256SumsUrl": asset_download_url(sums_asset) if sums_asset else None,
            "cosignBundleUrl": asset_download_url(sums_sig) if sums_sig else None,
            "cosignPubUrl": asset_download_url(cosign_pub) if cosign_pub else None,
            "slsaProvenanceUrl": asset_download_url(slsa_asset) if slsa_asset else None,
        },
    }


def main() -> int:
    releases = gitlab_json(f"{API_BASE}/releases?per_page=30")
    published = [r for r in releases if not r.get("upcoming_release")]

    ga_candidates = [r for r in published if not is_prerelease_tag(r.get("tag_name") or "")]
    ga_candidates.sort(key=lambda r: (parse_semver(r.get("tag_name", "")), r.get("released_at") or r.get("created_at") or ""), reverse=True)
    latest_ga = ga_candidates[0] if ga_candidates else None

    rc_candidates = [r for r in published if is_prerelease_tag(r.get("tag_name") or "")]
    rc_candidates.sort(key=lambda r: (r.get("released_at") or r.get("created_at") or "", parse_semver(r.get("tag_name", ""))), reverse=True)
    latest_rc = rc_candidates[0] if rc_candidates else None

    # Hide an older RC if a newer GA release already superseded its base version
    if latest_ga and latest_rc:
        ga_ver = parse_semver(latest_ga.get("tag_name", ""))
        rc_ver = parse_semver(latest_rc.get("tag_name", ""))
        if rc_ver[:3] <= ga_ver[:3]:
            latest_rc = None

    stable_entry = build_release_entry(latest_ga) if latest_ga else None
    rc_entry = (
        build_release_entry(latest_rc, compare_base=stable_entry["tag"] if stable_entry else "v1.0.4")
        if latest_rc
        else None
    )

    payload = {
        "repository": REPO,
        "host": GITLAB_HOST,
        "generatedAt": dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "stable": stable_entry,
        "rc": rc_entry,
    }

    OUT_FILE.parent.mkdir(parents=True, exist_ok=True)
    OUT_FILE.write_text(json.dumps(payload, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {OUT_FILE} (stable={stable_entry['tag'] if stable_entry else 'none'}, rc={rc_entry['tag'] if rc_entry else 'none'})")
    return 0


if __name__ == "__main__":
    sys.exit(main())
