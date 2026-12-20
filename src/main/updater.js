const https = require('node:https');

const GITHUB_OWNER = 'yogacheung';
const GITHUB_REPO = 'desktop-helper';
const LATEST_RELEASE_API = `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/releases/latest`;
const RELEASES_PAGE_URL = `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/releases`;

/**
 * Parse a semver tag like "v1.2.3" or "1.2.3" into [major, minor, patch].
 */
function parseSemver(version) {
  const clean = String(version || '0.0.0').trim().replace(/^v/i, '').split('-')[0];
  const parts = clean.split('.').map((n) => parseInt(n, 10) || 0);
  return [parts[0] || 0, parts[1] || 0, parts[2] || 0];
}

/**
 * Returns 1 if a > b, -1 if a < b, 0 if equal.
 */
function compareSemver(a, b) {
  const pa = parseSemver(a);
  const pb = parseSemver(b);
  for (let i = 0; i < 3; i += 1) {
    if (pa[i] > pb[i]) return 1;
    if (pa[i] < pb[i]) return -1;
  }
  return 0;
}

/**
 * Selects the best matching installer asset from a GitHub Release for the current OS & arch.
 */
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

function fetchJson(url, timeoutMs = 8000) {
  return new Promise((resolve, reject) => {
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
          fetchJson(res.headers.location, timeoutMs).then(resolve, reject);
          return;
        }
        let body = '';
        res.setEncoding('utf8');
        res.on('data', (chunk) => {
          body += chunk;
        });
        res.on('end', () => {
          if (res.statusCode !== 200) {
            reject(new Error(`GitHub API HTTP ${res.statusCode}`));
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
      releaseName: release.name || latestTag,
      releaseUrl: release.html_url || RELEASES_PAGE_URL,
      downloadUrl: matchedAsset ? matchedAsset.browser_download_url : release.html_url || RELEASES_PAGE_URL,
      assetName: matchedAsset ? matchedAsset.name : null,
      publishedAt: release.published_at || null,
    };
  } catch (err) {
    return {
      ok: false,
      currentVersion,
      hasUpdate: false,
      releaseUrl: RELEASES_PAGE_URL,
      error: err.message || 'Unable to reach GitHub Releases',
    };
  }
}

module.exports = {
  parseSemver,
  compareSemver,
  matchReleaseAsset,
  checkForGithubUpdate,
  RELEASES_PAGE_URL,
};
