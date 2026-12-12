import {
  allReceipts, attachReceipt, importReceipt, normalizeReceipt, receiptFor, readReceipts, registrationRef,
  findRegistration, releaseBuildStatus, releaseRegistrations, upsertReleaseRegistration,
} from './release-evidence.js';
import { noticeFor, readableNotices } from './notices.js';

// 接班人交接材料：原公开回执（可缺）、原发布登记材料与公开目录摘要。
// 接收席只把它们登记成本地待办；实际签发仍以接收设备上真实核对的公开目录为准。
const INTAKE = 'release-verify-desk:successor-intake';
const COMPLETION = 'release-verify-desk:successor-completion';
const REGISTRATION = 'release-verify-desk:successor-registration';
const INTAKE_TYPE = 'release-successor-intake';
const ID = /^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i;
const VERSION = /^\d+\.\d+\.\d+(?:[-+][\da-z.-]+)?$/i;
const BUILD = /^[a-f\d]{64}$/;

function readJSON(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  } catch {
    return {};
  }
}

function writeJSON(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function normalizedRef(reference) {
  if (!reference || typeof reference !== 'object') return undefined;
  const ref = {};
  if (Number.isSafeInteger(reference.id)) ref.id = reference.id;
  for (const field of ['发布版本', '稿件标识', '资源清单']) {
    if (typeof reference[field] === 'string') ref[field] = reference[field];
  }
  if (typeof reference.buildId === 'string' && BUILD.test(reference.buildId)) ref.buildId = reference.buildId;
  if (!ref['稿件标识'] && ref.id === undefined) return undefined;
  if (ref['发布版本'] && !VERSION.test(ref['发布版本'])) return undefined;
  return ref;
}

function materialKey(material) {
  if (material.receipt) return `${material.receipt.version}@@${material.receipt.buildId}`;
  const ref = material.registration;
  return `${ref?.['发布版本'] ?? ''}@@reg:${ref?.['稿件标识'] ?? ref?.id}`;
}

function materialVersion(material) {
  return material.receipt?.version ?? material.registration?.['发布版本'] ?? '';
}

function sameMaterial(first, second) {
  const strip = value => {
    const { stagedAt, acceptedAt, ...rest } = value;
    return JSON.stringify(rest);
  };
  return strip(first) === strip(second);
}

function makeMaterial({ receipt, registration, from, id, deliveredAt }) {
  const ref = normalizedRef(registration);
  if (!ref) throw new Error('交接材料缺少原发布登记引用。');
  // 回执若带原登记引用，必须与这份材料声明的原登记一致；
  // 不允许把甲的已签回执挂到乙同名但不同构建的登记上。
  const bound = receipt?.release;
  if (bound && ((bound['稿件标识'] && bound['稿件标识'] !== ref['稿件标识'])
      || (bound['资源清单'] && ref['资源清单'] && bound['资源清单'] !== ref['资源清单'])
      || (bound.buildId && ref.buildId && bound.buildId !== ref.buildId))) {
    throw new Error('交接材料里的原公开回执与本份原发布登记不是同一笔。');
  }
  return {
    type: INTAKE_TYPE,
    formatVersion: 1,
    id: typeof id === 'string' && ID.test(id) ? id : crypto.randomUUID(),
    from: typeof from === 'string' && from.trim() ? from.trim() : '原班设备',
    registration: ref,
    ...(receipt ? { receipt } : {}),
    deliveredAt: typeof deliveredAt === 'string' && Number.isFinite(Date.parse(deliveredAt))
      ? deliveredAt : new Date().toISOString(),
  };
}

export function readSuccessorIntake(text) {
  let value;
  try {
    value = JSON.parse(text);
  } catch {
    throw new Error('交接材料不是可读取的 JSON。');
  }
  if (value?.type !== INTAKE_TYPE || value.formatVersion !== 1) {
    throw new Error('请选择第 1 版接班人交接材料。');
  }
  const receipt = value.receipt ? normalizeReceipt(value.receipt) : undefined;
  return makeMaterial({ receipt, registration: value.registration, from: value.from,
    id: value.id, deliveredAt: value.deliveredAt });
}

export function registrationBuild(reference) {
  if (!reference) return undefined;
  try {
    return findRegistration(reference['发布版本'], reference.buildId, reference)?.buildId;
  } catch {
    return undefined;
  }
}

// 兼容实际会带走的材料：接班交接材料、原公开回执文件、原发布登记行，
// 以及交接时从发布列表导出的整版本登记材料（含同名的多笔登记）。
export function readSuccessorMaterial(text) {
  let value;
  try {
    value = JSON.parse(text);
  } catch {
    throw new Error('材料不是可读取的 JSON。');
  }
  if (value?.type === INTAKE_TYPE) {
    return { kind: 'intake', material: readSuccessorIntake(text) };
  }
  if (value && typeof value === 'object' && Array.isArray(value.release)) {
    const rows = value.release.filter(row => row && typeof row === 'object'
      && typeof row['发布版本'] === 'string').map(row => {
      const ref = normalizedRef(row);
      if (!ref) throw new Error('发布登记材料里有缺少稿件标识的记录。');
      return ref;
    });
    if (!rows.length) throw new Error('发布登记材料里没有可辨认的登记。');
    return { kind: 'registrations', registrations: rows };
  }
  if (value && typeof value === 'object' && (value.receipt || value.registration)) {
    const receipt = value.receipt ? normalizeReceipt(value.receipt) : undefined;
    return { kind: 'intake', material: makeMaterial({ receipt, registration: value.registration,
      from: value.from, id: value.id, deliveredAt: value.deliveredAt }) };
  }
  if (value && typeof value === 'object' && typeof value.buildId === 'string' && BUILD.test(value.buildId)
      && typeof value.issuedAt === 'string') {
    return { kind: 'receipt', receipt: normalizeReceipt(value) };
  }
  if (value && typeof value === 'object' && typeof value['发布版本'] === 'string') {
    return { kind: 'registration', registration: normalizedRef(value) ?? (() => {
      throw new Error('发布登记材料缺少稿件标识。');
    })() };
  }
  throw new Error('无法辨认这份接班材料。');
}

export function successorRegistrationSummary(version) {
  const rows = releaseRegistrations(version);
  return rows.length ? registrationRef(rows[0]) : undefined;
}

export function successorIntakeMaterial(version, buildId) {
  const rows = releaseRegistrations(version);
  let row;
  let receipt;
  if (buildId) {
    receipt = receiptFor(version, buildId);
    row = rows.find(item => String(item.buildId ?? '') === buildId)
      ?? rows.find(item => receipt?.release && String(item['稿件标识'] ?? '') === receipt.release['稿件标识']);
  } else {
    row = rows.length === 1 ? rows[0] : undefined;
  }
  if (!row) throw new Error('本机没有这份原发布登记，无法生成接班材料。');
  return makeMaterial({ receipt, registration: registrationRef(row), from: '本机交接' });
}

export function stageSuccessorIntake(material) {
  const key = materialKey(material);
  const records = readJSON(INTAKE);
  const existing = records[key];
  if (existing) {
    if (sameMaterial(existing, material)) {
      // 同一份材料再次选入：视为对上次接收的补核，不另起一笔。
      return { ...existing, repeat: true };
    }
    if (existing.acceptedAt) {
      throw new Error('这个版本与构建的接班材料已经接收，不能用另一份材料替换。');
    }
  }
  const staged = { ...material, stagedAt: new Date().toISOString(), acceptedAt: null };
  records[key] = staged;
  writeJSON(INTAKE, records);
  return { ...staged, repeat: false };
}

export function successorTodos(version) {
  return Object.values(readJSON(INTAKE)).filter(material =>
    materialVersion(material) === version && !material.acceptedAt);
}

export function successorTodo(version, buildId) {
  return successorTodos(version).find(material => material.receipt?.buildId === buildId);
}

export function completeSuccessorIntake(material) {
  // 补核必须使用先前原样登记的那份材料：重新读取并逐字段核对后再落盘。
  const key = materialKey(material);
  const records = readJSON(INTAKE);
  const stored = records[key];
  if (!stored) throw new Error('本机没有这份交接材料的原登记，请先选入。');
  if (!sameMaterial(stored, material)) {
    throw new Error('补核材料与本机原登记不一致，请使用原交接材料。');
  }
  // 一旦接收确认，原交接材料即绑定到本机；之后不能用同一版本名替换成另一份材料。
  if (stored.acceptedAt) return stored;
  const accepted = { ...stored, acceptedAt: new Date().toISOString() };
  records[key] = accepted;
  writeJSON(INTAKE, records);
  // 先把原发布登记写入本机发布列表，再固定原公开回执（以第一次实际签发为准），
  // 让原签发时刻挂回这份登记；没有构建号的登记保持未签发，绝不由版本名推断。
  upsertReleaseRegistration(accepted.registration);
  if (accepted.receipt) importReceipt(accepted.receipt);
  return accepted;
}

export function acceptedSuccessorIntake(version, buildId) {
  return Object.values(readJSON(INTAKE)).find(material =>
    material.receipt?.version === version && material.receipt?.buildId === buildId && material.acceptedAt);
}

export function acceptedRegistrationIntake(version) {
  return Object.values(readJSON(INTAKE)).filter(material =>
    !material.receipt && material.registration?.['发布版本'] === version && material.acceptedAt);
}

// ===== 接班发布登记 =====
export function successorRegistrations(version) {
  return Object.values(readJSON(REGISTRATION)).filter(row => row['发布版本'] === version);
}

export function hasLocalRegistration(reference) {
  if (!reference) return undefined;
  return releaseRegistrations(reference['发布版本']).find(row =>
    reference['稿件标识'] && String(row['稿件标识'] ?? '') === reference['稿件标识']);
}

export function registerLocalRelease(reference) {
  // 接班登记写入本机发布列表；没有构建号的登记保持未签发，绝不由版本号推断。
  const ref = normalizedRef(reference);
  if (!ref) throw new Error('请选择带原登记引用的发布登记材料。');
  const row = upsertReleaseRegistration(ref);
  if (!row) throw new Error('发布登记材料缺少可写入的版本或稿件标识。');
  return row;
}

export function importRegistrations(references) {
  const created = [];
  for (const reference of references) {
    const ref = normalizedRef(reference);
    if (!ref) throw new Error('发布登记材料里有缺少稿件标识的记录。');
    created.push(upsertReleaseRegistration(ref));
  }
  return created;
}

export function ensureLocalRegistration(reference) {
  // 原发布登记既可能已经在本机台账，也可能只有接班材料：两种都算可办理。
  const version = reference?.['发布版本'];
  if (!version) throw new Error('发布登记材料缺少发布版本。');
  const local = releaseRegistrations(version).find(row =>
    reference['稿件标识'] && String(row['稿件标识'] ?? '') === reference['稿件标识']);
  if (local) return local;
  return registerLocalRelease(reference);
}

// ===== 接班办理结果 =====
export function completionFor(version, buildId) {
  return readJSON(COMPLETION)[`${version}@@${buildId}`];
}

export function recordCompletion(version, buildId, reference, outcome) {
  const key = `${version}@@${buildId}`;
  const records = readJSON(COMPLETION);
  if (records[key]) return records[key];
  const receipt = receiptFor(version, buildId);
  const completion = {
    version,
    buildId,
    reference: normalizedRef(reference),
    outcome,
    buildStatus: releaseBuildStatus(version, buildId),
    issuedAt: receipt?.issuedAt ?? null,
    recordedAt: new Date().toISOString(),
  };
  records[key] = completion;
  writeJSON(COMPLETION, records);
  return completion;
}

// ===== 接班查询 =====
function receiptView(receipt, rows) {
  const matched = rows.find(row => String(row.buildId ?? '') === receipt.buildId)
    ?? rows.find(row => receipt.release && String(row['稿件标识'] ?? '') === receipt.release['稿件标识']);
  return {
    receipt,
    registration: matched ? registrationRef(matched) : receipt.release,
    notice: noticeFor(receipt.version, receipt.buildId),
    completion: completionFor(receipt.version, receipt.buildId),
  };
}

function rowView(row, receipts, notices) {
  const buildId = String(row.buildId ?? '');
  const receipt = buildId ? receipts.find(item => item.buildId === buildId) : undefined;
  return {
    reference: registrationRef(row),
    buildId: buildId || undefined,
    status: String(row.status ?? ''),
    buildStatus: receipt ? '已签发' : buildId ? String(row['签发状态'] ?? '已签发') : '未签发',
    issuedAt: receipt?.issuedAt ?? (typeof row['签发时刻'] === 'string' ? row['签发时刻'] : undefined),
    receipt,
    notice: buildId ? notices.find(notice => notice.version === row['发布版本'] && notice.buildId === buildId) : undefined,
  };
}

function pendingView(material, receipts) {
  const reference = material.registration ?? {};
  const buildId = material.receipt?.buildId ?? String(reference.buildId ?? '');
  const localReceipt = buildId ? receipts.find(item => item.buildId === buildId) : undefined;
  // 未确认接收的待办也要能按版本辨认：它的原已签状态以随材料带来的原回执为准，
  // 本机尚未实际接收时另标待补核。
  const originalIssuedAt = material.receipt?.issuedAt;
  return {
    reference,
    buildId: buildId || undefined,
    status: '待补核',
    buildStatus: localReceipt ? '已签发' : originalIssuedAt ? '原已签发' : '未签发',
    issuedAt: localReceipt?.issuedAt ?? originalIssuedAt,
    receipt: localReceipt ?? material.receipt,
    pendingIntake: true,
    stagedAt: material.stagedAt,
  };
}

function alreadyRegistered(todo, rows) {
  const reference = todo.registration ?? {};
  const buildId = todo.receipt?.buildId ?? String(reference.buildId ?? '');
  return rows.some(row => {
    const sameRegistration = reference['稿件标识']
      ? String(row['稿件标识'] ?? '') === reference['稿件标识']
      : Number(row.id) === Number(reference.id);
    if (!sameRegistration) return false;
    return !buildId || !row.buildId || String(row.buildId) === buildId;
  });
}

// 只按版本查：分别列出同名的多笔登记、各自的构建与已签状态，以及独立的公开回执。
// 首个接班窗口只登记、未确认接收的待办也单独列出，第二个窗口据此辨认。
export function successorLookup(version) {
  const receipts = allReceipts().filter(receipt => receipt.version === version);
  const notices = readableNotices();
  const localRows = [...releaseRegistrations(version), ...successorRegistrations(version)];
  const pending = successorTodos(version).filter(todo => !alreadyRegistered(todo, localRows));
  const registrations = [
    ...releaseRegistrations(version).map(row => rowView(row, receipts, notices)),
    ...successorRegistrations(version).map(row => rowView(row, receipts, notices)),
    ...pending.map(material => pendingView(material, receipts)),
  ].filter((row, index, list) => list.findIndex(item =>
    (item.reference?.['稿件标识'] ?? item.reference?.id) === (row.reference?.['稿件标识'] ?? row.reference?.id)
    && item.buildId === row.buildId && item.status === row.status) === index);
  const receiptsOnly = receipts
    .filter(receipt => !registrations.some(row => row.buildId === receipt.buildId))
    .map(receipt => receiptView(receipt, releaseRegistrations(version)));
  return {
    version,
    registrations,
    receipts: receiptsOnly,
    allReceipts: receipts,
    todos: successorTodos(version),
  };
}

export function attachReceiptFor(version, buildId) {
  const receipt = receiptFor(version, buildId);
  if (!receipt) throw new Error('本机没有这份构建的公开回执。');
  return attachReceipt(receipt);
}

export { readReceipts };
