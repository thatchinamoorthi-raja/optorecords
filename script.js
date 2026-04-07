// ── STATE ─────────────────────────────────────────────────────────────────────
const state = {
  complaint: '', duration: '', vision: '', eye: '', onset: '',
  symptoms: [], ocularVision: [], ocularSurg: [], ocularTrauma: [],
  medHistory: {}, noMedHistory: false,
  familyHistory: { noHistory: false, conditions: {} },
  allergyHistory: { noAllergies: false, items: {} },
  rxHistory: { noRx: false, items: {} },
  priorConsultation: { previousVisit: '', place: '', doctor: '', treatment: '', outcome: '' }
};

const TOTAL_SECTIONS = 17;

// ── INITIALIZATION ────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('patientDate').value = new Date().toISOString().split('T')[0];
});

// ── DARK MODE ─────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  const dmBtn = document.getElementById('darkModeBtn');
  let dark = localStorage.getItem('optoTheme') === 'dark';
  applyTheme();
  
  dmBtn.addEventListener('click', () => { 
    dark = !dark; 
    applyTheme(); 
    localStorage.setItem('optoTheme', dark ? 'dark' : 'light'); 
  });
  
  function applyTheme() {
    document.body.classList.toggle('dark', dark);
    dmBtn.textContent = dark ? '☀️' : '🌙';
  }
});

// ── OPTION BUTTONS (single-select) ────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.opt-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const group = btn.dataset.group;
      document.querySelectorAll(`.opt-btn[data-group="${group}"]`).forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      
      const customInput = document.getElementById(group + 'Custom');
      
      if (btn.dataset.value === 'custom') {
        if(customInput) {
           customInput.classList.add('show');
           state[group] = customInput.value;
        }
      } else {
        if(customInput) customInput.classList.remove('show');
        state[group] = btn.dataset.value;
      }

      if (group === 'complaint') {
        const visionCard = document.getElementById('visionCard');
        if (state.complaint === 'Blurred Vision') {
          visionCard.style.display = 'block';
        } else {
          visionCard.style.display = 'none';
          state.vision = ''; 
          document.querySelectorAll('[data-group="vision"]').forEach(b => b.classList.remove('active'));
          const vc = document.getElementById('visionCustom');
          if(vc) vc.classList.remove('show');
        }
      }
      updateSummary();
    });
  });

  // Attach input listeners for custom text boxes of single selects
  ['complaint', 'vision', 'eye', 'onset'].forEach(group => {
    const input = document.getElementById(group + 'Custom');
    if (input) {
      input.addEventListener('input', e => {
        const activeBtn = document.querySelector(`.opt-btn[data-group="${group}"].active`);
        if (activeBtn && activeBtn.dataset.value === 'custom') {
          state[group] = e.target.value;
          updateSummary();
        }
      });
    }
  });

  // ── CHECKBOXES (multi-select) ─────────────────────────────────────────────────
  document.querySelectorAll('.check-item').forEach(item => {
    item.addEventListener('click', () => {
      const key = item.dataset.key;
      const val = item.dataset.value;
      const cb  = item.querySelector('input[type=checkbox]');
      
      if (!cb.checked && val === 'none') {
        // Checking the "none" option
        document.querySelectorAll(`.check-item[data-key="${key}"]`).forEach(other => {
          if (other !== item) {
            other.classList.remove('checked');
            const oc = other.querySelector('input[type=checkbox]');
            if (oc) oc.checked = false;
          }
        });
        state[key] = ['none'];
        cb.checked = true;
        item.classList.add('checked');
        
        if (key === 'ocularVision') {
          const lT = document.getElementById('lensTypeSelect');
          const sT = document.getElementById('spectacleTypeSelect');
          if(lT) lT.style.display = 'none';
          if(sT) sT.style.display = 'none';
        }
      } 
      else if (!cb.checked && val !== 'none') {
        // Checking a normal standard option -> Uncheck 'none' if active
        const noneItem = document.querySelector(`.check-item[data-key="${key}"][data-value="none"]`);
        if (noneItem && noneItem.classList.contains('checked')) {
          noneItem.classList.remove('checked');
          noneItem.querySelector('input[type=checkbox]').checked = false;
          if(state[key]) state[key] = state[key].filter(v => v !== 'none');
        }
        
        cb.checked = true;
        item.classList.add('checked');
        if (!state[key]) state[key] = [];
        if (!state[key].includes(val)) state[key].push(val);
      }
      else if (cb.checked) {
        // Unchecking an option
        cb.checked = false;
        item.classList.remove('checked');
        if (state[key]) state[key] = state[key].filter(v => v !== val);
      }

      // Contact lens & Spectacle type display toggler
      if (key === 'ocularVision' && val === 'contact lens use') {
        const lT = document.getElementById('lensTypeSelect');
        if(lT) lT.style.display = cb.checked ? 'block' : 'none';
      }
      if (key === 'ocularVision' && val === 'spectacle use') {
        const sT = document.getElementById('spectacleTypeSelect');
        if(sT) sT.style.display = cb.checked ? 'block' : 'none';
      }
      
      updateSummary();
    });
  });
});

// ── DURATION ──────────────────────────────────────────────────────────────────
function onDurationChange() {
  const sel = document.getElementById('durationSelect').value;
  const cust = document.getElementById('durationCustom');
  cust.classList.toggle('show', sel === 'custom');
  state.duration = sel === 'custom' ? cust.value : sel;
  updateSummary();
}

document.addEventListener('DOMContentLoaded', () => {
  const durationCustom = document.getElementById('durationCustom');
  if(durationCustom) {
    durationCustom.addEventListener('input', e => {
      if(document.getElementById('durationSelect').value === 'custom') {
         state.duration = e.target.value;
         updateSummary();
      }
    });
  }
});

// ── MEDICAL HISTORY ───────────────────────────────────────────────────────────
function toggleMed(key, checked) {
  const det = document.getElementById('medDetails-' + key);
  if(det) det.classList.toggle('show', checked);
  if (checked) { 
    if (!state.medHistory[key]) state.medHistory[key] = {}; 
    state.noMedHistory = false;
    const noMedCb = document.getElementById('noMedCb');
    if(noMedCb) noMedCb.checked = false;
    document.getElementById('medCheck-none')?.classList.remove('checked');
  }
  else { delete state.medHistory[key]; }
  updateSummary();
}
function toggleMedLabel(key) {
  const lbl = key === 'none' ? document.getElementById('medCheck-none') : document.getElementById('medCheck-' + key);
  const cb  = key === 'none' ? document.getElementById('noMedCb') : document.getElementById('medCb-' + key);
  if(lbl && cb) lbl.classList.toggle('checked', cb.checked);
}
function updateMedData(key, field, value) {
  if (!state.medHistory[key]) state.medHistory[key] = {};
  state.medHistory[key][field] = value;
  updateSummary();
}
function toggleNoMedHistory(checked) {
  state.noMedHistory = checked;
  const lbl = document.getElementById('medCheck-none');
  if(lbl) lbl.classList.toggle('checked', checked);
  
  if (checked) {
    ['diabetes','htn','thyroid','asthma','cvd','otherMed'].forEach(k => {
      const cb = document.getElementById('medCb-' + k);
      if (cb && cb.checked) {
        cb.checked = false;
        toggleMed(k, false);
        toggleMedLabel(k);
        const det = document.getElementById('medDetails-' + k);
        if(det) {
           det.querySelectorAll('input[type=radio]').forEach(c => c.checked = false);
           det.querySelectorAll('input[type=text]').forEach(c => c.value = '');
        }
      }
    });
  }
  updateSummary();
}

// ── FAMILY HISTORY ────────────────────────────────────────────────────────────
function toggleFamLabel(key) {
  const lbl = document.getElementById('famCheck-' + key);
  const cb  = key === 'noHistory' ? document.getElementById('noFamCb') : document.getElementById('famCb-' + key);
  if(lbl && cb) lbl.classList.toggle('checked', cb.checked);
}

function toggleFam(key, checked) {
  const det = document.getElementById('famDetails-' + key);
  if(det) det.classList.toggle('show', checked);
  
  if (checked) {
    if (!state.familyHistory.conditions[key]) state.familyHistory.conditions[key] = { rels: [], surgery: '', treatment: '' };
    const noFamCb = document.getElementById('noFamCb');
    if(noFamCb) {
      noFamCb.checked = false;
      document.getElementById('famCheck-noHistory').classList.remove('checked');
      state.familyHistory.noHistory = false;
    }
  } else {
    delete state.familyHistory.conditions[key];
  }
  updateSummary();
}

function updateFamData(key, rel, checked) {
  if (!state.familyHistory.conditions[key]) state.familyHistory.conditions[key] = { rels: [], surgery: '', treatment: '' };
  if (checked) {
    state.familyHistory.conditions[key].rels.push(rel);
  } else {
    state.familyHistory.conditions[key].rels = state.familyHistory.conditions[key].rels.filter(r => r !== rel);
  }
  updateSummary();
}

function setFamField(key, field, val) {
  if (!state.familyHistory.conditions[key]) state.familyHistory.conditions[key] = { rels: [], surgery: '', treatment: '' };
  state.familyHistory.conditions[key][field] = val;
  updateSummary();
}

function toggleNoFamHistory(checked) {
  state.familyHistory.noHistory = checked;
  const lbl = document.getElementById('famCheck-noHistory');
  if(lbl) lbl.classList.toggle('checked', checked);
  
  if (checked) {
    ['glaucoma','cataract','retinal','strabismus','amblyopia','macular','other'].forEach(k => {
      const cb = document.getElementById('famCb-' + k);
      if (cb && cb.checked) {
        cb.checked = false;
        toggleFam(k, false);
        toggleFamLabel(k);
        const det = document.getElementById('famDetails-' + k);
        if(det) {
          det.querySelectorAll('input[type=checkbox]').forEach(c => c.checked = false);
          det.querySelectorAll('input[type=text]').forEach(c => c.value = '');
        }
      }
    });
  }
  updateSummary();
}

// ── ALLERGIC HISTORY ──────────────────────────────────────────────────────────
function toggleAllergyLabel(key) {
  const lbl = document.getElementById('allergyCheck-' + key);
  const cb  = key === 'none' ? document.getElementById('noAllergyCb') : document.getElementById('allergyCb-' + key);
  if(lbl && cb) lbl.classList.toggle('checked', cb.checked);
}

function toggleAllergy(key, checked) {
  const det = document.getElementById('allergyDetails-' + key);
  if(det) det.classList.toggle('show', checked);
  
  if (checked) {
    if (!state.allergyHistory.items[key]) state.allergyHistory.items[key] = {};
    const noAllergyCb = document.getElementById('noAllergyCb');
    if(noAllergyCb) {
      noAllergyCb.checked = false;
      document.getElementById('allergyCheck-none').classList.remove('checked');
      state.allergyHistory.noAllergies = false;
    }
  } else {
    delete state.allergyHistory.items[key];
  }
  updateSummary();
}

function updateAllergyData(key, field, val) {
  if (!state.allergyHistory.items[key]) state.allergyHistory.items[key] = {};
  state.allergyHistory.items[key][field] = val;
  updateSummary();
}

function toggleNoAllergies(checked) {
  state.allergyHistory.noAllergies = checked;
  const lbl = document.getElementById('allergyCheck-none');
  if(lbl) lbl.classList.toggle('checked', checked);
  
  if (checked) {
    ['drug','food','environmental','other'].forEach(k => {
      const cb = document.getElementById('allergyCb-' + k);
      if (cb && cb.checked) {
        cb.checked = false;
        toggleAllergy(k, false);
        toggleAllergyLabel(k);
        const det = document.getElementById('allergyDetails-' + k);
        if(det) {
          det.querySelectorAll('input[type=radio]').forEach(c => c.checked = false);
          det.querySelectorAll('input[type=text]').forEach(c => c.value = '');
        }
      }
    });
  }
  updateSummary();
}

// ── MEDICATION HISTORY ────────────────────────────────────────────────────────
function toggleRxLabel(key) {
  const lbl = document.getElementById('rxCheck-' + key);
  const cb  = key === 'none' ? document.getElementById('noRxCb') : document.getElementById('rxCb-' + key);
  if(lbl && cb) lbl.classList.toggle('checked', cb.checked);
}

function toggleRx(key, checked) {
  const det = document.getElementById('rxDetails-' + key);
  if(det) det.classList.toggle('show', checked);
  
  if (checked) {
    if (!state.rxHistory.items[key]) state.rxHistory.items[key] = {};
    const noRxCb = document.getElementById('noRxCb');
    if(noRxCb) {
      noRxCb.checked = false;
      document.getElementById('rxCheck-none').classList.remove('checked');
      state.rxHistory.noRx = false;
    }
  } else {
    delete state.rxHistory.items[key];
  }
  updateSummary();
}

function updateRxData(key, field, val) {
  if (!state.rxHistory.items[key]) state.rxHistory.items[key] = {};
  state.rxHistory.items[key][field] = val;
  updateSummary();
}

function updatePrior(field, val) {
  if (!state.priorConsultation) state.priorConsultation = {};
  state.priorConsultation[field] = val;
  
  if (field === 'previousVisit') {
    const details = document.getElementById('priorDetails');
    if (details) details.style.display = (val === 'Yes') ? 'block' : 'none';
  }
  updateSummary();
}

function toggleNoRx(checked) {
  state.rxHistory.noRx = checked;
  const lbl = document.getElementById('rxCheck-none');
  if(lbl) lbl.classList.toggle('checked', checked);
  
  if (checked) {
    [1, 2, 3].forEach(k => {
      const cb = document.getElementById('rxCb-' + k);
      if (cb && cb.checked) {
        cb.checked = false;
        toggleRx(k, false);
        toggleRxLabel(k);
        const det = document.getElementById('rxDetails-' + k);
        if(det) {
          det.querySelectorAll('input[type=radio]').forEach(c => c.checked = false);
          det.querySelectorAll('input[type=text]').forEach(c => c.value = '');
        }
      }
    });
  }
  updateSummary();
}

// ── SUMMARY UPDATE ────────────────────────────────────────────────────────────
function setSV(id, rowId, value) {
  const el = document.getElementById(id);
  const row = document.getElementById(rowId);
  const filled = value && value !== '—';
  if(el) el.textContent = filled ? value : '—';
  if(row) row.classList.toggle('filled', filled);
}

function updateSummary() {
  const complaint = state.complaint;
  const duration  = state.duration;
  const vision    = state.vision;
  const eye       = state.eye;
  const onset     = state.onset;
  
  const customSymptoms = document.getElementById('symptomsCustom')?.value.split(',').map(s=>s.trim()).filter(Boolean) || [];
  const allSymptoms = [...state.symptoms, ...customSymptoms];

  const name       = document.getElementById('patientName').value.trim();
  const age        = document.getElementById('patientAge').value;
  const gender     = document.getElementById('patientGender').value.trim();
  const occupation = document.getElementById('patientOccupation').value.trim();
  const optom      = document.getElementById('optomName').value.trim();
  const ophth      = document.getElementById('ophthName').value.trim();
  const examDate   = document.getElementById('patientDate').value;

  setSV('sv-occupation', 'sr-occupation', occupation);
  setSV('sv-optom',      'sr-optom',      optom);
  setSV('sv-ophth',      'sr-ophth',      ophth);
  setSV('sv-date',       'sr-date',       examDate);
  setSV('sv-complaint',  'sr-complaint',  complaint);
  setSV('sv-duration',  'sr-duration',  duration);
  setSV('sv-vision',    'sr-vision',    vision);
  setSV('sv-eye',       'sr-eye',       eye);
  setSV('sv-onset',     'sr-onset',     onset);
  setSV('sv-symptoms',  'sr-symptoms',  allSymptoms.length ? allSymptoms.join(', ') : '');

  // Prior Consultation Summary
  let priorText = '';
  if (state.priorConsultation?.previousVisit === 'Yes') {
    const p = state.priorConsultation;
    let parts = [];
    if (p.place) parts.push(p.place);
    if (p.doctor) parts.push(p.doctor);
    if (p.treatment) parts.push(`Rx: ${p.treatment}`);
    if (p.outcome) parts.push(`Outcome: ${p.outcome}`);
    priorText = parts.length ? `Yes (${parts.join(', ')})` : 'Yes';
  } else if (state.priorConsultation?.previousVisit === 'No') {
    priorText = 'No';
  }
  setSV('sv-prior', 'sr-prior', priorText);

  // Ocular history summary
  const customVis = document.getElementById('ocularVisionCustom')?.value.split(',').map(s=>s.trim()).filter(Boolean) || [];
  const customSurg = document.getElementById('ocularSurgCustom')?.value.split(',').map(s=>s.trim()).filter(Boolean) || [];
  const customTrauma = document.getElementById('ocularTraumaCustom')?.value.split(',').map(s=>s.trim()).filter(Boolean) || [];

  let ov = [...state.ocularVision].filter(x => x !== 'none');
  let filteredSurg = state.ocularSurg.filter(x => x !== 'none');
  let filteredTrauma = state.ocularTrauma.filter(x => x !== 'none');
  
  const clIdx = ov.indexOf('contact lens use');
  if (clIdx !== -1) {
    const lt = document.getElementById('lensTypeSelect')?.value;
    if (lt) ov[clIdx] = `contact lens use (${lt})`;
  }
  
  const specIdx = ov.indexOf('spectacle use');
  if (specIdx !== -1) {
    const st = document.getElementById('spectacleTypeSelect')?.value;
    if (st) ov[specIdx] = `spectacle use (${st})`;
  }
  
  const allOcular = [
    ...ov, ...customVis,
    ...filteredSurg, ...customSurg,
    ...filteredTrauma, ...customTrauma
  ];
  
  let summaryText = allOcular.join(', ');
  if (allOcular.length === 0 && (state.ocularVision.includes('none') || state.ocularSurg.includes('none') || state.ocularTrauma.includes('none'))) {
    summaryText = 'None / Unremarkable';
  }
  
  setSV('sv-ocular', 'sr-ocular', summaryText || '');

  // Medical history summary
  let medParts = [];
  if (state.noMedHistory) {
    medParts = ['Not Aware'];
  } else {
    medParts = Object.entries(state.medHistory).map(([k, d]) => {
      let nameKey = k === 'otherMed' ? (d.customName || 'Other Condition') : k;
      let parts = [nameKey];
      if (k !== 'otherMed' && d.type) parts.push(d.type);
      if (d.duration) parts.push(d.duration);
      if (d.medication) parts.push(d.medication + (d.timing ? ` (${d.timing})` : ''));
      return parts.join(' – ');
    });
  }
  setSV('sv-medical', 'sr-medical', medParts.length ? medParts.join('; ') : '');

  // Family history summary
  let famParts = [];
  if (state.familyHistory.noHistory) {
    famParts = ['Not Aware'];
  } else {
    famParts = Object.entries(state.familyHistory.conditions).map(([k, data]) => {
      let n = k.charAt(0).toUpperCase() + k.slice(1);
      if(k === 'retinal') n = 'Retinal Disorders';
      if(k === 'macular') n = 'Macular Degeneration';
      if(k === 'other') n = document.getElementById('famOtherName')?.value || 'Other Condition';
      
      const rels = data.rels || [];
      let bits = [];
      if (rels.length) bits.push(rels.join(', '));
      if (data.surgery) bits.push(`Surgery: ${data.surgery}`);
      if (data.treatment) bits.push(`Tx: ${data.treatment}`);
      
      const detailStr = bits.length ? ` (${bits.join('; ')})` : '';
      return `${n}${detailStr}`;
    });
  }
  setSV('sv-family', 'sr-family', famParts.length ? famParts.join('; ') : '');

  // Allergy history summary
  let allergyParts = [];
  if (state.allergyHistory.noAllergies) {
    allergyParts = ['Not Aware'];
  } else {
    allergyParts = Object.entries(state.allergyHistory.items).map(([k, data]) => {
      let n = k.charAt(0).toUpperCase() + k.slice(1);
      if(k === 'drug') n = 'Drug';
      if(k === 'food') n = 'Food';
      if(k === 'environmental') n = 'Environmental';
      if(k === 'other') n = 'Other';
      
      let details = [];
      if (data.severity) details.push(`Sev: ${data.severity}`);
      if (data.notes) details.push(`Triggers: ${data.notes}`);
      
      return `${n} Allergy${details.length ? ` (${details.join(', ')})` : ''}`;
    });
  }
  setSV('sv-allergy', 'sr-allergy', allergyParts.length ? allergyParts.join('; ') : '');

  // Standalone Medication history summary
  let rxParts = [];
  if (state.rxHistory.noRx) {
    rxParts = ['Not Aware'];
  } else {
    rxParts = Object.entries(state.rxHistory.items).map(([k, data]) => {
      let mainName = data.name || `Medication ${k}`;
      let details = [];
      if (data.disease) details.push(`for ${data.disease}`);
      if (data.route) details.push(data.route);
      if (data.timing) details.push(data.timing);
      if (data.duration) details.push(`for ${data.duration}`);
      
      return `${mainName}${details.length ? ` (${details.join(', ')})` : ''}`;
    });
  }
  setSV('sv-rx', 'sr-rx', rxParts.length ? rxParts.join('; ') : '');


  // Progress computation
  let filled = 0;
  if (name)      filled++;
  if (occupation) filled++;
  if (complaint) filled++;
  if (duration)  filled++;
  if (vision || complaint !== 'Blurred Vision') filled++;
  if (eye)       filled++;
  if (onset)     filled++;
  if (allSymptoms.length) filled++;
  if (priorText) filled++;
  if (allOcular.length) filled++;
  if (Object.keys(state.medHistory).length) filled++;
  if (famParts.length) filled++;
  if (allergyParts.length) filled++;
  if (optom)     filled++;
  if (ophth)     filled++;
  if (examDate)  filled++;
  if (rxParts.length) filled++;

  const pct = Math.round((filled / TOTAL_SECTIONS) * 100);
  const progressBar = document.getElementById('progressBar');
  if(progressBar) progressBar.style.width = pct + '%';
  const progressPct = document.getElementById('progressPct');
  if(progressPct) progressPct.textContent = pct + '%';

  // Clinical sentence
  const outputText = document.getElementById('outputText');
  if (!outputText) return;
  
  if (!complaint) { outputText.value = ''; return; }

  let sentence = '';
  if (name) sentence += `${name}`;
  if (age)  sentence += (name ? ', ' : '') + `a ${age}-year-old`;
  if (gender) sentence += ` ${gender.toLowerCase()}`;
  if (occupation) sentence += ` working as a ${occupation}`;
  sentence += (name || age || gender || occupation) ? ', presents' : 'Patient presents';
  sentence += ` with a chief complaint of ${complaint.toLowerCase()}`;
  if (eye)  sentence += ` in ${eye}`;
  if (duration) sentence += ` for ${duration}`;
  if (onset) sentence += `, with a ${onset} onset`;
  sentence += '.';

  if (vision && complaint === 'Blurred Vision') sentence += ` Vision difficulty is primarily for ${vision}.`;
  if (allSymptoms.length) sentence += ` Associated symptoms include ${joinList(allSymptoms)}.`;

  if (state.priorConsultation?.previousVisit === 'Yes') {
    const p = state.priorConsultation;
    let s = ` The patient has a history of a previous clinical visit`;
    if (p.place || p.doctor) {
        s += ` at a ${p.place || ''} ${p.doctor ? `consulted by an ${p.doctor}` : ''}`;
    }
    if (p.treatment) s += `, receiving ${p.treatment}`;
    if (p.outcome) s += `, with an outcome of ${p.outcome}`;
    s += `.`;
    sentence += s;
  } else if (state.priorConsultation?.previousVisit === 'No') {
    sentence += ` The patient reports no prior clinical consultations for this condition.`;
  }

  const ocularPhrases = [];
  if (ov.length || customVis.length) ocularPhrases.push(...ov, ...customVis);
  if (filteredSurg.length || customSurg.length) ocularPhrases.push(...filteredSurg.map(s => `history of ${s}`), ...customSurg.map(s => `history of ${s}`));
  if (filteredTrauma.length || customTrauma.length) ocularPhrases.push(...filteredTrauma.map(t => `history of ${t}`), ...customTrauma.map(t => `history of ${t}`));
  
  if (ocularPhrases.length) {
    sentence += ` Ocular history is notable for ${joinList(ocularPhrases)}.`;
  } else if (state.ocularVision.includes('none') || state.ocularSurg.includes('none') || state.ocularTrauma.includes('none')) {
    sentence += ` The patient has unremarkable ocular history based on selections.`;
  }

  if (state.noMedHistory) {
    sentence += ` The patient is not aware of any significant past medical history.`;
  } else if (medParts.length && !medParts.includes('Not Aware')) {
    const medStr = Object.entries(state.medHistory).map(([k, d]) => {
      let s = k === 'otherMed' ? (d.customName || 'other condition') : k;
      if (k !== 'otherMed' && d.type) s += ` (${d.type})`;
      if (d.duration) s += ` for ${d.duration}`;
      if (d.medication) s += `, on ${d.medication}`;
      if (d.timing) s += ` (${d.timing})`;
      return s;
    });
    sentence += ` Medical history includes ${joinList(medStr)}.`;
  }

  if (state.familyHistory.noHistory) {
    sentence += ` The patient is not aware of any significant family ocular history.`;
  } else if (famParts.length) {
    const famSentenceParts = Object.entries(state.familyHistory.conditions).map(([k, data]) => {
        let n = k;
        if(k === 'retinal') n = 'retinal disorders';
        if(k === 'macular') n = 'macular degeneration';
        if(k === 'other') n = document.getElementById('famOtherName')?.value.toLowerCase() || 'other ocular condition';
        
        let sub = [];
        if (data.rels && data.rels.length) sub.push(`noted in ${data.rels.join(', ')}`);
        if (data.surgery) sub.push(`with a history of ${data.surgery.toLowerCase()}`);
        if (data.treatment) sub.push(`receiving ${data.treatment.toLowerCase()}`);
        
        return `${n}${sub.length ? ` (${sub.join(', ')})` : ''}`;
    });
    sentence += ` Family history is positive for ${joinList(famSentenceParts)}.`;
  }

  if (state.allergyHistory.noAllergies) {
    sentence += ` The patient is not aware of any known allergies.`;
  } else if (allergyParts.length) {
    const algStr = Object.entries(state.allergyHistory.items).map(([k, data]) => {
      let name = (k === 'environmental' ? 'an environmental' : (k === 'other' ? 'an other' : `a ${k}`)) + ' allergy';
      let triggers = data.notes ? `to ${data.notes}` : '';
      let sev = data.severity ? `${data.severity.toLowerCase()} ` : '';
      return `${sev}${name}${triggers ? ` ${triggers}` : ''}`;
    });
    sentence += ` The patient has ${joinList(algStr)}.`;
  }

  if (state.rxHistory.noRx) {
    sentence += ` The patient is not aware of taking any active medications.`;
  } else if (rxParts.length) {
    const rxs = Object.entries(state.rxHistory.items).map(([k, d]) => {
      let str = d.name ? d.name : `a medication`;
      if (d.route) str += ` (${d.route.toLowerCase()})`;
      if (d.disease) str += ` for ${d.disease}`;
      if (d.timing) str += ` taken ${d.timing.toLowerCase()}`;
      if (d.duration) str += ` for ${d.duration}`;
      return str;
    });
    sentence += ` Current active medications include ${joinList(rxs)}.`;
  }

  if (optom || ophth) {
    let refs = [];
    if (optom) refs.push(`Optometrist ${optom}`);
    if (ophth) refs.push(`Ophthalmologist ${ophth}`);
    sentence += ` Referred/seen by ${joinList(refs)}.`;
  }

  outputText.value = sentence.trim();
}

function joinList(arr) {
  if (!arr.length) return '';
  if (arr.length === 1) return arr[0];
  return arr.slice(0, -1).join(', ') + ' and ' + arr[arr.length - 1];
}

// ── EXPORT HELPERS & PREVIEW ──────────────────────────────────────────────────
window.showPreview = function() {
  const content = getExportContent();
  if (!content) { showToast('Nothing to preview! Complete the form.'); return; }
  const cp = document.getElementById('casePreview');
  if(cp) cp.innerHTML = content.html;
  const pm = document.getElementById('previewModal');
  if(pm) pm.style.display = 'flex';
}

window.closePreview = function() {
  const pm = document.getElementById('previewModal');
  if(pm) pm.style.display = 'none';
}

function getExportContent() {
  const format = document.getElementById('exportFormat') ? document.getElementById('exportFormat').value : 'both';
  const theoryText = document.getElementById('outputText').value;
  
  if (!theoryText) return null;

  let textResult = '';
  let htmlResult = '';

  const thHtml = `<h3 style="margin:0 0 10px 0; font-size:16px; border-bottom:1px solid #ccc; padding-bottom:5px;">Clinical Narrative (Theory)</h3>
                  <div style="line-height:1.7;">${theoryText}</div>`;
  const thText = `--- Clinical Narrative (Theory) ---\n${theoryText}\n`;

  let colHtml = `<h3 style="margin:0 0 10px 0; font-size:16px; border-bottom:1px solid #ccc; padding-bottom:5px;">Summary Columns</h3>
                 <table style="width:100%; border-collapse:collapse; font-size:14px;">`;
  let colText = `--- Summary Columns ---\n`;
  
  const rows = document.querySelectorAll('.summary-row');
  let hasData = false;
  rows.forEach(row => {
    const label = row.querySelector('.summary-row-label')?.textContent;
    const val = row.querySelector('.summary-row-value')?.textContent;
    if (val && val !== '—') {
      hasData = true;
      colHtml += `<tr><td style="padding:8px 0; border-bottom:1px solid #eee; font-weight:600; width:35%; vertical-align:top; color:#444;">${label}</td><td style="padding:8px 0; border-bottom:1px solid #eee; vertical-align:top; color:#111;">${val}</td></tr>`;
      colText += `${label}: ${val}\n`;
    }
  });
  if (!hasData) colHtml += `<tr><td><em>No structured data entered.</em></td></tr>`;
  colHtml += `</table>`;

  if (format === 'theory') {
    htmlResult = thHtml;
    textResult = thText;
  } else if (format === 'column') {
    htmlResult = colHtml;
    textResult = colText;
  } else {
    htmlResult = colHtml + `<div style="margin-top:30px;"></div>` + thHtml;
    textResult = colText + `\n` + thText;
  }

  return { html: htmlResult, plain: textResult.trim() };
}

// ── COPY / PDF / CLEAR / PRINT ────────────────────────────────────────────────
function copyOutput() {
  const content = getExportContent();
  if (!content) { showToast('Complete at least the Chief Complaint!'); return; }
  navigator.clipboard.writeText(content.plain).then(() => showToast('✓ Copied to clipboard'));
}

function downloadPDF() {
    // Get your case history content
    const contentData = getExportContent();
    if (!contentData) { showToast('Nothing to export!'); return; }
    const content = contentData.html;

    // Open new window
    const win = window.open('', '', 'width=800,height=900');

    // Write clean HTML
    win.document.write(`
        <html>
        <head>
            <title>Patient Case History</title>
            <style>
                body {
                    font-family: Arial;
                    padding: 20px;
                    line-height: 1.6;
                }
                h2 {
                    text-align: center;
                }
                p {
                    margin-bottom: 10px;
                }
            </style>
        </head>
        <body>
            <h2>Optometry Case History</h2>
            ${content}
        </body>
        </html>
    `);

    win.document.close();

    // Wait for content to load, then print
    setTimeout(() => {
        win.print();
    }, 500);
}

function printOutput() {
  const content = getExportContent();
  if (!content) { showToast('Nothing to print!'); return; }
  
  const name = document.getElementById('patientName').value || 'Patient';
  const age = document.getElementById('patientAge').value ? ` | Age: ${document.getElementById('patientAge').value}` : '';
  const date = document.getElementById('patientDate').value || new Date().toLocaleDateString();

  const html = `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>OptoRecord – ${name}</title>
  <style>
    body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; max-width:800px; margin:40px auto; color:#111; line-height:1.6; }
    h1 { font-size:24px; margin-bottom:8px; border-bottom:2px solid #2563eb; padding-bottom:8px; }
    p.meta { font-size:14px; color:#555; margin-bottom:30px; font-weight:600; }
    h3 { margin-top:25px; font-size:16px; border-bottom:1px solid #ccc; padding-bottom:5px; }
    table { width:100%; border-collapse:collapse; font-size:14px; }
    td { padding:8px 0; border-bottom:1px solid #eee; vertical-align:top; }
    td:first-child { font-weight:600; width:35%; color:#444; }
  </style>
  </head><body>
    <h1>Optometry Clinical History</h1>
    <p class="meta">Patient: <span style="color:#000;">${name}</span>${age} &nbsp;&nbsp;|&nbsp;&nbsp; Date: <span style="color:#000;">${date}</span></p>
    ${content.html}
    <script>window.onload=function(){window.print();}</script>
  </body></html>`;

  const win = window.open('', '_blank');
  if(win) {
    win.document.write(html);
    win.document.close();
  } else {
    showToast('Enable popups to print');
  }
}

function clearAll() {
  if (!confirm('Clear all fields?')) return;
  state.complaint = ''; state.duration = ''; state.vision = '';
  state.eye = ''; state.onset = ''; state.symptoms = [];
  state.ocularVision = []; state.ocularCond = []; state.ocularSurg = []; state.ocularTrauma = [];
  state.medHistory = {}; state.noMedHistory = false;
  state.familyHistory = { noHistory: false, conditions: {} };
  state.allergyHistory = { noAllergies: false, items: {} };
  state.rxHistory = { noRx: false, items: {} };
  
  document.querySelectorAll('.opt-btn').forEach(b => b.classList.remove('active'));
  document.querySelectorAll('.check-item').forEach(i => { i.classList.remove('checked'); i.querySelector('input').checked = false; });
  document.querySelectorAll('.med-main-check').forEach(l => l.classList.remove('checked'));
  document.querySelectorAll('.med-details').forEach(d => d.classList.remove('show'));
  document.querySelectorAll('input[type=checkbox]').forEach(c => c.checked = false);
  document.querySelectorAll('input[type=radio]').forEach(r => r.checked = false);
  document.querySelectorAll('input[type=text], input[type=number], input[type=date]').forEach(i => {
     if(i.id !== 'patientDate') i.value = '';
  });
  
  document.getElementById('durationSelect').value = '';
  document.getElementById('durationCustom').classList.remove('show');
  
  ['complaint', 'vision', 'eye', 'onset'].forEach(group => {
     const ci = document.getElementById(group + 'Custom');
     if(ci) ci.classList.remove('show');
  });

  if(document.getElementById('lensTypeSelect')) document.getElementById('lensTypeSelect').style.display = 'none';
  if(document.getElementById('spectacleTypeSelect')) document.getElementById('spectacleTypeSelect').style.display = 'none';
  if(document.getElementById('visionCard')) document.getElementById('visionCard').style.display = 'none';
  
  updateSummary();
  showToast('✓ Cleared');
}

// ── SAVE RECORDS & MODAL ──────────────────────────────────────────────────────
let records = [];
let currentModalRecordId = null;

document.addEventListener('DOMContentLoaded', () => {
  records = JSON.parse(localStorage.getItem('optoRecords') || '[]');
  renderRecords();
});

window.saveRecord = function() {
  const content = getExportContent();
  if (!content) { showToast('Complete at least the Chief Complaint!'); return; }
  
  const name = document.getElementById('patientName').value || 'Unknown Patient';
  const age = document.getElementById('patientAge').value ? `Age: ${document.getElementById('patientAge').value}` : '';
  const date = document.getElementById('patientDate').value || new Date().toISOString().split('T')[0];
  
  const rec = { 
    id: Date.now(), 
    name, 
    age, 
    date, 
    summary: content.plain, 
    html: content.html,
    originalSummary: content.plain 
  };
  records.unshift(rec);
  localStorage.setItem('optoRecords', JSON.stringify(records));
  renderRecords();
  showToast('✓ Record saved');
}

function renderRecords() {
  const list = document.getElementById('recordsList');
  if(!list) return;
  if (!records.length) {
    list.innerHTML = '<div class="empty-records">No saved records yet. Fill in the form and click Save Record.</div>';
    return;
  }
  list.innerHTML = records.map(r => `
    <div class="record-item" onclick="openRecordModal(${r.id})">
      <div class="record-item-top">
        <span class="record-name">${r.name}</span>
        <span class="record-date">${r.date}</span>
      </div>
      <div class="record-summary">${r.summary.substring(0, 90)}…</div>
    </div>
  `).join('');
}

window.openRecordModal = function(id) {
  const rec = records.find(r => r.id === id);
  if(!rec) return;
  currentModalRecordId = id;
  
  const meta = `Patient: <strong>${rec.name}</strong> ${rec.age ? ` | ${rec.age}` : ''} | Date: ${rec.date}`;
  document.getElementById('modalRecordMeta').innerHTML = meta;
  document.getElementById('modalRecordText').value = rec.summary;
  
  document.getElementById('modalDeleteBtn').onclick = () => { deleteRecord(id); closeRecordModal(); };
  
  document.getElementById('recordModal').style.display = 'flex';
}

window.closeRecordModal = function() {
  document.getElementById('recordModal').style.display = 'none';
  currentModalRecordId = null;
}

window.saveRecordEdits = function() {
  if(!currentModalRecordId) return;
  const rec = records.find(r => r.id === currentModalRecordId);
  if(rec) {
    rec.summary = document.getElementById('modalRecordText').value;
    localStorage.setItem('optoRecords', JSON.stringify(records));
    renderRecords();
    showToast('✓ Edits saved correctly');
  }
}

window.undoRecordEdits = function() {
  if(!currentModalRecordId) return;
  const rec = records.find(r => r.id === currentModalRecordId);
  if(rec) {
    document.getElementById('modalRecordText').value = rec.originalSummary || rec.summary;
    showToast('↺ Restored to original format');
  }
}

window.deleteRecord = function(id) {
  if(!confirm("Are you sure you want to delete this record?")) return;
  records = records.filter(r => r.id !== id);
  localStorage.setItem('optoRecords', JSON.stringify(records));
  renderRecords();
  showToast('Record deleted');
}

window.downloadModalPDF = function() {
  const rec = records.find(r => r.id === currentModalRecordId);
  if(!rec) return;
  
  const currentText = document.getElementById('modalRecordText').value;
  const theHtml = `<div style="white-space:pre-wrap; line-height:1.7;">${currentText}</div>`;
  
  // Open new window
  const win = window.open('', '', 'width=800,height=900');

  // Write clean HTML
  win.document.write(`
      <html>
      <head>
          <title>Patient Case History</title>
          <style>
              body {
                  font-family: Arial;
                  padding: 20px;
                  line-height: 1.6;
              }
              h2 {
                  text-align: center;
              }
              p {
                  margin-bottom: 10px;
              }
          </style>
      </head>
      <body>
          <h2>Optometry Case History</h2>
          <p style="font-size:14px; color:#555; margin-bottom:30px; font-weight:600;">
            Patient: <span style="color:#000;">${rec.name}</span> ${rec.age ? ` | ${rec.age}` : ''} &nbsp;&nbsp;|&nbsp;&nbsp; Date: <span style="color:#000;">${rec.date}</span>
          </p>
          ${theHtml}
      </body>
      </html>
  `);

  win.document.close();

  // Wait for content to load, then print
  setTimeout(() => {
      win.print();
  }, 500);
}

window.printModalOutput = function() {
  const rec = records.find(r => r.id === currentModalRecordId);
  if(!rec) return;
  
  const currentText = document.getElementById('modalRecordText').value;
  const html = `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>OptoRecord – ${rec.name}</title>
  <style>
    body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; max-width:800px; margin:40px auto; color:#111; line-height:1.6; }
    h1 { font-size:24px; margin-bottom:8px; border-bottom:2px solid #2563eb; padding-bottom:8px; }
    p.meta { font-size:14px; color:#555; margin-bottom:30px; font-weight:600; }
  </style></head><body>
    <h1>Optometry Clinical History</h1>
    <p class="meta">Patient: <span style="color:#000;">${rec.name}</span> ${rec.age ? ` | ${rec.age}` : ''} &nbsp;&nbsp;|&nbsp;&nbsp; Date: <span style="color:#000;">${rec.date}</span></p>
    <div style="white-space:pre-wrap; font-size:14px;">${currentText}</div>
    <script>window.onload=function(){window.print();}</script>
  </body></html>`;
  const win = window.open('', '_blank');
  if(win) { win.document.write(html); win.document.close(); }
}

// ── TOAST ─────────────────────────────────────────────────────────────────────
function showToast(msg) {
  const t = document.getElementById('toast');
  if(!t) return;
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 2500);
}
