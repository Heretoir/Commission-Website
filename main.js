const REPO_OWNER = 'Heretoir';
const REPO_NAME = 'Comission-Website-tems';
const ARTIST_EMAIL = 'heaveninherarms@envs.net';

const artworkGrid = document.getElementById('artwork-grid');
const lightbox = document.getElementById('lightbox');
const lightboxImg = document.getElementById('lightbox-img');
const lightboxCaption = document.getElementById('lightbox-caption');
const lightboxClose = document.getElementById('lightbox-close');

// Load artworks from the GitHub repo
async function loadRepoMedia() {
  const imageExts = ['.png', '.jpg', '.jpeg', '.webp', '.gif'];
  let blobs = [];

  for (const branch of ['main', 'master']) {
    try {
      const res = await fetch(`https://api.github.com/repos/${REPO_OWNER}/${REPO_NAME}/git/trees/${branch}?recursive=1`);
      if (!res.ok) continue;
      const data = await res.json();
      blobs = (data.tree || []).filter(
        (item) => item.type === 'blob' && imageExts.some((ext) => item.path.toLowerCase().endsWith(ext))
      );
      if (blobs.length > 0) {
        blobs = blobs.map((b) => ({
          path: b.path,
          url: encodeURI(`https://raw.githubusercontent.com/${REPO_OWNER}/${REPO_NAME}/${branch}/${b.path}`)
        }));
        break;
      }
    } catch (_) {}
  }

  if (blobs.length === 0) {
    artworkGrid.innerHTML = `<div class="empty-note">No images found in <strong>${REPO_OWNER}/${REPO_NAME}</strong> yet. Upload your artwork images to display them here.</div>`;
    return;
  }

  const pieceTitles = [
    'Critter Duo Study',
    'Warm Embrace Sketch',
    'Kitsune Branch Study',
    'Night Riff Critter'
  ];

  artworkGrid.innerHTML = blobs
    .map((item, idx) => {
      const displayTitle = pieceTitles[idx] || `Sanctuary Piece #${idx + 1}`;
      return `
        <article class="art-card" data-url="${item.url}" data-title="${displayTitle}">
          <img src="${item.url}" alt="${displayTitle}" loading="lazy" onerror="this.closest('.art-card').style.display='none'" />
          <div class="art-meta">
            <span>${displayTitle}</span>
            <span class="art-tag">Shrine Piece</span>
          </div>
        </article>
      `;
    })
    .join('');

  artworkGrid.querySelectorAll('.art-card').forEach((card) => {
    card.addEventListener('click', () => {
      lightboxImg.src = card.dataset.url;
      lightboxCaption.textContent = card.dataset.title;
      lightbox.classList.add('open');
    });
  });
}

lightboxClose.addEventListener('click', () => lightbox.classList.remove('open'));
lightbox.addEventListener('click', (e) => {
  if (e.target === lightbox) lightbox.classList.remove('open');
});

loadRepoMedia();

// Price Calculator ($60 mini gacha base, $100 fullbody base, +$5 per tricky extra, $150 max)
const tierInputs = document.querySelectorAll('input[name="baseTier"]');
const extraCheckboxes = document.querySelectorAll('#extras-list input[type="checkbox"]');
const descInput = document.getElementById('idea-description');
const livePriceEl = document.getElementById('live-price');
const priceBreakdownEl = document.getElementById('price-breakdown');
const priceHiddenField = document.getElementById('calculated-price-field');

const TRICKY_KEYWORDS = [
  { key: 'wings', label: 'Wings', words: ['wing', 'wings', 'feathered', 'angel', 'bat wing'] },
  { key: 'armor', label: 'Armor / Gear', words: ['armor', 'armour', 'plate', 'helmet', 'weapon', 'sword', 'mech'] },
  { key: 'background', label: 'Detailed BG', words: ['background', 'scenery', 'temple', 'forest', 'landscape', 'city', 'shrine'] },
  { key: 'pattern', label: 'Complex Markings', words: ['pattern', 'markings', 'stripes', 'tattoo', 'intricate', 'lace', 'ornate'] },
  { key: 'props', label: 'Extra Props', words: ['prop', 'props', 'lantern', 'plush', 'staff', 'potion', 'accessory'] },
  { key: 'shading', label: 'Heavy Shading', words: ['render', 'rendered', 'heavy shading', 'lighting', 'glow'] },
  { key: 'character', label: 'Extra Character', words: ['two characters', 'extra character', 'couple', 'duo', 'pet'] }
];

function calculateQuote() {
  const selectedTier = document.querySelector('input[name="baseTier"]:checked')?.value || 'gacha';
  const basePrice = selectedTier === 'fullbody' ? 100 : 60;
  const tierLabel = selectedTier === 'fullbody' ? 'Fullbody ($100)' : 'Mini Gacha ($60)';

  const text = (descInput.value || '').toLowerCase();
  const activeExtras = new Set();

  extraCheckboxes.forEach((cb) => {
    const labelEl = cb.closest('.extra-chip');
    if (cb.checked) {
      activeExtras.add(cb.value);
      labelEl?.classList.add('checked');
    } else {
      labelEl?.classList.remove('checked');
    }
  });

  TRICKY_KEYWORDS.forEach((item) => {
    if (item.words.some((w) => text.includes(w))) {
      activeExtras.add(item.key);
    }
  });

  const extraCount = activeExtras.size;
  const rawTotal = basePrice + extraCount * 5;
  const finalTotal = Math.min(150, rawTotal);

  livePriceEl.textContent = `$${finalTotal}`;
  priceHiddenField.value = `$${finalTotal}`;

  const capNote = rawTotal > 150 ? ' (capped at $150 max)' : '';
  priceBreakdownEl.textContent =
    extraCount > 0
      ? `${tierLabel} + ${extraCount} tricky extra${extraCount > 1 ? 's' : ''} (+$${extraCount * 5})${capNote}`
      : `${tierLabel} • No tricky extras`;

  return { finalTotal, tierLabel, extraCount, activeExtras: Array.from(activeExtras) };
}

tierInputs.forEach((radio) => {
  radio.addEventListener('change', () => {
    document.querySelectorAll('.tier-pill').forEach((p) => p.classList.remove('active'));
    radio.closest('.tier-pill')?.classList.add('active');
    calculateQuote();
  });
});

extraCheckboxes.forEach((cb) => cb.addEventListener('change', calculateQuote));
descInput.addEventListener('input', calculateQuote);
calculateQuote();

// White Sketch Canvas with Color Swatches
const canvas = document.getElementById('sketch-canvas');
const ctx = canvas.getContext('2d');
const penBtn = document.getElementById('tool-pen');
const eraserBtn = document.getElementById('tool-eraser');
const clearBtn = document.getElementById('tool-clear');
const inkColorInput = document.getElementById('ink-color');
const brushSizeInput = document.getElementById('brush-size');
const colorDots = document.querySelectorAll('.color-dot');

function resetCanvasWhite() {
  ctx.save();
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.restore();
}
resetCanvasWhite();

let isDrawing = false;
let toolMode = 'pen';

function activatePenMode() {
  toolMode = 'pen';
  penBtn.classList.add('active');
  eraserBtn.classList.remove('active');
}

penBtn.addEventListener('click', activatePenMode);

eraserBtn.addEventListener('click', () => {
  toolMode = 'eraser';
  eraserBtn.classList.add('active');
  penBtn.classList.remove('active');
});

colorDots.forEach((dot) => {
  dot.addEventListener('click', () => {
    colorDots.forEach((d) => d.classList.remove('active'));
    dot.classList.add('active');
    inkColorInput.value = dot.dataset.ink;
    activatePenMode();
  });
});

inkColorInput.addEventListener('input', () => {
  colorDots.forEach((d) => d.classList.remove('active'));
  activatePenMode();
});

clearBtn.addEventListener('click', resetCanvasWhite);

function getCanvasPoint(e) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  return {
    x: (e.clientX - rect.left) * scaleX,
    y: (e.clientY - rect.top) * scaleY
  };
}

canvas.addEventListener('pointerdown', (e) => {
  isDrawing = true;
  const pt = getCanvasPoint(e);
  ctx.beginPath();
  ctx.moveTo(pt.x, pt.y);
});

canvas.addEventListener('pointermove', (e) => {
  if (!isDrawing) return;
  const pt = getCanvasPoint(e);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = Number(brushSizeInput.value) || 4;
  ctx.strokeStyle = toolMode === 'eraser' ? '#ffffff' : inkColorInput.value;
  ctx.lineTo(pt.x, pt.y);
  ctx.stroke();
});

window.addEventListener('pointerup', () => {
  isDrawing = false;
});

// File upload list preview
const refFilesInput = document.getElementById('ref-files');
const refFileListEl = document.getElementById('ref-file-list');

refFilesInput.addEventListener('change', () => {
  const files = Array.from(refFilesInput.files || []);
  refFileListEl.textContent =
    files.length > 0
      ? `Attached (${files.length}): ${files.map((f) => f.name).join(', ')}`
      : 'No reference files selected yet.';
});

// Build Commission Brief Document & Download
function buildBriefDocument() {
  const quote = calculateQuote();
  const clientName = document.getElementById('client-name').value.trim() || 'Anonymous';
  const clientEmail = document.getElementById('client-email').value.trim() || 'Not provided';
  const description = descInput.value.trim() || 'No description provided.';
  const files = Array.from(refFilesInput.files || []).map((f) => f.name);
  const sketchDataUrl = canvas.toDataURL('image/png');

  const docText = [
    '====================================================',
    'TEMPLE & CRITTER — COMMISSION BRIEF DOCUMENT',
    'Artist Inbox: ' + ARTIST_EMAIL,
    'Generated: ' + new Date().toISOString(),
    '====================================================',
    `Client: ${clientName} (${clientEmail})`,
    `Base Package: ${quote.tierLabel}`,
    `Tricky Extras (+$5 each, max $150): ${quote.activeExtras.length ? quote.activeExtras.join(', ') : 'None'}`,
    `Calculated Price: $${quote.finalTotal} (Max Cap: $150)`,
    `Uploaded References: ${files.length ? files.join(', ') : 'None'}`,
    '',
    '--- DESCRIPTION & STYLE NOTES ---',
    description,
    '',
    '--- SKETCH CANVAS PNG DATA URL ---',
    sketchDataUrl
  ].join('\n');

  return { docText, sketchDataUrl, clientName, finalTotal: quote.finalTotal };
}

document.getElementById('download-dossier-btn').addEventListener('click', () => {
  const { docText, sketchDataUrl, clientName } = buildBriefDocument();
  const safeName = (clientName || 'commission').toLowerCase().replace(/[^a-z0-9]+/g, '-');

  const textBlob = new Blob([docText], { type: 'text/plain;charset=utf-8' });
  const textUrl = URL.createObjectURL(textBlob);
  const aDoc = document.createElement('a');
  aDoc.href = textUrl;
  aDoc.download = `${safeName}-commission-brief.txt`;
  aDoc.click();
  URL.revokeObjectURL(textUrl);

  const aImg = document.createElement('a');
  aImg.href = sketchDataUrl;
  aImg.download = `${safeName}-sketch-canvas.png`;
  aImg.click();

  document.getElementById('status-message').textContent =
    'Downloaded your commission brief document (.txt) and sketch image (.png).';
});

// Form submit to heaveninherarms@envs.net
const formEl = document.getElementById('commission-form');
const statusMsgEl = document.getElementById('status-message');
const summaryField = document.getElementById('summary-report-field');
const canvasDataField = document.getElementById('canvas-data-field');

formEl.addEventListener('submit', async (e) => {
  e.preventDefault();
  const { docText, sketchDataUrl, finalTotal } = buildBriefDocument();
  summaryField.value = docText;
  canvasDataField.value = sketchDataUrl;

  statusMsgEl.textContent = `Sending brief ($${finalTotal}) to ${ARTIST_EMAIL}...`;

  try {
    const formData = new FormData(formEl);
    const res = await fetch(formEl.action, {
      method: 'POST',
      body: formData,
      headers: { Accept: 'application/json' }
    });

    if (res.ok) {
      statusMsgEl.textContent = `Sent! Your commission brief ($${finalTotal}) and sketch data were delivered to ${ARTIST_EMAIL}.`;
      formEl.reset();
      resetCanvasWhite();
      refFileListEl.textContent = 'No reference files selected yet.';
      calculateQuote();
    } else {
      statusMsgEl.textContent =
        `Could not send automatically right now. Click "Download Brief Document" and email ${ARTIST_EMAIL} directly.`;
    }
  } catch (_) {
    statusMsgEl.textContent =
      `Network issue while sending. Use "Download Brief Document" to save your sketch & summary and send to ${ARTIST_EMAIL}.`;
  }
});
