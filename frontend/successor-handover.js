import { downloadReceipt, receiptsForVersion, receiptFor } from './release-evidence.js';
import {
  completeSuccessorIntake, ensureLocalRegistration, importRegistrations, readSuccessorMaterial,
  recordCompletion, registrationBuild, successorLookup, successorTodos,
} from './successor-intake-store.js';

const versionInput = document.querySelector('#lookup-version');
const lookupRun = document.querySelector('#lookup-run');
const lookupResult = document.querySelector('#lookup-result');
const registrationList = document.querySelector('#lookup-registrations');
const receiptList = document.querySelector('#lookup-receipts');
const todoFile = document.querySelector('#todo-material');
const registrationFile = document.querySelector('#registration-material');
const registrationImport = document.querySelector('#registration-import');
const registrationResult = document.querySelector('#registration-result');
const todoComplete = document.querySelector('#todo-complete');
const todoResult = document.querySelector('#todo-result');
const todoList = document.querySelector('#todo-list');
const registrationChoice = document.querySelector('#continue-registration');
const continueStatus = document.querySelector('#continue-status');
const continueAudit = document.querySelector('#continue-audit');
const continueComplete = document.querySelector('#continue-complete');
const continueResult = document.querySelector('#continue-result');
const receiptsDownload = document.querySelector('#receipts-download');
const receiptsResult = document.querySelector('#receipts-result');

let lookup;
let selected;
let todoMaterial;
let registrationMaterial;

function line(text, kind) {
  const item = document.createElement('li');
  item.textContent = text;
  if (kind) item.setAttribute('data-kind', kind);
  return item;
}

function renderTodos() {
  if (!lookup) return;
  const todos = successorTodos(lookup.version);
  todoList.replaceChildren(...todos.map(material => {
    const reference = material.registration ?? {};
    const parts = [
      `待办 ${reference['稿件标识'] || reference.id}`,
      material.receipt ? `构建 ${material.receipt.buildId.slice(0, 12)}` : '尚未实际签发',
      `登记于 ${material.stagedAt}`,
      `来自 ${material.from}`,
      '接收结果未确认',
    ];
    return line(parts.join(' · '), 'todo');
  }));
  if (!todos.length) todoList.replaceChildren(line('这个版本没有待补核的接收待办。', 'empty'));
}

function renderChoices() {
  if (!lookup) return;
  const previous = registrationChoice.value;
  registrationChoice.replaceChildren(...lookup.registrations.map((row, index) => {
    const reference = row.reference ?? {};
    return new Option(`${reference['稿件标识'] || reference.id} · ${row.buildStatus}`, String(index));
  }));
  if (lookup.registrations.some((_, index) => String(index) === previous)) registrationChoice.value = previous;
  showContinue();
}

function renderLookup() {
  if (!lookup) return;
  registrationList.replaceChildren(...lookup.registrations.map(row => {
    const reference = row.reference ?? {};
    const parts = [
      `登记 ${reference['稿件标识'] || reference.id}`,
      `资源清单 ${reference['资源清单'] || '—'}`,
      row.buildId ? `构建 ${row.buildId.slice(0, 12)}` : '构建未核对',
      `发布状态 ${row.status || '—'}`,
      `签发状态 ${row.buildStatus}`,
    ];
    if (row.pendingIntake) parts.push(`接收登记于 ${row.stagedAt}`);
    if (row.issuedAt) parts.push(`原签发时刻 ${row.issuedAt}`);
    if (row.buildStatus === '已签发' && !row.receipt) parts.push('本机尚无该构建原回执');
    if (row.notice) parts.push(`正式简报 ${row.notice.publishedAt}`);
    return line(parts.join(' · '), 'registration');
  }));
  receiptList.replaceChildren(...lookup.receipts.map(row => {
    const reference = row.registration ?? {};
    const parts = [
      `原回执 ${row.receipt.version}`,
      `构建 ${row.receipt.buildId.slice(0, 12)}`,
      `签发时刻 ${row.receipt.issuedAt}`,
      reference['稿件标识'] ? `原登记 ${reference['稿件标识']}` : '原登记未在本机',
    ];
    if (row.completion) parts.push(`接班办理 ${row.completion.outcome}`);
    return line(parts.join(' · '), 'receipt');
  }));
  if (!lookup.registrations.length && !lookup.receipts.length) {
    registrationList.replaceChildren(line('本机没有这个版本号的发布登记或回执。', 'empty'));
  }
  const pending = lookup.registrations.filter(row => row.status === '待补核').length;
  const signed = lookup.registrations.filter(row => row.status !== '待补核' && row.buildStatus === '已签发').length;
  const unsigned = lookup.registrations.filter(row => row.status !== '待补核' && row.buildStatus !== '已签发').length;
  lookupResult.textContent = `${lookup.version}：${lookup.registrations.length} 笔同名登记（已签发 ${signed}，未签发 ${unsigned}，待补核 ${pending}），独立回执 ${lookup.receipts.length} 份。`;
  renderTodos();
  renderChoices();
}

function currentRow() {
  return lookup?.registrations[Number(registrationChoice.value)];
}

function showContinue() {
  selected = currentRow();
  continueResult.textContent = '';
  if (!selected) {
    continueStatus.textContent = '请先按版本查找发布登记。';
    continueComplete.disabled = true;
    return;
  }
  const reference = selected.reference ?? {};
  const buildId = selected.receipt?.buildId ?? registrationBuild(reference);
  if (selected.receipt) {
    continueStatus.textContent = `${reference['稿件标识'] || reference.id} 已于 ${selected.receipt.issuedAt} 实际签发。` +
      ' 续办会回查这份原签发时刻，不会用一次新登记替代。';
  } else if (buildId) {
    continueStatus.textContent = `${reference['稿件标识'] || reference.id} 登记有构建 ${String(buildId).slice(0, 12)}，但本机缺少这份构建的原回执。` +
      ' 请核对同一公开目录后取回原回执。';
  } else {
    continueStatus.textContent = `${reference['稿件标识'] || reference.id} 尚未实际签发。` +
      ' 请用实际相符的公开目录完成第一次签发，再回来登记。';
  }
  continueComplete.disabled = false;
}

versionInput.addEventListener('input', () => {
  lookup = undefined;
  registrationList.replaceChildren();
  receiptList.replaceChildren();
  todoList.replaceChildren();
  registrationChoice.replaceChildren();
  lookupResult.textContent = '';
  showContinue();
});

lookupRun.addEventListener('click', () => {
  const version = versionInput.value.trim();
  if (!/^\d+\.\d+\.\d+(?:[-+][\da-z.-]+)?$/i.test(version)) {
    lookupResult.textContent = '请输入完整版本号，如 3.3.0。';
    return;
  }
  lookup = successorLookup(version);
  renderLookup();
});

registrationChoice.addEventListener('change', showContinue);

todoFile.addEventListener('change', async () => {
  const file = todoFile.files[0];
  todoMaterial = undefined;
  todoComplete.disabled = true;
  todoResult.textContent = '';
  if (!file) return;
  try {
    const parsed = readSuccessorMaterial(await file.text());
    if (todoFile.files[0] !== file) return;
    if (parsed.kind !== 'intake') throw new Error('请选择原接班人交接材料。');
    todoMaterial = parsed.material;
    todoResult.textContent = '已读取原接班材料，可凭它补核本机登记的待办。';
    todoComplete.disabled = false;
  } catch (error) {
    if (todoFile.files[0] === file) todoResult.textContent = error.message;
  }
});

registrationFile.addEventListener('change', async () => {
  const file = registrationFile.files[0];
  registrationMaterial = undefined;
  registrationImport.disabled = true;
  registrationResult.textContent = '';
  if (!file) return;
  try {
    const parsed = readSuccessorMaterial(await file.text());
    if (registrationFile.files[0] !== file) return;
    if (parsed.kind === 'registrations') {
      registrationMaterial = parsed.registrations;
    } else if (parsed.kind === 'registration') {
      registrationMaterial = [parsed.registration];
    } else if (parsed.kind === 'intake') {
      registrationMaterial = [parsed.material.registration];
    } else {
      throw new Error('请选择交接时带走的原发布登记材料。');
    }
    registrationResult.textContent = `已读取 ${registrationMaterial.length} 笔原发布登记，确认后写入本机发布列表。`;
    registrationImport.disabled = false;
  } catch (error) {
    if (registrationFile.files[0] === file) registrationResult.textContent = error.message;
  }
});

registrationImport.addEventListener('click', () => {
  if (!registrationMaterial) return;
  try {
    const rows = importRegistrations(registrationMaterial);
    const version = rows[0]?.['发布版本'] ?? versionInput.value.trim();
    registrationResult.textContent = `已登记 ${rows.length} 笔原发布登记（${version}）。`;
    if (version) {
      versionInput.value = version;
      lookup = successorLookup(version);
      renderLookup();
    }
  } catch (error) {
    registrationResult.textContent = error.message;
  }
});

todoComplete.addEventListener('click', () => {
  if (!todoMaterial) return;
  try {
    const accepted = completeSuccessorIntake(todoMaterial);
    const version = accepted.receipt?.version ?? accepted.registration?.['发布版本'];
    todoResult.textContent = `${version} 的接收待办已补核，接收时间 ${accepted.acceptedAt}。` +
      ` 原签发时刻固定为 ${accepted.receipt?.issuedAt ?? '尚未签发'}。`;
    lookup = successorLookup(version);
    renderLookup();
  } catch (error) {
    todoResult.textContent = error.message;
  }
});

continueAudit.addEventListener('click', () => {
  continueAudit.href = './release-audit.html';
});

continueComplete.addEventListener('click', () => {
  if (!selected || !lookup) return;
  const reference = selected.reference ?? {};
  try {
    ensureLocalRegistration(reference);
    const buildId = selected.receipt?.buildId ?? registrationBuild(reference);
    if (!buildId) {
      throw new Error('这份登记尚未实际签发，请先用实际相符的公开目录完成第一次签发。');
    }
    const receipt = receiptFor(reference['发布版本'] ?? lookup.version, buildId);
    if (!receipt) throw new Error('本机仍缺少这份构建的原公开回执，请先取回。');
    const outcome = selected.receipt ? '沿用原签发回执' : '取回原公开回执';
    const completion = recordCompletion(lookup.version, buildId, reference, outcome);
    continueResult.textContent = `${reference['稿件标识'] || reference.id} 续办完成：${outcome}，` +
      `保留原签发时刻 ${completion.issuedAt}。`;
  } catch (error) {
    continueResult.textContent = error.message;
  }
});

receiptsDownload.addEventListener('click', () => {
  const version = versionInput.value.trim();
  const receipts = version ? receiptsForVersion(version) : [];
  if (receipts.length < 2) {
    receiptsResult.textContent = '本机需要先取回同一版本的两份实际原回执。';
    return;
  }
  receipts.forEach(receipt => downloadReceipt(receipt));
  receiptsResult.textContent = `已下载 ${receipts.length} 份实际原回执。`;
});

window.addEventListener('storage', () => {
  if (lookup) {
    lookup = successorLookup(lookup.version);
    renderLookup();
  }
});

const requested = new URLSearchParams(location.search).get('version');
if (requested) {
  versionInput.value = requested;
  lookup = successorLookup(requested);
  renderLookup();
} else {
  showContinue();
}
