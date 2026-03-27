/* ══════════════════════════════════════════
   ELITE FUEL — app.js
   Interactive behaviours:
   • Sidebar navigation
   • Drag & drop upload
   • File input preview
   • Camera modal (getUserMedia)
   • Animated ring counters
   • Sync Wearable pulse
   • Macro Breakdown modal
   ══════════════════════════════════════════ */

document.addEventListener('DOMContentLoaded', () => {

  /* ──────────────── NAVIGATION ──────────────── */
  const navItems = document.querySelectorAll('.nav-item');
  navItems.forEach(item => {
    item.addEventListener('click', e => {
      e.preventDefault();
      navItems.forEach(n => n.classList.remove('active'));
      item.classList.add('active');
    });
  });

  /* ──────────────── DRAG & DROP UPLOAD ──────────────── */
  const dropZone  = document.getElementById('dropZone');
  const fileInput = document.getElementById('fileInput');

  ['dragenter', 'dragover'].forEach(evt =>
    dropZone.addEventListener(evt, e => {
      e.preventDefault();
      dropZone.classList.add('drag-over');
    })
  );
  ['dragleave', 'drop'].forEach(evt =>
    dropZone.addEventListener(evt, e => {
      e.preventDefault();
      dropZone.classList.remove('drag-over');
    })
  );
  dropZone.addEventListener('drop', e => {
    const files = e.dataTransfer.files;
    if (files.length) handleFile(files[0]);
  });
  fileInput.addEventListener('change', () => {
    if (fileInput.files.length) handleFile(fileInput.files[0]);
  });

  function handleFile(file) {
    if (!file.type.startsWith('image/')) {
      showToast('Please upload an image file.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = ev => {
      // Replace upload icon with preview thumbnail
      const wrapper = dropZone.querySelector('.upload-icon-wrapper');
      wrapper.innerHTML = `<img src="${ev.target.result}" alt="Meal preview"
        style="width:72px;height:72px;object-fit:cover;border-radius:50%;" />`;
      showToast('Photo uploaded! AI analysis in progress…', 'success');
      simulateAIAnalysis();
    };
    reader.readAsDataURL(file);
  }

  /* ──────────────── CAMERA MODAL ──────────────── */
  const cameraModal  = document.getElementById('cameraModal');
  const openCameraBtn = document.getElementById('openCameraBtn');
  const closeModal   = document.getElementById('closeModal');
  const videoFeed    = document.getElementById('videoFeed');
  const captureBtn   = document.getElementById('captureBtn');
  let mediaStream    = null;

  openCameraBtn.addEventListener('click', async () => {
    try {
      mediaStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      videoFeed.srcObject = mediaStream;
      cameraModal.classList.add('open');
    } catch (err) {
      showToast('Camera access denied or unavailable.', 'error');
    }
  });

  function closeCamera() {
    cameraModal.classList.remove('open');
    if (mediaStream) {
      mediaStream.getTracks().forEach(t => t.stop());
      mediaStream = null;
    }
  }
  closeModal.addEventListener('click', closeCamera);
  cameraModal.addEventListener('click', e => { if (e.target === cameraModal) closeCamera(); });

  captureBtn.addEventListener('click', () => {
    const canvas = document.createElement('canvas');
    canvas.width  = videoFeed.videoWidth  || 640;
    canvas.height = videoFeed.videoHeight || 480;
    canvas.getContext('2d').drawImage(videoFeed, 0, 0);
    const dataUrl = canvas.toDataURL('image/jpeg');

    const wrapper = dropZone.querySelector('.upload-icon-wrapper');
    wrapper.innerHTML = `<img src="${dataUrl}" alt="Captured meal"
      style="width:72px;height:72px;object-fit:cover;border-radius:50%;" />`;
    closeCamera();
    showToast('Photo captured! AI analysis in progress…', 'success');
    simulateAIAnalysis();
  });

  /* ──────────────── SYNC WEARABLE ──────────────── */
  const syncBtn = document.getElementById('syncBtn');
  syncBtn.addEventListener('click', () => {
    syncBtn.disabled = true;
    syncBtn.textContent = 'Syncing…';
    setTimeout(() => {
      syncBtn.disabled = false;
      syncBtn.innerHTML = `
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
          <path d="M4 12a8 8 0 018-8V2l4 4-4 4V6a6 6 0 106 6"
            stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
        Sync Wearable`;
      // Update a biometric value to show freshness
      animateNumber(document.querySelector('.bio-row:first-of-type .bio-val'), 62, 64, ' ms');
      showToast('Wearable synced successfully!', 'success');
    }, 2000);
  });

  /* ──────────────── MACRO BREAKDOWN ──────────────── */
  const macroBtn = document.getElementById('macroBtn');
  macroBtn.addEventListener('click', () => {
    showMacroModal();
  });

  /* ──────────────── RING ANIMATION ON LOAD ──────────────── */
  animateRings();

  /* ──────────────── NOTIFICATION BUTTON ──────────────── */
  const notifBtn = document.getElementById('notifBtn');
  notifBtn.addEventListener('click', () => {
    notifBtn.querySelector('.badge')?.remove();
    showToast('No new notifications.', 'info');
  });

  /* ──────────────── SCAN CARDS ──────────────── */
  document.querySelectorAll('.scan-card').forEach(card => {
    card.addEventListener('click', () => {
      const name = card.querySelector('.scan-name').textContent;
      const kcal = card.querySelector('.scan-kcal').textContent;
      showToast(`${name} — ${kcal}`, 'info');
    });
  });

  /* ──────────────── HELPERS ──────────────── */

  /** Animate ring chart stroke offset */
  function animateRings() {
    const circumference = 201.06; // 2π × 32
    const rings = [
      { el: document.getElementById('calRing'),     pct: 0.70 },
      { el: document.getElementById('proteinRing'), pct: 0.90 },
      { el: document.getElementById('fatRing'),     pct: 0.40 },
    ];
    rings.forEach(({ el, pct }) => {
      if (!el) return;
      // Start fully empty, then transition to target
      el.style.strokeDashoffset = circumference;
      requestAnimationFrame(() => {
        setTimeout(() => {
          el.style.strokeDashoffset = circumference - circumference * pct;
        }, 100);
      });
    });
  }

  /** Animate a number inside an element */
  function animateNumber(el, from, to, suffix = '') {
    if (!el) return;
    let start = null;
    const duration = 800;
    function step(ts) {
      if (!start) start = ts;
      const progress = Math.min((ts - start) / duration, 1);
      const val = Math.round(from + (to - from) * easeOut(progress));
      el.textContent = val + suffix;
      if (progress < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  function easeOut(t) { return 1 - Math.pow(1 - t, 3); }

  /** Simulate AI analysis with a progress sequence */
  function simulateAIAnalysis() {
    const title = dropZone.querySelector('.upload-title');
    const desc  = dropZone.querySelector('.upload-desc');
    const steps = [
      'Detecting ingredients…',
      'Estimating portion weights…',
      'Calculating macronutrients…',
      'Analysis complete! ✓',
    ];
    let i = 0;
    title.textContent = 'Analyzing…';
    const interval = setInterval(() => {
      desc.textContent = steps[i++];
      if (i >= steps.length) {
        clearInterval(interval);
        title.textContent = 'Analysis Complete';
        setTimeout(() => {
          title.textContent = 'Upload Meal Photo';
          desc.textContent  = 'Drag and drop your meal photo here or use your camera.\nOur AI will instantly calculate weights, ingredients, and nutritional data.';
        }, 3000);
      }
    }, 900);
  }

  /** Toast notification */
  function showToast(message, type = 'info') {
    const existing = document.querySelector('.toast');
    if (existing) existing.remove();

    const colors = {
      success: { bg: 'rgba(0,230,118,.12)', border: 'rgba(0,230,118,.3)', text: '#00e676' },
      error:   { bg: 'rgba(239,68,68,.12)', border: 'rgba(239,68,68,.3)',  text: '#ef4444' },
      info:    { bg: 'rgba(33,150,243,.12)',border: 'rgba(33,150,243,.3)', text: '#2196F3' },
    };
    const c = colors[type] || colors.info;

    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;
    Object.assign(toast.style, {
      position: 'fixed',
      bottom: '24px', right: '24px',
      background: c.bg,
      border: `1px solid ${c.border}`,
      color: c.text,
      padding: '12px 20px',
      borderRadius: '10px',
      fontSize: '13px',
      fontWeight: '600',
      fontFamily: 'inherit',
      zIndex: '9999',
      backdropFilter: 'blur(10px)',
      boxShadow: '0 8px 24px rgba(0,0,0,.4)',
      animation: 'slideUp .25s cubic-bezier(.4,0,.2,1)',
      maxWidth: '320px',
    });
    document.body.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transition = 'opacity .3s';
      setTimeout(() => toast.remove(), 300);
    }, 3000);
  }

  /** Macro Breakdown modal */
  function showMacroModal() {
    const modal = document.createElement('div');
    modal.className = 'modal-overlay open';
    modal.innerHTML = `
      <div class="modal" style="max-width:400px">
        <div class="modal-header">
          <h3>Full Macro Breakdown</h3>
          <button class="modal-close" id="closeMacro">✕</button>
        </div>
        <div style="display:flex;flex-direction:column;gap:14px;margin-top:4px;">
          ${macroRow('Calories',       '2,380 / 3,400 kcal', 70,  '#2196F3')}
          ${macroRow('Protein',        '198g / 220g',         90,  '#2196F3')}
          ${macroRow('Carbohydrates',  '285g / 380g',         75,  '#00b0ff')}
          ${macroRow('Healthy Fats',   '34g / 85g',           40,  '#ff9800')}
          ${macroRow('Fibre',          '18g / 30g',           60,  '#00e676')}
          ${macroRow('Sugar',          '42g / 50g',           84,  '#ff5722')}
        </div>
        <button class="btn-primary" id="closeMacroBtn"
          style="margin-top:18px;width:100%;justify-content:center;">Close</button>
      </div>`;
    document.body.appendChild(modal);
    const close = () => { modal.remove(); };
    modal.addEventListener('click', e => { if (e.target === modal) close(); });
    modal.querySelector('#closeMacro').addEventListener('click', close);
    modal.querySelector('#closeMacroBtn').addEventListener('click', close);
  }

  function macroRow(label, value, pct, color) {
    return `
      <div>
        <div style="display:flex;justify-content:space-between;margin-bottom:6px;">
          <span style="font-size:13px;color:var(--text-secondary);">${label}</span>
          <span style="font-size:13px;font-weight:700;color:var(--text-primary);">${value}</span>
        </div>
        <div style="height:6px;background:rgba(255,255,255,.07);border-radius:99px;overflow:hidden;">
          <div style="height:100%;width:${pct}%;background:${color};border-radius:99px;
            box-shadow:0 0 6px ${color}55;transition:width 1s ease;"></div>
        </div>
      </div>`;
  }

});
