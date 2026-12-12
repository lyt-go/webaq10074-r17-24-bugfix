import { allReceipts, readRecords, receiptFor } from './release-evidence.js';

export const NOTICE_STORAGE_KEY = 'release-verify-desk:reader-notices';

function noticeKey(version, buildId) {
  return `${version}@@${buildId}`;
}

export function publishNotice(version, safeMarkup, buildId) {
  const receipt = buildId ? receiptFor(version, buildId) : undefined;
  if (!receipt) return null;
  const notice = { version, buildId: receipt.buildId, markup: safeMarkup, publishedAt: new Date().toISOString() };
  const records = readRecords(NOTICE_STORAGE_KEY);
  localStorage.setItem(NOTICE_STORAGE_KEY, JSON.stringify({
    ...records,
    [noticeKey(version, receipt.buildId)]: notice,
  }));
  return notice;
}

export function withdrawNotice(version, buildId) {
  const records = readRecords(NOTICE_STORAGE_KEY);
  let changed = false;
  const remaining = {};
  for (const [key, notice] of Object.entries(records)) {
    if (notice?.version === version && (!buildId || notice.buildId === buildId)) {
      changed = true;
      continue;
    }
    remaining[key] = notice;
  }
  if (!changed) {
    // 兼容旧版以版本号为键的简报记录。
    for (const [key, notice] of Object.entries(remaining)) {
      if (key === version && (!buildId || notice?.buildId === buildId)) {
        delete remaining[key];
        changed = true;
      }
    }
  }
  if (changed) localStorage.setItem(NOTICE_STORAGE_KEY, JSON.stringify(remaining));
  return changed;
}

export function readableNotices() {
  const receipts = new Set(allReceipts().map(receipt => noticeKey(receipt.version, receipt.buildId)));
  const records = readRecords(NOTICE_STORAGE_KEY);
  const notices = [];
  for (const [key, notice] of Object.entries(records)) {
    if (!notice || typeof notice !== 'object') continue;
    // 兼容旧版以版本号为键、没有写入 buildId/version 的简报记录。
    const normalized = {
      ...notice,
      version: typeof notice.version === 'string' ? notice.version
        : key.includes('@@') ? key.split('@@')[0] : key,
      buildId: typeof notice.buildId === 'string' ? notice.buildId : '',
    };
    if (!receipts.has(noticeKey(normalized.version, normalized.buildId))) continue;
    if (!Number.isFinite(Date.parse(normalized.publishedAt))) continue;
    notices.push(normalized);
  }
  return notices.sort((first, second) => Date.parse(first.publishedAt) - Date.parse(second.publishedAt));
}

export function noticeFor(version, buildId) {
  return readableNotices().find(notice => notice.version === version
    && (!buildId || notice.buildId === buildId));
}

export function defaultNotice(version) {
  const notices = noticesForVersion(version);
  return notices.length ? notices[notices.length - 1] : undefined;
}

export function noticesForVersion(version) {
  return readableNotices().filter(notice => notice.version === version);
}
