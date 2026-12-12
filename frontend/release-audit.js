import {
  availableReleases, downloadReceipt, findRegistration, issueReceipt, receiptFor, receiptsForVersion, releaseRegistrations,
} from './release-evidence.js';
import { formatPosition, locateFrame, readReleaseDirectory } from './release-package.js';
import { createReview, downloadReview } from './maintenance-store.js';
import { compareReader, recheckReader } from './release-comparison.js';
import { fetchCabinetDirectory, fetchCabinetOrder } from './release-media-cabinet.js';
import { readMediaOrder } from './release-media-store.js';
import {
  acceptedSuccessorIntake, completeSuccessorIntake, importRegistrations, readSuccessorMaterial,
  stageSuccessorIntake, successorRegistrationSummary,
} from './successor-intake-store.js';

const publicInput = document.querySelector('#public-directory');
const cabinetSite = document.querySelector('#audit-cabinet-site');
const loadCabinet = document.querySelector('#audit-cabinet-load');
const supportInput = document.querySelector('#support-directory');
const publicResult = document.querySelector('#public-result');
const supportResult = document.querySelector('#support-result');
const frameResult = document.querySelector('#frame-result');
const receiptResult = document.querySelector('#receipt-result');
const fileList = document.querySelector('#public-files');
const scriptPath = document.querySelector('#script-path');
const approve = document.querySelector('#approve');
const download = document.querySelector('#download-receipt');
const downloadMaintenance = document.querySelector('#download-maintenance-review');
const generateForm = document.querySelector('#locate-frame');
const comparisonInput = document.querySelector('#comparison-directory');
const comparisonResult = document.querySelector('#comparison-result');
const comparisonChanges = document.querySelector('#comparison-changes');
const recheckForm = document.querySelector('#comparison-recheck');
const readerAddress = document.querySelector('#comparison-reader-url');
const recheckButton = document.querySelector('#comparison-run');
const recheckResult = document.querySelector('#comparison-recheck-result');
const comparisonPreview = document.querySelector('#comparison-preview');
const registrationSelect = document.querySelector('#audit-registration');
const successorFile = document.querySelector('#successor-material');
const successorButtons = document.querySelector('#successor-actions');
const successorResult = document.querySelector('#successor-result');

let publication;
let diagnostics;
let receipt;
let maintenanceReview;
let locationAttempt = 0;
let publicSelection = 0;
let supportSelection = 0;
let reference;
let referenceSelection = 0;
let comparisonAttempt = 0;
let recheckAttempt = 0;
let comparisonPending = false;
let readerRecheckNeeded = false;
let readerRechecked = false;
let successorMaterial;

function clearLocation() {
  locationAttempt += 1;
  maintenanceReview = undefined;
  downloadMaintenance.disabled = true;
  frameResult.textContent = '';
}

function showOptions() {
  const paths = publication ? [...publication.files.keys()].filter(path => path.endsWith('.js')) : [];
  scriptPath.replaceChildren(...paths.map(path => new Option(path, path)));
}

function registrationLine(version) {
  const reference = successorRegistrationSummary(version);
  return reference ? `原发布登记 ${reference['稿件标识'] || reference.id}。` : '';
}

// 同名多笔登记时由签发席明确选中本次要挂接的原登记；未选中则不硬挂。
function selectedReference() {
  const value = registrationSelect.value;
  if (!value) return undefined;
  try {
    return JSON.parse(value);
  } catch {
    return undefined;
  }
}

function showRegistrations() {
  const version = publication?.manifest.version;
  const previous = registrationSelect.value;
  const rows = version ? releaseRegistrations(version) : [];
  registrationSelect.replaceChildren(new Option('不指定（仅在唯一候选时挂接）', ''),
    ...rows.map(row => {
      const reference = { id: Number(row.id), 发布版本: String(row['发布版本'] ?? ''),
        稿件标识: String(row['稿件标识'] ?? ''), 资源清单: String(row['资源清单'] ?? '') };
      if (typeof row.buildId === 'string' && /^[a-f\d]{64}$/.test(row.buildId)) {
        reference.buildId = row.buildId;
        if (typeof row['签发时刻'] === 'string') reference.签发时刻 = row['签发时刻'];
      }
      const state = reference.buildId ? `已签发 ${reference.buildId.slice(0, 8)}` : '未签发';
      const label = `${reference['稿件标识'] || reference.id} · ${reference['资源清单'] || '—'} · ${state}`;
      return new Option(label, JSON.stringify(reference));
    }));
  if (Array.from(registrationSelect.options).some(option => option.value === previous)) {
    registrationSelect.value = previous;
  }
}

registrationSelect.addEventListener('change', updateApproval);

function updateApproval() {
  if (!publication) {
    approve.disabled = true;
    return;
  }
  const { version, buildId } = publication.manifest;
  // 接班设备可能只有接班材料或原回执而没有整版本台账：
  // 已签发的构建可直接重下原回执；未签发的构建须先有对应的原发布登记。
  const registered = Boolean(receiptFor(version, buildId)) || availableReleases().has(version)
    || Boolean(acceptedSuccessorIntake(version, buildId)) || Boolean(successorRegistrationSummary(version));
  const chosen = selectedReference();
  const conflict = Boolean(chosen?.buildId && chosen.buildId !== buildId);
  approve.disabled = !registered || conflict || comparisonPending || (readerRecheckNeeded && !readerRechecked);
  if (conflict) {
    receiptResult.textContent = '所选原发布登记对应另一份构建，不能用于本次签发。请改选或重新登记。';
  }
}

function clearRecheck() {
  recheckAttempt += 1;
  readerRechecked = false;
  recheckButton.disabled = false;
  recheckResult.textContent = '';
  comparisonPreview.replaceChildren();
}

async function updateComparison() {
  const attempt = ++comparisonAttempt;
  clearRecheck();
  comparisonPending = Boolean(comparisonInput.files.length);
  readerRecheckNeeded = false;
  recheckForm.hidden = true;
  comparisonChanges.replaceChildren();
  updateApproval();
  if (!reference) return;
  if (!publication) {
    comparisonResult.textContent = '参考公开目录已核对，请选择候选公开目录。';
    return;
  }
  try {
    const changes = await compareReader(reference, publication);
    if (attempt !== comparisonAttempt) return;
    comparisonPending = false;
    readerRecheckNeeded = changes.length > 0;
    comparisonChanges.replaceChildren(...changes.map(({ path, change }) => {
      const item = document.createElement('li');
      item.textContent = `${change} ${path}`;
      return item;
    }));
    comparisonResult.textContent = readerRecheckNeeded
      ? '读者入口文件有变化，候选需完成补验后才能签发。' : '读者入口文件无变化，可以按原流程签发。';
    recheckForm.hidden = !readerRecheckNeeded;
  } catch {
    if (attempt !== comparisonAttempt) return;
    comparisonResult.textContent = '无法对照两份公开目录，请重新选入。';
  }
  updateApproval();
}

comparisonInput.addEventListener('change', async () => {
  const selected = ++referenceSelection;
  reference = undefined;
  comparisonResult.textContent = comparisonInput.files.length ? '正在核对参考公开目录。' : '';
  void updateComparison();
  if (!comparisonInput.files.length) return;
  try {
    const verified = await readReleaseDirectory(comparisonInput.files, 'public');
    if (selected !== referenceSelection) return;
    reference = verified;
    await updateComparison();
  } catch (error) {
    if (selected === referenceSelection) comparisonResult.textContent = error.message;
  }
});

readerAddress.addEventListener('input', () => {
  clearRecheck();
  updateApproval();
});

recheckForm.addEventListener('submit', async event => {
  event.preventDefault();
  if (!readerRecheckNeeded || !publication) return;
  clearRecheck();
  const attempt = recheckAttempt;
  const preview = document.createElement('div');
  comparisonPreview.replaceChildren(preview);
  recheckButton.disabled = true;
  recheckResult.textContent = '正在核对候选公开文件并打开实际读者页。';
  updateApproval();
  try {
    await recheckReader(publication, readerAddress.value.trim(), preview);
    if (attempt !== recheckAttempt) return;
    readerRechecked = true;
    recheckResult.textContent = '候选读者页已实际启动，补验通过。';
  } catch (error) {
    if (attempt !== recheckAttempt) return;
    recheckResult.textContent = error.message;
  }
  recheckButton.disabled = false;
  updateApproval();
});

async function selectPublication(readFiles) {
  const selected = ++publicSelection;
  clearLocation();
  publication = undefined;
  receipt = undefined;
  approve.disabled = true;
  download.disabled = true;
  receiptResult.textContent = '';
  fileList.replaceChildren();
  showOptions();
  void updateComparison();
  try {
    const selection = await readFiles();
    if (selected !== publicSelection || !selection.length) return;
    const verified = await readReleaseDirectory(selection, 'public');
    if (selected !== publicSelection) return;
    publication = verified;
    const { version, buildId, files } = verified.manifest;
    publicResult.textContent = `${version} 已核对 ${files.length} 个公开文件。`;
    fileList.replaceChildren(...files.map(entry => {
      const item = document.createElement('li');
      item.textContent = entry.path;
      return item;
    }));
    showOptions();
    showRegistrations();
    const registered = Boolean(receiptFor(version, buildId)) || availableReleases().has(version)
      || Boolean(acceptedSuccessorIntake(version, buildId)) || Boolean(successorRegistrationSummary(version));
    if (!registered) receiptResult.textContent = '请先在发布列表登记该版本，或在接班材料接收处登记原发布登记。';
    void updateComparison();
    const previous = receiptFor(version, buildId);
    if (previous) {
      receipt = previous;
      download.disabled = false;
      receiptResult.textContent = `${version} 这份构建已于 ${previous.issuedAt} 实际签发，可重下原回执。${registrationLine(version)}`;
    } else if (receiptsForVersion(version).length) {
      receiptResult.textContent = `本机已签发 ${version} 的另一份构建；这份公开目录尚未签发。`;
    }
  } catch (error) {
    if (selected === publicSelection) publicResult.textContent = error.message;
  }
}

publicInput.addEventListener('change', () => selectPublication(() => publicInput.files));
loadCabinet.addEventListener('click', () => {
  const site = cabinetSite.value.trim();
  if (!site) {
    publicResult.textContent = '请输入接班介质柜站点。';
    return;
  }
  return selectPublication(async () => {
    const order = readMediaOrder(await fetchCabinetOrder(site));
    if (order.site !== site || order.formatVersion !== 2) throw new Error('请读取本站公开介质柜。');
    return fetchCabinetDirectory(order);
  });
});

supportInput.addEventListener('change', async () => {
  const selected = ++supportSelection;
  diagnostics = undefined;
  clearLocation();
  try {
    const verified = await readReleaseDirectory(supportInput.files, 'support');
    if (selected !== supportSelection) return;
    diagnostics = verified;
    supportResult.textContent = `${verified.manifest.version} 已读取 ${verified.files.size} 份调试映射。`;
  } catch (error) {
    if (selected === supportSelection) supportResult.textContent = error.message;
  }
});

approve.addEventListener('click', () => {
  updateApproval();
  if (approve.disabled) return;
  const { version, buildId } = publication.manifest;
  const intake = acceptedSuccessorIntake(version, buildId);
  const reference = intake?.registration ?? selectedReference() ?? findRegistration(version, buildId);
  const existing = receiptFor(version, buildId);
  receipt = issueReceipt(publication.manifest, reference);
  receiptResult.textContent = existing
    ? `${receipt.version} 这份构建已于 ${receipt.issuedAt} 实际签发，沿用原签发时刻。`
    : `${receipt.version} 公开验收已签发。`;
  download.disabled = false;
});

download.addEventListener('click', () => downloadReceipt(receipt));

// ===== 接班材料接收 =====
function showSuccessorActions() {
  successorButtons.replaceChildren();
  if (!successorMaterial) return;
  const material = successorMaterial;
  const version = material.receipt?.version ?? material.registration?.['发布版本'] ?? '';
  if (material.kind === 'intake') {
    const staged = document.createElement('button');
    staged.type = 'button';
    staged.textContent = '登记本窗口接收的待办';
    staged.addEventListener('click', () => {
      try {
        const record = stageSuccessorIntake(material.material);
        successorResult.textContent = `${version} 的接班材料已登记待办（${record.from}，${record.deliveredAt}）。` +
          ' 本窗口接收结果尚未确认，请在同一窗口重新选入这份材料完成补核。';
        showSuccessorActions();
      } catch (error) {
        successorResult.textContent = error.message;
      }
    });
    successorButtons.append(staged);
    const complete = document.createElement('button');
    complete.type = 'button';
    complete.textContent = '凭原材料补核并确认接收';
    complete.addEventListener('click', () => {
      try {
        const record = completeSuccessorIntake(material.material);
        successorResult.textContent = `${version} 的接班材料已补核，接收时间 ${record.acceptedAt}。` +
          ` 原签发时刻固定为 ${material.material.receipt?.issuedAt ?? '尚未签发'}。`;
        showSuccessorActions();
      } catch (error) {
        successorResult.textContent = error.message;
      }
    });
    successorButtons.append(complete);
  }
  if (material.kind === 'receipt') {
    const line = document.createElement('p');
    line.textContent = `${material.receipt.version} 原公开回执已于 ${material.receipt.issuedAt} 实际签发。` +
      ' 接收设备须真实核对同一构建的公开目录后再签发本站验收。';
    successorButtons.append(line);
    const adopt = document.createElement('button');
    adopt.type = 'button';
    adopt.textContent = '登记原公开回执到本机';
    adopt.addEventListener('click', async () => {
      try {
        const { importReceipt } = await import('./release-evidence.js');
        const record = importReceipt(material.receipt);
        successorResult.textContent = `${record.version} 的原公开回执已登记，原签发时刻 ${record.issuedAt}。`;
      } catch (error) {
        successorResult.textContent = error.message;
      }
    });
    successorButtons.append(adopt);
  }
  if (material.kind === 'registrations') {
    const line = document.createElement('p');
    line.textContent = `原发布登记材料含 ${material.registrations.length} 笔登记。` +
      ' 导入只登记原发布信息，不改变本机已有的签发状态。';
    successorButtons.append(line);
    const adopt = document.createElement('button');
    adopt.type = 'button';
    adopt.textContent = '登记原发布登记材料到本机发布列表';
    adopt.addEventListener('click', () => {
      try {
        const rows = importRegistrations(material.registrations);
        successorResult.textContent = `已登记 ${rows.length} 笔原发布登记（${version}）。`;
      } catch (error) {
        successorResult.textContent = error.message;
      }
    });
    successorButtons.append(adopt);
  }
  if (material.kind === 'registration') {
    const line = document.createElement('p');
    line.textContent = `${version} 原发布登记 ${material.registration['稿件标识'] || material.registration.id}。` +
      ' 尚未实际签发的登记不能被当成已签发；请用同一构建的公开目录完成第一次签发。';
    successorButtons.append(line);
    const adopt = document.createElement('button');
    adopt.type = 'button';
    adopt.textContent = '登记原发布登记到本机发布列表';
    adopt.addEventListener('click', async () => {
      try {
        const { registerLocalRelease } = await import('./successor-intake-store.js');
        const row = registerLocalRelease(material.registration);
        successorResult.textContent = `${version} 的原发布登记 ${row['稿件标识'] || row.id} 已写入本机发布列表。`;
      } catch (error) {
        successorResult.textContent = error.message;
      }
    });
    successorButtons.append(adopt);
  }
}

successorFile.addEventListener('change', async () => {
  const file = successorFile.files[0];
  successorMaterial = undefined;
  successorResult.textContent = '';
  showSuccessorActions();
  if (!file) return;
  try {
    const text = await file.text();
    if (successorFile.files[0] !== file) return;
    const parsed = readSuccessorMaterial(text);
    successorMaterial = parsed;
    successorResult.textContent = '已读取接班材料，请选择接收动作。';
    showSuccessorActions();
  } catch (error) {
    if (successorFile.files[0] === file) successorResult.textContent = error.message;
  }
});

generateForm.addEventListener('input', clearLocation);
generateForm.addEventListener('submit', async event => {
  event.preventDefault();
  clearLocation();
  const attempt = locationAttempt;
  const selectedPublication = publication;
  const script = scriptPath.value;
  const line = document.querySelector('#generated-line').valueAsNumber;
  const column = document.querySelector('#generated-column').valueAsNumber;
  try {
    const position = await locateFrame(selectedPublication, diagnostics, script, line, column);
    if (attempt !== locationAttempt) return;
    frameResult.textContent = formatPosition(position);
    if (position) {
      maintenanceReview = createReview(selectedPublication.manifest, script, line, column, position);
      downloadMaintenance.disabled = false;
    }
  } catch (error) {
    if (attempt === locationAttempt) frameResult.textContent = error.message;
  }
});

downloadMaintenance.addEventListener('click', () => {
  if (maintenanceReview) downloadReview(maintenanceReview);
});
