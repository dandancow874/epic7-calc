import { afterEach, expect, it, vi } from 'vitest';
import { checkPortableChannels } from './portableUpdater';

afterEach(() => vi.unstubAllGlobals());
it('offers trusted same-version downloads and ignores an older or unavailable mirror', async () => {
  vi.stubGlobal('window', {setTimeout,clearTimeout});
  const mock = (version: string) => ({ok:true, json:async () => ({tag_name:'v'+version,
    assets:[{name:'Epic7.Damage.Calc.Portable_v'+version+'.zip',browser_download_url:'https://invalid.example/'}]})});
  const fetchMock = vi.fn().mockResolvedValue(mock('9.0.0'));
  vi.stubGlobal('fetch', fetchMock);
  expect((await checkPortableChannels('')).channels).toHaveLength(1);
  const result = await checkPortableChannels('owner/repo');
  expect(result.channels).toHaveLength(2);
  expect(result.downloadUrl).toBe('https://gitee.com/owner/repo/releases/download/v9.0.0/Epic7.Damage.Calc.Portable_v9.0.0.zip');
  fetchMock.mockResolvedValueOnce(mock('8.0.0'));
  expect((await checkPortableChannels('owner/repo')).channels?.map(c => c.name)).toEqual(['国外 GitHub']);
  fetchMock.mockRejectedValueOnce(new Error());
  expect((await checkPortableChannels('owner/repo')).channels?.map(c => c.name)).toEqual(['国外 GitHub']);
});
