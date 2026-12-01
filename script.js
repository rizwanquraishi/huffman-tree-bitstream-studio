'use strict';

const samples = {
  mississippi: 'MISSISSIPPI',
  banana: 'BANANA',
  phrase: 'TO BE OR NOT TO BE'
};

const elements = {
  sourceText: document.getElementById('sourceText'),
  characterCount: document.getElementById('characterCount'),
  frequencyBody: document.getElementById('frequencyBody'),
  symbolCount: document.getElementById('symbolCount'),
  codeBody: document.getElementById('codeBody'),
  codeCount: document.getElementById('codeCount'),
  treeSvg: document.getElementById('treeSvg'),
  treeEmpty: document.getElementById('treeEmpty'),
  treeSummary: document.getElementById('treeSummary'),
  treeDepth: document.getElementById('treeDepth'),
  bitstreamBox: document.getElementById('bitstreamBox'),
  bitCount: document.getElementById('bitCount'),
  groupHint: document.getElementById('groupHint'),
  groupBits: document.getElementById('groupBits'),
  decoderInput: document.getElementById('decoderInput'),
  decodeStatus: document.getElementById('decodeStatus'),
  decodedText: document.getElementById('decodedText'),
  decodeMessage: document.getElementById('decodeMessage'),
  originalBits: document.getElementById('originalBits'),
  compressedBits: document.getElementById('compressedBits'),
  spaceSaved: document.getElementById('spaceSaved'),
  savingsCaption: document.getElementById('savingsCaption'),
  averageLength: document.getElementById('averageLength'),
  copyBits: document.getElementById('copyBits'),
  buildButton: document.getElementById('buildButton'),
  clearInput: document.getElementById('clearInput'),
  helpButton: document.getElementById('helpButton'),
  guideModal: document.getElementById('guideModal'),
  closeGuide: document.getElementById('closeGuide'),
  gotItButton: document.getElementById('gotItButton')
};

let currentResult = null;
let currentRawBits = '';
let previousFocus = null;

class MinHeap {
  constructor(compare) {
    this.items = [];
    this.compare = compare;
  }

  get size() {
    return this.items.length;
  }

  push(value) {
    this.items.push(value);
    let index = this.items.length - 1;
    while (index > 0) {
      const parent = Math.floor((index - 1) / 2);
      if (this.compare(this.items[index], this.items[parent]) >= 0) break;
      [this.items[index], this.items[parent]] = [this.items[parent], this.items[index]];
      index = parent;
    }
  }

  pop() {
    if (this.items.length === 0) return null;
    const minimum = this.items[0];
    const last = this.items.pop();
    if (this.items.length > 0) {
      this.items[0] = last;
      this.siftDown(0);
    }
    return minimum;
  }

  siftDown(start) {
    let index = start;
    while (true) {
      const left = index * 2 + 1;
      const right = left + 1;
      let smallest = index;
      if (left < this.items.length && this.compare(this.items[left], this.items[smallest]) < 0) smallest = left;
      if (right < this.items.length && this.compare(this.items[right], this.items[smallest]) < 0) smallest = right;
      if (smallest === index) return;
      [this.items[index], this.items[smallest]] = [this.items[smallest], this.items[index]];
      index = smallest;
    }
  }
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[character]);
}

function displayCharacter(character) {
  if (character === ' ') return 'SPACE';
  if (character === '\n') return 'NEWLINE';
  if (character === '\r') return 'CR';
  if (character === '\t') return 'TAB';
  if (character === '\u00a0') return 'NBSP';
  return character;
}

function countCharacters(text) {
  const frequencies = new Map();
  for (const character of Array.from(text)) {
    frequencies.set(character, (frequencies.get(character) || 0) + 1);
  }
  return frequencies;
}

function compareNodes(a, b) {
  return a.frequency - b.frequency || a.order - b.order;
}

function buildHuffmanTree(frequencies) {
  let order = 0;
  let nodeId = 0;
  const heap = new MinHeap(compareNodes);

  for (const [character, frequency] of frequencies) {
    heap.push({
      id: nodeId++,
      character,
      frequency,
      order: order++,
      left: null,
      right: null,
      isLeaf: true
    });
  }

  while (heap.size > 1) {
    const left = heap.pop();
    const right = heap.pop();
    heap.push({
      id: nodeId++,
      character: null,
      frequency: left.frequency + right.frequency,
      order: order++,
      left,
      right,
      isLeaf: false
    });
  }

  return heap.pop();
}

function createCodeMap(root) {
  const codes = new Map();
  const depths = new Map();

  function walk(node, path, depth) {
    if (!node) return;
    if (node.isLeaf) {
      const code = path || '0';
      codes.set(node.character, code);
      depths.set(node.character, code.length);
      return;
    }
    walk(node.left, `${path}0`, depth + 1);
    walk(node.right, `${path}1`, depth + 1);
  }

  walk(root, '', 0);
  return { codes, depths };
}

function getTreeDepth(root) {
  if (!root) return 0;
  if (root.isLeaf) return 0;
  return 1 + Math.max(getTreeDepth(root.left), getTreeDepth(root.right));
}

function encodeText(text, codes) {
  let output = '';
  for (const character of Array.from(text)) {
    const code = codes.get(character);
    if (code === undefined) throw new Error('A character is missing from the code table.');
    output += code;
  }
  return output;
}

function decodeBits(bits, root) {
  const cleanBits = bits.replace(/\s/g, '');
  if (!root) return { valid: false, text: '', message: 'Build a tree before decoding a bitstream.' };
  if (cleanBits.length === 0) return { valid: true, text: '', message: 'The bitstream is empty.' };

  if (root.isLeaf) {
    let decoded = '';
    for (let index = 0; index < cleanBits.length; index += 1) {
      const bit = cleanBits[index];
      if (bit !== '0') {
        return { valid: false, text: decoded, message: `Invalid bit at position ${index + 1}. This tree only has code 0.` };
      }
      decoded += root.character;
    }
    return { valid: true, text: decoded, message: `Decoded ${cleanBits.length} character${cleanBits.length === 1 ? '' : 's'} successfully.` };
  }

  let node = root;
  let decoded = '';
  for (let index = 0; index < cleanBits.length; index += 1) {
    const bit = cleanBits[index];
    if (bit !== '0' && bit !== '1') {
      return { valid: false, text: decoded, message: `Invalid character at bit position ${index + 1}. Only 0 and 1 are accepted.` };
    }

    node = bit === '0' ? node.left : node.right;
    if (!node) {
      return { valid: false, text: decoded, message: `No matching branch for bit ${index + 1} (${bit}).` };
    }

    if (node.isLeaf) {
      decoded += node.character;
      node = root;
    }
  }

  if (node !== root) {
    return { valid: false, text: decoded, message: 'Incomplete code at the end of the bitstream. Add the remaining bit(s).' };
  }

  return { valid: true, text: decoded, message: `Decoded ${Array.from(decoded).length} character${Array.from(decoded).length === 1 ? '' : 's'} successfully.` };
}

function calculateOriginalBits(text) {
  return new TextEncoder().encode(text).length * 8;
}

function renderFrequencyTable(frequencies, totalCharacters) {
  const rows = [...frequencies.entries()].sort((a, b) => b[1] - a[1] || a[0].codePointAt(0) - b[0].codePointAt(0));
  elements.symbolCount.textContent = `${rows.length} SYMBOL${rows.length === 1 ? '' : 'S'}`;

  elements.frequencyBody.innerHTML = rows.map(([character, frequency]) => {
    const percentage = (frequency / totalCharacters) * 100;
    return `<tr>
      <td><span class="character-token" title="${escapeHTML(character)}">${escapeHTML(displayCharacter(character))}</span></td>
      <td class="frequency-number">${frequency}</td>
      <td><div class="share-cell"><span>${percentage.toFixed(1)}%</span><span class="share-track"><span style="width:${percentage.toFixed(2)}%"></span></span></div></td>
    </tr>`;
  }).join('');
}

function renderCodeTable(frequencies, codes) {
  const rows = [...frequencies.entries()].sort((a, b) => b[1] - a[1] || a[0].codePointAt(0) - b[0].codePointAt(0));
  elements.codeCount.textContent = `${rows.length} CODE${rows.length === 1 ? '' : 'S'}`;
  elements.codeBody.innerHTML = rows.map(([character, frequency]) => {
    const code = codes.get(character);
    return `<tr>
      <td><span class="character-token" title="${escapeHTML(character)}">${escapeHTML(displayCharacter(character))}</span></td>
      <td class="frequency-number">${frequency}</td>
      <td><span class="code-bits">${code}</span></td>
      <td class="bit-length">${code.length}</td>
    </tr>`;
  }).join('');
}

function svgElement(name, attributes = {}, content = '') {
  const attrs = Object.entries(attributes).map(([key, value]) => `${key}="${escapeHTML(value)}"`).join(' ');
  return `<${name} ${attrs}>${content}</${name}>`;
}

function renderTree(root, symbolCount) {
  if (!root) {
    elements.treeSvg.classList.remove('is-visible');
    elements.treeEmpty.hidden = false;
    elements.treeSvg.innerHTML = '';
    return;
  }

  const leafNodes = [];
  const allNodes = [];
  function collect(node, depth) {
    allNodes.push({ node, depth });
    if (node.isLeaf) leafNodes.push({ node, depth });
    else {
      collect(node.left, depth + 1);
      collect(node.right, depth + 1);
    }
  }
  collect(root, 0);

  const maxDepth = getTreeDepth(root);
  const width = Math.max(440, leafNodes.length * 116 + 100);
  const height = Math.max(240, maxDepth * 92 + 130);
  const marginX = 48;
  const usableWidth = width - marginX * 2;
  const leafX = new Map();
  leafNodes.forEach((entry, index) => {
    const x = leafNodes.length === 1 ? width / 2 : marginX + (usableWidth * index) / (leafNodes.length - 1);
    leafX.set(entry.node.id, x);
  });

  const positions = new Map();
  const nodeRadius = symbolCount > 12 ? 15 : 18;
  const leafPositions = new Map();

  function position(node, depth) {
    const y = 52 + depth * 92;
    let x;
    if (node.isLeaf) {
      x = leafX.get(node.id);
      leafPositions.set(node.id, { x, y });
    } else {
      const left = position(node.left, depth + 1);
      const right = position(node.right, depth + 1);
      x = (left.x + right.x) / 2;
    }
    positions.set(node.id, { x, y });
    return { x, y };
  }
  position(root, 0);

  let markup = '';
  for (const { node } of allNodes) {
    if (node.isLeaf) continue;
    const parent = positions.get(node.id);
    for (const [child, bit, edgeClass] of [[node.left, '0', 'edge-zero'], [node.right, '1', 'edge-one']]) {
      const childPosition = positions.get(child.id);
      const startY = parent.y + nodeRadius;
      const endY = childPosition.y - nodeRadius;
      const middleY = (startY + endY) / 2;
      const middleX = (parent.x + childPosition.x) / 2;
      markup += svgElement('path', {
        d: `M ${parent.x} ${startY} L ${childPosition.x} ${endY}`,
        class: `tree-edge ${edgeClass}`
      });
      markup += svgElement('text', { x: middleX + (bit === '0' ? -9 : 9), y: middleY - 2, class: 'tree-edge-label' }, bit);
    }
  }

  for (const { node, depth } of allNodes) {
    const point = positions.get(node.id);
    const isLeaf = node.isLeaf;
    const charLabel = isLeaf ? displayCharacter(node.character) : '';
    const label = isLeaf ? (charLabel.length > 8 ? `${charLabel.slice(0, 7)}…` : charLabel) : '';
    const title = isLeaf
      ? `${charLabel} · frequency ${node.frequency}`
      : `Combined node · frequency ${node.frequency}`;

    markup += `<g>
      <title>${escapeHTML(title)}</title>
      ${svgElement('circle', { cx: point.x, cy: point.y, r: nodeRadius, class: isLeaf ? 'tree-node-leaf' : 'tree-node-parent' })}
      ${svgElement('text', { x: point.x, y: point.y + (isLeaf ? -1 : 0), class: isLeaf ? 'tree-leaf-char' : 'tree-node-frequency' }, isLeaf ? escapeHTML(label) : node.frequency)}
      ${isLeaf ? svgElement('text', { x: point.x, y: point.y + 33, class: 'tree-node-caption' }, `FREQ ${node.frequency}`) : ''}
      ${!isLeaf ? svgElement('text', { x: point.x, y: point.y + 31, class: 'tree-node-caption' }, `LEVEL ${depth}`) : ''}
    </g>`;
  }

  elements.treeSvg.setAttribute('viewBox', `0 0 ${width} ${height}`);
  elements.treeSvg.setAttribute('width', width);
  elements.treeSvg.setAttribute('height', height);
  elements.treeSvg.innerHTML = markup;
  elements.treeSvg.classList.add('is-visible');
  elements.treeEmpty.hidden = true;
  elements.treeSummary.textContent = `${symbolCount} LEAF${symbolCount === 1 ? '' : 'S'} · ${allNodes.length} NODES`;
  elements.treeDepth.textContent = `MAX DEPTH ${maxDepth}`;
}

function renderBitstream(rawBits) {
  if (!rawBits) {
    elements.bitstreamBox.innerHTML = '<span class="bitstream-placeholder">The encoded bitstream is empty.</span>';
    elements.bitCount.textContent = '0 BITS';
    elements.groupHint.textContent = elements.groupBits.checked ? 'GROUPED INTO 8-BIT CHUNKS' : 'CONTINUOUS BITSTREAM';
    return;
  }

  if (elements.groupBits.checked) {
    const chunks = rawBits.match(/.{1,8}/g) || [];
    elements.bitstreamBox.innerHTML = chunks.map((chunk) => `<span class="bitstream-group">${chunk}</span>`).join(' ');
    elements.groupHint.textContent = 'GROUPED INTO 8-BIT CHUNKS';
  } else {
    elements.bitstreamBox.textContent = rawBits;
    elements.groupHint.textContent = 'CONTINUOUS BITSTREAM';
  }
  elements.bitCount.textContent = `${rawBits.length.toLocaleString()} BITS`;
}

function updateStatistics(text, rawBits) {
  const original = calculateOriginalBits(text);
  const compressed = rawBits.length;
  const characterCount = Array.from(text).length;
  const difference = original === 0 ? 0 : ((original - compressed) / original) * 100;

  elements.originalBits.innerHTML = `${original.toLocaleString()}<small> bits</small>`;
  elements.compressedBits.innerHTML = `${compressed.toLocaleString()}<small> bits</small>`;
  elements.spaceSaved.innerHTML = `${difference.toFixed(1)}<small>%</small>`;
  elements.averageLength.innerHTML = `${(characterCount ? compressed / characterCount : 0).toFixed(2)}<small> bits / char</small>`;

  const savingsCard = elements.spaceSaved.closest('.stat-card');
  savingsCard.classList.toggle('negative', difference < 0);
  elements.savingsCaption.textContent = difference >= 0
    ? 'Fewer bits than the UTF-8 baseline'
    : 'Additional bits vs. the UTF-8 baseline';
}

function setDecodeResult(result) {
  elements.decodeStatus.className = `decode-status ${result.valid ? 'valid' : 'invalid'}`;
  elements.decodeStatus.textContent = result.valid ? 'VALID' : 'INVALID';
  elements.decodedText.textContent = result.text || (result.valid ? '(empty message)' : 'No complete output');
  elements.decodeMessage.className = `decode-message${result.valid ? '' : ' error'}`;
  elements.decodeMessage.textContent = result.message;
}

function updateDecoder() {
  if (!currentResult) {
    elements.decodeStatus.className = 'decode-status idle';
    elements.decodeStatus.textContent = 'WAITING';
    elements.decodedText.textContent = 'Decoded text will show here.';
    elements.decodeMessage.className = 'decode-message';
    elements.decodeMessage.textContent = 'Build a tree before decoding a bitstream.';
    return;
  }
  const result = decodeBits(elements.decoderInput.value, currentResult.root);
  setDecodeResult(result);
}

function buildStudio() {
  const text = elements.sourceText.value;
  const characters = Array.from(text);
  elements.characterCount.textContent = `${characters.length.toLocaleString()} character${characters.length === 1 ? '' : 's'}`;

  if (characters.length === 0) {
    currentResult = null;
    currentRawBits = '';
    elements.frequencyBody.innerHTML = '<tr><td class="empty-cell" colspan="3">Enter text to calculate character frequencies.</td></tr>';
    elements.codeBody.innerHTML = '<tr><td colspan="4" class="empty-cell">Your codes will appear here.</td></tr>';
    elements.symbolCount.textContent = '0 SYMBOLS';
    elements.codeCount.textContent = '0 CODES';
    elements.treeSummary.textContent = 'AWAITING INPUT';
    elements.treeDepth.textContent = 'MAX DEPTH —';
    elements.treeSvg.innerHTML = '';
    elements.treeSvg.classList.remove('is-visible');
    elements.treeEmpty.hidden = false;
    elements.bitstreamBox.innerHTML = '<span class="bitstream-placeholder">Your encoded bitstream will appear here.</span>';
    elements.bitCount.textContent = '0 BITS';
    elements.originalBits.innerHTML = '—<small> bits</small>';
    elements.compressedBits.innerHTML = '—<small> bits</small>';
    elements.spaceSaved.innerHTML = '—<small>%</small>';
    elements.averageLength.innerHTML = '—<small> bits / char</small>';
    elements.savingsCaption.textContent = 'Compared with UTF-8 baseline';
    elements.spaceSaved.closest('.stat-card').classList.remove('negative');
    elements.decoderInput.value = '';
    elements.copyBits.disabled = true;
    updateDecoder();
    return;
  }

  const frequencies = countCharacters(text);
  const root = buildHuffmanTree(frequencies);
  const { codes, depths } = createCodeMap(root);
  const rawBits = encodeText(text, codes);

  currentResult = { frequencies, root, codes, depths, text };
  currentRawBits = rawBits;

  renderFrequencyTable(frequencies, characters.length);
  renderCodeTable(frequencies, codes);
  renderTree(root, frequencies.size);
  renderBitstream(rawBits);
  updateStatistics(text, rawBits);

  elements.decoderInput.value = rawBits;
  elements.copyBits.disabled = false;
  updateDecoder();
}

function setSample(sampleName) {
  const sample = samples[sampleName];
  if (!sample) return;
  elements.sourceText.value = sample;
  document.querySelectorAll('.preset-button').forEach((button) => {
    button.classList.toggle('active', button.dataset.sample === sampleName);
  });
  buildStudio();
}

async function copyBitstream() {
  if (!currentRawBits) return;
  try {
    await navigator.clipboard.writeText(currentRawBits);
    elements.copyBits.innerHTML = '<span>✓</span> Copied';
  } catch (error) {
    const temporary = document.createElement('textarea');
    temporary.value = currentRawBits;
    temporary.style.position = 'fixed';
    temporary.style.opacity = '0';
    document.body.appendChild(temporary);
    temporary.select();
    const copied = document.execCommand('copy');
    temporary.remove();
    elements.copyBits.innerHTML = copied ? '<span>✓</span> Copied' : '<span>!</span> Copy failed';
  }
  window.setTimeout(() => {
    elements.copyBits.innerHTML = '<span>▣</span> Copy bits';
  }, 1400);
}

function openGuide() {
  previousFocus = document.activeElement;
  elements.guideModal.hidden = false;
  elements.closeGuide.focus();
}

function closeGuide() {
  elements.guideModal.hidden = true;
  if (previousFocus && typeof previousFocus.focus === 'function') previousFocus.focus();
}

function handleModalKeydown(event) {
  if (event.key === 'Escape' && !elements.guideModal.hidden) {
    closeGuide();
  }
}

document.querySelectorAll('.preset-button').forEach((button) => {
  button.addEventListener('click', () => setSample(button.dataset.sample));
});

elements.buildButton.addEventListener('click', () => {
  document.querySelectorAll('.preset-button').forEach((button) => button.classList.remove('active'));
  buildStudio();
});

elements.sourceText.addEventListener('input', () => {
  document.querySelectorAll('.preset-button').forEach((button) => button.classList.remove('active'));
  buildStudio();
});

elements.clearInput.addEventListener('click', () => {
  elements.sourceText.value = '';
  document.querySelectorAll('.preset-button').forEach((button) => button.classList.remove('active'));
  buildStudio();
  elements.sourceText.focus();
});

elements.groupBits.addEventListener('change', () => renderBitstream(currentRawBits));
elements.decoderInput.addEventListener('input', updateDecoder);
elements.copyBits.addEventListener('click', copyBitstream);
elements.helpButton.addEventListener('click', openGuide);
elements.closeGuide.addEventListener('click', closeGuide);
elements.gotItButton.addEventListener('click', closeGuide);
elements.guideModal.addEventListener('click', (event) => {
  if (event.target === elements.guideModal) closeGuide();
});
document.addEventListener('keydown', handleModalKeydown);

buildStudio();
