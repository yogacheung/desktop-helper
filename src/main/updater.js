const https = require('node:https');
const fs = require('node:fs');
const path = require('node:path');

const GITHUB_OWNER = 'yogacheung';
const GITHUB_REPO = 'desktop-helper';
const LATEST_RELEASE_API = `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/releases/latest`;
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
  const clean = String(version || '0.0.0').trim().replace(/^v/i, '').split('-')[0];
  const parts = clean.split('.').map((n) => parseInt(n, 10) || 0);
  return [parts[0] || 0, parts[1] || 0, parts[2] || 0];
}

function compareSemver(a, b) {
  const pa = parseSemver(a);
  const pb = parseSemver(b);
  for (let i = 0; i < 3; i += 1) {
    if (pa[i] > pb[i]) return 1;
    if (pa[i] < pb[i]) return -1;
  }
  return 0;
}

function matchReleaseAsset(assets, platform = process.platform, arch = process.arch) {
  if (!Array.isArray(assets) || assets.length === 0) return null;

  const downloadable = assets.filter(
    (a) => a && typeof a.name === 'string' && typeof a.browser_download_url === 'string' && !a.name.endsWith('.blockmap')
  );

  if (platform === 'darwin') {
    const dmgs = downloadable.filter((a) => /\.dmg$/i.test(a.name));
    const archMatch = dmgs.find((a) =>
      arch === 'arm64' ? /arm64|apple/i.test(a.name) : /x64|intel|amd64/i.test(a.name)
    );
    return archMatch || dmgs[0] || downloadable.find((a) => /mac.*\.zip$/i.test(a.name)) || null;
  }

  if (platform === 'win32') {
    return (
      downloadable.find((a) => /\.exe$/i.test(a.name)) ||
      downloadable.find((a) => /\.msi$/i.test(a.name)) ||
      null
    );
  }

  if (platform === 'linux') {
    return (
      downloadable.find((a) => /\.AppImage$/i.test(a.name)) ||
      downloadable.find((a) => /\.deb$/i.test(a.name)) ||
      null
    );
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
          'User-Agent': 'Gundam-Desktop-Helper-Updater',
          Accept: 'application/vnd.github+json',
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

async function checkForGithubUpdate(currentVersion, platform = process.platform, arch = process.arch) {
  try {
    const release = await fetchJson(LATEST_RELEASE_API);
    const latestTag = release.tag_name || release.name || currentVersion;
    const hasUpdate = compareSemver(latestTag, currentVersion) > 0;
    const matchedAsset = matchReleaseAsset(release.assets || [], platform, arch);

    return {
      ok: true,
      currentVersion,
      latestVersion: latestTag.replace(/^v/i, ''),
      latestTag,
      hasUpdate,
      hasDirectAsset: Boolean(matchedAsset),
      releaseName: release.name || latestTag,
      releaseUrl: release.html_url || RELEASES_PAGE_URL,
      downloadUrl: matchedAsset ? matchedAsset.browser_download_url : release.html_url || RELEASES_PAGE_URL,
      assetName: matchedAsset ? matchedAsset.name : null,
      publishedAt: release.published_at || null,
    };
  } catch (err) {
    // Fallback to GitHub Tags API if no Release object exists yet (HTTP 404)
    if (err && err.statusCode === 404) {
      try {
        const tags = await fetchJson(TAGS_API);
        if (Array.isArray(tags) && tags.length > 0) {
          const sorted = tags
            .map((t) => t.name)
            .filter((name) => /^v?\d+\.\d+\.\d+/.test(name))
            .sort((a, b) => compareSemver(b, a));
          const latestTag = sorted[0] || currentVersion;
          const hasUpdate = compareSemver(latestTag, currentVersion) > 0;
          return {
            ok: true,
            currentVersion,
            latestVersion: latestTag.replace(/^v/i, ''),
            latestTag,
            hasUpdate,
            hasDirectAsset: false,
            releaseName: latestTag,
            releaseUrl: `${RELEASES_PAGE_URL}/tag/${latestTag}`,
            downloadUrl: `${RELEASES_PAGE_URL}/tag/${latestTag}`,
            assetName: null,
            publishedAt: null,
          };
        }
      } catch {
        // fall through to error return
      }
    }
    return {
      ok: false,
      currentVersion,
      hasUpdate: false,
      hasDirectAsset: false,
      releaseUrl: RELEASES_PAGE_URL,
      error: err.message || 'Unable to reach GitHub Releases',
    };
  }
}

/**
 * Downloads a release installer asset directly to destPath (following GitHub 302 redirects).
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
    const req = https.get(
      url,
      {
        headers: { 'User-Agent': 'Gundam-Desktop-Helper-Updater' },
        timeout: 30000,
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
          reject(new Error(`Download failed with HTTP ${res.statusCode}`));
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

        res.pipe(fileStream);

        fileStream.on('finish', () => {
          fileStream.close(() => {
            try {
              fs.renameSync(partPath, destPath);
              onProgress({ percent: 100, downloadedBytes, totalBytes: totalBytes || downloadedBytes });
              resolve({ ok: true, filePath: destPath });
            } catch (renameErr) {
              reject(renameErr);
            }
          });
        });

        fileStream.on('error', (streamErr) => {
          try {
            fs.unlinkSync(partPath);
          } catch {
            // ignore
          }
          reject(streamErr);
        });
      }
    );

    req.on('timeout', () => req.destroy(new Error('Download timed out')));
    req.on('error', reject);
  });
}

module.exports = {
  parseSemver,
  compareSemver,
  matchReleaseAsset,
  isTrustedDownloadUrl,
  isTrustedApiUrl,
  checkForGithubUpdate,
  downloadUpdateFile,
  RELEASES_PAGE_URL,
};
