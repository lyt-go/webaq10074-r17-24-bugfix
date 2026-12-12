const RECEIPTS = 'release-verify-desk:public-receipts';
const RELEASE_ROWS = 'release-verify-desk:entries';
const BUILD = /^[\da-f]{64}$/;
const VERSION = /^\d+\.\d+\.\d+(?:[-+][\da-z.-]+)?$/i;

export function readRecords(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  } catch {
    return {};
  }
}

function receiptKey(version, buildId) {
  return `${version}@@${buildId}`;
}

function validReceipt(value) {
  return value && typeof value === 'object'
    && typeof value.version === 'string' && VERSION.test(value.version)
    && typeof value.buildId === 'string' && BUILD.test(value.buildId)
    && typeof value.issuedAt === 'string' && Number.isFinite(Date.parse(value.issuedAt));
}

// 公开回执按「版本 + 构建」分别保存。同一版本可以对应多份不同构建，
// 每份保留自己第一次实际签发的时刻，后续查回或导入不得改写它。
export function readReceipts() {
  const records = readRecords(RECEIPTS);
  const result = {};
  for (const [key, value] of Object.entries(records)) {
    if (!value || typeof value !== 'object') continue;
    // 旧版回执以版本号为键且没有写入 version 字段，读取时补齐。
    const version = typeof value.version === 'string' ? value.version : key;
    const receipt = { ...value, version };
    if (!validReceipt(receipt)) continue;
    result[receiptKey(receipt.version, receipt.buildId)] = receipt;
  }
  return result;
}

export function allReceipts() {
  return Object.values(readReceipts()).sort((first, second) =>
    Date.parse(first.issuedAt) - Date.parse(second.issuedAt));
}

export function receiptFor(version, buildId) {
  if (!version || !buildId) return undefined;
  return readReceipts()[receiptKey(version, buildId)];
}

export function receiptsForVersion(version) {
  return allReceipts().filter(receipt => receipt.version === version);
}

export function latestReceiptForVersion(version) {
  const records = receiptsForVersion(version);
  return records.length ? records[records.length - 1] : undefined;
}

export function availableReleases() {
  const records = readRecords(RELEASE_ROWS).release ?? [];
  return new Set(records.map(row => row['发布版本']).filter(Boolean));
}

export function releaseRegistrations(version) {
  const records = readRecords(RELEASE_ROWS).release ?? [];
  return records.filter(row => row['发布版本'] === version);
}

export function releaseRegistrationsByIdentity() {
  const records = readRecords(RELEASE_ROWS).release ?? [];
  return records;
}

export function registrationRef(row) {
  if (!row) return undefined;
  const ref = {
    id: Number(row.id),
    发布版本: String(row['发布版本'] ?? ''),
    稿件标识: String(row['稿件标识'] ?? ''),
    资源清单: String(row['资源清单'] ?? ''),
  };
  if (typeof row.buildId === 'string' && BUILD.test(row.buildId)) {
    ref.buildId = row.buildId;
    ref.签发时刻 = typeof row['签发时刻'] === 'string' ? row['签发时刻'] : undefined;
  }
  return ref;
}

export function findRegistration(version, buildId, reference) {
  const rows = releaseRegistrations(version);
  // 带原登记引用的回执只认这份原登记；同名但不同构建的登记不能被它冒领。
  if (reference?.稿件标识) {
    return rows.find(row => String(row['稿件标识'] ?? '') === reference['稿件标识']
      && (!reference['资源清单'] || String(row['资源清单'] ?? '') === reference['资源清单']));
  }
  if (reference?.id !== undefined) {
    return rows.find(row => Number(row.id) === Number(reference.id)
      && (!reference['资源清单'] || String(row['资源清单'] ?? '') === reference['资源清单']));
  }
  const already = rows.find(row => String(row.buildId ?? '') === buildId);
  if (already) return already;
  // 只有该版本仅一笔、尚未核对构建、且本版本还没有任何回执时才按唯一候选挂接；
  // 多笔同名登记或版本已有其他构建的回执时必须凭原登记引用定位，
  // 不能把另一份同名不同构建的目录报成这份登记已验收。
  if (rows.length === 1 && !rows[0].buildId && !receiptsForVersion(version).length) return rows[0];
  return undefined;
}

export function releaseBuildStatus(version, buildId) {
  const row = releaseRegistrations(version).find(item => String(item.buildId ?? '') === buildId);
  return row ? String(row['签发状态'] ?? '已签发') : '未签发';
}

// 把回执挂回原始发布登记：用构建或原登记引用定位，绝不按版本名硬配另一笔同名登记。
export function attachReceipt(receipt) {
  if (!validReceipt(receipt)) return undefined;
  const rows = releaseRegistrations(receipt.version);
  if (!rows.length) return undefined;
  const row = findRegistration(receipt.version, receipt.buildId, receipt.release);
  if (!row) return undefined;
  if (row.buildId && String(row.buildId) !== receipt.buildId) return undefined;
  const reference = receipt.release?.稿件标识 ? receipt.release : registrationRef(row);
  const entries = readRecords(RELEASE_ROWS);
  const updated = rows.map(item => Number(item.id) === Number(row.id)
    ? { ...item, buildId: receipt.buildId, 签发时刻: receipt.issuedAt, 签发状态: '已签发' }
    : item);
  localStorage.setItem(RELEASE_ROWS, JSON.stringify({ ...entries, release: updated }));
  return reference;
}

export function registerRelease(version, reference) {
  // 接班登记只认回执上的原登记引用，不按版本名另配一笔同名记录。
  const rows = releaseRegistrations(version);
  if (!rows.length) return undefined;
  if (reference?.稿件标识) {
    return rows.find(row => String(row['稿件标识'] ?? '') === reference['稿件标识']);
  }
  if (reference?.id) {
    return rows.find(row => Number(row.id) === Number(reference.id));
  }
  return undefined;
}

// 接班登记：把原发布登记材料写入本机发布列表。已有同一稿件标识时只补缺失信息，
// 不覆盖已有的签发状态，也不为它臆造签发时刻。
export function upsertReleaseRegistration(reference) {
  if (!reference || typeof reference !== 'object') return undefined;
  const version = typeof reference['发布版本'] === 'string' ? reference['发布版本'] : '';
  if (!version || !VERSION.test(version)) return undefined;
  const identifier = typeof reference['稿件标识'] === 'string' ? reference['稿件标识'] : '';
  if (!identifier && !Number.isSafeInteger(reference.id)) return undefined;
  const entries = readRecords(RELEASE_ROWS);
  const rows = Array.isArray(entries.release) ? entries.release : [];
  const row = identifier
    ? rows.find(item => item['发布版本'] === version && String(item['稿件标识'] ?? '') === identifier)
    : rows.find(item => item['发布版本'] === version && Number(item.id) === Number(reference.id));
  if (row) {
    if (typeof reference.buildId === 'string' && BUILD.test(reference.buildId) && !row.buildId) {
      row.buildId = reference.buildId;
      row['签发状态'] = row['签发状态'] ?? '已签发';
      if (!row['签发时刻'] && typeof reference.签发时刻 === 'string') row['签发时刻'] = reference.签发时刻;
      localStorage.setItem(RELEASE_ROWS, JSON.stringify({ ...entries, release: rows }));
    }
    return row;
  }
  const id = Math.max(0, ...rows.map(item => Number(item.id) || 0)) + 1;
  const created = {
    id,
    status: '已确认',
    pending: false,
    abnormal: false,
    发布版本: version,
    资源清单: typeof reference['资源清单'] === 'string' ? reference['资源清单'] : '',
    发布时刻: '',
    稿件标识: identifier,
    经手编辑: '接班席',
    登记日期: new Date().toISOString().slice(0, 10),
    备注: '接班登记（取自原发布登记材料）',
  };
  if (typeof reference.buildId === 'string' && BUILD.test(reference.buildId)) {
    created.buildId = reference.buildId;
    created['签发状态'] = '已签发';
    if (typeof reference.签发时刻 === 'string') created['签发时刻'] = reference.签发时刻;
  }
  rows.push(created);
  localStorage.setItem(RELEASE_ROWS, JSON.stringify({ ...entries, release: rows }));
  // 若本机已有这份构建的原公开回执，登记时把原签发时刻挂回该登记。
  const receipt = created.buildId ? receiptFor(version, created.buildId) : undefined;
  if (receipt) attachReceipt(receipt);
  return created;
}

export function issueReceipt(manifest, reference) {
  const { version, buildId, files } = manifest;
  const existing = receiptFor(version, buildId);
  if (existing) {
    // 已实际签发的同一构建：回查原签发时刻，并只挂回它自己的原登记。
    attachReceipt(existing);
    return existing;
  }
  // 新建回执时，只在能确认到同一笔原登记时才挂接：带构建的登记必须与本次构建一致。
  if (reference?.buildId && reference.buildId !== buildId) {
    throw new Error('这份原发布登记对应另一份构建，不能用于本次签发。');
  }
  const row = findRegistration(version, buildId, reference);
  const receipt = {
    version,
    buildId,
    publishedFiles: files.length,
    issuedAt: new Date().toISOString(),
  };
  if (reference?.['稿件标识']) receipt.release = reference;
  else if (row) receipt.release = registrationRef(row);
  const records = readReceipts();
  records[receiptKey(version, buildId)] = receipt;
  localStorage.setItem(RECEIPTS, JSON.stringify(records));
  attachReceipt(receipt);
  return receipt;
}

export function normalizeReceipt(candidate) {
  if (!validReceipt(candidate)) {
    throw new Error('公开回执缺少可读取的版本、构建或签发时刻。');
  }
  const receipt = {
    version: candidate.version,
    buildId: candidate.buildId,
    publishedFiles: Number.isSafeInteger(candidate.publishedFiles) ? candidate.publishedFiles : 0,
    issuedAt: candidate.issuedAt,
  };
  if (candidate.release && typeof candidate.release === 'object') {
    receipt.release = candidate.release;
  }
  return receipt;
}

export function importReceipt(candidate) {
  const receipt = normalizeReceipt(candidate);
  const existing = receiptFor(receipt.version, receipt.buildId);
  if (existing) {
    // 同一构建已有实际签发记录时，固定沿用第一次的原回执。
    attachReceipt(existing);
    return existing;
  }
  const records = readReceipts();
  records[receiptKey(receipt.version, receipt.buildId)] = receipt;
  localStorage.setItem(RECEIPTS, JSON.stringify(records));
  attachReceipt(receipt);
  return receipt;
}

export function downloadReceipt(receipt) {
  const link = document.createElement('a');
  const url = URL.createObjectURL(new Blob([JSON.stringify(receipt, null, 2)], { type: 'application/json' }));
  link.href = url;
  link.download = `release-${receipt.version}.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
