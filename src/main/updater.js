const https = require('node:https');
const fs = require('node:fs');
const path = require('node:path');

const GITHUB_OWNER = 'yogacheung';
const GITHUB_REPO = 'desktop-helper';
const LATEST_RELEASE_API = `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/releases/latest`;
const LATEST_RELEASE_WEB = `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/releases/latest`;
const TAGS_API = `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/tags?per_page=10`;
const RELEASES_PAGE_URL = `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/releases`;

function isTrustedDownloadUrl(rawUrl) {
  try {
    const u = new URL(String(rawUrl || ''));
    if (u.protocol !== 'https:') return false;
    return u.hostname === 'github.com' || u.hostname.endsWith('.githubusercontent.com');
  } catch {
    return false;
  }
}

function isTrustedApiUrl(rawUrl) {
  try {
    const u = new URL(String(rawUrl || ''));
    if (u.protocol !== 'https:') return false;
    return (
      u.hostname === 'api.github.com' ||
      u.hostname === 'github.com' ||
      u.hostname.endsWith('.githubusercontent.com')
    );
  } catch {
    return false;
  }
}

function parseSemver(version) {
  const raw = String(version || '0.0.0').trim().replace(/^v/i, '');
  const [core, prerelease = ''] = raw.split('-');
  const parts = core.split('.').map((n) => parseInt(n, 10) || 0);
  return {
    major: parts[0] || 0,
    minor: parts[1] || 0,
    patch: parts[2] || 0,
    prerelease,
  };
}

function compareSemver(a, b) {
  const pa = parseSemver(a);
  const pb = parseSemver(b);
  for (const k of ['major', 'minor', 'patch']) {
    if (pa[k] > pb[k]) return 1;
    if (pa[k] < pb[k]) return -1;
  }
  // Stable release is newer than prerelease of same version (1.5.0 > 1.5.0-beta.1)
  if (!pa.prerelease && pb.prerelease) return 1;
  if (pa.prerelease && !pb.prerelease) return -1;
  return 0;
}

function matchReleaseAsset(assets, platform = process.platform, arch = process.arch) {
  if (!Array.isArray(assets) || assets.length === 0) return null;

  const downloadable = assets.filter(
    (a) =>
      a &&
      typeof a.name === 'string' &&
      typeof a.browser_download_url === 'string' &&
      !a.name.endsWith('.blockmap') &&
      !/\.yml$|\.yaml$/i.test(a.name)
  );

  if (platform === 'darwin') {
    const dmgs = downloadable.filter((a) => /\.dmg$/i.test(a.name));
    const zips = downloadable.filter((a) => /mac.*\.zip$/i.test(a.name));
    const pickMacArch = (list) => {
      if (arch === 'arm64') {
        return list.find((a) => /arm64|aarch64|apple/i.test(a.name)) || null;
      }
      // On Intel x64, electron-builder often omits 'x64' from the filename (e.g. App-1.4.0.dmg)
      return (
        list.find((a) => /x64|intel|amd64/i.test(a.name)) ||
        list.find((a) => !/arm64|aarch64|apple/i.test(a.name)) ||
        null
      );
    };
    return pickMacArch(dmgs) || dmgs[0] || pickMacArch(zips) || zips[0] || null;
  }

  if (platform === 'win32') {
    return (
      downloadable.find((a) => /\.exe$/i.test(a.name)) ||
      downloadable.find((a) => /\.msi$/i.test(a.name)) ||
      null
    );
  }

  if (platform === 'linux') {
    const appImages = downloadable.filter((a) => /\.AppImage$/i.test(a.name));
    const debs = downloadable.filter((a) => /\.deb$/i.test(a.name));
    const pickLinuxArch = (list) => {
      if (arch === 'arm64') {
        return list.find((a) => /arm64|aarch64/i.test(a.name)) || null;
      }
      return (
        list.find((a) => /x86_64|x64|amd64/i.test(a.name)) ||
        list.find((a) => !/arm64|aarch64/i.test(a.name)) ||
        null
      );
    };
    return pickLinuxArch(appImages) || appImages[0] || pickLinuxArch(debs) || debs[0] || null;
  }

  return downloadable[0] || null;
}

function fetchJson(url, timeoutMs = 8000, maxRedirects = 5) {
  return new Promise((resolve, reject) => {
    if (maxRedirects <= 0) {
      reject(new Error('Too many redirects while checking updates'));
      return;
    }
    if (!isTrustedApiUrl(url)) {
      reject(new Error('Blocked untrusted or non-HTTPS GitHub API URL'));
      return;
    }
    const req = https.get(
      url,
      {
        headers: {
          'User-Agent': 'Orca-Agent-Desktop-Updater',
          Accept: 'application/vnd.github+json',
          'Cache-Control': 'no-cache',
        },
        timeout: timeoutMs,
      },
      (res) => {
        if (res.statusCode && res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          res.resume();
          const nextUrl = new URL(res.headers.location, url).toString();
          fetchJson(nextUrl, timeoutMs, maxRedirects - 1).then(resolve, reject);
          return;
        }
        let body = '';
        res.setEncoding('utf8');
        res.on('data', (chunk) => {
          body += chunk;
          if (body.length > 1024 * 1024) {
            req.destroy(new Error('GitHub API response exceeded size limit'));
          }
        });
        res.on('end', () => {
          if (res.statusCode !== 200) {
            const err = new Error(`GitHub API HTTP ${res.statusCode}`);
            err.statusCode = res.statusCode;
            reject(err);
            return;
          }
          try {
            resolve(JSON.parse(body));
          } catch (err) {
            reject(err);
          }
        });
      }
    );

    req.on('timeout', () => {
      req.destroy(new Error('Update check timed out'));
    });
    req.on('error', reject);
  });
}

/**
 * Rate-limit-free fallback: GitHub's `/releases/latest` web URL returns a 302
 * redirect directly to `/releases/tag/vX.Y.Z` without consuming API quota.
 */
function fetchLatestTagViaWebRedirect(url = LATEST_RELEASE_WEB, timeoutMs = 8000) {
  return new Promise((resolve, reject) => {
    if (!isTrustedApiUrl(url)) {
      reject(new Error('Blocked untrusted release URL'));
      return;
    }
    const req = https.get(
      url,
      {
        headers: {
          'User-Agent': 'Orca-Agent-Desktop-Updater',
          'Cache-Control': 'no-cache',
        },
        timeout: timeoutMs,
      },
      (res) => {
        res.resume();
        if (res.statusCode && res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          const loc = new URL(res.headers.location, url).toString();
          const match = loc.match(/\/releases\/tag\/([^/?#]+)/i);
          if (match && match[1]) {
            resolve({ tag: decodeURIComponent(match[1]), releaseUrl: loc });
            return;
          }
        }
        reject(new Error(`GitHub releases redirect HTTP ${res.statusCode}`));
      }
    );
    req.on('timeout', () => req.destroy(new Error('Release redirect check timed out')));
    req.on('error', reject);
  });
}

async function fetchNewestTag(currentVersion) {
  try {
    const tags = await fetchJson(TAGS_API);
    if (!Array.isArray(tags) || tags.length === 0) return null;
    const sorted = tags
      .map((t) => t && t.name)
      .filter((name) => typeof name === 'string' && /^v?\d+\.\d+\.\d+/.test(name))
      .sort((a, b) => compareSemver(b, a));
    const latestTag = sorted[0] || null;
    if (latestTag && compareSemver(latestTag, currentVersion) > 0) {
      return latestTag;
    }
  } catch {
    // ignore tag lookup failure
  }
  return null;
}

async function checkForGithubUpdate(currentVersion, platform = process.platform, arch = process.arch) {
  try {
    const release = await fetchJson(LATEST_RELEASE_API);
    const latestTag = release.tag_name || release.name || currentVersion;
    const hasUpdate = compareSemver(latestTag, currentVersion) > 0;
    const matchedAsset = matchReleaseAsset(release.assets || [], platform, arch);

    // If the latest published Release matches currentVersion, also check Tags in case a newer
    // version was just tagged and GitHub Actions is still building/uploading installers.
    if (!hasUpdate) {
      const newerTag = await fetchNewestTag(currentVersion);
      if (newerTag) {
        return {
          ok: true,
          currentVersion,
          latestVersion: newerTag.replace(/^v/i, ''),
          latestTag: newerTag,
          hasUpdate: true,
          pendingBuild: true,
          hasDirectAsset: false,
          releaseName: `${newerTag} (Building)`,
          releaseUrl: `${RELEASES_PAGE_URL}/tag/${newerTag}`,
          downloadUrl: `${RELEASES_PAGE_URL}/tag/${newerTag}`,
          assetName: null,
          publishedAt: null,
        };
      }
    }

    return {
      ok: true,
      currentVersion,
      latestVersion: latestTag.replace(/^v/i, ''),
      latestTag,
      hasUpdate,
      pendingBuild: false,
      hasDirectAsset: Boolean(matchedAsset),
      releaseName: release.name || latestTag,
      releaseUrl: release.html_url || RELEASES_PAGE_URL,
      downloadUrl: matchedAsset ? matchedAsset.browser_download_url : release.html_url || RELEASES_PAGE_URL,
      assetName: matchedAsset ? matchedAsset.name : null,
      publishedAt: release.published_at || null,
    };
  } catch (err) {
    // Fallback 1: Rate-limit-free GitHub web redirect (/releases/latest -> /releases/tag/vX.Y.Z)
    try {
      const redirected = await fetchLatestTagViaWebRedirect();
      const latestTag = redirected.tag;
      const hasUpdate = compareSemver(latestTag, currentVersion) > 0;
      return {
        ok: true,
        currentVersion,
        latestVersion: latestTag.replace(/^v/i, ''),
        latestTag,
        hasUpdate,
        pendingBuild: false,
        hasDirectAsset: false,
        releaseName: latestTag,
        releaseUrl: redirected.releaseUrl,
        downloadUrl: redirected.releaseUrl,
        assetName: null,
        publishedAt: null,
      };
    } catch {
      // Fallback 2: GitHub Tags API (handles repos that have tags but no formal Release yet)
      const newerTag = await fetchNewestTag(currentVersion);
      if (newerTag) {
        return {
          ok: true,
          currentVersion,
          latestVersion: newerTag.replace(/^v/i, ''),
          latestTag: newerTag,
          hasUpdate: true,
          pendingBuild: true,
          hasDirectAsset: false,
          releaseName: `${newerTag} (Building)`,
          releaseUrl: `${RELEASES_PAGE_URL}/tag/${newerTag}`,
          downloadUrl: `${RELEASES_PAGE_URL}/tag/${newerTag}`,
          assetName: null,
          publishedAt: null,
        };
      }
    }

    return {
      ok: false,
      currentVersion,
      hasUpdate: false,
      pendingBuild: false,
      hasDirectAsset: false,
      releaseUrl: RELEASES_PAGE_URL,
      error: err.message || 'Unable to reach GitHub Releases',
    };
  }
}

/**
 * Downloads a release installer asset directly to destPath (following GitHub 302 redirects)
 * with complete-transfer verification and automatic `.part` cleanup on failure.
 */
function downloadUpdateFile(url, destPath, onProgress = () => {}, maxRedirects = 6) {
  return new Promise((resolve, reject) => {
    if (maxRedirects <= 0) {
      reject(new Error('Too many redirects while downloading update'));
      return;
    }
    if (!isTrustedDownloadUrl(url)) {
      reject(new Error('Blocked untrusted or non-HTTPS download redirect URL'));
      return;
    }

    let settled = false;
    const fail = (err, partPath = null, stream = null) => {
      if (settled) return;
      settled = true;
      if (stream) {
        try {
          stream.destroy();
        } catch {
          // ignore
        }
      }
      if (partPath) {
        try {
          fs.unlinkSync(partPath);
        } catch {
          // ignore
        }
      }
      reject(err);
    };

    const req = https.get(
      url,
      {
        headers: { 'User-Agent': 'Orca-Agent-Desktop-Updater' },
        timeout: 45000,
      },
      (res) => {
        if (res.statusCode && res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          res.resume();
          const nextUrl = new URL(res.headers.location, url).toString();
          downloadUpdateFile(nextUrl, destPath, onProgress, maxRedirects - 1).then(resolve, reject);
          return;
        }
        if (res.statusCode !== 200) {
          res.resume();
          fail(new Error(`Download failed with HTTP ${res.statusCode}`));
          return;
        }

        const totalBytes = parseInt(res.headers['content-length'] || '0', 10) || 0;
        let downloadedBytes = 0;
        let lastPct = -1;

        fs.mkdirSync(path.dirname(destPath), { recursive: true });
        const partPath = `${destPath}.part`;
        const fileStream = fs.createWriteStream(partPath);

        res.on('data', (chunk) => {
          downloadedBytes += chunk.length;
          if (totalBytes > 0) {
            const pct = Math.min(100, Math.round((downloadedBytes / totalBytes) * 100));
            if (pct !== lastPct) {
              lastPct = pct;
              onProgress({ percent: pct, downloadedBytes, totalBytes });
            }
          }
        });

        res.on('aborted', () => {
          fail(new Error('Download connection aborted before completion'), partPath, fileStream);
        });

        res.on('error', (resErr) => {
          fail(resErr, partPath, fileStream);
        });

        res.pipe(fileStream);

        fileStream.on('finish', () => {
          if (settled) return;
          fileStream.close(() => {
            if (settled) return;
            if (!res.complete || (totalBytes > 0 && downloadedBytes !== totalBytes)) {
              fail(
                new Error(`Incomplete download (${downloadedBytes}/${totalBytes || '?'} bytes)`),
                partPath
              );
              return;
            }
            try {
              fs.renameSync(partPath, destPath);
              settled = true;
              onProgress({ percent: 100, downloadedBytes, totalBytes: totalBytes || downloadedBytes });
              resolve({ ok: true, filePath: destPath });
            } catch (renameErr) {
              fail(renameErr, partPath);
            }
          });
        });

        fileStream.on('error', (streamErr) => {
          fail(streamErr, partPath);
        });
      }
    );

    req.on('timeout', () => req.destroy(new Error('Download timed out')));
    req.on('error', (reqErr) => fail(reqErr));
  });
}

module.exports = {
  parseSemver,
  compareSemver,
  matchReleaseAsset,
  isTrustedDownloadUrl,
  isTrustedApiUrl,
  fetchLatestTagViaWebRedirect,
  checkForGithubUpdate,
  downloadUpdateFile,
  RELEASES_PAGE_URL,
};
