/*
 * Métronome Web Avancé
 *
 * Ce script gère les fonctionnalités suivantes :
 *  - Lecture de clics à un tempo réglable avec subdivisions.
 *  - Masquage de battements aléatoire ou cyclique.
 *  - Compte à rebours programmable avec arrêt automatique.
 *  - Enregistrement et chargement de presets via localStorage.
 */

(() => {
  // Sélecteurs d'éléments
  const bpmSlider = document.getElementById('bpm');
  const bpmValue = document.getElementById('bpm-value');
  // Input for the number of beats per measure and button for note value
  const beatInput = document.getElementById('beat-input');
  const noteBtn = document.getElementById('note-btn');
  const measureDisplay = document.getElementById('measure-display');

  // Variables for the time signature: beats per measure (numerator) and note value (denominator)
  let beatsPerMeasure = 4;
  let noteDenominator = 4;
  // Global variables for the metronome runtime
  let beatCounter = 0;
  let subdivisions = 1; // calculated from noteDenominator
  let maskMode = 'none';
  let maskProbability = 0;
  let maskPattern = '1';
  const maskModeSelect = document.getElementById('mask-mode');
  const maskProbabilityGroup = document.getElementById('mask-probability-group');
  const maskProbabilityInput = document.getElementById('mask-probability');
  const maskPatternGroup = document.getElementById('mask-pattern-group');
  const maskPatternInput = document.getElementById('mask-pattern');
  const countMinInput = document.getElementById('count-min');
  const countSecInput = document.getElementById('count-sec');
  const startBtn = document.getElementById('start-btn');
  const stopBtn = document.getElementById('stop-btn');
  // Affichage numérique du compte à rebours
  const countdownLabel = document.getElementById('digital-countdown');
  const presetNameInput = document.getElementById('preset-name');
  const savePresetBtn = document.getElementById('save-preset-btn');
  const presetSelect = document.getElementById('preset-select');
  const deletePresetBtn = document.getElementById('delete-preset-btn');

  // Bouton Tap Tempo
  const tapTempoBtn = document.getElementById('tap-tempo-btn');

  // Tableau pour stocker les timestamps des taps
  let tapTimes = [];

  // Sélecteur de son (beep sample ou oscillateur)
  const soundSelect = document.getElementById('sound-select');

  // Sélecteurs pour l'interface plugin (aiguille, LED et statut, barre lumineuse)
  const pointer = document.querySelector('.pointer');
  const led = document.getElementById('active-led');
  const statusText = document.getElementById('status-text');
  // Container for beat indicator diodes
  const diodesContainer = document.getElementById('diodes-container');
  let diodes = [];

  // Affichage du tempo dans la barre supérieure
  const bpmDisplay = document.getElementById('bpm-display');

  // Sélecteur du cadran pour l'interaction via la souris (nouvelle fonctionnalité)
  const dialContainer = document.querySelector('.dial-container');
  let isDraggingKnob = false;

  // Buffer audio pour le beep importé
  let sampleBuffer = null;

  // Variables de l'application
  let audioCtx = null;

  // Variables to handle dragging on the tempo number
  let isDraggingTempo = false;
  let tempoDragStartY = 0;
  let tempoDragStartBpm = 0;

  // Elements for the new tempo display
  const tempoMain = document.getElementById('tempo-main');

  /**
   * Update the numeric tempo display and highlight dots on the vertical scale.
   * The scale highlights all dots up to the current BPM position.
   */
  function updateTempoDisplay() {
    if (!bpmSlider) return;
    const bpm = parseInt(bpmSlider.value, 10);
    // Update the large numeric display
    if (tempoMain) {
      tempoMain.textContent = bpm;
    }
    // The bar indicator has been removed; only update the numeric display
  }

  // Données base64 pour le sample "beep". Cela évite d'avoir à charger un fichier via fetch
  // qui pourrait échouer en contexte file://. Le son est un beep doux (sine) fourni par l'utilisateur.
  const BEEP_SAMPLE_DATA_URI = 'data:audio/wav;base64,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';
  let clickIntervalId = null;
  let countdownIntervalId = null;
  let countRemaining = 0;
  // Current index for cyclic masking pattern
  let patternIndex = 0;
  let presets = [];

  /**
   * Create the neon diode elements based on the current beats per measure.
   * This clears any existing diodes and rebuilds the row to match the
   * selected time signature. Each diode starts in an inactive state.
   */
  function createDiodes() {
    if (!diodesContainer) return;
    // Clear existing diodes
    diodesContainer.innerHTML = '';
    diodes = [];
    for (let i = 0; i < beatsPerMeasure; i++) {
      const d = document.createElement('div');
      d.className = 'diode';
      diodesContainer.appendChild(d);
      diodes.push(d);
    }
  }

  /**
   * Reset all diodes to an inactive state (no glow). Useful when starting
   * or stopping the metronome to clear any previous highlights.
   */
  function resetDiodes() {
    if (!diodes) return;
    diodes.forEach((d) => {
      d.classList.remove('partial', 'downbeat');
    });
  }

  /**
   * Highlight the diode corresponding to the current beat. The downbeat
   * receives a brighter glow than normal beats. Previous diodes are
   * cleared before highlighting the new one.
   * @param {number} index Index of the current beat (0-based)
   * @param {boolean} isDownBeat Whether this is the first beat of the measure
   */
  function highlightDiode(index, isDownBeat) {
    if (!diodes || diodes.length === 0) return;
    // Normalize index to range [0, beatsPerMeasure - 1]
    const i = ((index % beatsPerMeasure) + beatsPerMeasure) % beatsPerMeasure;
    // Clear previous highlights
    diodes.forEach((d) => {
      d.classList.remove('partial', 'downbeat');
    });
    // Highlight the current diode
    const diode = diodes[i];
    if (!diode) return;
    diode.classList.add(isDownBeat ? 'downbeat' : 'partial');
  }

  /**
   * Update global masking variables (mode, probability, pattern) from the UI.
   */
  function updateMaskVariables() {
    maskMode = maskModeSelect.value;
    const prob = parseFloat(maskProbabilityInput.value);
    maskProbability = isFinite(prob) ? prob : 0;
    const pat = maskPatternInput.value.trim();
    maskPattern = pat.length > 0 ? pat : '1';
  }

  /**
   * Tick function executed on each click interval. It decides whether to play
   * a click based on the masking mode and updates the beat counter.
   */
  function tick() {
    let shouldPlay = true;
    if (maskMode === 'random') {
      // Random masking: skip clicks with probability maskProbability
      if (maskProbability >= 0 && maskProbability <= 1) {
        shouldPlay = Math.random() > maskProbability;
      }
    } else if (maskMode === 'cyclic') {
      // Cyclic masking: determine if this pattern character is '1'
      if (maskPattern.length > 0) {
        const char = maskPattern[patternIndex % maskPattern.length];
        shouldPlay = char === '1';
        patternIndex++;
      }
    }
    // Determine if this is the first beat of the measure (downbeat)
    const isDownBeat = (beatCounter % beatsPerMeasure === 0);
    // Play click only if the masking rules allow it
    if (shouldPlay) {
      playClick(0.7, 1000, isDownBeat);
    }
    // Always highlight the diode for visual feedback, even when muted by masking
    highlightDiode(beatCounter, isDownBeat);
    beatCounter++;
  }

  /**
   * Schedule (or reschedule) the click interval based on the current BPM
   * and note value. If an interval is already running, it will be cleared.
   */
  function scheduleClickInterval() {
    const bpm = parseInt(bpmSlider.value, 10);
    subdivisions = noteDenominator / 4;
    const intervalMs = 60000 / (bpm * subdivisions);
    // Clear any existing interval
    if (clickIntervalId) {
      clearInterval(clickIntervalId);
      clickIntervalId = null;
    }
    clickIntervalId = setInterval(tick, intervalMs);
  }

  /**
   * Restart the click interval during playback when tempo, note value,
   * beat count or masking settings change. This preserves the current
   * beat counter and countdown while updating the interval timing.
   */
  function restartClickInterval() {
    if (!clickIntervalId) return;
    // Update mask variables from UI and reset pattern index for new pattern
    updateMaskVariables();
    patternIndex = 0;
    scheduleClickInterval();
  }

  /**
   * Fait clignoter la barre lumineuse à chaque battement. La classe
   * `.flash` augmente l'opacité brièvement puis est retirée après un court délai.
   */
  function blinkLightBar() {
    // Blink functionality is no longer used; the diode row provides visual beat feedback.
  }

  // Initialisation
  function init() {
    // Charger les presets depuis localStorage
    const saved = localStorage.getItem('metronomePresets');
    if (saved) {
      try {
        presets = JSON.parse(saved);
      } catch (e) {
        presets = [];
      }
    }
    updatePresetSelect();
    // Mettre à jour l'affichage BPM
    bpmValue.textContent = bpmSlider.value;

    // Mettre à jour l'affichage BPM dans la barre supérieure si présent
    if (bpmDisplay) {
      bpmDisplay.textContent = bpmSlider.value;
    }

    // Initialiser l'affichage du champ Beat/Note et de la mesure
    if (beatInput) {
      beatInput.value = String(beatsPerMeasure);
    }
    if (noteBtn) {
      // Déterminer la représentation de la valeur de note initiale
      if (noteDenominator === 4) {
        noteBtn.textContent = '1/4';
      } else if (noteDenominator === 8) {
        noteBtn.textContent = '1/8';
      } else if (noteDenominator === 16) {
        noteBtn.textContent = '1/16';
      } else {
        noteBtn.textContent = `1/${noteDenominator}`;
      }
    }
    if (measureDisplay) {
      measureDisplay.textContent = `${beatsPerMeasure}/${noteDenominator}`;
    }

    // Précharger le sample "beep" à partir de la chaîne base64.
    // Cela initialise le contexte audio et décode l'échantillon pour une lecture fluide.
    // La promesse est ignorée ici, car le chargement peut se poursuivre en arrière-plan.
    loadSample(BEEP_SAMPLE_DATA_URI);

    // Mettre à jour la position initiale de l'aiguille en fonction du BPM par défaut
    updatePointer();

    // Créer les diodes en fonction du nombre de temps initial
    createDiodes();
  }

  // Jouer un bip court
  async function playClick(volume = 0.7, frequency = 1000, isDownBeat = false) {
    // Créer le contexte audio si nécessaire
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    // Assurer que le contexte est actif (certaines plateformes suspendent l'audio jusqu'à une interaction utilisateur)
    if (audioCtx.state === 'suspended') {
      try {
        await audioCtx.resume();
      } catch (_) {
        // ignore
      }
    }
    const now = audioCtx.currentTime;
    const selectedSound = soundSelect ? soundSelect.value : 'oscillator';
    // Si l'option sample est choisie et que le buffer est prêt, jouer le sample
    if (selectedSound === 'sample' && sampleBuffer) {
      const source = audioCtx.createBufferSource();
      source.buffer = sampleBuffer;
      // Si c'est le premier temps de la mesure, monter le pitch d'une octave
      source.playbackRate.value = isDownBeat ? 2.0 : 1.0;
      const gainNode = audioCtx.createGain();
      gainNode.gain.value = volume;
      source.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      source.start(now);
      // Pas besoin d'appeler stop() : le BufferSource s'arrête à la fin de l'échantillon
    } else {
      // Sinon, fallback sur un oscillateur (click classique)
      const osc = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();
      // Doubler la fréquence pour le premier temps
      osc.frequency.value = isDownBeat ? frequency * 2 : frequency;
      // Utiliser une onde carré pour un clic sec
      osc.type = 'square';
      gainNode.gain.value = volume;
      osc.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.05);
    }

    // Animer les barres du cadran pour un feedback visuel
    animateBars();

    // Neon diodes are highlighted in tick(); no need to blink a light bar here
  }

  // Fonction pour animer les barres du cadran
  function animateBars() {
    const bars = document.querySelectorAll('.bars span');
    bars.forEach((bar) => {
      // Hauteur aléatoire entre 40% et 90%
      const height = 40 + Math.random() * 50;
      bar.style.height = `${height}%`;
    });
    // La barre lumineuse est clignotée séparément lors du premier temps via playClick()
  }

  // Mettre à jour la rotation de l'aiguille en fonction du BPM
  function updatePointer() {
    const bpm = parseInt(bpmSlider.value, 10);
    const min = parseInt(bpmSlider.min, 10);
    const max = parseInt(bpmSlider.max, 10);
    // Si l'aiguille du cadran existe encore (ancienne version), mettre à jour sa rotation
    if (pointer) {
      const angle = ((bpm - min) / (max - min)) * 270 - 135;
      pointer.style.transform = `rotate(${angle}deg)`;
    }
    // Mettre à jour l'affichage BPM dans la barre supérieure
    if (bpmDisplay) {
      bpmDisplay.textContent = bpmSlider.value;
    }
    // Mettre à jour l'affichage numérique du tempo
    updateTempoDisplay();
  }

  // Charger le sample à partir d'un fichier audio
  async function loadSample(url) {
    // Créer le contexte si nécessaire
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    try {
      const response = await fetch(url);
      const arrayBuffer = await response.arrayBuffer();
      sampleBuffer = await audioCtx.decodeAudioData(arrayBuffer);
    } catch (err) {
      console.error('Erreur lors du chargement du sample :', err);
    }
  }

  // Démarrer le métronome et le compte à rebours
  function startMetronome() {
    if (clickIntervalId) return;
    // Reset counters and apply current settings
    beatCounter = 0;
    patternIndex = 0;
    updateMaskVariables();
    // Reset diodes to an inactive state before starting
    resetDiodes();
    // Initialize countdown from the UI values
    const minutes = parseInt(countMinInput.value, 10) || 0;
    const seconds = parseInt(countSecInput.value, 10) || 0;
    countRemaining = minutes * 60 + seconds;
    updateCountdownLabel();
    // Start countdown interval if a duration is specified
    if (countRemaining > 0) {
      countdownIntervalId = setInterval(() => {
        countRemaining--;
        updateCountdownLabel();
        if (countRemaining <= 0) {
          stopMetronome();
        }
      }, 1000);
    }
    // Schedule the click interval based on the current BPM and note value
    scheduleClickInterval();
    // Disable start button and enable stop
    toggleControls(true);
    // Update LED and status text to indicate running state
    if (led) {
      const rootStyles = getComputedStyle(document.documentElement);
      const activeColor = rootStyles.getPropertyValue('--led-active');
      led.style.backgroundColor = activeColor.trim();
      led.style.boxShadow = `0 0 8px ${activeColor.trim()}`;
    }
    if (statusText) {
      statusText.textContent = 'Running';
    }
  }

  // Mettre à jour l'affichage du compte à rebours
  function updateCountdownLabel() {
    const min = Math.floor(countRemaining / 60);
    const sec = countRemaining % 60;
    countdownLabel.textContent = `${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  }

  // Arrêter le métronome et le compte à rebours
  function stopMetronome() {
    if (clickIntervalId) {
      clearInterval(clickIntervalId);
      clickIntervalId = null;
    }
    if (countdownIntervalId) {
      clearInterval(countdownIntervalId);
      countdownIntervalId = null;
    }
    toggleControls(false);

    // Réinitialiser l'indicateur LED et le texte de statut
    if (led) {
      const rootStyles = getComputedStyle(document.documentElement);
      const inactiveColor = rootStyles.getPropertyValue('--led-inactive');
      led.style.backgroundColor = inactiveColor.trim();
      led.style.boxShadow = '0 0 4px rgba(0,0,0,0.5)';
    }
    if (statusText) {
      statusText.textContent = 'Ready';
    }
  }

  // Activer/désactiver les boutons et champs
  function toggleControls(running) {
    // Keep most controls enabled during playback for real‑time adjustments
    bpmSlider.disabled = false;
    if (beatInput) beatInput.disabled = false;
    if (noteBtn) noteBtn.disabled = false;
    maskModeSelect.disabled = false;
    maskProbabilityInput.disabled = false;
    maskPatternInput.disabled = false;
    countMinInput.disabled = false;
    countSecInput.disabled = false;
    // Allow changing sound in real time as well
    if (soundSelect) soundSelect.disabled = false;
    // Only disable the start button when playing, and enable stop accordingly
    startBtn.disabled = running;
    stopBtn.disabled = !running;
    // Disable preset management while playing to avoid inconsistencies
    savePresetBtn.disabled = running;
    presetNameInput.disabled = running;
    presetSelect.disabled = running;
    deletePresetBtn.disabled = running;
  }

  // Sauvegarder le preset actuel
  function savePreset() {
    const name = presetNameInput.value.trim();
    if (!name) return;
    const preset = {
      name,
      bpm: parseInt(bpmSlider.value, 10),
      beats: beatsPerMeasure,
      note: noteDenominator,
      maskMode: maskModeSelect.value,
      probability: parseFloat(maskProbabilityInput.value) || 0,
      pattern: maskPatternInput.value.trim() || '1',
      minutes: parseInt(countMinInput.value, 10) || 0,
      seconds: parseInt(countSecInput.value, 10) || 0,
    };
    // Vérifier si un preset du même nom existe
    const index = presets.findIndex((p) => p.name === name);
    if (index >= 0) {
      presets[index] = preset;
    } else {
      presets.push(preset);
    }
    persistPresets();
    updatePresetSelect();
    presetNameInput.value = '';
  }

  // Charger le preset sélectionné
  function loadPreset() {
    const selectedName = presetSelect.value;
    if (!selectedName) return;
    const preset = presets.find((p) => p.name === selectedName);
    if (!preset) return;
    bpmSlider.value = preset.bpm;
    bpmValue.textContent = preset.bpm;
    // Restore beats per measure and note value from the preset
    beatsPerMeasure = preset.beats || 4;
    noteDenominator = preset.note || 4;
    // Update the beat input and note button text
    if (beatInput) {
      beatInput.value = String(beatsPerMeasure);
    }
    // Update the note button text (1/4, 1/8 or 1/16)
    if (noteDenominator === 4) {
      noteBtn.textContent = '1/4';
    } else if (noteDenominator === 8) {
      noteBtn.textContent = '1/8';
    } else if (noteDenominator === 16) {
      noteBtn.textContent = '1/16';
    } else {
      noteBtn.textContent = `1/${noteDenominator}`;
    }
    measureDisplay.textContent = `${beatsPerMeasure}/${noteDenominator}`;
    // Recreate diodes based on the loaded beats per measure
    createDiodes();
    resetDiodes();
    // Mettre à jour la rotation de l'aiguille après le chargement du preset
    updatePointer();
    maskModeSelect.value = preset.maskMode;
    maskProbabilityInput.value = preset.probability;
    maskPatternInput.value = preset.pattern;
    countMinInput.value = preset.minutes;
    countSecInput.value = preset.seconds;
    updateMaskInputsVisibility();
  }

  // Supprimer le preset sélectionné
  function deletePreset() {
    const selectedName = presetSelect.value;
    if (!selectedName) return;
    presets = presets.filter((p) => p.name !== selectedName);
    persistPresets();
    updatePresetSelect();
  }

  // Mettre à jour la liste déroulante des presets
  function updatePresetSelect() {
    // Vider la liste
    presetSelect.innerHTML = '<option value="">-- Choisir --</option>';
    presets.forEach((p) => {
      const option = document.createElement('option');
      option.value = p.name;
      option.textContent = p.name;
      presetSelect.appendChild(option);
    });
  }

  // Persister les presets dans localStorage
  function persistPresets() {
    localStorage.setItem('metronomePresets', JSON.stringify(presets));
  }

  // Afficher/masquer les champs de masquage selon le mode
  function updateMaskInputsVisibility() {
    const mode = maskModeSelect.value;
    if (mode === 'random') {
      maskProbabilityGroup.style.display = 'flex';
      maskPatternGroup.style.display = 'none';
    } else if (mode === 'cyclic') {
      maskProbabilityGroup.style.display = 'none';
      maskPatternGroup.style.display = 'flex';
    } else {
      maskProbabilityGroup.style.display = 'none';
      maskPatternGroup.style.display = 'none';
    }
  }

  /**
   * Convertit les coordonnées du pointeur en angle et met à jour le tempo.
   * L'angle est calculé de sorte que -135° corresponde au BPM minimal et
   * 135° au BPM maximal. Le pointeur vertical (0°) correspond au milieu de la plage.
   * @param {MouseEvent|TouchEvent} ev
   */
  function handleKnobDrag(ev) {
    if (!dialContainer || !bpmSlider) return;
    // Obtenir les coordonnées du centre du cadran
    const rect = dialContainer.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    let clientX, clientY;
    if (ev.touches && ev.touches[0]) {
      clientX = ev.touches[0].clientX;
      clientY = ev.touches[0].clientY;
    } else {
      clientX = ev.clientX;
      clientY = ev.clientY;
    }
    // Calcule l'angle en degrés avec 0° en haut et valeurs croissantes dans le sens horaire.
    // dx = déplacement horizontal, dy = déplacement vertical
    const dx = clientX - centerX;
    const dy = clientY - centerY;
    let angle = Math.atan2(dx, centerY - clientY) * 180 / Math.PI;
    // Normaliser l'angle dans la plage [-180, 180]
    if (angle < -180) angle += 360;
    if (angle > 180) angle -= 360;
    // Contraindre l'angle à [-135°, 135°] pour éviter de passer derrière le cadran
    if (angle < -135) angle = -135;
    if (angle > 135) angle = 135;
    // Convertir l'angle contraint en BPM
    const minVal = parseInt(bpmSlider.min, 10);
    const maxVal = parseInt(bpmSlider.max, 10);
    let bpm = Math.round(minVal + ((angle + 135) / 270) * (maxVal - minVal));
    // Apply the new value and update indicators
    bpmSlider.value = bpm;
    bpmValue.textContent = bpm;
    if (bpmDisplay) bpmDisplay.textContent = bpm;
    updatePointer();
    // Restart the interval if the metronome is running to reflect the new tempo in real time
    if (clickIntervalId) {
      restartClickInterval();
    }
    ev.preventDefault();
  }

  // Gérer les taps pour calculer le tempo
  function handleTapTempo() {
    const now = performance.now();
    // Réinitialiser si plus de 2 s entre les taps
    if (tapTimes.length > 0 && now - tapTimes[tapTimes.length - 1] > 2000) {
      tapTimes = [];
    }
    tapTimes.push(now);
    if (tapTimes.length >= 2) {
      const intervals = [];
      for (let i = 1; i < tapTimes.length; i++) {
        intervals.push(tapTimes[i] - tapTimes[i - 1]);
      }
      const avgInterval = intervals.reduce((a, b) => a + b, 0) / intervals.length;
      let bpm = Math.round(60000 / avgInterval);
      // Clamp BPM to slider range
      if (bpm < parseInt(bpmSlider.min, 10)) bpm = parseInt(bpmSlider.min, 10);
      if (bpm > parseInt(bpmSlider.max, 10)) bpm = parseInt(bpmSlider.max, 10);
      bpmSlider.value = bpm;
      bpmValue.textContent = bpm;
      // Update the pointer rotation to reflect the new tempo
      updatePointer();
      // Restart interval if metronome is running to apply new tempo
      if (clickIntervalId) {
        restartClickInterval();
      }
    }
  }

  // Gestionnaires d'événements
  bpmSlider.addEventListener('input', () => {
    bpmValue.textContent = bpmSlider.value;
    updatePointer();
    // If the metronome is running, restart the interval to apply the new BPM
    if (clickIntervalId) {
      restartClickInterval();
    }
  });

  // Enable dragging on the numeric tempo display to adjust BPM in real time
  if (tempoMain) {
    tempoMain.addEventListener('mousedown', (e) => {
      e.preventDefault();
      isDraggingTempo = true;
      tempoDragStartY = e.clientY;
      tempoDragStartBpm = parseInt(bpmSlider.value, 10);
    });
    tempoMain.addEventListener('touchstart', (e) => {
      e.preventDefault();
      const touch = e.touches[0];
      isDraggingTempo = true;
      tempoDragStartY = touch.clientY;
      tempoDragStartBpm = parseInt(bpmSlider.value, 10);
    }, { passive: false });
  }
  // Handle mousemove and touchmove globally
  window.addEventListener('mousemove', (e) => {
    if (!isDraggingTempo) return;
    e.preventDefault();
    const dy = tempoDragStartY - e.clientY;
    // Adjust sensitivity: 1 BPM per 2 pixels moved up
    const delta = Math.round(dy / 2);
    const newBpm = Math.min(Math.max(tempoDragStartBpm + delta, parseInt(bpmSlider.min, 10)), parseInt(bpmSlider.max, 10));
    bpmSlider.value = newBpm;
    bpmValue.textContent = newBpm;
    updatePointer();
    if (clickIntervalId) {
      restartClickInterval();
    }
  });
  window.addEventListener('mouseup', () => {
    isDraggingTempo = false;
  });
  window.addEventListener('touchmove', (e) => {
    if (!isDraggingTempo) return;
    e.preventDefault();
    const touch = e.touches[0];
    const dy = tempoDragStartY - touch.clientY;
    const delta = Math.round(dy / 2);
    const newBpm = Math.min(Math.max(tempoDragStartBpm + delta, parseInt(bpmSlider.min, 10)), parseInt(bpmSlider.max, 10));
    bpmSlider.value = newBpm;
    bpmValue.textContent = newBpm;
    updatePointer();
    if (clickIntervalId) {
      restartClickInterval();
    }
  }, { passive: false });
  window.addEventListener('touchend', () => {
    isDraggingTempo = false;
  });
  maskModeSelect.addEventListener('change', () => {
    updateMaskInputsVisibility();
    // Update mask variables and restart interval if running
    if (clickIntervalId) {
      restartClickInterval();
    }
  });
  startBtn.addEventListener('click', startMetronome);
  stopBtn.addEventListener('click', stopMetronome);
  savePresetBtn.addEventListener('click', savePreset);
  presetSelect.addEventListener('change', loadPreset);
  deletePresetBtn.addEventListener('click', deletePreset);

  // Tap tempo event listener
  if (tapTempoBtn) {
    tapTempoBtn.addEventListener('click', handleTapTempo);
  }

  // Mask probability change: restart click interval during playback
  maskProbabilityInput.addEventListener('input', () => {
    if (clickIntervalId) {
      restartClickInterval();
    }
  });
  // Mask pattern change: reset pattern index and restart
  maskPatternInput.addEventListener('input', () => {
    patternIndex = 0;
    if (clickIntervalId) {
      restartClickInterval();
    }
  });

  // Update countdown remaining time when user edits duration fields
  function updateCountdownFromFields() {
    const min = parseInt(countMinInput.value, 10) || 0;
    const sec = parseInt(countSecInput.value, 10) || 0;
    countRemaining = min * 60 + sec;
    updateCountdownLabel();
  }
  countMinInput.addEventListener('input', updateCountdownFromFields);
  countSecInput.addEventListener('input', updateCountdownFromFields);

  // Beat input: allow direct numeric entry for beats per measure
  if (beatInput) {
    beatInput.addEventListener('input', () => {
      let val = parseInt(beatInput.value, 10);
      if (!isFinite(val)) return;
      if (val < 1) val = 1;
      if (val > 12) val = 12;
      beatsPerMeasure = val;
      beatInput.value = String(val);
      measureDisplay.textContent = `${beatsPerMeasure}/${noteDenominator}`;
      // Rebuild the diodes to match the new number of beats
      createDiodes();
      resetDiodes();
      // If running, restart interval to apply new beat count
      if (clickIntervalId) {
        restartClickInterval();
      }
    });
  }

  // Note button: cycle through note values (1/4, 1/8, 1/16)
  if (noteBtn) {
    noteBtn.addEventListener('click', () => {
      // Cycle to the next value: 4 → 8 → 16 → 4
      if (noteDenominator === 4) {
        noteDenominator = 8;
        noteBtn.textContent = '1/8';
      } else if (noteDenominator === 8) {
        noteDenominator = 16;
        noteBtn.textContent = '1/16';
      } else {
        noteDenominator = 4;
        noteBtn.textContent = '1/4';
      }
      // Update the measure display
      measureDisplay.textContent = `${beatsPerMeasure}/${noteDenominator}`;
      // Restart interval if metronome is running
      if (clickIntervalId) {
        restartClickInterval();
      }
    });
  }

  // Gestionnaire de glissement pour le cadran afin de changer le tempo en faisant tourner le bouton
  if (dialContainer) {
    // Démarrage du glissement
    dialContainer.addEventListener('mousedown', (e) => {
      isDraggingKnob = true;
      handleKnobDrag(e);
    });
    // Mouvement pendant le glissement
    window.addEventListener('mousemove', (e) => {
      if (isDraggingKnob) handleKnobDrag(e);
    });
    // Fin du glissement
    window.addEventListener('mouseup', () => {
      isDraggingKnob = false;
    });
    // Support tactile
    dialContainer.addEventListener('touchstart', (e) => {
      isDraggingKnob = true;
      handleKnobDrag(e);
    }, { passive: false });
    window.addEventListener('touchmove', (e) => {
      if (isDraggingKnob) handleKnobDrag(e);
    }, { passive: false });
    window.addEventListener('touchend', () => {
      isDraggingKnob = false;
    });
  }

  // Démarrer l'application
  init();
})();