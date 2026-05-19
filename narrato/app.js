'use strict';

/* ═══════════════════════════════════════════════════
   MURF API  (plain functions, no class)
═══════════════════════════════════════════════════ */
function createMurfClient(apiKey) {
  var BASE = 'https://api.murf.ai/v1';

  function headers() {
    return { 'Content-Type': 'application/json', 'api-key': apiKey };
  }

  function fetchVoices() {
    return fetch(BASE + '/speech/voices', { headers: headers() })
      .then(function(res) {
        if (!res.ok) throw new Error('Voices API ' + res.status + ': ' + res.statusText);
        return res.json();
      });
  }

  function generateSpeech(opts) {
    var text    = opts.text;
    var voiceId = opts.voiceId;
    var style   = opts.style || 'Conversational';
    var rate    = opts.rate  !== undefined ? opts.rate  : 0;
    var pitch   = opts.pitch !== undefined ? opts.pitch : 0;

    return fetch(BASE + '/speech/generate', {
      method:  'POST',
      headers: headers(),
      body: JSON.stringify({
        text:         text,
        voiceId:      voiceId,
        style:        style,
        rate:         rate,
        pitch:        pitch,
        sampleRate:   48000,
        format:       'MP3',
        channelType:  'STEREO',
        modelVersion: 'GEN2',
        encodeAsBase64: false
      })
    }).then(function(res) {
      if (!res.ok) {
        return res.json().catch(function() { return {}; }).then(function(err) {
          throw new Error(err.message || err.error || 'API ' + res.status);
        });
      }
      return res.json();
    });
  }

  return { fetchVoices: fetchVoices, generateSpeech: generateSpeech };
}

/* ═══════════════════════════════════════════════════
   WAVEFORM VISUALIZER  (plain functions, no class)
═══════════════════════════════════════════════════ */
function createWaveformVisualizer(canvas, audioEl) {
  var ctx       = canvas.getContext('2d');
  var audioCtx  = null;
  var analyser  = null;
  var source    = null;
  var animId    = null;
  var connected = false;

  function ensureCtx() {
    if (audioCtx) return;
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    analyser = audioCtx.createAnalyser();
    analyser.fftSize = 128;
    analyser.smoothingTimeConstant = 0.82;
  }

  function connect() {
    ensureCtx();
    if (connected) return;
    source = audioCtx.createMediaElementSource(audioEl);
    source.connect(analyser);
    analyser.connect(audioCtx.destination);
    connected = true;
  }

  function resume() {
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
  }

  function draw() {
    var buf = new Uint8Array(analyser.frequencyBinCount);
    function frame() {
      animId = requestAnimationFrame(frame);
      analyser.getByteFrequencyData(buf);
      var W = canvas.width, H = canvas.height;
      ctx.clearRect(0, 0, W, H);
      var barW = (W / buf.length) * 2.2;
      var gap  = 2;
      var x    = 0;
      for (var i = 0; i < buf.length; i++) {
        var pct  = buf[i] / 255;
        var barH = Math.max(3, pct * H * 0.9);
        var hue  = 260 + pct * 60;
        var alpha = 0.5 + pct * 0.5;
        ctx.fillStyle = 'hsla(' + hue + ', 80%, 68%, ' + alpha + ')';
        ctx.beginPath();
        ctx.roundRect(x, (H - barH) / 2, barW - gap, barH, 3);
        ctx.fill();
        x += barW;
      }
    }
    frame();
  }

  function drawIdle() {
    var W = canvas.width, H = canvas.height;
    ctx.clearRect(0, 0, W, H);
    var bars = 32;
    var barW = W / bars - 2;
    for (var i = 0; i < bars; i++) {
      var h = 3 + Math.random() * 12;
      ctx.fillStyle = 'rgba(124,58,237,0.2)';
      ctx.beginPath();
      ctx.roundRect(i * (barW + 2), (H - h) / 2, barW, h, 2);
      ctx.fill();
    }
  }

  function start() {
    connect();
    resume();
    cancelAnimationFrame(animId);
    draw();
  }

  function stop() {
    cancelAnimationFrame(animId);
    drawIdle();
  }

  return { start: start, stop: stop, resume: resume, drawIdle: drawIdle };
}

/* ═══════════════════════════════════════════════════
   TEMPLATES
═══════════════════════════════════════════════════ */
var TEMPLATES = {
  interview: {
    title: 'Startup Founder Interview',
    segments: [
      { label: 'Host',  text: "Welcome back to The Build Podcast. Today we're sitting down with someone who used AI voice technology to 10x their content output. Tell us — how did it all start?" },
      { label: 'Guest', text: "Thanks for having me! Honestly, it started out of desperation. I had a newsletter with fifty thousand subscribers and no time to record audio versions. Then I found Murf Falcon." },
      { label: 'Host',  text: "And Falcon specifically — what made it different from everything else you tried?" },
      { label: 'Guest', text: "Speed, full stop. Sub-second generation. I paste my newsletter, hit generate, and by the time I've grabbed a coffee, I've got a studio-quality audio episode ready to publish." },
      { label: 'Host',  text: "What advice would you give developers building with TTS APIs for the first time?" },
      { label: 'Guest', text: "Pick your use case first, not your tool. But if the use case involves real-time or high-volume generation — Falcon is the only answer right now. Nothing else is even close." }
    ]
  },
  story: {
    title: 'The Voice That Changed Everything',
    segments: [
      { label: 'Narrator',   text: "In the city that never slept, a small startup dared to dream in sound. Their office was a single room above a coffee shop, and their only product was a voice — so real, so fast, that people forgot it wasn't human." },
      { label: 'Character',  text: "Are you sure this will work? We've been at this for three years. If it fails again tonight, we're done." },
      { label: 'Narrator',   text: "The cursor blinked once. Twice. Then from the speakers came a voice — warm, natural, alive — generated in less than one second from a block of text." },
      { label: 'Character',  text: "Oh my god. It's perfect. It's actually perfect." },
      { label: 'Narrator',   text: "She didn't know it yet, but in that moment, in that tiny room above the coffee shop, the future of human-machine communication had just been quietly rewritten." }
    ]
  },
  news: {
    title: 'Tech Daily — AI Voice Update',
    segments: [
      { label: 'Anchor',   text: "Good morning. I'm your AI host, and this is Tech Daily. Our top story: the race for real-time text-to-speech has officially been won. Murf Falcon clocked average generation speeds of under 400 milliseconds per sentence in third-party benchmarks published yesterday." },
      { label: 'Reporter', text: "What's remarkable isn't just the raw speed — it's the consistency. In stress tests across 50,000 API calls, Falcon maintained under 500 milliseconds per request with zero quality degradation. That's a first in the industry." },
      { label: 'Anchor',   text: "What does this mean for developers building real-time apps — voice assistants, live captioning, game characters?" },
      { label: 'Reporter', text: "It's a game changer. TTS latency is now low enough to build conversational experiences with no perceptible delay. The gap between human speech and AI-generated speech is effectively closed." },
      { label: 'Anchor',   text: "Incredible. AI infrastructure stocks are up across the board. That's it for today's brief. Stay curious." }
    ]
  },
  tutorial: {
    title: 'Getting Started with Murf Falcon API',
    segments: [
      { label: 'Instructor', text: "Welcome to this quick-start guide for the Murf Falcon API. By the end, you'll have a working integration that converts any text to professional-grade audio in under a second." },
      { label: 'Instructor', text: "Step one: grab your API key from the Murf dashboard. Head to murf.ai, sign in, and navigate to API settings. Copy your key — you'll need it in a moment." },
      { label: 'Assistant',  text: "Quick tip: store your API key in an environment variable, never hardcode it in your source. Your future self will thank you." },
      { label: 'Instructor', text: "Step two: POST to api.murf.ai/v1/speech/generate with your text, voice ID, and modelVersion set to GEN2 for Falcon. The response includes a direct URL to your MP3." },
      { label: 'Assistant',  text: "Pro tip: the voiceId field unlocks over 120 voices across 20 languages. Start with en-US-natalie for a natural conversational tone." },
      { label: 'Instructor', text: "And that's it — you're live. Explore styles, pitch, and rate controls to fine-tune every word. The Falcon API is your voice engine. Go build something amazing." }
    ]
  },
  blank: {
    title: 'My Podcast',
    segments: [{ label: 'Speaker', text: '' }]
  }
};

/* ═══════════════════════════════════════════════════
   CONSTANTS
═══════════════════════════════════════════════════ */
var VOICE_COLORS = [
  '#7C3AED','#2563EB','#059669','#D97706',
  '#DC2626','#0891B2','#9333EA','#16A34A',
  '#EA580C','#4F46E5','#BE185D','#0369A1'
];

/* ═══════════════════════════════════════════════════
   STATE
═══════════════════════════════════════════════════ */
var state = {
  apiKey:       localStorage.getItem('murf_api_key') || '',
  client:       null,
  voices:       [],
  segments:     [],
  outputs:      [],
  playlist:     [],
  playIdx:      0,
  isPlaying:    false,
  generating:   false,
  filterGender: 'all',
  filterLocale: 'all',
  voiceColorMap: {},
  segIdCounter:  0
};

var waveform = null;

/* ═══════════════════════════════════════════════════
   TOAST
═══════════════════════════════════════════════════ */
function toast(msg, type, duration) {
  type     = type     || 'info';
  duration = duration || 3500;
  var container = document.querySelector('.toast-container');
  if (!container) {
    container = document.createElement('div');
    container.className = 'toast-container';
    document.body.appendChild(container);
  }
  var el = document.createElement('div');
  el.className = 'toast ' + type;
  el.textContent = msg;
  container.appendChild(el);
  setTimeout(function() {
    el.style.animation = 'fade-out .25s ease forwards';
    setTimeout(function() { el.remove(); }, 280);
  }, duration);
}

/* ═══════════════════════════════════════════════════
   INIT
═══════════════════════════════════════════════════ */
function init() {
  var audioEl = document.getElementById('audioEl');
  waveform = createWaveformVisualizer(document.getElementById('waveformCanvas'), audioEl);
  waveform.drawIdle();

  wireModal();
  wireTopbar();
  wireVoicePanel();
  wireEditor();
  wirePlayer(audioEl);

  if (state.apiKey) {
    hideModal();
    connectApi(state.apiKey);
  } else {
    showModal();
    updateApiStatus('idle', 'Not connected');
  }

  loadTemplate('interview');
}

/* ═══════════════════════════════════════════════════
   MODAL
═══════════════════════════════════════════════════ */
function showModal() { document.getElementById('apiModal').classList.remove('hidden'); }
function hideModal() { document.getElementById('apiModal').classList.add('hidden'); }

function wireModal() {
  var input   = document.getElementById('apiKeyInput');
  var saveBtn = document.getElementById('saveApiKey');
  var eyeBtn  = document.getElementById('toggleApiVis');

  if (state.apiKey) input.value = state.apiKey;

  eyeBtn.addEventListener('click', function() {
    input.type = input.type === 'password' ? 'text' : 'password';
  });

  saveBtn.addEventListener('click', function() {
    var key = input.value.trim();
    if (!key) { toast('Please enter your Murf API key.', 'error'); return; }
    saveBtn.textContent = 'Connecting…';
    saveBtn.disabled = true;
    connectApi(key).then(function() {
      localStorage.setItem('murf_api_key', key);
      state.apiKey = key;
      hideModal();
    }).catch(function(e) {
      toast('Connection failed: ' + e.message, 'error', 5000);
    }).finally(function() {
      saveBtn.textContent = 'Connect & Load Voices →';
      saveBtn.disabled = false;
    });
  });

  input.addEventListener('keydown', function(e) {
    if (e.key === 'Enter') saveBtn.click();
  });
}

/* ═══════════════════════════════════════════════════
   API CONNECTION
═══════════════════════════════════════════════════ */
function connectApi(apiKey) {
  updateApiStatus('loading', 'Connecting…');
  state.client = createMurfClient(apiKey);

  return state.client.fetchVoices().then(function(data) {
    state.voices = Array.isArray(data) ? data : (data.voices || []);
    if (!state.voices.length) throw new Error('No voices returned. Check your API key.');

    updateApiStatus('connected', state.voices.length + ' voices loaded');
    document.getElementById('voiceCount').textContent = state.voices.length + ' voices';
    renderVoiceList();
    refreshSegmentVoiceSelects();
    document.getElementById('generateBtn').disabled = false;
    toast('✓ Connected — ' + state.voices.length + ' Falcon voices ready', 'success');
  }).catch(function(e) {
    updateApiStatus('error', 'Connection failed');
    throw e;
  });
}

function updateApiStatus(status, text) {
  var dot   = document.getElementById('statusDot');
  var label = document.getElementById('statusText');
  dot.className = 'status-dot ' + (
    status === 'connected' ? 'connected' :
    status === 'loading'   ? 'loading'   :
    status === 'error'     ? 'error'     : ''
  );
  label.textContent = text || status;
}

/* ═══════════════════════════════════════════════════
   TOPBAR
═══════════════════════════════════════════════════ */
function wireTopbar() {
  document.getElementById('changeApiKey').addEventListener('click', showModal);
  document.getElementById('generateBtn').addEventListener('click', generatePodcast);

  document.querySelectorAll('.tmpl-btn').forEach(function(btn) {
    btn.addEventListener('click', function() {
      document.querySelectorAll('.tmpl-btn').forEach(function(b) { b.classList.remove('active'); });
      btn.classList.add('active');
      loadTemplate(btn.dataset.tmpl);
    });
  });
}

/* ═══════════════════════════════════════════════════
   VOICE PANEL
═══════════════════════════════════════════════════ */
function wireVoicePanel() {
  document.getElementById('voiceSearch').addEventListener('input', renderVoiceList);

  document.querySelectorAll('.chip').forEach(function(chip) {
    chip.addEventListener('click', function() {
      document.querySelectorAll('.chip').forEach(function(c) { c.classList.remove('active'); });
      chip.classList.add('active');
      var f = chip.dataset.filter;
      if (f === 'all')    { state.filterGender = 'all';    state.filterLocale = 'all'; }
      else if (f === 'male')   { state.filterGender = 'male';   state.filterLocale = 'all'; }
      else if (f === 'female') { state.filterGender = 'female'; state.filterLocale = 'all'; }
      else                { state.filterGender = 'all';    state.filterLocale = f; }
      renderVoiceList();
    });
  });
}

function filteredVoices() {
  var q = document.getElementById('voiceSearch').value.toLowerCase();
  return state.voices.filter(function(v) {
    var name   = (v.displayName || v.voiceId || '').toLowerCase();
    var locale = (v.locale || v.language || '').toLowerCase();
    var gender = (v.gender || '').toLowerCase();
    var matchQ = !q || name.includes(q) || locale.includes(q);
    var matchG = state.filterGender === 'all' || gender === state.filterGender;
    var matchL = state.filterLocale === 'all' || locale.startsWith(state.filterLocale.toLowerCase());
    return matchQ && matchG && matchL;
  });
}

function voiceColor(voiceId) {
  if (!state.voiceColorMap[voiceId]) {
    var idx = Object.keys(state.voiceColorMap).length % VOICE_COLORS.length;
    state.voiceColorMap[voiceId] = VOICE_COLORS[idx];
  }
  return state.voiceColorMap[voiceId];
}

function voiceInitial(v) {
  return (v.displayName || v.voiceId || '?')[0].toUpperCase();
}

function renderVoiceList() {
  var list    = document.getElementById('voiceList');
  var loading = document.getElementById('voiceLoading');
  var empty   = document.getElementById('voiceEmpty');

  loading.style.display = 'none';
  list.querySelectorAll('.voice-card').forEach(function(el) { el.remove(); });
  list.querySelectorAll('.voice-empty-res').forEach(function(el) { el.remove(); });

  if (!state.voices.length) {
    empty.style.display = 'flex';
    return;
  }
  empty.style.display = 'none';

  var voices = filteredVoices();
  if (!voices.length) {
    var noRes = document.createElement('div');
    noRes.className = 'voice-empty voice-empty-res';
    noRes.innerHTML = '<span>No voices match your search.</span>';
    list.appendChild(noRes);
    return;
  }

  voices.forEach(function(v) {
    var id     = v.voiceId || v.id;
    var name   = v.displayName || id;
    var locale = v.locale || v.language || '';
    var gender = v.gender || '';
    var color  = voiceColor(id);

    var card = document.createElement('div');
    card.className = 'voice-card';
    card.draggable = true;
    card.dataset.voiceId = id;
    card.innerHTML =
      '<div class="voice-card__avatar" style="background:' + color + '">' + voiceInitial(v) + '</div>' +
      '<div class="voice-card__info">' +
        '<div class="voice-card__name" title="' + escHtml(name) + '">' + escHtml(name) + '</div>' +
        '<div class="voice-card__meta">' + (gender ? gender + ' · ' : '') + escHtml(locale) + '</div>' +
      '</div>' +
      '<button class="voice-card__preview" data-voice-id="' + id + '" title="Preview voice">' +
        '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg>' +
      '</button>';

    card.querySelector('.voice-card__preview').addEventListener('click', function(e) {
      e.stopPropagation();
      previewVoice(id, name);
    });

    card.addEventListener('dragstart', function(e) {
      e.dataTransfer.setData('voiceId', id);
      card.classList.add('dragging');
    });
    card.addEventListener('dragend', function() { card.classList.remove('dragging'); });

    card.addEventListener('click', function() {
      var seg = null;
      for (var i = 0; i < state.segments.length; i++) {
        if (!state.segments[i].voiceId) { seg = state.segments[i]; break; }
      }
      if (seg) {
        setSegmentVoice(seg.id, id);
        toast('Assigned ' + name + ' to Segment ' + (state.segments.indexOf(seg) + 1), 'info', 2000);
      } else {
        toast('Drag this voice onto a segment to assign it', 'info', 2000);
      }
    });

    list.appendChild(card);
  });
}

function previewVoice(voiceId, name) {
  if (!state.client) { toast('Connect your API key first.', 'error'); return; }
  var btn = document.querySelector('.voice-card__preview[data-voice-id="' + voiceId + '"]');
  if (btn) btn.classList.add('playing');

  state.client.generateSpeech({
    text:    'Hi, my name is ' + name + '. Powered by Murf Falcon, the world\'s fastest text to speech engine.',
    voiceId: voiceId
  }).then(function(result) {
    var url = result.audioFile || result.audio_file || result.url;
    if (!url) throw new Error('No audio URL in response');
    var audioEl = document.getElementById('audioEl');
    audioEl.src = url;
    waveform.start();
    audioEl.play();
    audioEl.onended = function() {
      waveform.stop();
      if (btn) btn.classList.remove('playing');
    };
  }).catch(function(e) {
    toast('Preview failed: ' + e.message, 'error');
    if (btn) btn.classList.remove('playing');
  });
}

/* ═══════════════════════════════════════════════════
   EDITOR
═══════════════════════════════════════════════════ */
function wireEditor() {
  document.getElementById('addSegmentBtn').addEventListener('click', function() {
    addSegment({ label: 'Speaker', text: '' });
  });
}

function loadTemplate(name) {
  var tmpl = TEMPLATES[name];
  if (!tmpl) return;
  state.segments = [];
  document.getElementById('podcastTitle').value = tmpl.title;

  state.outputs  = [];
  state.playlist = [];
  renderOutputList();
  document.getElementById('benchmark').style.display     = 'none';
  document.getElementById('globalPlayer').style.display  = 'none';
  document.getElementById('outputActions').style.opacity = '0';
  document.getElementById('outputActions').style.pointerEvents = 'none';

  document.getElementById('segmentsList').innerHTML = '';

  tmpl.segments.forEach(function(s) { addSegment(s, false); });
  renderAllSegments();
  updateEditorStats();
}

function addSegment(opts, doRender) {
  opts = opts || {};
  doRender = doRender !== false;
  var id = ++state.segIdCounter;
  state.segments.push({ id: id, label: opts.label || 'Speaker', text: opts.text || '', voiceId: opts.voiceId || '', status: 'idle', audioUrl: null, duration: null, ms: null });
  if (doRender) {
    renderSegment(state.segments[state.segments.length - 1]);
    updateEditorStats();
  }
}

function renderAllSegments() {
  var list = document.getElementById('segmentsList');
  list.innerHTML = '';
  state.segments.forEach(function(s) { renderSegment(s); });
}

function renderSegment(seg) {
  var list = document.getElementById('segmentsList');
  var el   = document.createElement('div');
  el.className = 'segment';
  el.id = 'seg-' + seg.id;
  el.setAttribute('data-id', seg.id);

  var voiceOptions = state.voices.map(function(v) {
    var vid   = v.voiceId || v.id;
    var vname = v.displayName || vid;
    return '<option value="' + escHtml(vid) + '"' + (vid === seg.voiceId ? ' selected' : '') + '>' + escHtml(vname) + '</option>';
  }).join('');

  el.innerHTML =
    '<div class="segment__header">' +
      '<span class="segment__num">#' + (state.segments.indexOf(seg) + 1) + '</span>' +
      '<div class="segment__voice-picker">' +
        '<div class="segment__voice-dot" id="vdot-' + seg.id + '"></div>' +
        '<select class="segment__voice-select" id="vsel-' + seg.id + '">' +
          '<option value="">— Pick a voice —</option>' + voiceOptions +
        '</select>' +
      '</div>' +
      '<div class="segment__controls">' +
        '<span class="segment__status idle" id="sstat-' + seg.id + '">idle</span>' +
        '<button class="seg-action-btn delete" data-id="' + seg.id + '" title="Remove segment">' +
          '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4h6v2"/></svg>' +
        '</button>' +
      '</div>' +
    '</div>' +
    '<div class="segment__body">' +
      '<textarea class="segment__textarea" id="stxt-' + seg.id + '" placeholder="Write your script here…" rows="3">' + escHtml(seg.text) + '</textarea>' +
    '</div>' +
    '<div class="segment__speed" id="sspeed-' + seg.id + '">' +
      '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#F59E0B" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>' +
      '<span id="sspeed-val-' + seg.id + '"></span>' +
    '</div>';

  el.querySelector('#vsel-' + seg.id).addEventListener('change', function(e) {
    setSegmentVoice(seg.id, e.target.value);
  });

  el.querySelector('#stxt-' + seg.id).addEventListener('input', function(e) {
    seg.text = e.target.value;
    autoResize(e.target);
    updateEditorStats();
  });

  el.querySelector('.seg-action-btn.delete').addEventListener('click', function() {
    state.segments = state.segments.filter(function(s) { return s.id !== seg.id; });
    el.remove();
    renumberSegments();
    updateEditorStats();
  });

  el.addEventListener('dragover',  function(e) { e.preventDefault(); el.style.borderColor = 'rgba(124,58,237,.6)'; });
  el.addEventListener('dragleave', function()  { el.style.borderColor = ''; });
  el.addEventListener('drop',      function(e) {
    e.preventDefault();
    el.style.borderColor = '';
    var vid = e.dataTransfer.getData('voiceId');
    if (vid) setSegmentVoice(seg.id, vid);
  });

  list.appendChild(el);
  autoResize(el.querySelector('#stxt-' + seg.id));
  updateVoiceDot(seg.id, seg.voiceId);
}

function setSegmentVoice(segId, voiceId) {
  var seg = null;
  for (var i = 0; i < state.segments.length; i++) {
    if (state.segments[i].id === segId) { seg = state.segments[i]; break; }
  }
  if (!seg) return;
  seg.voiceId = voiceId;
  var sel = document.getElementById('vsel-' + segId);
  if (sel) sel.value = voiceId;
  updateVoiceDot(segId, voiceId);
}

function updateVoiceDot(segId, voiceId) {
  var dot = document.getElementById('vdot-' + segId);
  if (!dot) return;
  dot.style.background = voiceId ? voiceColor(voiceId) : 'var(--text-3)';
}

function refreshSegmentVoiceSelects() {
  state.segments.forEach(function(seg) {
    var sel = document.getElementById('vsel-' + seg.id);
    if (!sel) return;
    var cur = sel.value || seg.voiceId;
    sel.innerHTML = '<option value="">— Pick a voice —</option>' +
      state.voices.map(function(v) {
        var vid = v.voiceId || v.id;
        return '<option value="' + escHtml(vid) + '"' + (vid === cur ? ' selected' : '') + '>' + escHtml(v.displayName || vid) + '</option>';
      }).join('');
    if (cur) sel.value = cur;
  });
}

function renumberSegments() {
  state.segments.forEach(function(s, i) {
    var num = document.querySelector('#seg-' + s.id + ' .segment__num');
    if (num) num.textContent = '#' + (i + 1);
  });
}

function autoResize(ta) {
  ta.style.height = 'auto';
  ta.style.height = ta.scrollHeight + 'px';
}

function updateEditorStats() {
  var totalChars = state.segments.reduce(function(a, s) { return a + (s.text || '').length; }, 0);
  document.getElementById('segCount').textContent = state.segments.length + ' segment' + (state.segments.length !== 1 ? 's' : '');
  document.getElementById('charCount').textContent = totalChars.toLocaleString() + ' chars';
}

/* ═══════════════════════════════════════════════════
   GENERATE PODCAST
═══════════════════════════════════════════════════ */
function generatePodcast() {
  if (state.generating) return;

  var toGen = state.segments.filter(function(s) { return s.text && s.text.trim() && s.voiceId; });
  if (!toGen.length) {
    toast('Add text and assign a voice to at least one segment.', 'error');
    return;
  }
  if (!state.client) {
    toast('Connect your Murf API key first.', 'error');
    return;
  }

  state.generating = true;
  state.outputs    = [];
  state.playlist   = [];

  document.getElementById('generateBtn').disabled         = true;
  document.getElementById('genProgress').style.display   = 'flex';
  document.getElementById('outputEmpty').style.display   = 'none';
  document.getElementById('benchmark').style.display     = 'none';
  document.getElementById('globalPlayer').style.display  = 'none';

  var total      = toGen.length;
  var genStart   = performance.now();
  var totalMs    = 0;
  var totalChars = 0;
  var liveTimer  = null;

  liveTimer = setInterval(function() {
    document.getElementById('genLiveTime').textContent = Math.round(performance.now() - genStart) + 'ms';
  }, 50);

  // Sequential generation using promise chaining
  var chain = Promise.resolve();
  toGen.forEach(function(seg, i) {
    chain = chain.then(function() {
      var voice = null;
      for (var j = 0; j < state.voices.length; j++) {
        if ((state.voices[j].voiceId || state.voices[j].id) === seg.voiceId) { voice = state.voices[j]; break; }
      }
      var vname = voice ? (voice.displayName || seg.voiceId) : seg.voiceId;

      var pct = Math.round((i / total) * 100);
      document.getElementById('genBar').style.width     = pct + '%';
      document.getElementById('genLabel').textContent   = 'Generating ' + (i + 1) + ' of ' + total;
      document.getElementById('genSegLabel').textContent = '"' + vname + '" — ' + seg.text.slice(0, 45) + (seg.text.length > 45 ? '…' : '');

      setSegStatus(seg.id, 'generating');

      var t0 = performance.now();
      return state.client.generateSpeech({ text: seg.text, voiceId: seg.voiceId }).then(function(result) {
        var ms  = Math.round(performance.now() - t0);
        var url = result.audioFile || result.audio_file || result.url;
        var dur = result.audioLengthInSeconds || result.audioDuration || null;

        seg.audioUrl = url;
        seg.duration = dur;
        seg.ms       = ms;
        seg.status   = 'done';
        totalMs     += ms;
        totalChars  += seg.text.length;

        setSegStatus(seg.id, 'done');
        showSegmentSpeed(seg.id, ms, seg.text.length);

        var out = { segId: seg.id, label: seg.label, text: seg.text, audioUrl: url, duration: dur, ms: ms, voiceId: seg.voiceId };
        state.outputs.push(out);
        state.playlist.push(url);
        renderOutputItem(out, state.outputs.length - 1);

      }).catch(function(e) {
        seg.status = 'error';
        setSegStatus(seg.id, 'error');
        toast('Segment ' + (i + 1) + ' failed: ' + e.message, 'error', 5000);
      });
    });
  });

  chain.then(function() {
    clearInterval(liveTimer);
    document.getElementById('genProgress').style.display = 'none';
    document.getElementById('genBar').style.width        = '100%';
    document.getElementById('generateBtn').disabled      = false;
    state.generating = false;

    if (state.outputs.length) {
      showBenchmark(totalMs, totalChars, state.outputs.length);
      showGlobalPlayer();
      document.getElementById('outputActions').style.opacity     = '1';
      document.getElementById('outputActions').style.pointerEvents = 'auto';
      toast('✓ Podcast generated in ' + (totalMs / 1000).toFixed(1) + 's', 'success');
    }
  });
}

function setSegStatus(segId, status) {
  var el  = document.getElementById('sstat-' + segId);
  var seg = document.getElementById('seg-' + segId);
  if (!el) return;
  el.className = 'segment__status ' + status;
  var labels = { idle: 'idle', generating: '⚡ generating', done: '✓ done', error: '✗ error' };
  el.textContent = labels[status] || status;
  if (seg) {
    seg.classList.remove('generating', 'done', 'error-state');
    if (status === 'generating') seg.classList.add('generating');
    else if (status === 'done')  seg.classList.add('done');
    else if (status === 'error') seg.classList.add('error-state');
  }
}

function showSegmentSpeed(segId, ms, chars) {
  var wrap = document.getElementById('sspeed-' + segId);
  var val  = document.getElementById('sspeed-val-' + segId);
  if (!wrap || !val) return;
  var cps = Math.round(chars / (ms / 1000));
  val.textContent = 'Generated in ' + ms + 'ms · ' + cps + ' chars/sec';
  wrap.classList.add('visible');
}

/* ═══════════════════════════════════════════════════
   BENCHMARK
═══════════════════════════════════════════════════ */
function showBenchmark(totalMs, totalChars, segs) {
  var cps = Math.round(totalChars / (totalMs / 1000));
  document.getElementById('bTotalTime').textContent   = (totalMs / 1000).toFixed(1) + 's';
  document.getElementById('bCharsPerSec').textContent = cps.toLocaleString();
  document.getElementById('bSegments').textContent    = segs;
  document.getElementById('benchmark').style.display  = 'block';
}

/* ═══════════════════════════════════════════════════
   OUTPUT LIST
═══════════════════════════════════════════════════ */
function renderOutputList() {
  document.getElementById('outputList').querySelectorAll('.out-item').forEach(function(e) { e.remove(); });
  document.getElementById('outputEmpty').style.display = 'flex';
}

function renderOutputItem(out, idx) {
  var list  = document.getElementById('outputList');
  var empty = document.getElementById('outputEmpty');
  if (empty) empty.style.display = 'none';

  var dur   = out.duration ? formatTime(out.duration) : '—';
  var color = voiceColor(out.voiceId);

  var el = document.createElement('div');
  el.className = 'out-item';
  el.id = 'out-' + out.segId;
  el.innerHTML =
    '<div class="out-item__header">' +
      '<span class="out-item__num">' + (idx + 1) + '</span>' +
      '<div class="out-item__name">' +
        '<span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:' + color + ';margin-right:6px;vertical-align:middle;"></span>' +
        escHtml(out.label) +
      '</div>' +
      '<span class="out-item__dur">' + dur + '</span>' +
      '<div class="out-item__actions">' +
        '<button class="play-out-btn" data-idx="' + idx + '" title="Play">' +
          '<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg>' +
        '</button>' +
        '<button class="dl-out-btn" data-url="' + escHtml(out.audioUrl) + '" title="Download">' +
          '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>' +
        '</button>' +
      '</div>' +
    '</div>' +
    '<div class="out-item__text">' + escHtml(out.text) + '</div>' +
    (out.ms ? '<div class="out-item__speed">⚡ ' + out.ms + 'ms</div>' : '');

  el.querySelector('.play-out-btn').addEventListener('click', function() { playTrack(idx); });
  el.querySelector('.dl-out-btn').addEventListener('click',   function() { downloadAudio(out.audioUrl, 'narrato-seg-' + (idx + 1) + '.mp3'); });

  list.appendChild(el);
}

/* ═══════════════════════════════════════════════════
   PLAYER
═══════════════════════════════════════════════════ */
function showGlobalPlayer() {
  document.getElementById('globalPlayer').style.display = 'block';
  playTrack(0);
}

function wirePlayer(audioEl) {
  document.getElementById('playPauseBtn').addEventListener('click', function() {
    if (state.isPlaying) { audioEl.pause(); }
    else { audioEl.play(); waveform.resume(); }
  });

  document.getElementById('prevBtn').addEventListener('click', function() {
    if (state.playIdx > 0) playTrack(state.playIdx - 1);
  });

  document.getElementById('nextBtn').addEventListener('click', function() {
    if (state.playIdx < state.playlist.length - 1) playTrack(state.playIdx + 1);
  });

  audioEl.addEventListener('play', function() {
    state.isPlaying = true;
    togglePlayIcon(true);
    waveform.start();
  });

  audioEl.addEventListener('pause', function() {
    state.isPlaying = false;
    togglePlayIcon(false);
  });

  audioEl.addEventListener('ended', function() {
    waveform.stop();
    if (state.playIdx < state.playlist.length - 1) {
      playTrack(state.playIdx + 1);
    } else {
      state.isPlaying = false;
      togglePlayIcon(false);
    }
  });

  audioEl.addEventListener('timeupdate', function() {
    if (!audioEl.duration) return;
    var pct = (audioEl.currentTime / audioEl.duration) * 100;
    document.getElementById('progressFill').style.width          = pct + '%';
    document.getElementById('playerCurrentTime').textContent     = formatTime(audioEl.currentTime);
    document.getElementById('playerDuration').textContent        = formatTime(audioEl.duration);
  });

  document.getElementById('progressBar').addEventListener('click', function(e) {
    if (!audioEl.duration) return;
    var rect = e.currentTarget.getBoundingClientRect();
    audioEl.currentTime = ((e.clientX - rect.left) / rect.width) * audioEl.duration;
  });

  document.getElementById('downloadAllBtn').addEventListener('click', downloadAll);
}

function playTrack(idx) {
  if (idx < 0 || idx >= state.playlist.length) return;
  state.playIdx = idx;
  var audioEl = document.getElementById('audioEl');
  audioEl.src = state.playlist[idx];
  audioEl.play();
  waveform.start();
  state.isPlaying = true;
  togglePlayIcon(true);

  document.querySelectorAll('.out-item').forEach(function(e) { e.classList.remove('active-track'); });
  var out = state.outputs[idx];
  if (out) {
    var el = document.getElementById('out-' + out.segId);
    if (el) el.classList.add('active-track');
    document.getElementById('playerTrackName').textContent =
      (idx + 1) + '. ' + out.label + ' — ' + out.text.slice(0, 40) + (out.text.length > 40 ? '…' : '');
  }
}

function togglePlayIcon(playing) {
  var btn = document.getElementById('playPauseBtn');
  btn.querySelector('.icon-play').style.display  = playing ? 'none'  : 'block';
  btn.querySelector('.icon-pause').style.display = playing ? 'block' : 'none';
}

/* ═══════════════════════════════════════════════════
   DOWNLOAD
═══════════════════════════════════════════════════ */
function downloadAudio(url, filename) {
  var a = document.createElement('a');
  a.href = url; a.download = filename || 'audio.mp3';
  a.target = '_blank'; a.click();
}

function downloadAll() {
  if (!state.outputs.length) { toast('No audio generated yet.', 'error'); return; }
  toast('Downloading ' + state.outputs.length + ' segments…', 'info');
  var title = sanitizeFilename(document.getElementById('podcastTitle').value);
  state.outputs.forEach(function(out, i) {
    setTimeout(function() {
      downloadAudio(out.audioUrl, 'narrato-' + title + '-seg' + (i + 1) + '.mp3');
    }, i * 300);
  });
}

/* ═══════════════════════════════════════════════════
   UTILITIES
═══════════════════════════════════════════════════ */
function formatTime(sec) {
  if (!sec && sec !== 0) return '0:00';
  var m = Math.floor(sec / 60);
  var s = Math.floor(sec % 60);
  return m + ':' + (s < 10 ? '0' : '') + s;
}

function escHtml(str) {
  return (str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function sanitizeFilename(str) {
  return (str || 'narrato')
    .replace(/[^a-zA-Z0-9\-_ ]/g, '')
    .replace(/\s+/g, '-')
    .toLowerCase()
    .slice(0, 40);
}

/* ═══════════════════════════════════════════════════
   BOOT
═══════════════════════════════════════════════════ */
document.addEventListener('DOMContentLoaded', init);
