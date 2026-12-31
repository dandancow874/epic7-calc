import { invoke } from '@tauri-apps/api/core';

import domesticRepo from '../../gitee-repository.txt?raw';

const RELEASES_URL = 'https://api.github.com/repos/dandancow874/epic7-calc/releases/latest';

export type PortableUpdateState = {
  status: 'idle' | 'checking' | 'current' | 'available' | 'updating' | 'browserOnly' | 'error';
  currentVersion: string;
  latestVersion?: string;
  channels?: { name: string; url: string; size?: number }[];
  downloadUrl?: string;
  downloadSize?: number;
  releaseName?: string;
  releaseNotes?: string;
  releaseUrl?: string;
  message?: string;
};

type GitHubRelease = {
  tag_name?: string;
  name?: string;
  body?: string;
  html_url?: string;
  assets?: Array<{
    name?: string;
    browser_download_url?: string;
    size?: number;
  }>;
};

export const CURRENT_APP_VERSION = normalizeVersion(__APP_VERSION__);

export function initialPortableUpdateState(): PortableUpdateState {
  return {
    status: 'idle',
    currentVersion: CURRENT_APP_VERSION,
  };
}

export async function checkPortableUpdate(): Promise<PortableUpdateState> {
  if (!isTauriRuntime()) {
    return {
      status: 'browserOnly',
      currentVersion: CURRENT_APP_VERSION,
      message: '网页预览不能一键更新',
    };
  }

  return checkPortableChannels(domesticRepo.trim());
}

export async function checkPortableChannels(repo: string): Promise<PortableUpdateState> {
  const sources = [{name:'国外 GitHub', api: RELEASES_URL, root:'https://github.com/dandancow874/epic7-calc'}];
  if (/^[\w-]+\/[\w.-]+$/.test(repo) && !/\/\.{1,2}$/.test(repo)) {
    sources.unshift({name:'国内 Gitee', api:'https://gitee.com/api/v5/repos/' + repo + '/releases/latest', root:'https://gitee.com/' + repo});
  }
  const results = await Promise.all(sources.map(async source => {
    const release = await fetchLatestRelease(source.api);
    const tag = release?.tag_name;
    if (!tag || !/^v?\d+\.\d+\.\d+$/.test(tag) || !Array.isArray(release.assets)) return null;
    const version = normalizeVersion(tag);
    const file = 'Epic7.Damage.Calc.Portable_v' + version + '.zip';
    const asset = release.assets.find(item => item?.name === file);
    if (!asset) return null;
    const url = source.root + '/releases/download/' + tag + '/' + file;
    return {release, version, root:source.root, channel:{name:source.name, url, size:asset.size}};
  }));
  const available = results.filter(item => item !== null).sort((a,b) => compareVersions(b.version, a.version));
  if (!available.length) return {status:'error', currentVersion:CURRENT_APP_VERSION, message:'未找到可用的便携版更新包'};
  const {release, version:latestVersion, root, channel} = available[0];
  const newer = compareVersions(latestVersion, CURRENT_APP_VERSION) > 0;
  return {
    status: newer ? 'available' : 'current',
    currentVersion: CURRENT_APP_VERSION, latestVersion,
    channels: available.filter(item => item.version === latestVersion).map(item => item.channel),
    downloadUrl: channel.url, downloadSize: channel.size,
    releaseName: release.name || 'v' + latestVersion,
    releaseNotes: release.body || '该版本未填写更新说明。',
    releaseUrl: root + '/releases/' + (channel.name === '国外 GitHub' ? 'tag/' : '') + release.tag_name,
    message: newer ? '发现 ' + latestVersion : '已是最新版本',
  };
}

export async function startPortableUpdate(state: PortableUpdateState): Promise<PortableUpdateState> {
  if (!state.downloadUrl || !state.latestVersion) {
    return { ...state, status: 'error', message: '没有可用更新包' };
  }
  await invoke('start_portable_update', {
    downloadUrl: state.downloadUrl,
    version: state.latestVersion,
  });
  return {
    ...state,
    status: 'updating',
    message: '正在更新，程序将自动重启',
  };
}

function normalizeVersion(value: string) {
  const normalized = value.trim().replace(/^v/i, '');
  return normalized || '0.0.0';
}

function compareVersions(left: string, right: string) {
  const leftParts = left.split('.').map((item) => Number(item) || 0);
  const rightParts = right.split('.').map((item) => Number(item) || 0);
  for (let index = 0; index < Math.max(leftParts.length, rightParts.length); index += 1) {
    const difference = (leftParts[index] || 0) - (rightParts[index] || 0);
    if (difference !== 0) return difference;
  }
  return 0;
}

async function fetchLatestRelease(api: string): Promise<GitHubRelease | null> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 5000);
  try {
    const response = await fetch(api, {
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    if (!response.ok) return null;
    return await response.json();
  } catch {
    return null;
  } finally {
    window.clearTimeout(timeout);
  }
}

function isTauriRuntime() {
  return '__TAURI_INTERNALS__' in window;
}
