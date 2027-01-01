/* DSH Static Data Shard #3 (20270101-ae15) — 410 modules */
(function(){
  var fns = {};
  function reg(id, fn) { if (!fns[id]) fns[id] = []; fns[id].push(fn); }
  reg("crosshatchDensityPlanPanel", function(){
(function(){
var panel = document.getElementById('crosshatchDensityPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'crosshatchDensityPlan-card';
var l = document.createElement('div');
l.className = 'crosshatchDensityPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'crosshatchDensityPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCrosshatchDensityPlanPanel=function renderCrosshatchDensityPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('crosshatchDensityPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('crosshatchDensityPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('crosshatchDensityPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'crosshatchDensityPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'crosshatchDensityPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("stippleDotPlanPanel", function(){
(function(){
var panel = document.getElementById('stippleDotPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'stippleDotPlan-card';
var l = document.createElement('div');
l.className = 'stippleDotPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'stippleDotPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderStippleDotPlanPanel=function renderStippleDotPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('stippleDotPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('stippleDotPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('stippleDotPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'stippleDotPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'stippleDotPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("contourLinePlanPanel", function(){
(function(){
var panel = document.getElementById('contourLinePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'contourLinePlan-card';
var l = document.createElement('div');
l.className = 'contourLinePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'contourLinePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderContourLinePlanPanel=function renderContourLinePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('contourLinePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('contourLinePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('contourLinePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'contourLinePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'contourLinePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("waveformPeakPlanPanel", function(){
(function(){
var panel = document.getElementById('waveformPeakPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'waveformPeakPlan-card';
var l = document.createElement('div');
l.className = 'waveformPeakPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'waveformPeakPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderWaveformPeakPlanPanel=function renderWaveformPeakPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('waveformPeakPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('waveformPeakPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('waveformPeakPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'waveformPeakPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'waveformPeakPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("spectrogramBandPlanPanel", function(){
(function(){
var panel = document.getElementById('spectrogramBandPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'spectrogramBandPlan-card';
var l = document.createElement('div');
l.className = 'spectrogramBandPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'spectrogramBandPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSpectrogramBandPlanPanel=function renderSpectrogramBandPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('spectrogramBandPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('spectrogramBandPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('spectrogramBandPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'spectrogramBandPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'spectrogramBandPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("beatFlashSyncPlanPanel", function(){
(function(){
var panel = document.getElementById('beatFlashSyncPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'beatFlashSyncPlan-card';
var l = document.createElement('div');
l.className = 'beatFlashSyncPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'beatFlashSyncPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderBeatFlashSyncPlanPanel=function renderBeatFlashSyncPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('beatFlashSyncPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('beatFlashSyncPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('beatFlashSyncPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'beatFlashSyncPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'beatFlashSyncPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("bassPulseScalePlanPanel", function(){
(function(){
var panel = document.getElementById('bassPulseScalePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'bassPulseScalePlan-card';
var l = document.createElement('div');
l.className = 'bassPulseScalePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'bassPulseScalePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderBassPulseScalePlanPanel=function renderBassPulseScalePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('bassPulseScalePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('bassPulseScalePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('bassPulseScalePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'bassPulseScalePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'bassPulseScalePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("vocalFormantColorPlanPanel", function(){
(function(){
var panel = document.getElementById('vocalFormantColorPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'vocalFormantColorPlan-card';
var l = document.createElement('div');
l.className = 'vocalFormantColorPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'vocalFormantColorPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderVocalFormantColorPlanPanel=function renderVocalFormantColorPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('vocalFormantColorPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('vocalFormantColorPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('vocalFormantColorPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'vocalFormantColorPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'vocalFormantColorPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("onsetMarkerPlanPanel", function(){
(function(){
var panel = document.getElementById('onsetMarkerPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'onsetMarkerPlan-card';
var l = document.createElement('div');
l.className = 'onsetMarkerPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'onsetMarkerPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderOnsetMarkerPlanPanel=function renderOnsetMarkerPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('onsetMarkerPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('onsetMarkerPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('onsetMarkerPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'onsetMarkerPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'onsetMarkerPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("tempoRampVisualPlanPanel", function(){
(function(){
var panel = document.getElementById('tempoRampVisualPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'tempoRampVisualPlan-card';
var l = document.createElement('div');
l.className = 'tempoRampVisualPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'tempoRampVisualPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderTempoRampVisualPlanPanel=function renderTempoRampVisualPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('tempoRampVisualPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('tempoRampVisualPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('tempoRampVisualPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'tempoRampVisualPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'tempoRampVisualPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("chordColorMapPlanPanel", function(){
(function(){
var panel = document.getElementById('chordColorMapPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'chordColorMapPlan-card';
var l = document.createElement('div');
l.className = 'chordColorMapPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'chordColorMapPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderChordColorMapPlanPanel=function renderChordColorMapPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('chordColorMapPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('chordColorMapPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('chordColorMapPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'chordColorMapPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'chordColorMapPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("melodyContourLinePlanPanel", function(){
(function(){
var panel = document.getElementById('melodyContourLinePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'melodyContourLinePlan-card';
var l = document.createElement('div');
l.className = 'melodyContourLinePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'melodyContourLinePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMelodyContourLinePlanPanel=function renderMelodyContourLinePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('melodyContourLinePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('melodyContourLinePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('melodyContourLinePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'melodyContourLinePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'melodyContourLinePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("dynamicsArcVisualPlanPanel", function(){
(function(){
var panel = document.getElementById('dynamicsArcVisualPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'dynamicsArcVisualPlan-card';
var l = document.createElement('div');
l.className = 'dynamicsArcVisualPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'dynamicsArcVisualPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDynamicsArcVisualPlanPanel=function renderDynamicsArcVisualPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('dynamicsArcVisualPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('dynamicsArcVisualPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('dynamicsArcVisualPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'dynamicsArcVisualPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'dynamicsArcVisualPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("stereoFieldVisualPlanPanel", function(){
(function(){
var panel = document.getElementById('stereoFieldVisualPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'stereoFieldVisualPlan-card';
var l = document.createElement('div');
l.className = 'stereoFieldVisualPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'stereoFieldVisualPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderStereoFieldVisualPlanPanel=function renderStereoFieldVisualPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('stereoFieldVisualPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('stereoFieldVisualPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('stereoFieldVisualPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'stereoFieldVisualPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'stereoFieldVisualPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("reverbTailFadePlanPanel", function(){
(function(){
var panel = document.getElementById('reverbTailFadePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'reverbTailFadePlan-card';
var l = document.createElement('div');
l.className = 'reverbTailFadePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'reverbTailFadePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderReverbTailFadePlanPanel=function renderReverbTailFadePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('reverbTailFadePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('reverbTailFadePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('reverbTailFadePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'reverbTailFadePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'reverbTailFadePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("delayEchoVisualPlanPanel", function(){
(function(){
var panel = document.getElementById('delayEchoVisualPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'delayEchoVisualPlan-card';
var l = document.createElement('div');
l.className = 'delayEchoVisualPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'delayEchoVisualPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDelayEchoVisualPlanPanel=function renderDelayEchoVisualPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('delayEchoVisualPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('delayEchoVisualPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('delayEchoVisualPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'delayEchoVisualPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'delayEchoVisualPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("sidechainDuckVisualPlanPanel", function(){
(function(){
var panel = document.getElementById('sidechainDuckVisualPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'sidechainDuckVisualPlan-card';
var l = document.createElement('div');
l.className = 'sidechainDuckVisualPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'sidechainDuckVisualPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSidechainDuckVisualPlanPanel=function renderSidechainDuckVisualPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('sidechainDuckVisualPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('sidechainDuckVisualPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('sidechainDuckVisualPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'sidechainDuckVisualPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'sidechainDuckVisualPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("loopSeamVisualPlanPanel", function(){
(function(){
var panel = document.getElementById('loopSeamVisualPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'loopSeamVisualPlan-card';
var l = document.createElement('div');
l.className = 'loopSeamVisualPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'loopSeamVisualPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderLoopSeamVisualPlanPanel=function renderLoopSeamVisualPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('loopSeamVisualPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('loopSeamVisualPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('loopSeamVisualPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'loopSeamVisualPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'loopSeamVisualPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("sampleChopGridPlanPanel", function(){
(function(){
var panel = document.getElementById('sampleChopGridPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'sampleChopGridPlan-card';
var l = document.createElement('div');
l.className = 'sampleChopGridPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'sampleChopGridPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSampleChopGridPlanPanel=function renderSampleChopGridPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('sampleChopGridPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('sampleChopGridPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('sampleChopGridPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'sampleChopGridPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'sampleChopGridPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("midiNoteRollPlanPanel", function(){
(function(){
var panel = document.getElementById('midiNoteRollPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'midiNoteRollPlan-card';
var l = document.createElement('div');
l.className = 'midiNoteRollPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'midiNoteRollPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMidiNoteRollPlanPanel=function renderMidiNoteRollPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('midiNoteRollPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('midiNoteRollPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('midiNoteRollPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'midiNoteRollPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'midiNoteRollPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("pitchBendCurvePlanPanel", function(){
(function(){
var panel = document.getElementById('pitchBendCurvePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'pitchBendCurvePlan-card';
var l = document.createElement('div');
l.className = 'pitchBendCurvePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'pitchBendCurvePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPitchBendCurvePlanPanel=function renderPitchBendCurvePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('pitchBendCurvePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('pitchBendCurvePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('pitchBendCurvePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'pitchBendCurvePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'pitchBendCurvePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("vibratoDepthVisualPlanPanel", function(){
(function(){
var panel = document.getElementById('vibratoDepthVisualPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'vibratoDepthVisualPlan-card';
var l = document.createElement('div');
l.className = 'vibratoDepthVisualPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'vibratoDepthVisualPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderVibratoDepthVisualPlanPanel=function renderVibratoDepthVisualPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('vibratoDepthVisualPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('vibratoDepthVisualPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('vibratoDepthVisualPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'vibratoDepthVisualPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'vibratoDepthVisualPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("tremoloRateVisualPlanPanel", function(){
(function(){
var panel = document.getElementById('tremoloRateVisualPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'tremoloRateVisualPlan-card';
var l = document.createElement('div');
l.className = 'tremoloRateVisualPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'tremoloRateVisualPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderTremoloRateVisualPlanPanel=function renderTremoloRateVisualPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('tremoloRateVisualPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('tremoloRateVisualPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('tremoloRateVisualPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'tremoloRateVisualPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'tremoloRateVisualPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("arpeggioSparklePlanPanel", function(){
(function(){
var panel = document.getElementById('arpeggioSparklePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'arpeggioSparklePlan-card';
var l = document.createElement('div');
l.className = 'arpeggioSparklePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'arpeggioSparklePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderArpeggioSparklePlanPanel=function renderArpeggioSparklePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('arpeggioSparklePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('arpeggioSparklePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('arpeggioSparklePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'arpeggioSparklePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'arpeggioSparklePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("dropImpactVisualPlanPanel", function(){
(function(){
var panel = document.getElementById('dropImpactVisualPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'dropImpactVisualPlan-card';
var l = document.createElement('div');
l.className = 'dropImpactVisualPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'dropImpactVisualPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDropImpactVisualPlanPanel=function renderDropImpactVisualPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('dropImpactVisualPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('dropImpactVisualPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('dropImpactVisualPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'dropImpactVisualPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'dropImpactVisualPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("buildupRiserVisualPlanPanel", function(){
(function(){
var panel = document.getElementById('buildupRiserVisualPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'buildupRiserVisualPlan-card';
var l = document.createElement('div');
l.className = 'buildupRiserVisualPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'buildupRiserVisualPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderBuildupRiserVisualPlanPanel=function renderBuildupRiserVisualPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('buildupRiserVisualPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('buildupRiserVisualPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('buildupRiserVisualPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'buildupRiserVisualPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'buildupRiserVisualPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("silenceGapVisualPlanPanel", function(){
(function(){
var panel = document.getElementById('silenceGapVisualPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'silenceGapVisualPlan-card';
var l = document.createElement('div');
l.className = 'silenceGapVisualPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'silenceGapVisualPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSilenceGapVisualPlanPanel=function renderSilenceGapVisualPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('silenceGapVisualPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('silenceGapVisualPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('silenceGapVisualPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'silenceGapVisualPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'silenceGapVisualPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("matchCutShapePlanPanel", function(){
(function(){
var panel = document.getElementById('matchCutShapePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'matchCutShapePlan-card';
var l = document.createElement('div');
l.className = 'matchCutShapePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'matchCutShapePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMatchCutShapePlanPanel=function renderMatchCutShapePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('matchCutShapePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('matchCutShapePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('matchCutShapePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'matchCutShapePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'matchCutShapePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("whipPanBlurPlanPanel", function(){
(function(){
var panel = document.getElementById('whipPanBlurPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'whipPanBlurPlan-card';
var l = document.createElement('div');
l.className = 'whipPanBlurPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'whipPanBlurPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderWhipPanBlurPlanPanel=function renderWhipPanBlurPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('whipPanBlurPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('whipPanBlurPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('whipPanBlurPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'whipPanBlurPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'whipPanBlurPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("irisWipePlanPanel", function(){
(function(){
var panel = document.getElementById('irisWipePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'irisWipePlan-card';
var l = document.createElement('div');
l.className = 'irisWipePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'irisWipePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIrisWipePlanPanel=function renderIrisWipePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('irisWipePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('irisWipePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('irisWipePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'irisWipePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'irisWipePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("clockWipePlanPanel", function(){
(function(){
var panel = document.getElementById('clockWipePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'clockWipePlan-card';
var l = document.createElement('div');
l.className = 'clockWipePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'clockWipePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderClockWipePlanPanel=function renderClockWipePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('clockWipePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('clockWipePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('clockWipePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'clockWipePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'clockWipePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("barnDoorWipePlanPanel", function(){
(function(){
var panel = document.getElementById('barnDoorWipePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'barnDoorWipePlan-card';
var l = document.createElement('div');
l.className = 'barnDoorWipePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'barnDoorWipePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderBarnDoorWipePlanPanel=function renderBarnDoorWipePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('barnDoorWipePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('barnDoorWipePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('barnDoorWipePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'barnDoorWipePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'barnDoorWipePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("splitScreenSlidePlanPanel", function(){
(function(){
var panel = document.getElementById('splitScreenSlidePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'splitScreenSlidePlan-card';
var l = document.createElement('div');
l.className = 'splitScreenSlidePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'splitScreenSlidePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSplitScreenSlidePlanPanel=function renderSplitScreenSlidePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('splitScreenSlidePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('splitScreenSlidePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('splitScreenSlidePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'splitScreenSlidePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'splitScreenSlidePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("pushSlideTransitionPlanPanel", function(){
(function(){
var panel = document.getElementById('pushSlideTransitionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'pushSlideTransitionPlan-card';
var l = document.createElement('div');
l.className = 'pushSlideTransitionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'pushSlideTransitionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPushSlideTransitionPlanPanel=function renderPushSlideTransitionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('pushSlideTransitionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('pushSlideTransitionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('pushSlideTransitionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'pushSlideTransitionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'pushSlideTransitionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("zoomThroughTransitionPlanPanel", function(){
(function(){
var panel = document.getElementById('zoomThroughTransitionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'zoomThroughTransitionPlan-card';
var l = document.createElement('div');
l.className = 'zoomThroughTransitionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'zoomThroughTransitionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderZoomThroughTransitionPlanPanel=function renderZoomThroughTransitionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('zoomThroughTransitionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('zoomThroughTransitionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('zoomThroughTransitionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'zoomThroughTransitionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'zoomThroughTransitionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("morphDissolvePlanPanel", function(){
(function(){
var panel = document.getElementById('morphDissolvePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'morphDissolvePlan-card';
var l = document.createElement('div');
l.className = 'morphDissolvePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'morphDissolvePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMorphDissolvePlanPanel=function renderMorphDissolvePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('morphDissolvePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('morphDissolvePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('morphDissolvePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'morphDissolvePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'morphDissolvePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("lumaWipePlanPanel", function(){
(function(){
var panel = document.getElementById('lumaWipePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'lumaWipePlan-card';
var l = document.createElement('div');
l.className = 'lumaWipePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'lumaWipePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderLumaWipePlanPanel=function renderLumaWipePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('lumaWipePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('lumaWipePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('lumaWipePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'lumaWipePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'lumaWipePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("pageCurlTransitionPlanPanel", function(){
(function(){
var panel = document.getElementById('pageCurlTransitionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'pageCurlTransitionPlan-card';
var l = document.createElement('div');
l.className = 'pageCurlTransitionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'pageCurlTransitionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPageCurlTransitionPlanPanel=function renderPageCurlTransitionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('pageCurlTransitionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('pageCurlTransitionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('pageCurlTransitionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'pageCurlTransitionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'pageCurlTransitionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("cubeRotateTransitionPlanPanel", function(){
(function(){
var panel = document.getElementById('cubeRotateTransitionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'cubeRotateTransitionPlan-card';
var l = document.createElement('div');
l.className = 'cubeRotateTransitionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'cubeRotateTransitionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCubeRotateTransitionPlanPanel=function renderCubeRotateTransitionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('cubeRotateTransitionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('cubeRotateTransitionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('cubeRotateTransitionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'cubeRotateTransitionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'cubeRotateTransitionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("flipCardTransitionPlanPanel", function(){
(function(){
var panel = document.getElementById('flipCardTransitionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'flipCardTransitionPlan-card';
var l = document.createElement('div');
l.className = 'flipCardTransitionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'flipCardTransitionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderFlipCardTransitionPlanPanel=function renderFlipCardTransitionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('flipCardTransitionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('flipCardTransitionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('flipCardTransitionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'flipCardTransitionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'flipCardTransitionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("shutterBlindsTransitionPlanPanel", function(){
(function(){
var panel = document.getElementById('shutterBlindsTransitionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'shutterBlindsTransitionPlan-card';
var l = document.createElement('div');
l.className = 'shutterBlindsTransitionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'shutterBlindsTransitionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderShutterBlindsTransitionPlanPanel=function renderShutterBlindsTransitionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('shutterBlindsTransitionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('shutterBlindsTransitionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('shutterBlindsTransitionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'shutterBlindsTransitionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'shutterBlindsTransitionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("mosaicTileTransitionPlanPanel", function(){
(function(){
var panel = document.getElementById('mosaicTileTransitionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'mosaicTileTransitionPlan-card';
var l = document.createElement('div');
l.className = 'mosaicTileTransitionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'mosaicTileTransitionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMosaicTileTransitionPlanPanel=function renderMosaicTileTransitionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('mosaicTileTransitionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('mosaicTileTransitionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('mosaicTileTransitionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'mosaicTileTransitionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'mosaicTileTransitionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("rippleDissolvePlanPanel", function(){
(function(){
var panel = document.getElementById('rippleDissolvePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'rippleDissolvePlan-card';
var l = document.createElement('div');
l.className = 'rippleDissolvePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'rippleDissolvePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRippleDissolvePlanPanel=function renderRippleDissolvePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('rippleDissolvePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('rippleDissolvePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('rippleDissolvePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'rippleDissolvePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'rippleDissolvePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("inkBleedTransitionPlanPanel", function(){
(function(){
var panel = document.getElementById('inkBleedTransitionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'inkBleedTransitionPlan-card';
var l = document.createElement('div');
l.className = 'inkBleedTransitionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'inkBleedTransitionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderInkBleedTransitionPlanPanel=function renderInkBleedTransitionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('inkBleedTransitionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('inkBleedTransitionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('inkBleedTransitionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'inkBleedTransitionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'inkBleedTransitionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("lightLeakTransitionPlanPanel", function(){
(function(){
var panel = document.getElementById('lightLeakTransitionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'lightLeakTransitionPlan-card';
var l = document.createElement('div');
l.className = 'lightLeakTransitionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'lightLeakTransitionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderLightLeakTransitionPlanPanel=function renderLightLeakTransitionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('lightLeakTransitionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('lightLeakTransitionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('lightLeakTransitionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'lightLeakTransitionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'lightLeakTransitionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("filmBurnTransitionPlanPanel", function(){
(function(){
var panel = document.getElementById('filmBurnTransitionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'filmBurnTransitionPlan-card';
var l = document.createElement('div');
l.className = 'filmBurnTransitionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'filmBurnTransitionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderFilmBurnTransitionPlanPanel=function renderFilmBurnTransitionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('filmBurnTransitionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('filmBurnTransitionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('filmBurnTransitionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'filmBurnTransitionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'filmBurnTransitionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("glitchCutTransitionPlanPanel", function(){
(function(){
var panel = document.getElementById('glitchCutTransitionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'glitchCutTransitionPlan-card';
var l = document.createElement('div');
l.className = 'glitchCutTransitionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'glitchCutTransitionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGlitchCutTransitionPlanPanel=function renderGlitchCutTransitionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('glitchCutTransitionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('glitchCutTransitionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('glitchCutTransitionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'glitchCutTransitionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'glitchCutTransitionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("speedRampCutPlanPanel", function(){
(function(){
var panel = document.getElementById('speedRampCutPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'speedRampCutPlan-card';
var l = document.createElement('div');
l.className = 'speedRampCutPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'speedRampCutPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSpeedRampCutPlanPanel=function renderSpeedRampCutPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('speedRampCutPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('speedRampCutPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('speedRampCutPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'speedRampCutPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'speedRampCutPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("freezeFramePunchPlanPanel", function(){
(function(){
var panel = document.getElementById('freezeFramePunchPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'freezeFramePunchPlan-card';
var l = document.createElement('div');
l.className = 'freezeFramePunchPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'freezeFramePunchPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderFreezeFramePunchPlanPanel=function renderFreezeFramePunchPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('freezeFramePunchPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('freezeFramePunchPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('freezeFramePunchPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'freezeFramePunchPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'freezeFramePunchPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("flashFrameCutPlanPanel", function(){
(function(){
var panel = document.getElementById('flashFrameCutPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'flashFrameCutPlan-card';
var l = document.createElement('div');
l.className = 'flashFrameCutPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'flashFrameCutPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderFlashFrameCutPlanPanel=function renderFlashFrameCutPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('flashFrameCutPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('flashFrameCutPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('flashFrameCutPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'flashFrameCutPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'flashFrameCutPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("dipToColorPlanPanel", function(){
(function(){
var panel = document.getElementById('dipToColorPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'dipToColorPlan-card';
var l = document.createElement('div');
l.className = 'dipToColorPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'dipToColorPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDipToColorPlanPanel=function renderDipToColorPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('dipToColorPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('dipToColorPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('dipToColorPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'dipToColorPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'dipToColorPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("foregroundFramingPlanPanel", function(){
(function(){
var panel = document.getElementById('foregroundFramingPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'foregroundFramingPlan-card';
var l = document.createElement('div');
l.className = 'foregroundFramingPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'foregroundFramingPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderForegroundFramingPlanPanel=function renderForegroundFramingPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('foregroundFramingPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('foregroundFramingPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('foregroundFramingPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'foregroundFramingPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'foregroundFramingPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("leadingLineDepthPlanPanel", function(){
(function(){
var panel = document.getElementById('leadingLineDepthPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'leadingLineDepthPlan-card';
var l = document.createElement('div');
l.className = 'leadingLineDepthPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'leadingLineDepthPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderLeadingLineDepthPlanPanel=function renderLeadingLineDepthPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('leadingLineDepthPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('leadingLineDepthPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('leadingLineDepthPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'leadingLineDepthPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'leadingLineDepthPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("vanishingPointPlanPanel", function(){
(function(){
var panel = document.getElementById('vanishingPointPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'vanishingPointPlan-card';
var l = document.createElement('div');
l.className = 'vanishingPointPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'vanishingPointPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderVanishingPointPlanPanel=function renderVanishingPointPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('vanishingPointPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('vanishingPointPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('vanishingPointPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'vanishingPointPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'vanishingPointPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("layeredDepthBandPlanPanel", function(){
(function(){
var panel = document.getElementById('layeredDepthBandPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'layeredDepthBandPlan-card';
var l = document.createElement('div');
l.className = 'layeredDepthBandPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'layeredDepthBandPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderLayeredDepthBandPlanPanel=function renderLayeredDepthBandPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('layeredDepthBandPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('layeredDepthBandPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('layeredDepthBandPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'layeredDepthBandPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'layeredDepthBandPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("negativeSpaceBalancePlanPanel", function(){
(function(){
var panel = document.getElementById('negativeSpaceBalancePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'negativeSpaceBalancePlan-card';
var l = document.createElement('div');
l.className = 'negativeSpaceBalancePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'negativeSpaceBalancePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderNegativeSpaceBalancePlanPanel=function renderNegativeSpaceBalancePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('negativeSpaceBalancePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('negativeSpaceBalancePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('negativeSpaceBalancePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'negativeSpaceBalancePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'negativeSpaceBalancePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("symmetryBreakPlanPanel", function(){
(function(){
var panel = document.getElementById('symmetryBreakPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'symmetryBreakPlan-card';
var l = document.createElement('div');
l.className = 'symmetryBreakPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'symmetryBreakPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSymmetryBreakPlanPanel=function renderSymmetryBreakPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('symmetryBreakPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('symmetryBreakPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('symmetryBreakPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'symmetryBreakPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'symmetryBreakPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("diagonalDynamicsPlanPanel", function(){
(function(){
var panel = document.getElementById('diagonalDynamicsPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'diagonalDynamicsPlan-card';
var l = document.createElement('div');
l.className = 'diagonalDynamicsPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'diagonalDynamicsPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDiagonalDynamicsPlanPanel=function renderDiagonalDynamicsPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('diagonalDynamicsPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('diagonalDynamicsPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('diagonalDynamicsPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'diagonalDynamicsPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'diagonalDynamicsPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("goldenSpiralAnchorPlanPanel", function(){
(function(){
var panel = document.getElementById('goldenSpiralAnchorPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'goldenSpiralAnchorPlan-card';
var l = document.createElement('div');
l.className = 'goldenSpiralAnchorPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'goldenSpiralAnchorPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGoldenSpiralAnchorPlanPanel=function renderGoldenSpiralAnchorPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('goldenSpiralAnchorPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('goldenSpiralAnchorPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('goldenSpiralAnchorPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'goldenSpiralAnchorPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'goldenSpiralAnchorPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("horizonTiltPlanPanel", function(){
(function(){
var panel = document.getElementById('horizonTiltPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'horizonTiltPlan-card';
var l = document.createElement('div');
l.className = 'horizonTiltPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'horizonTiltPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderHorizonTiltPlanPanel=function renderHorizonTiltPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('horizonTiltPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('horizonTiltPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('horizonTiltPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'horizonTiltPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'horizonTiltPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("dutchAngleTensionPlanPanel", function(){
(function(){
var panel = document.getElementById('dutchAngleTensionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'dutchAngleTensionPlan-card';
var l = document.createElement('div');
l.className = 'dutchAngleTensionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'dutchAngleTensionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDutchAngleTensionPlanPanel=function renderDutchAngleTensionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('dutchAngleTensionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('dutchAngleTensionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('dutchAngleTensionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'dutchAngleTensionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'dutchAngleTensionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("overheadFlatlayGridPlanPanel", function(){
(function(){
var panel = document.getElementById('overheadFlatlayGridPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'overheadFlatlayGridPlan-card';
var l = document.createElement('div');
l.className = 'overheadFlatlayGridPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'overheadFlatlayGridPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderOverheadFlatlayGridPlanPanel=function renderOverheadFlatlayGridPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('overheadFlatlayGridPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('overheadFlatlayGridPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('overheadFlatlayGridPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'overheadFlatlayGridPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'overheadFlatlayGridPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("wormEyeScalePlanPanel", function(){
(function(){
var panel = document.getElementById('wormEyeScalePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'wormEyeScalePlan-card';
var l = document.createElement('div');
l.className = 'wormEyeScalePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'wormEyeScalePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderWormEyeScalePlanPanel=function renderWormEyeScalePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('wormEyeScalePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('wormEyeScalePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('wormEyeScalePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'wormEyeScalePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'wormEyeScalePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("birdEyePatternPlanPanel", function(){
(function(){
var panel = document.getElementById('birdEyePatternPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'birdEyePatternPlan-card';
var l = document.createElement('div');
l.className = 'birdEyePatternPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'birdEyePatternPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderBirdEyePatternPlanPanel=function renderBirdEyePatternPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('birdEyePatternPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('birdEyePatternPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('birdEyePatternPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'birdEyePatternPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'birdEyePatternPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("overShoulderDepthPlanPanel", function(){
(function(){
var panel = document.getElementById('overShoulderDepthPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'overShoulderDepthPlan-card';
var l = document.createElement('div');
l.className = 'overShoulderDepthPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'overShoulderDepthPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderOverShoulderDepthPlanPanel=function renderOverShoulderDepthPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('overShoulderDepthPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('overShoulderDepthPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('overShoulderDepthPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'overShoulderDepthPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'overShoulderDepthPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("throughDoorwayFramePlanPanel", function(){
(function(){
var panel = document.getElementById('throughDoorwayFramePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'throughDoorwayFramePlan-card';
var l = document.createElement('div');
l.className = 'throughDoorwayFramePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'throughDoorwayFramePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderThroughDoorwayFramePlanPanel=function renderThroughDoorwayFramePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('throughDoorwayFramePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('throughDoorwayFramePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('throughDoorwayFramePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'throughDoorwayFramePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'throughDoorwayFramePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("reflectionMirrorCompositionPlanPanel", function(){
(function(){
var panel = document.getElementById('reflectionMirrorCompositionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'reflectionMirrorCompositionPlan-card';
var l = document.createElement('div');
l.className = 'reflectionMirrorCompositionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'reflectionMirrorCompositionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderReflectionMirrorCompositionPlanPanel=function renderReflectionMirrorCompositionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('reflectionMirrorCompositionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('reflectionMirrorCompositionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('reflectionMirrorCompositionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'reflectionMirrorCompositionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'reflectionMirrorCompositionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("shadowShapeCompositionPlanPanel", function(){
(function(){
var panel = document.getElementById('shadowShapeCompositionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'shadowShapeCompositionPlan-card';
var l = document.createElement('div');
l.className = 'shadowShapeCompositionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'shadowShapeCompositionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderShadowShapeCompositionPlanPanel=function renderShadowShapeCompositionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('shadowShapeCompositionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('shadowShapeCompositionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('shadowShapeCompositionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'shadowShapeCompositionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'shadowShapeCompositionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("silhouetteRimCompositionPlanPanel", function(){
(function(){
var panel = document.getElementById('silhouetteRimCompositionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'silhouetteRimCompositionPlan-card';
var l = document.createElement('div');
l.className = 'silhouetteRimCompositionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'silhouetteRimCompositionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSilhouetteRimCompositionPlanPanel=function renderSilhouetteRimCompositionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('silhouetteRimCompositionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('silhouetteRimCompositionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('silhouetteRimCompositionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'silhouetteRimCompositionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'silhouetteRimCompositionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("colorFieldBlockPlanPanel", function(){
(function(){
var panel = document.getElementById('colorFieldBlockPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'colorFieldBlockPlan-card';
var l = document.createElement('div');
l.className = 'colorFieldBlockPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'colorFieldBlockPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderColorFieldBlockPlanPanel=function renderColorFieldBlockPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('colorFieldBlockPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('colorFieldBlockPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('colorFieldBlockPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'colorFieldBlockPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'colorFieldBlockPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("scaleContrastCompositionPlanPanel", function(){
(function(){
var panel = document.getElementById('scaleContrastCompositionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'scaleContrastCompositionPlan-card';
var l = document.createElement('div');
l.className = 'scaleContrastCompositionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'scaleContrastCompositionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderScaleContrastCompositionPlanPanel=function renderScaleContrastCompositionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('scaleContrastCompositionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('scaleContrastCompositionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('scaleContrastCompositionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'scaleContrastCompositionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'scaleContrastCompositionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("repetitionRhythmCompositionPlanPanel", function(){
(function(){
var panel = document.getElementById('repetitionRhythmCompositionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'repetitionRhythmCompositionPlan-card';
var l = document.createElement('div');
l.className = 'repetitionRhythmCompositionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'repetitionRhythmCompositionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRepetitionRhythmCompositionPlanPanel=function renderRepetitionRhythmCompositionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('repetitionRhythmCompositionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('repetitionRhythmCompositionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('repetitionRhythmCompositionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'repetitionRhythmCompositionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'repetitionRhythmCompositionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("isolationSubjectCompositionPlanPanel", function(){
(function(){
var panel = document.getElementById('isolationSubjectCompositionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'isolationSubjectCompositionPlan-card';
var l = document.createElement('div');
l.className = 'isolationSubjectCompositionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'isolationSubjectCompositionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIsolationSubjectCompositionPlanPanel=function renderIsolationSubjectCompositionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('isolationSubjectCompositionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('isolationSubjectCompositionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('isolationSubjectCompositionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'isolationSubjectCompositionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'isolationSubjectCompositionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("edgeCropTensionPlanPanel", function(){
(function(){
var panel = document.getElementById('edgeCropTensionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'edgeCropTensionPlan-card';
var l = document.createElement('div');
l.className = 'edgeCropTensionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'edgeCropTensionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderEdgeCropTensionPlanPanel=function renderEdgeCropTensionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('edgeCropTensionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('edgeCropTensionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('edgeCropTensionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'edgeCropTensionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'edgeCropTensionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("headroomBalancePlanPanel", function(){
(function(){
var panel = document.getElementById('headroomBalancePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'headroomBalancePlan-card';
var l = document.createElement('div');
l.className = 'headroomBalancePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'headroomBalancePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderHeadroomBalancePlanPanel=function renderHeadroomBalancePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('headroomBalancePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('headroomBalancePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('headroomBalancePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'headroomBalancePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'headroomBalancePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("rimLightIntensityPlanPanel", function(){
(function(){
var panel = document.getElementById('rimLightIntensityPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'rimLightIntensityPlan-card';
var l = document.createElement('div');
l.className = 'rimLightIntensityPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'rimLightIntensityPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRimLightIntensityPlanPanel=function renderRimLightIntensityPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('rimLightIntensityPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('rimLightIntensityPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('rimLightIntensityPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'rimLightIntensityPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'rimLightIntensityPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("practicalLightGlowPlanPanel", function(){
(function(){
var panel = document.getElementById('practicalLightGlowPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'practicalLightGlowPlan-card';
var l = document.createElement('div');
l.className = 'practicalLightGlowPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'practicalLightGlowPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPracticalLightGlowPlanPanel=function renderPracticalLightGlowPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('practicalLightGlowPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('practicalLightGlowPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('practicalLightGlowPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'practicalLightGlowPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'practicalLightGlowPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("windowLightShaftPlanPanel", function(){
(function(){
var panel = document.getElementById('windowLightShaftPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'windowLightShaftPlan-card';
var l = document.createElement('div');
l.className = 'windowLightShaftPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'windowLightShaftPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderWindowLightShaftPlanPanel=function renderWindowLightShaftPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('windowLightShaftPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('windowLightShaftPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('windowLightShaftPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'windowLightShaftPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'windowLightShaftPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("candleFlickerLightPlanPanel", function(){
(function(){
var panel = document.getElementById('candleFlickerLightPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'candleFlickerLightPlan-card';
var l = document.createElement('div');
l.className = 'candleFlickerLightPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'candleFlickerLightPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCandleFlickerLightPlanPanel=function renderCandleFlickerLightPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('candleFlickerLightPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('candleFlickerLightPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('candleFlickerLightPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'candleFlickerLightPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'candleFlickerLightPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("neonSignSpillPlanPanel", function(){
(function(){
var panel = document.getElementById('neonSignSpillPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'neonSignSpillPlan-card';
var l = document.createElement('div');
l.className = 'neonSignSpillPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'neonSignSpillPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderNeonSignSpillPlanPanel=function renderNeonSignSpillPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('neonSignSpillPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('neonSignSpillPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('neonSignSpillPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'neonSignSpillPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'neonSignSpillPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("moonlightBlueHourPlanPanel", function(){
(function(){
var panel = document.getElementById('moonlightBlueHourPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'moonlightBlueHourPlan-card';
var l = document.createElement('div');
l.className = 'moonlightBlueHourPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'moonlightBlueHourPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMoonlightBlueHourPlanPanel=function renderMoonlightBlueHourPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('moonlightBlueHourPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('moonlightBlueHourPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('moonlightBlueHourPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'moonlightBlueHourPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'moonlightBlueHourPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("goldenHourFlarePlanPanel", function(){
(function(){
var panel = document.getElementById('goldenHourFlarePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'goldenHourFlarePlan-card';
var l = document.createElement('div');
l.className = 'goldenHourFlarePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'goldenHourFlarePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGoldenHourFlarePlanPanel=function renderGoldenHourFlarePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('goldenHourFlarePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('goldenHourFlarePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('goldenHourFlarePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'goldenHourFlarePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'goldenHourFlarePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("overcastSoftShadowPlanPanel", function(){
(function(){
var panel = document.getElementById('overcastSoftShadowPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'overcastSoftShadowPlan-card';
var l = document.createElement('div');
l.className = 'overcastSoftShadowPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'overcastSoftShadowPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderOvercastSoftShadowPlanPanel=function renderOvercastSoftShadowPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('overcastSoftShadowPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('overcastSoftShadowPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('overcastSoftShadowPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'overcastSoftShadowPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'overcastSoftShadowPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("hardShadowEdgePlanPanel", function(){
(function(){
var panel = document.getElementById('hardShadowEdgePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'hardShadowEdgePlan-card';
var l = document.createElement('div');
l.className = 'hardShadowEdgePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'hardShadowEdgePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderHardShadowEdgePlanPanel=function renderHardShadowEdgePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('hardShadowEdgePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('hardShadowEdgePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('hardShadowEdgePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'hardShadowEdgePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'hardShadowEdgePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("bounceLightFillPlanPanel", function(){
(function(){
var panel = document.getElementById('bounceLightFillPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'bounceLightFillPlan-card';
var l = document.createElement('div');
l.className = 'bounceLightFillPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'bounceLightFillPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderBounceLightFillPlanPanel=function renderBounceLightFillPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('bounceLightFillPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('bounceLightFillPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('bounceLightFillPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'bounceLightFillPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'bounceLightFillPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("goboShadowPatternPlanPanel", function(){
(function(){
var panel = document.getElementById('goboShadowPatternPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'goboShadowPatternPlan-card';
var l = document.createElement('div');
l.className = 'goboShadowPatternPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'goboShadowPatternPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGoboShadowPatternPlanPanel=function renderGoboShadowPatternPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('goboShadowPatternPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('goboShadowPatternPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('goboShadowPatternPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'goboShadowPatternPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'goboShadowPatternPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("causticLightPatternPlanPanel", function(){
(function(){
var panel = document.getElementById('causticLightPatternPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'causticLightPatternPlan-card';
var l = document.createElement('div');
l.className = 'causticLightPatternPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'causticLightPatternPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCausticLightPatternPlanPanel=function renderCausticLightPatternPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('causticLightPatternPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('causticLightPatternPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('causticLightPatternPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'causticLightPatternPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'causticLightPatternPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("subsurfaceGlowSkinPlanPanel", function(){
(function(){
var panel = document.getElementById('subsurfaceGlowSkinPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'subsurfaceGlowSkinPlan-card';
var l = document.createElement('div');
l.className = 'subsurfaceGlowSkinPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'subsurfaceGlowSkinPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSubsurfaceGlowSkinPlanPanel=function renderSubsurfaceGlowSkinPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('subsurfaceGlowSkinPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('subsurfaceGlowSkinPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('subsurfaceGlowSkinPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'subsurfaceGlowSkinPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'subsurfaceGlowSkinPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("specularHighlightRollPlanPanel", function(){
(function(){
var panel = document.getElementById('specularHighlightRollPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'specularHighlightRollPlan-card';
var l = document.createElement('div');
l.className = 'specularHighlightRollPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'specularHighlightRollPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSpecularHighlightRollPlanPanel=function renderSpecularHighlightRollPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('specularHighlightRollPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('specularHighlightRollPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('specularHighlightRollPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'specularHighlightRollPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'specularHighlightRollPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("fresnelEdgeGlowPlanPanel", function(){
(function(){
var panel = document.getElementById('fresnelEdgeGlowPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'fresnelEdgeGlowPlan-card';
var l = document.createElement('div');
l.className = 'fresnelEdgeGlowPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'fresnelEdgeGlowPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderFresnelEdgeGlowPlanPanel=function renderFresnelEdgeGlowPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('fresnelEdgeGlowPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('fresnelEdgeGlowPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('fresnelEdgeGlowPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'fresnelEdgeGlowPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'fresnelEdgeGlowPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("ambientOcclusionContactPlanPanel", function(){
(function(){
var panel = document.getElementById('ambientOcclusionContactPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'ambientOcclusionContactPlan-card';
var l = document.createElement('div');
l.className = 'ambientOcclusionContactPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'ambientOcclusionContactPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAmbientOcclusionContactPlanPanel=function renderAmbientOcclusionContactPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('ambientOcclusionContactPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('ambientOcclusionContactPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('ambientOcclusionContactPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'ambientOcclusionContactPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'ambientOcclusionContactPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("volumetricFogDensityPlanPanel", function(){
(function(){
var panel = document.getElementById('volumetricFogDensityPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'volumetricFogDensityPlan-card';
var l = document.createElement('div');
l.className = 'volumetricFogDensityPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'volumetricFogDensityPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderVolumetricFogDensityPlanPanel=function renderVolumetricFogDensityPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('volumetricFogDensityPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('volumetricFogDensityPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('volumetricFogDensityPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'volumetricFogDensityPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'volumetricFogDensityPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("dustMoteLightPlanPanel", function(){
(function(){
var panel = document.getElementById('dustMoteLightPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'dustMoteLightPlan-card';
var l = document.createElement('div');
l.className = 'dustMoteLightPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'dustMoteLightPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDustMoteLightPlanPanel=function renderDustMoteLightPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('dustMoteLightPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('dustMoteLightPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('dustMoteLightPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'dustMoteLightPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'dustMoteLightPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("rainStreakWindowPlanPanel", function(){
(function(){
var panel = document.getElementById('rainStreakWindowPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'rainStreakWindowPlan-card';
var l = document.createElement('div');
l.className = 'rainStreakWindowPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'rainStreakWindowPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRainStreakWindowPlanPanel=function renderRainStreakWindowPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('rainStreakWindowPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('rainStreakWindowPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('rainStreakWindowPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'rainStreakWindowPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'rainStreakWindowPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("wetSurfaceReflectionPlanPanel", function(){
(function(){
var panel = document.getElementById('wetSurfaceReflectionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'wetSurfaceReflectionPlan-card';
var l = document.createElement('div');
l.className = 'wetSurfaceReflectionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'wetSurfaceReflectionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderWetSurfaceReflectionPlanPanel=function renderWetSurfaceReflectionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('wetSurfaceReflectionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('wetSurfaceReflectionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('wetSurfaceReflectionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'wetSurfaceReflectionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'wetSurfaceReflectionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("frostCrystalSurfacePlanPanel", function(){
(function(){
var panel = document.getElementById('frostCrystalSurfacePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'frostCrystalSurfacePlan-card';
var l = document.createElement('div');
l.className = 'frostCrystalSurfacePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'frostCrystalSurfacePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderFrostCrystalSurfacePlanPanel=function renderFrostCrystalSurfacePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('frostCrystalSurfacePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('frostCrystalSurfacePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('frostCrystalSurfacePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'frostCrystalSurfacePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'frostCrystalSurfacePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("steamWispDensityPlanPanel", function(){
(function(){
var panel = document.getElementById('steamWispDensityPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'steamWispDensityPlan-card';
var l = document.createElement('div');
l.className = 'steamWispDensityPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'steamWispDensityPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSteamWispDensityPlanPanel=function renderSteamWispDensityPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('steamWispDensityPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('steamWispDensityPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('steamWispDensityPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'steamWispDensityPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'steamWispDensityPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("smokeCurlDensityPlanPanel", function(){
(function(){
var panel = document.getElementById('smokeCurlDensityPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'smokeCurlDensityPlan-card';
var l = document.createElement('div');
l.className = 'smokeCurlDensityPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'smokeCurlDensityPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSmokeCurlDensityPlanPanel=function renderSmokeCurlDensityPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('smokeCurlDensityPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('smokeCurlDensityPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('smokeCurlDensityPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'smokeCurlDensityPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'smokeCurlDensityPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("heatHazeDistortionPlanPanel", function(){
(function(){
var panel = document.getElementById('heatHazeDistortionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'heatHazeDistortionPlan-card';
var l = document.createElement('div');
l.className = 'heatHazeDistortionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'heatHazeDistortionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderHeatHazeDistortionPlanPanel=function renderHeatHazeDistortionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('heatHazeDistortionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('heatHazeDistortionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('heatHazeDistortionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'heatHazeDistortionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'heatHazeDistortionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("rigPreflightChecklistPlanPanel", function(){
(function(){
var panel = document.getElementById('rigPreflightChecklistPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'rigPreflightChecklistPlan-card';
var l = document.createElement('div');
l.className = 'rigPreflightChecklistPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'rigPreflightChecklistPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRigPreflightChecklistPlanPanel=function renderRigPreflightChecklistPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('rigPreflightChecklistPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('rigPreflightChecklistPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('rigPreflightChecklistPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'rigPreflightChecklistPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'rigPreflightChecklistPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("autoWeightFailurePlanPanel", function(){
(function(){
var panel = document.getElementById('autoWeightFailurePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'autoWeightFailurePlan-card';
var l = document.createElement('div');
l.className = 'autoWeightFailurePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'autoWeightFailurePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAutoWeightFailurePlanPanel=function renderAutoWeightFailurePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('autoWeightFailurePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('autoWeightFailurePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('autoWeightFailurePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'autoWeightFailurePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'autoWeightFailurePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("weightInvariantPlanPanel", function(){
(function(){
var panel = document.getElementById('weightInvariantPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'weightInvariantPlan-card';
var l = document.createElement('div');
l.className = 'weightInvariantPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'weightInvariantPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderWeightInvariantPlanPanel=function renderWeightInvariantPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('weightInvariantPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('weightInvariantPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('weightInvariantPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'weightInvariantPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'weightInvariantPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("weightBleedMirrorPlanPanel", function(){
(function(){
var panel = document.getElementById('weightBleedMirrorPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'weightBleedMirrorPlan-card';
var l = document.createElement('div');
l.className = 'weightBleedMirrorPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'weightBleedMirrorPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderWeightBleedMirrorPlanPanel=function renderWeightBleedMirrorPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('weightBleedMirrorPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('weightBleedMirrorPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('weightBleedMirrorPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'weightBleedMirrorPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'weightBleedMirrorPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("extremePoseVolumePlanPanel", function(){
(function(){
var panel = document.getElementById('extremePoseVolumePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'extremePoseVolumePlan-card';
var l = document.createElement('div');
l.className = 'extremePoseVolumePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'extremePoseVolumePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderExtremePoseVolumePlanPanel=function renderExtremePoseVolumePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('extremePoseVolumePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('extremePoseVolumePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('extremePoseVolumePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'extremePoseVolumePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'extremePoseVolumePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("arkitBlendshapeCoveragePlanPanel", function(){
(function(){
var panel = document.getElementById('arkitBlendshapeCoveragePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'arkitBlendshapeCoveragePlan-card';
var l = document.createElement('div');
l.className = 'arkitBlendshapeCoveragePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'arkitBlendshapeCoveragePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderArkitBlendshapeCoveragePlanPanel=function renderArkitBlendshapeCoveragePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('arkitBlendshapeCoveragePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('arkitBlendshapeCoveragePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('arkitBlendshapeCoveragePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'arkitBlendshapeCoveragePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'arkitBlendshapeCoveragePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("shapeKeyDisciplinePlanPanel", function(){
(function(){
var panel = document.getElementById('shapeKeyDisciplinePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'shapeKeyDisciplinePlan-card';
var l = document.createElement('div');
l.className = 'shapeKeyDisciplinePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'shapeKeyDisciplinePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderShapeKeyDisciplinePlanPanel=function renderShapeKeyDisciplinePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('shapeKeyDisciplinePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('shapeKeyDisciplinePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('shapeKeyDisciplinePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'shapeKeyDisciplinePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'shapeKeyDisciplinePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("visemeBlinkRhythmPlanPanel", function(){
(function(){
var panel = document.getElementById('visemeBlinkRhythmPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'visemeBlinkRhythmPlan-card';
var l = document.createElement('div');
l.className = 'visemeBlinkRhythmPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'visemeBlinkRhythmPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderVisemeBlinkRhythmPlanPanel=function renderVisemeBlinkRhythmPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('visemeBlinkRhythmPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('visemeBlinkRhythmPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('visemeBlinkRhythmPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'visemeBlinkRhythmPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'visemeBlinkRhythmPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("boneNamingConventionPlanPanel", function(){
(function(){
var panel = document.getElementById('boneNamingConventionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'boneNamingConventionPlan-card';
var l = document.createElement('div');
l.className = 'boneNamingConventionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'boneNamingConventionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderBoneNamingConventionPlanPanel=function renderBoneNamingConventionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('boneNamingConventionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('boneNamingConventionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('boneNamingConventionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'boneNamingConventionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'boneNamingConventionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("rootBoneHierarchyPlanPanel", function(){
(function(){
var panel = document.getElementById('rootBoneHierarchyPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'rootBoneHierarchyPlan-card';
var l = document.createElement('div');
l.className = 'rootBoneHierarchyPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'rootBoneHierarchyPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRootBoneHierarchyPlanPanel=function renderRootBoneHierarchyPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('rootBoneHierarchyPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('rootBoneHierarchyPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('rootBoneHierarchyPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'rootBoneHierarchyPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'rootBoneHierarchyPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("twistBoneDistributionPlanPanel", function(){
(function(){
var panel = document.getElementById('twistBoneDistributionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'twistBoneDistributionPlan-card';
var l = document.createElement('div');
l.className = 'twistBoneDistributionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'twistBoneDistributionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderTwistBoneDistributionPlanPanel=function renderTwistBoneDistributionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('twistBoneDistributionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('twistBoneDistributionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('twistBoneDistributionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'twistBoneDistributionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'twistBoneDistributionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("correctiveShapeDriverPlanPanel", function(){
(function(){
var panel = document.getElementById('correctiveShapeDriverPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'correctiveShapeDriverPlan-card';
var l = document.createElement('div');
l.className = 'correctiveShapeDriverPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'correctiveShapeDriverPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCorrectiveShapeDriverPlanPanel=function renderCorrectiveShapeDriverPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('correctiveShapeDriverPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('correctiveShapeDriverPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('correctiveShapeDriverPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'correctiveShapeDriverPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'correctiveShapeDriverPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("skinWeightSmoothingPlanPanel", function(){
(function(){
var panel = document.getElementById('skinWeightSmoothingPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'skinWeightSmoothingPlan-card';
var l = document.createElement('div');
l.className = 'skinWeightSmoothingPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'skinWeightSmoothingPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSkinWeightSmoothingPlanPanel=function renderSkinWeightSmoothingPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('skinWeightSmoothingPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('skinWeightSmoothingPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('skinWeightSmoothingPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'skinWeightSmoothingPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'skinWeightSmoothingPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("jointOrientationAxisPlanPanel", function(){
(function(){
var panel = document.getElementById('jointOrientationAxisPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'jointOrientationAxisPlan-card';
var l = document.createElement('div');
l.className = 'jointOrientationAxisPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'jointOrientationAxisPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderJointOrientationAxisPlanPanel=function renderJointOrientationAxisPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('jointOrientationAxisPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('jointOrientationAxisPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('jointOrientationAxisPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'jointOrientationAxisPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'jointOrientationAxisPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("poleVectorPlacementPlanPanel", function(){
(function(){
var panel = document.getElementById('poleVectorPlacementPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'poleVectorPlacementPlan-card';
var l = document.createElement('div');
l.className = 'poleVectorPlacementPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'poleVectorPlacementPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPoleVectorPlacementPlanPanel=function renderPoleVectorPlacementPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('poleVectorPlacementPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('poleVectorPlacementPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('poleVectorPlacementPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'poleVectorPlacementPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'poleVectorPlacementPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("ikFkSwitchBlendPlanPanel", function(){
(function(){
var panel = document.getElementById('ikFkSwitchBlendPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'ikFkSwitchBlendPlan-card';
var l = document.createElement('div');
l.className = 'ikFkSwitchBlendPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'ikFkSwitchBlendPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIkFkSwitchBlendPlanPanel=function renderIkFkSwitchBlendPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('ikFkSwitchBlendPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('ikFkSwitchBlendPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('ikFkSwitchBlendPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'ikFkSwitchBlendPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'ikFkSwitchBlendPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("stretchSquashRigPlanPanel", function(){
(function(){
var panel = document.getElementById('stretchSquashRigPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'stretchSquashRigPlan-card';
var l = document.createElement('div');
l.className = 'stretchSquashRigPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'stretchSquashRigPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderStretchSquashRigPlanPanel=function renderStretchSquashRigPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('stretchSquashRigPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('stretchSquashRigPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('stretchSquashRigPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'stretchSquashRigPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'stretchSquashRigPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("ribbonSpineRigPlanPanel", function(){
(function(){
var panel = document.getElementById('ribbonSpineRigPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'ribbonSpineRigPlan-card';
var l = document.createElement('div');
l.className = 'ribbonSpineRigPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'ribbonSpineRigPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRibbonSpineRigPlanPanel=function renderRibbonSpineRigPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('ribbonSpineRigPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('ribbonSpineRigPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('ribbonSpineRigPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'ribbonSpineRigPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'ribbonSpineRigPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("facialRigControlPlanPanel", function(){
(function(){
var panel = document.getElementById('facialRigControlPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'facialRigControlPlan-card';
var l = document.createElement('div');
l.className = 'facialRigControlPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'facialRigControlPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderFacialRigControlPlanPanel=function renderFacialRigControlPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('facialRigControlPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('facialRigControlPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('facialRigControlPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'facialRigControlPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'facialRigControlPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("eyelidSphereSlidePlanPanel", function(){
(function(){
var panel = document.getElementById('eyelidSphereSlidePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'eyelidSphereSlidePlan-card';
var l = document.createElement('div');
l.className = 'eyelidSphereSlidePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'eyelidSphereSlidePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderEyelidSphereSlidePlanPanel=function renderEyelidSphereSlidePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('eyelidSphereSlidePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('eyelidSphereSlidePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('eyelidSphereSlidePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'eyelidSphereSlidePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'eyelidSphereSlidePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("lipSealContactPlanPanel", function(){
(function(){
var panel = document.getElementById('lipSealContactPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'lipSealContactPlan-card';
var l = document.createElement('div');
l.className = 'lipSealContactPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'lipSealContactPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderLipSealContactPlanPanel=function renderLipSealContactPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('lipSealContactPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('lipSealContactPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('lipSealContactPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'lipSealContactPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'lipSealContactPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("tongueRigPosePlanPanel", function(){
(function(){
var panel = document.getElementById('tongueRigPosePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'tongueRigPosePlan-card';
var l = document.createElement('div');
l.className = 'tongueRigPosePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'tongueRigPosePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderTongueRigPosePlanPanel=function renderTongueRigPosePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('tongueRigPosePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('tongueRigPosePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('tongueRigPosePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'tongueRigPosePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'tongueRigPosePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("hairCardRigPlanPanel", function(){
(function(){
var panel = document.getElementById('hairCardRigPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'hairCardRigPlan-card';
var l = document.createElement('div');
l.className = 'hairCardRigPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'hairCardRigPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderHairCardRigPlanPanel=function renderHairCardRigPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('hairCardRigPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('hairCardRigPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('hairCardRigPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'hairCardRigPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'hairCardRigPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("clothSkinAttachmentPlanPanel", function(){
(function(){
var panel = document.getElementById('clothSkinAttachmentPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'clothSkinAttachmentPlan-card';
var l = document.createElement('div');
l.className = 'clothSkinAttachmentPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'clothSkinAttachmentPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderClothSkinAttachmentPlanPanel=function renderClothSkinAttachmentPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('clothSkinAttachmentPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('clothSkinAttachmentPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('clothSkinAttachmentPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'clothSkinAttachmentPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'clothSkinAttachmentPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("mocapMarkerPlacementPlanPanel", function(){
(function(){
var panel = document.getElementById('mocapMarkerPlacementPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'mocapMarkerPlacementPlan-card';
var l = document.createElement('div');
l.className = 'mocapMarkerPlacementPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'mocapMarkerPlacementPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMocapMarkerPlacementPlanPanel=function renderMocapMarkerPlacementPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('mocapMarkerPlacementPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('mocapMarkerPlacementPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('mocapMarkerPlacementPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'mocapMarkerPlacementPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'mocapMarkerPlacementPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("mocapCalibrationWandPlanPanel", function(){
(function(){
var panel = document.getElementById('mocapCalibrationWandPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'mocapCalibrationWandPlan-card';
var l = document.createElement('div');
l.className = 'mocapCalibrationWandPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'mocapCalibrationWandPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMocapCalibrationWandPlanPanel=function renderMocapCalibrationWandPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('mocapCalibrationWandPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('mocapCalibrationWandPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('mocapCalibrationWandPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'mocapCalibrationWandPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'mocapCalibrationWandPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("retargetProportionPlanPanel", function(){
(function(){
var panel = document.getElementById('retargetProportionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'retargetProportionPlan-card';
var l = document.createElement('div');
l.className = 'retargetProportionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'retargetProportionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRetargetProportionPlanPanel=function renderRetargetProportionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('retargetProportionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('retargetProportionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('retargetProportionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'retargetProportionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'retargetProportionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("footSlideCleanupPlanPanel", function(){
(function(){
var panel = document.getElementById('footSlideCleanupPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'footSlideCleanupPlan-card';
var l = document.createElement('div');
l.className = 'footSlideCleanupPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'footSlideCleanupPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderFootSlideCleanupPlanPanel=function renderFootSlideCleanupPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('footSlideCleanupPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('footSlideCleanupPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('footSlideCleanupPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'footSlideCleanupPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'footSlideCleanupPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("handContactRetargetPlanPanel", function(){
(function(){
var panel = document.getElementById('handContactRetargetPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'handContactRetargetPlan-card';
var l = document.createElement('div');
l.className = 'handContactRetargetPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'handContactRetargetPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderHandContactRetargetPlanPanel=function renderHandContactRetargetPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('handContactRetargetPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('handContactRetargetPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('handContactRetargetPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'handContactRetargetPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'handContactRetargetPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("facialCaptureSolvePlanPanel", function(){
(function(){
var panel = document.getElementById('facialCaptureSolvePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'facialCaptureSolvePlan-card';
var l = document.createElement('div');
l.className = 'facialCaptureSolvePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'facialCaptureSolvePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderFacialCaptureSolvePlanPanel=function renderFacialCaptureSolvePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('facialCaptureSolvePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('facialCaptureSolvePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('facialCaptureSolvePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'facialCaptureSolvePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'facialCaptureSolvePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("bodyCaptureOcclusionPlanPanel", function(){
(function(){
var panel = document.getElementById('bodyCaptureOcclusionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'bodyCaptureOcclusionPlan-card';
var l = document.createElement('div');
l.className = 'bodyCaptureOcclusionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'bodyCaptureOcclusionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderBodyCaptureOcclusionPlanPanel=function renderBodyCaptureOcclusionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('bodyCaptureOcclusionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('bodyCaptureOcclusionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('bodyCaptureOcclusionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'bodyCaptureOcclusionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'bodyCaptureOcclusionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("inertialSensorDriftPlanPanel", function(){
(function(){
var panel = document.getElementById('inertialSensorDriftPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'inertialSensorDriftPlan-card';
var l = document.createElement('div');
l.className = 'inertialSensorDriftPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'inertialSensorDriftPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderInertialSensorDriftPlanPanel=function renderInertialSensorDriftPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('inertialSensorDriftPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('inertialSensorDriftPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('inertialSensorDriftPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'inertialSensorDriftPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'inertialSensorDriftPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("performanceCaptureSyncPlanPanel", function(){
(function(){
var panel = document.getElementById('performanceCaptureSyncPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'performanceCaptureSyncPlan-card';
var l = document.createElement('div');
l.className = 'performanceCaptureSyncPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'performanceCaptureSyncPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPerformanceCaptureSyncPlanPanel=function renderPerformanceCaptureSyncPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('performanceCaptureSyncPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('performanceCaptureSyncPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('performanceCaptureSyncPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'performanceCaptureSyncPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'performanceCaptureSyncPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("gazeTargetTrackingPlanPanel", function(){
(function(){
var panel = document.getElementById('gazeTargetTrackingPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'gazeTargetTrackingPlan-card';
var l = document.createElement('div');
l.className = 'gazeTargetTrackingPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'gazeTargetTrackingPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGazeTargetTrackingPlanPanel=function renderGazeTargetTrackingPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('gazeTargetTrackingPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('gazeTargetTrackingPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('gazeTargetTrackingPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'gazeTargetTrackingPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'gazeTargetTrackingPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("fingerCaptureGlovePlanPanel", function(){
(function(){
var panel = document.getElementById('fingerCaptureGlovePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'fingerCaptureGlovePlan-card';
var l = document.createElement('div');
l.className = 'fingerCaptureGlovePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'fingerCaptureGlovePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderFingerCaptureGlovePlanPanel=function renderFingerCaptureGlovePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('fingerCaptureGlovePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('fingerCaptureGlovePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('fingerCaptureGlovePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'fingerCaptureGlovePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'fingerCaptureGlovePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("propCaptureRegistrationPlanPanel", function(){
(function(){
var panel = document.getElementById('propCaptureRegistrationPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'propCaptureRegistrationPlan-card';
var l = document.createElement('div');
l.className = 'propCaptureRegistrationPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'propCaptureRegistrationPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPropCaptureRegistrationPlanPanel=function renderPropCaptureRegistrationPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('propCaptureRegistrationPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('propCaptureRegistrationPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('propCaptureRegistrationPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'propCaptureRegistrationPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'propCaptureRegistrationPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("virtualCameraFramingPlanPanel", function(){
(function(){
var panel = document.getElementById('virtualCameraFramingPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'virtualCameraFramingPlan-card';
var l = document.createElement('div');
l.className = 'virtualCameraFramingPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'virtualCameraFramingPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderVirtualCameraFramingPlanPanel=function renderVirtualCameraFramingPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('virtualCameraFramingPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('virtualCameraFramingPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('virtualCameraFramingPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'virtualCameraFramingPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'virtualCameraFramingPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("mocapStageVolumePlanPanel", function(){
(function(){
var panel = document.getElementById('mocapStageVolumePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'mocapStageVolumePlan-card';
var l = document.createElement('div');
l.className = 'mocapStageVolumePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'mocapStageVolumePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMocapStageVolumePlanPanel=function renderMocapStageVolumePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('mocapStageVolumePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('mocapStageVolumePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('mocapStageVolumePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'mocapStageVolumePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'mocapStageVolumePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("actorSafetyZonePlanPanel", function(){
(function(){
var panel = document.getElementById('actorSafetyZonePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'actorSafetyZonePlan-card';
var l = document.createElement('div');
l.className = 'actorSafetyZonePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'actorSafetyZonePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderActorSafetyZonePlanPanel=function renderActorSafetyZonePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('actorSafetyZonePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('actorSafetyZonePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('actorSafetyZonePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'actorSafetyZonePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'actorSafetyZonePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("takeLoggingMetadataPlanPanel", function(){
(function(){
var panel = document.getElementById('takeLoggingMetadataPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'takeLoggingMetadataPlan-card';
var l = document.createElement('div');
l.className = 'takeLoggingMetadataPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'takeLoggingMetadataPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderTakeLoggingMetadataPlanPanel=function renderTakeLoggingMetadataPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('takeLoggingMetadataPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('takeLoggingMetadataPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('takeLoggingMetadataPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'takeLoggingMetadataPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'takeLoggingMetadataPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("referenceVideoSyncPlanPanel", function(){
(function(){
var panel = document.getElementById('referenceVideoSyncPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'referenceVideoSyncPlan-card';
var l = document.createElement('div');
l.className = 'referenceVideoSyncPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'referenceVideoSyncPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderReferenceVideoSyncPlanPanel=function renderReferenceVideoSyncPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('referenceVideoSyncPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('referenceVideoSyncPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('referenceVideoSyncPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'referenceVideoSyncPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'referenceVideoSyncPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("audioCaptureSyncPlanPanel", function(){
(function(){
var panel = document.getElementById('audioCaptureSyncPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'audioCaptureSyncPlan-card';
var l = document.createElement('div');
l.className = 'audioCaptureSyncPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'audioCaptureSyncPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAudioCaptureSyncPlanPanel=function renderAudioCaptureSyncPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('audioCaptureSyncPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('audioCaptureSyncPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('audioCaptureSyncPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'audioCaptureSyncPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'audioCaptureSyncPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("depthCameraFusionPlanPanel", function(){
(function(){
var panel = document.getElementById('depthCameraFusionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'depthCameraFusionPlan-card';
var l = document.createElement('div');
l.className = 'depthCameraFusionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'depthCameraFusionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDepthCameraFusionPlanPanel=function renderDepthCameraFusionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('depthCameraFusionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('depthCameraFusionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('depthCameraFusionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'depthCameraFusionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'depthCameraFusionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("markerlessPoseEstimatePlanPanel", function(){
(function(){
var panel = document.getElementById('markerlessPoseEstimatePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'markerlessPoseEstimatePlan-card';
var l = document.createElement('div');
l.className = 'markerlessPoseEstimatePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'markerlessPoseEstimatePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMarkerlessPoseEstimatePlanPanel=function renderMarkerlessPoseEstimatePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('markerlessPoseEstimatePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('markerlessPoseEstimatePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('markerlessPoseEstimatePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'markerlessPoseEstimatePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'markerlessPoseEstimatePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("skeletonSolveResidualPlanPanel", function(){
(function(){
var panel = document.getElementById('skeletonSolveResidualPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'skeletonSolveResidualPlan-card';
var l = document.createElement('div');
l.className = 'skeletonSolveResidualPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'skeletonSolveResidualPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSkeletonSolveResidualPlanPanel=function renderSkeletonSolveResidualPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('skeletonSolveResidualPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('skeletonSolveResidualPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('skeletonSolveResidualPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'skeletonSolveResidualPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'skeletonSolveResidualPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("jointLimitClampPlanPanel", function(){
(function(){
var panel = document.getElementById('jointLimitClampPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'jointLimitClampPlan-card';
var l = document.createElement('div');
l.className = 'jointLimitClampPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'jointLimitClampPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderJointLimitClampPlanPanel=function renderJointLimitClampPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('jointLimitClampPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('jointLimitClampPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('jointLimitClampPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'jointLimitClampPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'jointLimitClampPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("contactPatchStabilityPlanPanel", function(){
(function(){
var panel = document.getElementById('contactPatchStabilityPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'contactPatchStabilityPlan-card';
var l = document.createElement('div');
l.className = 'contactPatchStabilityPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'contactPatchStabilityPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderContactPatchStabilityPlanPanel=function renderContactPatchStabilityPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('contactPatchStabilityPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('contactPatchStabilityPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('contactPatchStabilityPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'contactPatchStabilityPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'contactPatchStabilityPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("groundReactionForcePlanPanel", function(){
(function(){
var panel = document.getElementById('groundReactionForcePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'groundReactionForcePlan-card';
var l = document.createElement('div');
l.className = 'groundReactionForcePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'groundReactionForcePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGroundReactionForcePlanPanel=function renderGroundReactionForcePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('groundReactionForcePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('groundReactionForcePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('groundReactionForcePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'groundReactionForcePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'groundReactionForcePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("secondaryMotionLagPlanPanel", function(){
(function(){
var panel = document.getElementById('secondaryMotionLagPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'secondaryMotionLagPlan-card';
var l = document.createElement('div');
l.className = 'secondaryMotionLagPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'secondaryMotionLagPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSecondaryMotionLagPlanPanel=function renderSecondaryMotionLagPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('secondaryMotionLagPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('secondaryMotionLagPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('secondaryMotionLagPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'secondaryMotionLagPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'secondaryMotionLagPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("springBoneDynamicsPlanPanel", function(){
(function(){
var panel = document.getElementById('springBoneDynamicsPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'springBoneDynamicsPlan-card';
var l = document.createElement('div');
l.className = 'springBoneDynamicsPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'springBoneDynamicsPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSpringBoneDynamicsPlanPanel=function renderSpringBoneDynamicsPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('springBoneDynamicsPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('springBoneDynamicsPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('springBoneDynamicsPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'springBoneDynamicsPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'springBoneDynamicsPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("jigglePhysicsTunePlanPanel", function(){
(function(){
var panel = document.getElementById('jigglePhysicsTunePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'jigglePhysicsTunePlan-card';
var l = document.createElement('div');
l.className = 'jigglePhysicsTunePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'jigglePhysicsTunePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderJigglePhysicsTunePlanPanel=function renderJigglePhysicsTunePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('jigglePhysicsTunePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('jigglePhysicsTunePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('jigglePhysicsTunePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'jigglePhysicsTunePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'jigglePhysicsTunePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("pendulumSwingDecayPlanPanel", function(){
(function(){
var panel = document.getElementById('pendulumSwingDecayPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'pendulumSwingDecayPlan-card';
var l = document.createElement('div');
l.className = 'pendulumSwingDecayPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'pendulumSwingDecayPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPendulumSwingDecayPlanPanel=function renderPendulumSwingDecayPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('pendulumSwingDecayPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('pendulumSwingDecayPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('pendulumSwingDecayPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'pendulumSwingDecayPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'pendulumSwingDecayPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("clothSecondaryWindPlanPanel", function(){
(function(){
var panel = document.getElementById('clothSecondaryWindPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'clothSecondaryWindPlan-card';
var l = document.createElement('div');
l.className = 'clothSecondaryWindPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'clothSecondaryWindPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderClothSecondaryWindPlanPanel=function renderClothSecondaryWindPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('clothSecondaryWindPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('clothSecondaryWindPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('clothSecondaryWindPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'clothSecondaryWindPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'clothSecondaryWindPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("hairStrandCollisionPlanPanel", function(){
(function(){
var panel = document.getElementById('hairStrandCollisionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'hairStrandCollisionPlan-card';
var l = document.createElement('div');
l.className = 'hairStrandCollisionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'hairStrandCollisionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderHairStrandCollisionPlanPanel=function renderHairStrandCollisionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('hairStrandCollisionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('hairStrandCollisionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('hairStrandCollisionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'hairStrandCollisionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'hairStrandCollisionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("tailChainFollowPlanPanel", function(){
(function(){
var panel = document.getElementById('tailChainFollowPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'tailChainFollowPlan-card';
var l = document.createElement('div');
l.className = 'tailChainFollowPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'tailChainFollowPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderTailChainFollowPlanPanel=function renderTailChainFollowPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('tailChainFollowPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('tailChainFollowPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('tailChainFollowPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'tailChainFollowPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'tailChainFollowPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("earFlopSecondaryPlanPanel", function(){
(function(){
var panel = document.getElementById('earFlopSecondaryPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'earFlopSecondaryPlan-card';
var l = document.createElement('div');
l.className = 'earFlopSecondaryPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'earFlopSecondaryPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderEarFlopSecondaryPlanPanel=function renderEarFlopSecondaryPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('earFlopSecondaryPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('earFlopSecondaryPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('earFlopSecondaryPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'earFlopSecondaryPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'earFlopSecondaryPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("bellySoftBodyPlanPanel", function(){
(function(){
var panel = document.getElementById('bellySoftBodyPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'bellySoftBodyPlan-card';
var l = document.createElement('div');
l.className = 'bellySoftBodyPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'bellySoftBodyPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderBellySoftBodyPlanPanel=function renderBellySoftBodyPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('bellySoftBodyPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('bellySoftBodyPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('bellySoftBodyPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'bellySoftBodyPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'bellySoftBodyPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("cheekJigglePlanPanel", function(){
(function(){
var panel = document.getElementById('cheekJigglePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'cheekJigglePlan-card';
var l = document.createElement('div');
l.className = 'cheekJigglePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'cheekJigglePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCheekJigglePlanPanel=function renderCheekJigglePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('cheekJigglePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('cheekJigglePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('cheekJigglePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'cheekJigglePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'cheekJigglePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("breathSecondaryMotionPlanPanel", function(){
(function(){
var panel = document.getElementById('breathSecondaryMotionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'breathSecondaryMotionPlan-card';
var l = document.createElement('div');
l.className = 'breathSecondaryMotionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'breathSecondaryMotionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderBreathSecondaryMotionPlanPanel=function renderBreathSecondaryMotionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('breathSecondaryMotionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('breathSecondaryMotionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('breathSecondaryMotionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'breathSecondaryMotionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'breathSecondaryMotionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("idleMotionLayerPlanPanel", function(){
(function(){
var panel = document.getElementById('idleMotionLayerPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'idleMotionLayerPlan-card';
var l = document.createElement('div');
l.className = 'idleMotionLayerPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'idleMotionLayerPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIdleMotionLayerPlanPanel=function renderIdleMotionLayerPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('idleMotionLayerPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('idleMotionLayerPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('idleMotionLayerPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'idleMotionLayerPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'idleMotionLayerPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("proceduralWalkCyclePlanPanel", function(){
(function(){
var panel = document.getElementById('proceduralWalkCyclePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'proceduralWalkCyclePlan-card';
var l = document.createElement('div');
l.className = 'proceduralWalkCyclePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'proceduralWalkCyclePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderProceduralWalkCyclePlanPanel=function renderProceduralWalkCyclePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('proceduralWalkCyclePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('proceduralWalkCyclePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('proceduralWalkCyclePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'proceduralWalkCyclePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'proceduralWalkCyclePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("proceduralRunCyclePlanPanel", function(){
(function(){
var panel = document.getElementById('proceduralRunCyclePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'proceduralRunCyclePlan-card';
var l = document.createElement('div');
l.className = 'proceduralRunCyclePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'proceduralRunCyclePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderProceduralRunCyclePlanPanel=function renderProceduralRunCyclePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('proceduralRunCyclePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('proceduralRunCyclePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('proceduralRunCyclePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'proceduralRunCyclePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'proceduralRunCyclePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("proceduralSwimCyclePlanPanel", function(){
(function(){
var panel = document.getElementById('proceduralSwimCyclePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'proceduralSwimCyclePlan-card';
var l = document.createElement('div');
l.className = 'proceduralSwimCyclePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'proceduralSwimCyclePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderProceduralSwimCyclePlanPanel=function renderProceduralSwimCyclePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('proceduralSwimCyclePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('proceduralSwimCyclePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('proceduralSwimCyclePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'proceduralSwimCyclePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'proceduralSwimCyclePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("proceduralFlightFlapPlanPanel", function(){
(function(){
var panel = document.getElementById('proceduralFlightFlapPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'proceduralFlightFlapPlan-card';
var l = document.createElement('div');
l.className = 'proceduralFlightFlapPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'proceduralFlightFlapPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderProceduralFlightFlapPlanPanel=function renderProceduralFlightFlapPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('proceduralFlightFlapPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('proceduralFlightFlapPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('proceduralFlightFlapPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'proceduralFlightFlapPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'proceduralFlightFlapPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("lookAtProceduralPlanPanel", function(){
(function(){
var panel = document.getElementById('lookAtProceduralPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'lookAtProceduralPlan-card';
var l = document.createElement('div');
l.className = 'lookAtProceduralPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'lookAtProceduralPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderLookAtProceduralPlanPanel=function renderLookAtProceduralPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('lookAtProceduralPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('lookAtProceduralPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('lookAtProceduralPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'lookAtProceduralPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'lookAtProceduralPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("aimOffsetProceduralPlanPanel", function(){
(function(){
var panel = document.getElementById('aimOffsetProceduralPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'aimOffsetProceduralPlan-card';
var l = document.createElement('div');
l.className = 'aimOffsetProceduralPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'aimOffsetProceduralPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAimOffsetProceduralPlanPanel=function renderAimOffsetProceduralPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('aimOffsetProceduralPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('aimOffsetProceduralPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('aimOffsetProceduralPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'aimOffsetProceduralPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'aimOffsetProceduralPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("leanIntoTurnPlanPanel", function(){
(function(){
var panel = document.getElementById('leanIntoTurnPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'leanIntoTurnPlan-card';
var l = document.createElement('div');
l.className = 'leanIntoTurnPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'leanIntoTurnPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderLeanIntoTurnPlanPanel=function renderLeanIntoTurnPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('leanIntoTurnPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('leanIntoTurnPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('leanIntoTurnPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'leanIntoTurnPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'leanIntoTurnPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("bankingFlightRollPlanPanel", function(){
(function(){
var panel = document.getElementById('bankingFlightRollPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'bankingFlightRollPlan-card';
var l = document.createElement('div');
l.className = 'bankingFlightRollPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'bankingFlightRollPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderBankingFlightRollPlanPanel=function renderBankingFlightRollPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('bankingFlightRollPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('bankingFlightRollPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('bankingFlightRollPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'bankingFlightRollPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'bankingFlightRollPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("squashStretchTimingPlanPanel", function(){
(function(){
var panel = document.getElementById('squashStretchTimingPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'squashStretchTimingPlan-card';
var l = document.createElement('div');
l.className = 'squashStretchTimingPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'squashStretchTimingPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSquashStretchTimingPlanPanel=function renderSquashStretchTimingPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('squashStretchTimingPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('squashStretchTimingPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('squashStretchTimingPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'squashStretchTimingPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'squashStretchTimingPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("anticipationPoseDepthPlanPanel", function(){
(function(){
var panel = document.getElementById('anticipationPoseDepthPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'anticipationPoseDepthPlan-card';
var l = document.createElement('div');
l.className = 'anticipationPoseDepthPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'anticipationPoseDepthPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAnticipationPoseDepthPlanPanel=function renderAnticipationPoseDepthPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('anticipationPoseDepthPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('anticipationPoseDepthPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('anticipationPoseDepthPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'anticipationPoseDepthPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'anticipationPoseDepthPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("overshootSettleCurvePlanPanel", function(){
(function(){
var panel = document.getElementById('overshootSettleCurvePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'overshootSettleCurvePlan-card';
var l = document.createElement('div');
l.className = 'overshootSettleCurvePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'overshootSettleCurvePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderOvershootSettleCurvePlanPanel=function renderOvershootSettleCurvePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('overshootSettleCurvePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('overshootSettleCurvePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('overshootSettleCurvePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'overshootSettleCurvePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'overshootSettleCurvePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("followThroughArcPlanPanel", function(){
(function(){
var panel = document.getElementById('followThroughArcPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'followThroughArcPlan-card';
var l = document.createElement('div');
l.className = 'followThroughArcPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'followThroughArcPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderFollowThroughArcPlanPanel=function renderFollowThroughArcPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('followThroughArcPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('followThroughArcPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('followThroughArcPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'followThroughArcPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'followThroughArcPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("renderFarmQueuePlanPanel", function(){
(function(){
var panel = document.getElementById('renderFarmQueuePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'renderFarmQueuePlan-card';
var l = document.createElement('div');
l.className = 'renderFarmQueuePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'renderFarmQueuePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRenderFarmQueuePlanPanel=function renderRenderFarmQueuePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('renderFarmQueuePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('renderFarmQueuePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('renderFarmQueuePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'renderFarmQueuePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'renderFarmQueuePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("frameChunkSplitPlanPanel", function(){
(function(){
var panel = document.getElementById('frameChunkSplitPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'frameChunkSplitPlan-card';
var l = document.createElement('div');
l.className = 'frameChunkSplitPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'frameChunkSplitPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderFrameChunkSplitPlanPanel=function renderFrameChunkSplitPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('frameChunkSplitPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('frameChunkSplitPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('frameChunkSplitPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'frameChunkSplitPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'frameChunkSplitPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("tileRenderStitchPlanPanel", function(){
(function(){
var panel = document.getElementById('tileRenderStitchPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'tileRenderStitchPlan-card';
var l = document.createElement('div');
l.className = 'tileRenderStitchPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'tileRenderStitchPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderTileRenderStitchPlanPanel=function renderTileRenderStitchPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('tileRenderStitchPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('tileRenderStitchPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('tileRenderStitchPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'tileRenderStitchPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'tileRenderStitchPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("renderNodeHealthPlanPanel", function(){
(function(){
var panel = document.getElementById('renderNodeHealthPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'renderNodeHealthPlan-card';
var l = document.createElement('div');
l.className = 'renderNodeHealthPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'renderNodeHealthPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRenderNodeHealthPlanPanel=function renderRenderNodeHealthPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('renderNodeHealthPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('renderNodeHealthPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('renderNodeHealthPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'renderNodeHealthPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'renderNodeHealthPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("jobPriorityAgingPlanPanel", function(){
(function(){
var panel = document.getElementById('jobPriorityAgingPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'jobPriorityAgingPlan-card';
var l = document.createElement('div');
l.className = 'jobPriorityAgingPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'jobPriorityAgingPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderJobPriorityAgingPlanPanel=function renderJobPriorityAgingPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('jobPriorityAgingPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('jobPriorityAgingPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('jobPriorityAgingPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'jobPriorityAgingPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'jobPriorityAgingPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("checkpointResumeRenderPlanPanel", function(){
(function(){
var panel = document.getElementById('checkpointResumeRenderPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'checkpointResumeRenderPlan-card';
var l = document.createElement('div');
l.className = 'checkpointResumeRenderPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'checkpointResumeRenderPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCheckpointResumeRenderPlanPanel=function renderCheckpointResumeRenderPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('checkpointResumeRenderPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('checkpointResumeRenderPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('checkpointResumeRenderPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'checkpointResumeRenderPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'checkpointResumeRenderPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("renderCacheHitPlanPanel", function(){
(function(){
var panel = document.getElementById('renderCacheHitPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'renderCacheHitPlan-card';
var l = document.createElement('div');
l.className = 'renderCacheHitPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'renderCacheHitPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRenderCacheHitPlanPanel=function renderRenderCacheHitPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('renderCacheHitPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('renderCacheHitPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('renderCacheHitPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'renderCacheHitPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'renderCacheHitPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("textureStreamingBudgetPlanPanel", function(){
(function(){
var panel = document.getElementById('textureStreamingBudgetPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'textureStreamingBudgetPlan-card';
var l = document.createElement('div');
l.className = 'textureStreamingBudgetPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'textureStreamingBudgetPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderTextureStreamingBudgetPlanPanel=function renderTextureStreamingBudgetPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('textureStreamingBudgetPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('textureStreamingBudgetPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('textureStreamingBudgetPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'textureStreamingBudgetPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'textureStreamingBudgetPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("gpuMemoryWatermarkPlanPanel", function(){
(function(){
var panel = document.getElementById('gpuMemoryWatermarkPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'gpuMemoryWatermarkPlan-card';
var l = document.createElement('div');
l.className = 'gpuMemoryWatermarkPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'gpuMemoryWatermarkPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGpuMemoryWatermarkPlanPanel=function renderGpuMemoryWatermarkPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('gpuMemoryWatermarkPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('gpuMemoryWatermarkPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('gpuMemoryWatermarkPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'gpuMemoryWatermarkPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'gpuMemoryWatermarkPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("cpuGpuHybridRenderPlanPanel", function(){
(function(){
var panel = document.getElementById('cpuGpuHybridRenderPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'cpuGpuHybridRenderPlan-card';
var l = document.createElement('div');
l.className = 'cpuGpuHybridRenderPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'cpuGpuHybridRenderPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCpuGpuHybridRenderPlanPanel=function renderCpuGpuHybridRenderPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('cpuGpuHybridRenderPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('cpuGpuHybridRenderPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('cpuGpuHybridRenderPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'cpuGpuHybridRenderPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'cpuGpuHybridRenderPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("denoisePassSchedulePlanPanel", function(){
(function(){
var panel = document.getElementById('denoisePassSchedulePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'denoisePassSchedulePlan-card';
var l = document.createElement('div');
l.className = 'denoisePassSchedulePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'denoisePassSchedulePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDenoisePassSchedulePlanPanel=function renderDenoisePassSchedulePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('denoisePassSchedulePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('denoisePassSchedulePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('denoisePassSchedulePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'denoisePassSchedulePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'denoisePassSchedulePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("sampleCountAdaptivePlanPanel", function(){
(function(){
var panel = document.getElementById('sampleCountAdaptivePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'sampleCountAdaptivePlan-card';
var l = document.createElement('div');
l.className = 'sampleCountAdaptivePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'sampleCountAdaptivePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSampleCountAdaptivePlanPanel=function renderSampleCountAdaptivePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('sampleCountAdaptivePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('sampleCountAdaptivePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('sampleCountAdaptivePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'sampleCountAdaptivePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'sampleCountAdaptivePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("renderFailureRetryPlanPanel", function(){
(function(){
var panel = document.getElementById('renderFailureRetryPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'renderFailureRetryPlan-card';
var l = document.createElement('div');
l.className = 'renderFailureRetryPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'renderFailureRetryPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRenderFailureRetryPlanPanel=function renderRenderFailureRetryPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('renderFailureRetryPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('renderFailureRetryPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('renderFailureRetryPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'renderFailureRetryPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'renderFailureRetryPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("frameIntegrityCheckPlanPanel", function(){
(function(){
var panel = document.getElementById('frameIntegrityCheckPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'frameIntegrityCheckPlan-card';
var l = document.createElement('div');
l.className = 'frameIntegrityCheckPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'frameIntegrityCheckPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderFrameIntegrityCheckPlanPanel=function renderFrameIntegrityCheckPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('frameIntegrityCheckPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('frameIntegrityCheckPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('frameIntegrityCheckPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'frameIntegrityCheckPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'frameIntegrityCheckPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("colorPipelineFarmPlanPanel", function(){
(function(){
var panel = document.getElementById('colorPipelineFarmPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'colorPipelineFarmPlan-card';
var l = document.createElement('div');
l.className = 'colorPipelineFarmPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'colorPipelineFarmPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderColorPipelineFarmPlanPanel=function renderColorPipelineFarmPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('colorPipelineFarmPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('colorPipelineFarmPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('colorPipelineFarmPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'colorPipelineFarmPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'colorPipelineFarmPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("licensePoolRenderPlanPanel", function(){
(function(){
var panel = document.getElementById('licensePoolRenderPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'licensePoolRenderPlan-card';
var l = document.createElement('div');
l.className = 'licensePoolRenderPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'licensePoolRenderPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderLicensePoolRenderPlanPanel=function renderLicensePoolRenderPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('licensePoolRenderPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('licensePoolRenderPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('licensePoolRenderPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'licensePoolRenderPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'licensePoolRenderPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("powerCapRenderPlanPanel", function(){
(function(){
var panel = document.getElementById('powerCapRenderPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'powerCapRenderPlan-card';
var l = document.createElement('div');
l.className = 'powerCapRenderPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'powerCapRenderPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPowerCapRenderPlanPanel=function renderPowerCapRenderPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('powerCapRenderPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('powerCapRenderPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('powerCapRenderPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'powerCapRenderPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'powerCapRenderPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("renderCostEstimatePlanPanel", function(){
(function(){
var panel = document.getElementById('renderCostEstimatePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'renderCostEstimatePlan-card';
var l = document.createElement('div');
l.className = 'renderCostEstimatePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'renderCostEstimatePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRenderCostEstimatePlanPanel=function renderRenderCostEstimatePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('renderCostEstimatePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('renderCostEstimatePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('renderCostEstimatePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'renderCostEstimatePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'renderCostEstimatePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("deadlineScheduleRenderPlanPanel", function(){
(function(){
var panel = document.getElementById('deadlineScheduleRenderPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'deadlineScheduleRenderPlan-card';
var l = document.createElement('div');
l.className = 'deadlineScheduleRenderPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'deadlineScheduleRenderPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDeadlineScheduleRenderPlanPanel=function renderDeadlineScheduleRenderPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('deadlineScheduleRenderPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('deadlineScheduleRenderPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('deadlineScheduleRenderPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'deadlineScheduleRenderPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'deadlineScheduleRenderPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("previewProxyRenderPlanPanel", function(){
(function(){
var panel = document.getElementById('previewProxyRenderPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'previewProxyRenderPlan-card';
var l = document.createElement('div');
l.className = 'previewProxyRenderPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'previewProxyRenderPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPreviewProxyRenderPlanPanel=function renderPreviewProxyRenderPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('previewProxyRenderPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('previewProxyRenderPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('previewProxyRenderPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'previewProxyRenderPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'previewProxyRenderPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("assetVersionGraphPlanPanel", function(){
(function(){
var panel = document.getElementById('assetVersionGraphPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'assetVersionGraphPlan-card';
var l = document.createElement('div');
l.className = 'assetVersionGraphPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'assetVersionGraphPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAssetVersionGraphPlanPanel=function renderAssetVersionGraphPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('assetVersionGraphPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('assetVersionGraphPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('assetVersionGraphPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'assetVersionGraphPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'assetVersionGraphPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("assetDependencyClosurePlanPanel", function(){
(function(){
var panel = document.getElementById('assetDependencyClosurePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'assetDependencyClosurePlan-card';
var l = document.createElement('div');
l.className = 'assetDependencyClosurePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'assetDependencyClosurePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAssetDependencyClosurePlanPanel=function renderAssetDependencyClosurePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('assetDependencyClosurePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('assetDependencyClosurePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('assetDependencyClosurePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'assetDependencyClosurePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'assetDependencyClosurePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("assetPublishGatePlanPanel", function(){
(function(){
var panel = document.getElementById('assetPublishGatePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'assetPublishGatePlan-card';
var l = document.createElement('div');
l.className = 'assetPublishGatePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'assetPublishGatePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAssetPublishGatePlanPanel=function renderAssetPublishGatePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('assetPublishGatePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('assetPublishGatePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('assetPublishGatePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'assetPublishGatePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'assetPublishGatePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("assetNamingAuditPlanPanel", function(){
(function(){
var panel = document.getElementById('assetNamingAuditPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'assetNamingAuditPlan-card';
var l = document.createElement('div');
l.className = 'assetNamingAuditPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'assetNamingAuditPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAssetNamingAuditPlanPanel=function renderAssetNamingAuditPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('assetNamingAuditPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('assetNamingAuditPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('assetNamingAuditPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'assetNamingAuditPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'assetNamingAuditPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("textureResolutionLadderPlanPanel", function(){
(function(){
var panel = document.getElementById('textureResolutionLadderPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'textureResolutionLadderPlan-card';
var l = document.createElement('div');
l.className = 'textureResolutionLadderPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'textureResolutionLadderPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderTextureResolutionLadderPlanPanel=function renderTextureResolutionLadderPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('textureResolutionLadderPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('textureResolutionLadderPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('textureResolutionLadderPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'textureResolutionLadderPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'textureResolutionLadderPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("geometryLodChainPlanPanel", function(){
(function(){
var panel = document.getElementById('geometryLodChainPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'geometryLodChainPlan-card';
var l = document.createElement('div');
l.className = 'geometryLodChainPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'geometryLodChainPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGeometryLodChainPlanPanel=function renderGeometryLodChainPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('geometryLodChainPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('geometryLodChainPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('geometryLodChainPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'geometryLodChainPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'geometryLodChainPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("materialVariantMatrixPlanPanel", function(){
(function(){
var panel = document.getElementById('materialVariantMatrixPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'materialVariantMatrixPlan-card';
var l = document.createElement('div');
l.className = 'materialVariantMatrixPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'materialVariantMatrixPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMaterialVariantMatrixPlanPanel=function renderMaterialVariantMatrixPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('materialVariantMatrixPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('materialVariantMatrixPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('materialVariantMatrixPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'materialVariantMatrixPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'materialVariantMatrixPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("rigVersionCompatPlanPanel", function(){
(function(){
var panel = document.getElementById('rigVersionCompatPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'rigVersionCompatPlan-card';
var l = document.createElement('div');
l.className = 'rigVersionCompatPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'rigVersionCompatPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRigVersionCompatPlanPanel=function renderRigVersionCompatPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('rigVersionCompatPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('rigVersionCompatPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('rigVersionCompatPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'rigVersionCompatPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'rigVersionCompatPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("animationClipLibraryPlanPanel", function(){
(function(){
var panel = document.getElementById('animationClipLibraryPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'animationClipLibraryPlan-card';
var l = document.createElement('div');
l.className = 'animationClipLibraryPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'animationClipLibraryPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAnimationClipLibraryPlanPanel=function renderAnimationClipLibraryPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('animationClipLibraryPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('animationClipLibraryPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('animationClipLibraryPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'animationClipLibraryPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'animationClipLibraryPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("shotAssetCheckoutPlanPanel", function(){
(function(){
var panel = document.getElementById('shotAssetCheckoutPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'shotAssetCheckoutPlan-card';
var l = document.createElement('div');
l.className = 'shotAssetCheckoutPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'shotAssetCheckoutPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderShotAssetCheckoutPlanPanel=function renderShotAssetCheckoutPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('shotAssetCheckoutPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('shotAssetCheckoutPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('shotAssetCheckoutPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'shotAssetCheckoutPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'shotAssetCheckoutPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("assetMergeConflictPlanPanel", function(){
(function(){
var panel = document.getElementById('assetMergeConflictPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'assetMergeConflictPlan-card';
var l = document.createElement('div');
l.className = 'assetMergeConflictPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'assetMergeConflictPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAssetMergeConflictPlanPanel=function renderAssetMergeConflictPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('assetMergeConflictPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('assetMergeConflictPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('assetMergeConflictPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'assetMergeConflictPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'assetMergeConflictPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("binaryAssetDeltaPlanPanel", function(){
(function(){
var panel = document.getElementById('binaryAssetDeltaPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'binaryAssetDeltaPlan-card';
var l = document.createElement('div');
l.className = 'binaryAssetDeltaPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'binaryAssetDeltaPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderBinaryAssetDeltaPlanPanel=function renderBinaryAssetDeltaPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('binaryAssetDeltaPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('binaryAssetDeltaPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('binaryAssetDeltaPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'binaryAssetDeltaPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'binaryAssetDeltaPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("assetThumbnailIndexPlanPanel", function(){
(function(){
var panel = document.getElementById('assetThumbnailIndexPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'assetThumbnailIndexPlan-card';
var l = document.createElement('div');
l.className = 'assetThumbnailIndexPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'assetThumbnailIndexPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAssetThumbnailIndexPlanPanel=function renderAssetThumbnailIndexPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('assetThumbnailIndexPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('assetThumbnailIndexPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('assetThumbnailIndexPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'assetThumbnailIndexPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'assetThumbnailIndexPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("metadataSchemaEvolvePlanPanel", function(){
(function(){
var panel = document.getElementById('metadataSchemaEvolvePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'metadataSchemaEvolvePlan-card';
var l = document.createElement('div');
l.className = 'metadataSchemaEvolvePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'metadataSchemaEvolvePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMetadataSchemaEvolvePlanPanel=function renderMetadataSchemaEvolvePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('metadataSchemaEvolvePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('metadataSchemaEvolvePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('metadataSchemaEvolvePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'metadataSchemaEvolvePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'metadataSchemaEvolvePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("assetRetentionArchivePlanPanel", function(){
(function(){
var panel = document.getElementById('assetRetentionArchivePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'assetRetentionArchivePlan-card';
var l = document.createElement('div');
l.className = 'assetRetentionArchivePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'assetRetentionArchivePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAssetRetentionArchivePlanPanel=function renderAssetRetentionArchivePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('assetRetentionArchivePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('assetRetentionArchivePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('assetRetentionArchivePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'assetRetentionArchivePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'assetRetentionArchivePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("referenceResolutionPlanPanel", function(){
(function(){
var panel = document.getElementById('referenceResolutionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'referenceResolutionPlan-card';
var l = document.createElement('div');
l.className = 'referenceResolutionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'referenceResolutionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderReferenceResolutionPlanPanel=function renderReferenceResolutionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('referenceResolutionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('referenceResolutionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('referenceResolutionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'referenceResolutionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'referenceResolutionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("assetProvenanceChainPlanPanel", function(){
(function(){
var panel = document.getElementById('assetProvenanceChainPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'assetProvenanceChainPlan-card';
var l = document.createElement('div');
l.className = 'assetProvenanceChainPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'assetProvenanceChainPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAssetProvenanceChainPlanPanel=function renderAssetProvenanceChainPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('assetProvenanceChainPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('assetProvenanceChainPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('assetProvenanceChainPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'assetProvenanceChainPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'assetProvenanceChainPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("librarySyncMirrorPlanPanel", function(){
(function(){
var panel = document.getElementById('librarySyncMirrorPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'librarySyncMirrorPlan-card';
var l = document.createElement('div');
l.className = 'librarySyncMirrorPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'librarySyncMirrorPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderLibrarySyncMirrorPlanPanel=function renderLibrarySyncMirrorPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('librarySyncMirrorPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('librarySyncMirrorPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('librarySyncMirrorPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'librarySyncMirrorPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'librarySyncMirrorPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("assetSearchFacetPlanPanel", function(){
(function(){
var panel = document.getElementById('assetSearchFacetPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'assetSearchFacetPlan-card';
var l = document.createElement('div');
l.className = 'assetSearchFacetPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'assetSearchFacetPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAssetSearchFacetPlanPanel=function renderAssetSearchFacetPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('assetSearchFacetPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('assetSearchFacetPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('assetSearchFacetPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'assetSearchFacetPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'assetSearchFacetPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("deadAssetSweepPlanPanel", function(){
(function(){
var panel = document.getElementById('deadAssetSweepPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'deadAssetSweepPlan-card';
var l = document.createElement('div');
l.className = 'deadAssetSweepPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'deadAssetSweepPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDeadAssetSweepPlanPanel=function renderDeadAssetSweepPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('deadAssetSweepPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('deadAssetSweepPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('deadAssetSweepPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'deadAssetSweepPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'deadAssetSweepPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("realtimePreviewLatencyPlanPanel", function(){
(function(){
var panel = document.getElementById('realtimePreviewLatencyPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'realtimePreviewLatencyPlan-card';
var l = document.createElement('div');
l.className = 'realtimePreviewLatencyPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'realtimePreviewLatencyPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRealtimePreviewLatencyPlanPanel=function renderRealtimePreviewLatencyPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('realtimePreviewLatencyPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('realtimePreviewLatencyPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('realtimePreviewLatencyPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'realtimePreviewLatencyPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'realtimePreviewLatencyPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("viewportQualityScalePlanPanel", function(){
(function(){
var panel = document.getElementById('viewportQualityScalePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'viewportQualityScalePlan-card';
var l = document.createElement('div');
l.className = 'viewportQualityScalePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'viewportQualityScalePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderViewportQualityScalePlanPanel=function renderViewportQualityScalePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('viewportQualityScalePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('viewportQualityScalePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('viewportQualityScalePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'viewportQualityScalePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'viewportQualityScalePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("interactiveLightingRigPlanPanel", function(){
(function(){
var panel = document.getElementById('interactiveLightingRigPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'interactiveLightingRigPlan-card';
var l = document.createElement('div');
l.className = 'interactiveLightingRigPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'interactiveLightingRigPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderInteractiveLightingRigPlanPanel=function renderInteractiveLightingRigPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('interactiveLightingRigPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('interactiveLightingRigPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('interactiveLightingRigPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'interactiveLightingRigPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'interactiveLightingRigPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("liveCameraMovePlanPanel", function(){
(function(){
var panel = document.getElementById('liveCameraMovePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'liveCameraMovePlan-card';
var l = document.createElement('div');
l.className = 'liveCameraMovePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'liveCameraMovePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderLiveCameraMovePlanPanel=function renderLiveCameraMovePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('liveCameraMovePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('liveCameraMovePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('liveCameraMovePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'liveCameraMovePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'liveCameraMovePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("virtualProductionSyncPlanPanel", function(){
(function(){
var panel = document.getElementById('virtualProductionSyncPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'virtualProductionSyncPlan-card';
var l = document.createElement('div');
l.className = 'virtualProductionSyncPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'virtualProductionSyncPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderVirtualProductionSyncPlanPanel=function renderVirtualProductionSyncPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('virtualProductionSyncPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('virtualProductionSyncPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('virtualProductionSyncPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'virtualProductionSyncPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'virtualProductionSyncPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("ledWallContentPlanPanel", function(){
(function(){
var panel = document.getElementById('ledWallContentPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'ledWallContentPlan-card';
var l = document.createElement('div');
l.className = 'ledWallContentPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'ledWallContentPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderLedWallContentPlanPanel=function renderLedWallContentPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('ledWallContentPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('ledWallContentPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('ledWallContentPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'ledWallContentPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'ledWallContentPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("trackingMarkerLivePlanPanel", function(){
(function(){
var panel = document.getElementById('trackingMarkerLivePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'trackingMarkerLivePlan-card';
var l = document.createElement('div');
l.className = 'trackingMarkerLivePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'trackingMarkerLivePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderTrackingMarkerLivePlanPanel=function renderTrackingMarkerLivePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('trackingMarkerLivePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('trackingMarkerLivePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('trackingMarkerLivePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'trackingMarkerLivePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'trackingMarkerLivePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("liveCompositeKeyPlanPanel", function(){
(function(){
var panel = document.getElementById('liveCompositeKeyPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'liveCompositeKeyPlan-card';
var l = document.createElement('div');
l.className = 'liveCompositeKeyPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'liveCompositeKeyPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderLiveCompositeKeyPlanPanel=function renderLiveCompositeKeyPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('liveCompositeKeyPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('liveCompositeKeyPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('liveCompositeKeyPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'liveCompositeKeyPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'liveCompositeKeyPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("audienceInteractionPlanPanel", function(){
(function(){
var panel = document.getElementById('audienceInteractionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'audienceInteractionPlan-card';
var l = document.createElement('div');
l.className = 'audienceInteractionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'audienceInteractionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAudienceInteractionPlanPanel=function renderAudienceInteractionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('audienceInteractionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('audienceInteractionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('audienceInteractionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'audienceInteractionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'audienceInteractionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("branchingNarrativeLivePlanPanel", function(){
(function(){
var panel = document.getElementById('branchingNarrativeLivePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'branchingNarrativeLivePlan-card';
var l = document.createElement('div');
l.className = 'branchingNarrativeLivePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'branchingNarrativeLivePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderBranchingNarrativeLivePlanPanel=function renderBranchingNarrativeLivePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('branchingNarrativeLivePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('branchingNarrativeLivePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('branchingNarrativeLivePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'branchingNarrativeLivePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'branchingNarrativeLivePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("liveSubtitleCuePlanPanel", function(){
(function(){
var panel = document.getElementById('liveSubtitleCuePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'liveSubtitleCuePlan-card';
var l = document.createElement('div');
l.className = 'liveSubtitleCuePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'liveSubtitleCuePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderLiveSubtitleCuePlanPanel=function renderLiveSubtitleCuePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('liveSubtitleCuePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('liveSubtitleCuePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('liveSubtitleCuePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'liveSubtitleCuePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'liveSubtitleCuePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("streamOverlayLayoutPlanPanel", function(){
(function(){
var panel = document.getElementById('streamOverlayLayoutPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'streamOverlayLayoutPlan-card';
var l = document.createElement('div');
l.className = 'streamOverlayLayoutPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'streamOverlayLayoutPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderStreamOverlayLayoutPlanPanel=function renderStreamOverlayLayoutPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('streamOverlayLayoutPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('streamOverlayLayoutPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('streamOverlayLayoutPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'streamOverlayLayoutPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'streamOverlayLayoutPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("multiCamSwitchPlanPanel", function(){
(function(){
var panel = document.getElementById('multiCamSwitchPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'multiCamSwitchPlan-card';
var l = document.createElement('div');
l.className = 'multiCamSwitchPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'multiCamSwitchPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMultiCamSwitchPlanPanel=function renderMultiCamSwitchPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('multiCamSwitchPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('multiCamSwitchPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('multiCamSwitchPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'multiCamSwitchPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'multiCamSwitchPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("liveAudioMixPlanPanel", function(){
(function(){
var panel = document.getElementById('liveAudioMixPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'liveAudioMixPlan-card';
var l = document.createElement('div');
l.className = 'liveAudioMixPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'liveAudioMixPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderLiveAudioMixPlanPanel=function renderLiveAudioMixPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('liveAudioMixPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('liveAudioMixPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('liveAudioMixPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'liveAudioMixPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'liveAudioMixPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("remoteReviewSessionPlanPanel", function(){
(function(){
var panel = document.getElementById('remoteReviewSessionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'remoteReviewSessionPlan-card';
var l = document.createElement('div');
l.className = 'remoteReviewSessionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'remoteReviewSessionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRemoteReviewSessionPlanPanel=function renderRemoteReviewSessionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('remoteReviewSessionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('remoteReviewSessionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('remoteReviewSessionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'remoteReviewSessionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'remoteReviewSessionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("annotationOverlayReviewPlanPanel", function(){
(function(){
var panel = document.getElementById('annotationOverlayReviewPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'annotationOverlayReviewPlan-card';
var l = document.createElement('div');
l.className = 'annotationOverlayReviewPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'annotationOverlayReviewPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAnnotationOverlayReviewPlanPanel=function renderAnnotationOverlayReviewPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('annotationOverlayReviewPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('annotationOverlayReviewPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('annotationOverlayReviewPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'annotationOverlayReviewPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'annotationOverlayReviewPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("versionCompareReviewPlanPanel", function(){
(function(){
var panel = document.getElementById('versionCompareReviewPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'versionCompareReviewPlan-card';
var l = document.createElement('div');
l.className = 'versionCompareReviewPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'versionCompareReviewPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderVersionCompareReviewPlanPanel=function renderVersionCompareReviewPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('versionCompareReviewPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('versionCompareReviewPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('versionCompareReviewPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'versionCompareReviewPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'versionCompareReviewPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("approvalWorkflowReviewPlanPanel", function(){
(function(){
var panel = document.getElementById('approvalWorkflowReviewPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'approvalWorkflowReviewPlan-card';
var l = document.createElement('div');
l.className = 'approvalWorkflowReviewPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'approvalWorkflowReviewPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderApprovalWorkflowReviewPlanPanel=function renderApprovalWorkflowReviewPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('approvalWorkflowReviewPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('approvalWorkflowReviewPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('approvalWorkflowReviewPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'approvalWorkflowReviewPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'approvalWorkflowReviewPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("deliveryManifestCheckPlanPanel", function(){
(function(){
var panel = document.getElementById('deliveryManifestCheckPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'deliveryManifestCheckPlan-card';
var l = document.createElement('div');
l.className = 'deliveryManifestCheckPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'deliveryManifestCheckPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDeliveryManifestCheckPlanPanel=function renderDeliveryManifestCheckPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('deliveryManifestCheckPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('deliveryManifestCheckPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('deliveryManifestCheckPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'deliveryManifestCheckPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'deliveryManifestCheckPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("archiveRestoreDrillPlanPanel", function(){
(function(){
var panel = document.getElementById('archiveRestoreDrillPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'archiveRestoreDrillPlan-card';
var l = document.createElement('div');
l.className = 'archiveRestoreDrillPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'archiveRestoreDrillPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderArchiveRestoreDrillPlanPanel=function renderArchiveRestoreDrillPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('archiveRestoreDrillPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('archiveRestoreDrillPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('archiveRestoreDrillPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'archiveRestoreDrillPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'archiveRestoreDrillPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("backupVerifySchedulePlanPanel", function(){
(function(){
var panel = document.getElementById('backupVerifySchedulePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'backupVerifySchedulePlan-card';
var l = document.createElement('div');
l.className = 'backupVerifySchedulePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'backupVerifySchedulePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderBackupVerifySchedulePlanPanel=function renderBackupVerifySchedulePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('backupVerifySchedulePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('backupVerifySchedulePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('backupVerifySchedulePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'backupVerifySchedulePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'backupVerifySchedulePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("disasterRecoveryTierPlanPanel", function(){
(function(){
var panel = document.getElementById('disasterRecoveryTierPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'disasterRecoveryTierPlan-card';
var l = document.createElement('div');
l.className = 'disasterRecoveryTierPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'disasterRecoveryTierPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDisasterRecoveryTierPlanPanel=function renderDisasterRecoveryTierPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('disasterRecoveryTierPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('disasterRecoveryTierPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('disasterRecoveryTierPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'disasterRecoveryTierPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'disasterRecoveryTierPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("renderNodeThermalPlanPanel", function(){
(function(){
var panel = document.getElementById('renderNodeThermalPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'renderNodeThermalPlan-card';
var l = document.createElement('div');
l.className = 'renderNodeThermalPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'renderNodeThermalPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRenderNodeThermalPlanPanel=function renderRenderNodeThermalPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('renderNodeThermalPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('renderNodeThermalPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('renderNodeThermalPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'renderNodeThermalPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'renderNodeThermalPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("assetColdStoragePlanPanel", function(){
(function(){
var panel = document.getElementById('assetColdStoragePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'assetColdStoragePlan-card';
var l = document.createElement('div');
l.className = 'assetColdStoragePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'assetColdStoragePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAssetColdStoragePlanPanel=function renderAssetColdStoragePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('assetColdStoragePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('assetColdStoragePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('assetColdStoragePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'assetColdStoragePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'assetColdStoragePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("liveGraphicsTemplatePlanPanel", function(){
(function(){
var panel = document.getElementById('liveGraphicsTemplatePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'liveGraphicsTemplatePlan-card';
var l = document.createElement('div');
l.className = 'liveGraphicsTemplatePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'liveGraphicsTemplatePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderLiveGraphicsTemplatePlanPanel=function renderLiveGraphicsTemplatePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('liveGraphicsTemplatePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('liveGraphicsTemplatePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('liveGraphicsTemplatePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'liveGraphicsTemplatePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'liveGraphicsTemplatePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("frameDropDetectPlanPanel", function(){
(function(){
var panel = document.getElementById('frameDropDetectPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'frameDropDetectPlan-card';
var l = document.createElement('div');
l.className = 'frameDropDetectPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'frameDropDetectPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderFrameDropDetectPlanPanel=function renderFrameDropDetectPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('frameDropDetectPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('frameDropDetectPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('frameDropDetectPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'frameDropDetectPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'frameDropDetectPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("assetDuplicateDetectPlanPanel", function(){
(function(){
var panel = document.getElementById('assetDuplicateDetectPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'assetDuplicateDetectPlan-card';
var l = document.createElement('div');
l.className = 'assetDuplicateDetectPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'assetDuplicateDetectPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAssetDuplicateDetectPlanPanel=function renderAssetDuplicateDetectPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('assetDuplicateDetectPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('assetDuplicateDetectPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('assetDuplicateDetectPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'assetDuplicateDetectPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'assetDuplicateDetectPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("previewColorCalibratePlanPanel", function(){
(function(){
var panel = document.getElementById('previewColorCalibratePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'previewColorCalibratePlan-card';
var l = document.createElement('div');
l.className = 'previewColorCalibratePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'previewColorCalibratePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPreviewColorCalibratePlanPanel=function renderPreviewColorCalibratePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('previewColorCalibratePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('previewColorCalibratePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('previewColorCalibratePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'previewColorCalibratePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'previewColorCalibratePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("renderQueueFairnessPlanPanel", function(){
(function(){
var panel = document.getElementById('renderQueueFairnessPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'renderQueueFairnessPlan-card';
var l = document.createElement('div');
l.className = 'renderQueueFairnessPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'renderQueueFairnessPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRenderQueueFairnessPlanPanel=function renderRenderQueueFairnessPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('renderQueueFairnessPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('renderQueueFairnessPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('renderQueueFairnessPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'renderQueueFairnessPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'renderQueueFairnessPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("shotVersionPinPlanPanel", function(){
(function(){
var panel = document.getElementById('shotVersionPinPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'shotVersionPinPlan-card';
var l = document.createElement('div');
l.className = 'shotVersionPinPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'shotVersionPinPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderShotVersionPinPlanPanel=function renderShotVersionPinPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('shotVersionPinPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('shotVersionPinPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('shotVersionPinPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'shotVersionPinPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'shotVersionPinPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("liveLatencyBudgetPlanPanel", function(){
(function(){
var panel = document.getElementById('liveLatencyBudgetPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'liveLatencyBudgetPlan-card';
var l = document.createElement('div');
l.className = 'liveLatencyBudgetPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'liveLatencyBudgetPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderLiveLatencyBudgetPlanPanel=function renderLiveLatencyBudgetPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('liveLatencyBudgetPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('liveLatencyBudgetPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('liveLatencyBudgetPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'liveLatencyBudgetPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'liveLatencyBudgetPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("assetAccessAuditPlanPanel", function(){
(function(){
var panel = document.getElementById('assetAccessAuditPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'assetAccessAuditPlan-card';
var l = document.createElement('div');
l.className = 'assetAccessAuditPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'assetAccessAuditPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAssetAccessAuditPlanPanel=function renderAssetAccessAuditPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('assetAccessAuditPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('assetAccessAuditPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('assetAccessAuditPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'assetAccessAuditPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'assetAccessAuditPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("proceduralCityBlockPlanPanel", function(){
(function(){
var panel = document.getElementById('proceduralCityBlockPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'proceduralCityBlockPlan-card';
var l = document.createElement('div');
l.className = 'proceduralCityBlockPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'proceduralCityBlockPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderProceduralCityBlockPlanPanel=function renderProceduralCityBlockPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('proceduralCityBlockPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('proceduralCityBlockPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('proceduralCityBlockPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'proceduralCityBlockPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'proceduralCityBlockPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("buildingFacadeVariationPlanPanel", function(){
(function(){
var panel = document.getElementById('buildingFacadeVariationPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'buildingFacadeVariationPlan-card';
var l = document.createElement('div');
l.className = 'buildingFacadeVariationPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'buildingFacadeVariationPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderBuildingFacadeVariationPlanPanel=function renderBuildingFacadeVariationPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('buildingFacadeVariationPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('buildingFacadeVariationPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('buildingFacadeVariationPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'buildingFacadeVariationPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'buildingFacadeVariationPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("streetPropScatterPlanPanel", function(){
(function(){
var panel = document.getElementById('streetPropScatterPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'streetPropScatterPlan-card';
var l = document.createElement('div');
l.className = 'streetPropScatterPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'streetPropScatterPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderStreetPropScatterPlanPanel=function renderStreetPropScatterPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('streetPropScatterPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('streetPropScatterPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('streetPropScatterPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'streetPropScatterPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'streetPropScatterPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("interiorLayoutSolverPlanPanel", function(){
(function(){
var panel = document.getElementById('interiorLayoutSolverPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'interiorLayoutSolverPlan-card';
var l = document.createElement('div');
l.className = 'interiorLayoutSolverPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'interiorLayoutSolverPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderInteriorLayoutSolverPlanPanel=function renderInteriorLayoutSolverPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('interiorLayoutSolverPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('interiorLayoutSolverPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('interiorLayoutSolverPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'interiorLayoutSolverPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'interiorLayoutSolverPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("vegetationBiomeMixPlanPanel", function(){
(function(){
var panel = document.getElementById('vegetationBiomeMixPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'vegetationBiomeMixPlan-card';
var l = document.createElement('div');
l.className = 'vegetationBiomeMixPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'vegetationBiomeMixPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderVegetationBiomeMixPlanPanel=function renderVegetationBiomeMixPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('vegetationBiomeMixPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('vegetationBiomeMixPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('vegetationBiomeMixPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'vegetationBiomeMixPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'vegetationBiomeMixPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("terrainErosionDetailPlanPanel", function(){
(function(){
var panel = document.getElementById('terrainErosionDetailPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'terrainErosionDetailPlan-card';
var l = document.createElement('div');
l.className = 'terrainErosionDetailPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'terrainErosionDetailPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderTerrainErosionDetailPlanPanel=function renderTerrainErosionDetailPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('terrainErosionDetailPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('terrainErosionDetailPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('terrainErosionDetailPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'terrainErosionDetailPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'terrainErosionDetailPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("waterBodyShorelinePlanPanel", function(){
(function(){
var panel = document.getElementById('waterBodyShorelinePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'waterBodyShorelinePlan-card';
var l = document.createElement('div');
l.className = 'waterBodyShorelinePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'waterBodyShorelinePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderWaterBodyShorelinePlanPanel=function renderWaterBodyShorelinePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('waterBodyShorelinePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('waterBodyShorelinePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('waterBodyShorelinePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'waterBodyShorelinePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'waterBodyShorelinePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("skyAtmosphereStatePlanPanel", function(){
(function(){
var panel = document.getElementById('skyAtmosphereStatePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'skyAtmosphereStatePlan-card';
var l = document.createElement('div');
l.className = 'skyAtmosphereStatePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'skyAtmosphereStatePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSkyAtmosphereStatePlanPanel=function renderSkyAtmosphereStatePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('skyAtmosphereStatePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('skyAtmosphereStatePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('skyAtmosphereStatePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'skyAtmosphereStatePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'skyAtmosphereStatePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("weatherStateMachinePlanPanel", function(){
(function(){
var panel = document.getElementById('weatherStateMachinePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'weatherStateMachinePlan-card';
var l = document.createElement('div');
l.className = 'weatherStateMachinePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'weatherStateMachinePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderWeatherStateMachinePlanPanel=function renderWeatherStateMachinePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('weatherStateMachinePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('weatherStateMachinePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('weatherStateMachinePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'weatherStateMachinePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'weatherStateMachinePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("seasonalChangeBlendPlanPanel", function(){
(function(){
var panel = document.getElementById('seasonalChangeBlendPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'seasonalChangeBlendPlan-card';
var l = document.createElement('div');
l.className = 'seasonalChangeBlendPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'seasonalChangeBlendPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSeasonalChangeBlendPlanPanel=function renderSeasonalChangeBlendPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('seasonalChangeBlendPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('seasonalChangeBlendPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('seasonalChangeBlendPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'seasonalChangeBlendPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'seasonalChangeBlendPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("dayNightCycleRigPlanPanel", function(){
(function(){
var panel = document.getElementById('dayNightCycleRigPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'dayNightCycleRigPlan-card';
var l = document.createElement('div');
l.className = 'dayNightCycleRigPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'dayNightCycleRigPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDayNightCycleRigPlanPanel=function renderDayNightCycleRigPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('dayNightCycleRigPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('dayNightCycleRigPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('dayNightCycleRigPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'dayNightCycleRigPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'dayNightCycleRigPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("practicalLightPlacementPlanPanel", function(){
(function(){
var panel = document.getElementById('practicalLightPlacementPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'practicalLightPlacementPlan-card';
var l = document.createElement('div');
l.className = 'practicalLightPlacementPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'practicalLightPlacementPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPracticalLightPlacementPlanPanel=function renderPracticalLightPlacementPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('practicalLightPlacementPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('practicalLightPlacementPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('practicalLightPlacementPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'practicalLightPlacementPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'practicalLightPlacementPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("shadowCascadeTunePlanPanel", function(){
(function(){
var panel = document.getElementById('shadowCascadeTunePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'shadowCascadeTunePlan-card';
var l = document.createElement('div');
l.className = 'shadowCascadeTunePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'shadowCascadeTunePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderShadowCascadeTunePlanPanel=function renderShadowCascadeTunePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('shadowCascadeTunePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('shadowCascadeTunePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('shadowCascadeTunePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'shadowCascadeTunePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'shadowCascadeTunePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("reflectionProbeDensityPlanPanel", function(){
(function(){
var panel = document.getElementById('reflectionProbeDensityPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'reflectionProbeDensityPlan-card';
var l = document.createElement('div');
l.className = 'reflectionProbeDensityPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'reflectionProbeDensityPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderReflectionProbeDensityPlanPanel=function renderReflectionProbeDensityPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('reflectionProbeDensityPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('reflectionProbeDensityPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('reflectionProbeDensityPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'reflectionProbeDensityPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'reflectionProbeDensityPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("lightmapUvPackPlanPanel", function(){
(function(){
var panel = document.getElementById('lightmapUvPackPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'lightmapUvPackPlan-card';
var l = document.createElement('div');
l.className = 'lightmapUvPackPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'lightmapUvPackPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderLightmapUvPackPlanPanel=function renderLightmapUvPackPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('lightmapUvPackPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('lightmapUvPackPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('lightmapUvPackPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'lightmapUvPackPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'lightmapUvPackPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("emissiveSignagePlanPanel", function(){
(function(){
var panel = document.getElementById('emissiveSignagePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'emissiveSignagePlan-card';
var l = document.createElement('div');
l.className = 'emissiveSignagePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'emissiveSignagePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderEmissiveSignagePlanPanel=function renderEmissiveSignagePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('emissiveSignagePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('emissiveSignagePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('emissiveSignagePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'emissiveSignagePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'emissiveSignagePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("fogLayerCompositePlanPanel", function(){
(function(){
var panel = document.getElementById('fogLayerCompositePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'fogLayerCompositePlan-card';
var l = document.createElement('div');
l.className = 'fogLayerCompositePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'fogLayerCompositePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderFogLayerCompositePlanPanel=function renderFogLayerCompositePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('fogLayerCompositePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('fogLayerCompositePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('fogLayerCompositePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'fogLayerCompositePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'fogLayerCompositePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("godRayOcclusionPlanPanel", function(){
(function(){
var panel = document.getElementById('godRayOcclusionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'godRayOcclusionPlan-card';
var l = document.createElement('div');
l.className = 'godRayOcclusionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'godRayOcclusionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGodRayOcclusionPlanPanel=function renderGodRayOcclusionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('godRayOcclusionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('godRayOcclusionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('godRayOcclusionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'godRayOcclusionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'godRayOcclusionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("causticPatternBakePlanPanel", function(){
(function(){
var panel = document.getElementById('causticPatternBakePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'causticPatternBakePlan-card';
var l = document.createElement('div');
l.className = 'causticPatternBakePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'causticPatternBakePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCausticPatternBakePlanPanel=function renderCausticPatternBakePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('causticPatternBakePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('causticPatternBakePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('causticPatternBakePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'causticPatternBakePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'causticPatternBakePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("subsurfaceScatterTunePlanPanel", function(){
(function(){
var panel = document.getElementById('subsurfaceScatterTunePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'subsurfaceScatterTunePlan-card';
var l = document.createElement('div');
l.className = 'subsurfaceScatterTunePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'subsurfaceScatterTunePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSubsurfaceScatterTunePlanPanel=function renderSubsurfaceScatterTunePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('subsurfaceScatterTunePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('subsurfaceScatterTunePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('subsurfaceScatterTunePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'subsurfaceScatterTunePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'subsurfaceScatterTunePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("hairCardLayerPlanPanel", function(){
(function(){
var panel = document.getElementById('hairCardLayerPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'hairCardLayerPlan-card';
var l = document.createElement('div');
l.className = 'hairCardLayerPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'hairCardLayerPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderHairCardLayerPlanPanel=function renderHairCardLayerPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('hairCardLayerPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('hairCardLayerPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('hairCardLayerPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'hairCardLayerPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'hairCardLayerPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("clothWindResponsePlanPanel", function(){
(function(){
var panel = document.getElementById('clothWindResponsePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'clothWindResponsePlan-card';
var l = document.createElement('div');
l.className = 'clothWindResponsePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'clothWindResponsePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderClothWindResponsePlanPanel=function renderClothWindResponsePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('clothWindResponsePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('clothWindResponsePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('clothWindResponsePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'clothWindResponsePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'clothWindResponsePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("destructionFractureSeedPlanPanel", function(){
(function(){
var panel = document.getElementById('destructionFractureSeedPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'destructionFractureSeedPlan-card';
var l = document.createElement('div');
l.className = 'destructionFractureSeedPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'destructionFractureSeedPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDestructionFractureSeedPlanPanel=function renderDestructionFractureSeedPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('destructionFractureSeedPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('destructionFractureSeedPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('destructionFractureSeedPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'destructionFractureSeedPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'destructionFractureSeedPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("debrisSettleCleanupPlanPanel", function(){
(function(){
var panel = document.getElementById('debrisSettleCleanupPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'debrisSettleCleanupPlan-card';
var l = document.createElement('div');
l.className = 'debrisSettleCleanupPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'debrisSettleCleanupPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDebrisSettleCleanupPlanPanel=function renderDebrisSettleCleanupPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('debrisSettleCleanupPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('debrisSettleCleanupPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('debrisSettleCleanupPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'debrisSettleCleanupPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'debrisSettleCleanupPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("storyboardPanelRhythmPlanPanel", function(){
(function(){
var panel = document.getElementById('storyboardPanelRhythmPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'storyboardPanelRhythmPlan-card';
var l = document.createElement('div');
l.className = 'storyboardPanelRhythmPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'storyboardPanelRhythmPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderStoryboardPanelRhythmPlanPanel=function renderStoryboardPanelRhythmPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('storyboardPanelRhythmPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('storyboardPanelRhythmPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('storyboardPanelRhythmPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'storyboardPanelRhythmPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'storyboardPanelRhythmPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("animaticTimingSheetPlanPanel", function(){
(function(){
var panel = document.getElementById('animaticTimingSheetPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'animaticTimingSheetPlan-card';
var l = document.createElement('div');
l.className = 'animaticTimingSheetPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'animaticTimingSheetPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAnimaticTimingSheetPlanPanel=function renderAnimaticTimingSheetPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('animaticTimingSheetPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('animaticTimingSheetPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('animaticTimingSheetPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'animaticTimingSheetPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'animaticTimingSheetPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("layoutCameraBlockingPlanPanel", function(){
(function(){
var panel = document.getElementById('layoutCameraBlockingPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'layoutCameraBlockingPlan-card';
var l = document.createElement('div');
l.className = 'layoutCameraBlockingPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'layoutCameraBlockingPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderLayoutCameraBlockingPlanPanel=function renderLayoutCameraBlockingPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('layoutCameraBlockingPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('layoutCameraBlockingPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('layoutCameraBlockingPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'layoutCameraBlockingPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'layoutCameraBlockingPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("keyPoseSilhouettePlanPanel", function(){
(function(){
var panel = document.getElementById('keyPoseSilhouettePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'keyPoseSilhouettePlan-card';
var l = document.createElement('div');
l.className = 'keyPoseSilhouettePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'keyPoseSilhouettePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderKeyPoseSilhouettePlanPanel=function renderKeyPoseSilhouettePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('keyPoseSilhouettePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('keyPoseSilhouettePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('keyPoseSilhouettePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'keyPoseSilhouettePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'keyPoseSilhouettePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("breakdownPoseSpacingPlanPanel", function(){
(function(){
var panel = document.getElementById('breakdownPoseSpacingPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'breakdownPoseSpacingPlan-card';
var l = document.createElement('div');
l.className = 'breakdownPoseSpacingPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'breakdownPoseSpacingPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderBreakdownPoseSpacingPlanPanel=function renderBreakdownPoseSpacingPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('breakdownPoseSpacingPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('breakdownPoseSpacingPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('breakdownPoseSpacingPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'breakdownPoseSpacingPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'breakdownPoseSpacingPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("inbetweenDensityPlanPanel", function(){
(function(){
var panel = document.getElementById('inbetweenDensityPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'inbetweenDensityPlan-card';
var l = document.createElement('div');
l.className = 'inbetweenDensityPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'inbetweenDensityPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderInbetweenDensityPlanPanel=function renderInbetweenDensityPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('inbetweenDensityPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('inbetweenDensityPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('inbetweenDensityPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'inbetweenDensityPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'inbetweenDensityPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("timingChartAnnotationPlanPanel", function(){
(function(){
var panel = document.getElementById('timingChartAnnotationPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'timingChartAnnotationPlan-card';
var l = document.createElement('div');
l.className = 'timingChartAnnotationPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'timingChartAnnotationPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderTimingChartAnnotationPlanPanel=function renderTimingChartAnnotationPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('timingChartAnnotationPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('timingChartAnnotationPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('timingChartAnnotationPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'timingChartAnnotationPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'timingChartAnnotationPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("exposureSheetSyncPlanPanel", function(){
(function(){
var panel = document.getElementById('exposureSheetSyncPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'exposureSheetSyncPlan-card';
var l = document.createElement('div');
l.className = 'exposureSheetSyncPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'exposureSheetSyncPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderExposureSheetSyncPlanPanel=function renderExposureSheetSyncPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('exposureSheetSyncPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('exposureSheetSyncPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('exposureSheetSyncPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'exposureSheetSyncPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'exposureSheetSyncPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("dialogueMouthChartPlanPanel", function(){
(function(){
var panel = document.getElementById('dialogueMouthChartPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'dialogueMouthChartPlan-card';
var l = document.createElement('div');
l.className = 'dialogueMouthChartPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'dialogueMouthChartPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDialogueMouthChartPlanPanel=function renderDialogueMouthChartPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('dialogueMouthChartPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('dialogueMouthChartPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('dialogueMouthChartPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'dialogueMouthChartPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'dialogueMouthChartPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("actingBeatMapPlanPanel", function(){
(function(){
var panel = document.getElementById('actingBeatMapPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'actingBeatMapPlan-card';
var l = document.createElement('div');
l.className = 'actingBeatMapPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'actingBeatMapPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderActingBeatMapPlanPanel=function renderActingBeatMapPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('actingBeatMapPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('actingBeatMapPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('actingBeatMapPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'actingBeatMapPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'actingBeatMapPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("gesturePhrasePlanPanel", function(){
(function(){
var panel = document.getElementById('gesturePhrasePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'gesturePhrasePlan-card';
var l = document.createElement('div');
l.className = 'gesturePhrasePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'gesturePhrasePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGesturePhrasePlanPanel=function renderGesturePhrasePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('gesturePhrasePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('gesturePhrasePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('gesturePhrasePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'gesturePhrasePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'gesturePhrasePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("eyeDartSaccadePlanPanel", function(){
(function(){
var panel = document.getElementById('eyeDartSaccadePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'eyeDartSaccadePlan-card';
var l = document.createElement('div');
l.className = 'eyeDartSaccadePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'eyeDartSaccadePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderEyeDartSaccadePlanPanel=function renderEyeDartSaccadePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('eyeDartSaccadePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('eyeDartSaccadePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('eyeDartSaccadePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'eyeDartSaccadePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'eyeDartSaccadePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("headAngleEmotionPlanPanel", function(){
(function(){
var panel = document.getElementById('headAngleEmotionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'headAngleEmotionPlan-card';
var l = document.createElement('div');
l.className = 'headAngleEmotionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'headAngleEmotionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderHeadAngleEmotionPlanPanel=function renderHeadAngleEmotionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('headAngleEmotionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('headAngleEmotionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('headAngleEmotionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'headAngleEmotionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'headAngleEmotionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("shoulderBreathActingPlanPanel", function(){
(function(){
var panel = document.getElementById('shoulderBreathActingPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'shoulderBreathActingPlan-card';
var l = document.createElement('div');
l.className = 'shoulderBreathActingPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'shoulderBreathActingPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderShoulderBreathActingPlanPanel=function renderShoulderBreathActingPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('shoulderBreathActingPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('shoulderBreathActingPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('shoulderBreathActingPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'shoulderBreathActingPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'shoulderBreathActingPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("weightShiftActingPlanPanel", function(){
(function(){
var panel = document.getElementById('weightShiftActingPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'weightShiftActingPlan-card';
var l = document.createElement('div');
l.className = 'weightShiftActingPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'weightShiftActingPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderWeightShiftActingPlanPanel=function renderWeightShiftActingPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('weightShiftActingPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('weightShiftActingPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('weightShiftActingPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'weightShiftActingPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'weightShiftActingPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("anticipationPausePlanPanel", function(){
(function(){
var panel = document.getElementById('anticipationPausePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'anticipationPausePlan-card';
var l = document.createElement('div');
l.className = 'anticipationPausePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'anticipationPausePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAnticipationPausePlanPanel=function renderAnticipationPausePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('anticipationPausePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('anticipationPausePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('anticipationPausePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'anticipationPausePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'anticipationPausePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("overshootRecoveryPlanPanel", function(){
(function(){
var panel = document.getElementById('overshootRecoveryPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'overshootRecoveryPlan-card';
var l = document.createElement('div');
l.className = 'overshootRecoveryPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'overshootRecoveryPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderOvershootRecoveryPlanPanel=function renderOvershootRecoveryPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('overshootRecoveryPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('overshootRecoveryPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('overshootRecoveryPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'overshootRecoveryPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'overshootRecoveryPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("followThroughChainPlanPanel", function(){
(function(){
var panel = document.getElementById('followThroughChainPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'followThroughChainPlan-card';
var l = document.createElement('div');
l.className = 'followThroughChainPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'followThroughChainPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderFollowThroughChainPlanPanel=function renderFollowThroughChainPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('followThroughChainPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('followThroughChainPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('followThroughChainPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'followThroughChainPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'followThroughChainPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("secondaryMotionDelayPlanPanel", function(){
(function(){
var panel = document.getElementById('secondaryMotionDelayPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'secondaryMotionDelayPlan-card';
var l = document.createElement('div');
l.className = 'secondaryMotionDelayPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'secondaryMotionDelayPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSecondaryMotionDelayPlanPanel=function renderSecondaryMotionDelayPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('secondaryMotionDelayPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('secondaryMotionDelayPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('secondaryMotionDelayPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'secondaryMotionDelayPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'secondaryMotionDelayPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("cycleLoopSeamPlanPanel", function(){
(function(){
var panel = document.getElementById('cycleLoopSeamPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'cycleLoopSeamPlan-card';
var l = document.createElement('div');
l.className = 'cycleLoopSeamPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'cycleLoopSeamPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCycleLoopSeamPlanPanel=function renderCycleLoopSeamPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('cycleLoopSeamPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('cycleLoopSeamPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('cycleLoopSeamPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'cycleLoopSeamPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'cycleLoopSeamPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("walkContactTimingPlanPanel", function(){
(function(){
var panel = document.getElementById('walkContactTimingPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'walkContactTimingPlan-card';
var l = document.createElement('div');
l.className = 'walkContactTimingPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'walkContactTimingPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderWalkContactTimingPlanPanel=function renderWalkContactTimingPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('walkContactTimingPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('walkContactTimingPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('walkContactTimingPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'walkContactTimingPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'walkContactTimingPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("runFlightPhasePlanPanel", function(){
(function(){
var panel = document.getElementById('runFlightPhasePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'runFlightPhasePlan-card';
var l = document.createElement('div');
l.className = 'runFlightPhasePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'runFlightPhasePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRunFlightPhasePlanPanel=function renderRunFlightPhasePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('runFlightPhasePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('runFlightPhasePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('runFlightPhasePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'runFlightPhasePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'runFlightPhasePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("jumpArcLandingPlanPanel", function(){
(function(){
var panel = document.getElementById('jumpArcLandingPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'jumpArcLandingPlan-card';
var l = document.createElement('div');
l.className = 'jumpArcLandingPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'jumpArcLandingPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderJumpArcLandingPlanPanel=function renderJumpArcLandingPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('jumpArcLandingPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('jumpArcLandingPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('jumpArcLandingPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'jumpArcLandingPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'jumpArcLandingPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("crowdAgentVariationPlanPanel", function(){
(function(){
var panel = document.getElementById('crowdAgentVariationPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'crowdAgentVariationPlan-card';
var l = document.createElement('div');
l.className = 'crowdAgentVariationPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'crowdAgentVariationPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCrowdAgentVariationPlanPanel=function renderCrowdAgentVariationPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('crowdAgentVariationPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('crowdAgentVariationPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('crowdAgentVariationPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'crowdAgentVariationPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'crowdAgentVariationPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("conformEditRelinkPlanPanel", function(){
(function(){
var panel = document.getElementById('conformEditRelinkPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'conformEditRelinkPlan-card';
var l = document.createElement('div');
l.className = 'conformEditRelinkPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'conformEditRelinkPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderConformEditRelinkPlanPanel=function renderConformEditRelinkPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('conformEditRelinkPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('conformEditRelinkPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('conformEditRelinkPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'conformEditRelinkPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'conformEditRelinkPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("offlineOnlineMatchPlanPanel", function(){
(function(){
var panel = document.getElementById('offlineOnlineMatchPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'offlineOnlineMatchPlan-card';
var l = document.createElement('div');
l.className = 'offlineOnlineMatchPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'offlineOnlineMatchPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderOfflineOnlineMatchPlanPanel=function renderOfflineOnlineMatchPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('offlineOnlineMatchPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('offlineOnlineMatchPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('offlineOnlineMatchPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'offlineOnlineMatchPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'offlineOnlineMatchPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("colorVersionBranchPlanPanel", function(){
(function(){
var panel = document.getElementById('colorVersionBranchPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'colorVersionBranchPlan-card';
var l = document.createElement('div');
l.className = 'colorVersionBranchPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'colorVersionBranchPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderColorVersionBranchPlanPanel=function renderColorVersionBranchPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('colorVersionBranchPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('colorVersionBranchPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('colorVersionBranchPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'colorVersionBranchPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'colorVersionBranchPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("hdrTrimPassPlanPanel", function(){
(function(){
var panel = document.getElementById('hdrTrimPassPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'hdrTrimPassPlan-card';
var l = document.createElement('div');
l.className = 'hdrTrimPassPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'hdrTrimPassPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderHdrTrimPassPlanPanel=function renderHdrTrimPassPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('hdrTrimPassPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('hdrTrimPassPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('hdrTrimPassPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'hdrTrimPassPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'hdrTrimPassPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("subtitleSpottingPlanPanel", function(){
(function(){
var panel = document.getElementById('subtitleSpottingPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'subtitleSpottingPlan-card';
var l = document.createElement('div');
l.className = 'subtitleSpottingPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'subtitleSpottingPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSubtitleSpottingPlanPanel=function renderSubtitleSpottingPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('subtitleSpottingPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('subtitleSpottingPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('subtitleSpottingPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'subtitleSpottingPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'subtitleSpottingPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("dubbingSyncOffsetPlanPanel", function(){
(function(){
var panel = document.getElementById('dubbingSyncOffsetPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'dubbingSyncOffsetPlan-card';
var l = document.createElement('div');
l.className = 'dubbingSyncOffsetPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'dubbingSyncOffsetPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDubbingSyncOffsetPlanPanel=function renderDubbingSyncOffsetPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('dubbingSyncOffsetPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('dubbingSyncOffsetPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('dubbingSyncOffsetPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'dubbingSyncOffsetPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'dubbingSyncOffsetPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("mixStemDeliveryPlanPanel", function(){
(function(){
var panel = document.getElementById('mixStemDeliveryPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'mixStemDeliveryPlan-card';
var l = document.createElement('div');
l.className = 'mixStemDeliveryPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'mixStemDeliveryPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMixStemDeliveryPlanPanel=function renderMixStemDeliveryPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('mixStemDeliveryPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('mixStemDeliveryPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('mixStemDeliveryPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'mixStemDeliveryPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'mixStemDeliveryPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("loudnessTargetMatrixPlanPanel", function(){
(function(){
var panel = document.getElementById('loudnessTargetMatrixPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'loudnessTargetMatrixPlan-card';
var l = document.createElement('div');
l.className = 'loudnessTargetMatrixPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'loudnessTargetMatrixPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderLoudnessTargetMatrixPlanPanel=function renderLoudnessTargetMatrixPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('loudnessTargetMatrixPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('loudnessTargetMatrixPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('loudnessTargetMatrixPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'loudnessTargetMatrixPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'loudnessTargetMatrixPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("captionStyleGuidePlanPanel", function(){
(function(){
var panel = document.getElementById('captionStyleGuidePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'captionStyleGuidePlan-card';
var l = document.createElement('div');
l.className = 'captionStyleGuidePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'captionStyleGuidePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCaptionStyleGuidePlanPanel=function renderCaptionStyleGuidePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('captionStyleGuidePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('captionStyleGuidePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('captionStyleGuidePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'captionStyleGuidePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'captionStyleGuidePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("audioDescriptionScriptPlanPanel", function(){
(function(){
var panel = document.getElementById('audioDescriptionScriptPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'audioDescriptionScriptPlan-card';
var l = document.createElement('div');
l.className = 'audioDescriptionScriptPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'audioDescriptionScriptPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAudioDescriptionScriptPlanPanel=function renderAudioDescriptionScriptPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('audioDescriptionScriptPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('audioDescriptionScriptPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('audioDescriptionScriptPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'audioDescriptionScriptPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'audioDescriptionScriptPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("masterQcChecklistPlanPanel", function(){
(function(){
var panel = document.getElementById('masterQcChecklistPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'masterQcChecklistPlan-card';
var l = document.createElement('div');
l.className = 'masterQcChecklistPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'masterQcChecklistPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMasterQcChecklistPlanPanel=function renderMasterQcChecklistPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('masterQcChecklistPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('masterQcChecklistPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('masterQcChecklistPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'masterQcChecklistPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'masterQcChecklistPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("deliverableNamingMatrixPlanPanel", function(){
(function(){
var panel = document.getElementById('deliverableNamingMatrixPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'deliverableNamingMatrixPlan-card';
var l = document.createElement('div');
l.className = 'deliverableNamingMatrixPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'deliverableNamingMatrixPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDeliverableNamingMatrixPlanPanel=function renderDeliverableNamingMatrixPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('deliverableNamingMatrixPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('deliverableNamingMatrixPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('deliverableNamingMatrixPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'deliverableNamingMatrixPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'deliverableNamingMatrixPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("checksumManifestVerifyPlanPanel", function(){
(function(){
var panel = document.getElementById('checksumManifestVerifyPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'checksumManifestVerifyPlan-card';
var l = document.createElement('div');
l.className = 'checksumManifestVerifyPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'checksumManifestVerifyPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderChecksumManifestVerifyPlanPanel=function renderChecksumManifestVerifyPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('checksumManifestVerifyPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('checksumManifestVerifyPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('checksumManifestVerifyPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'checksumManifestVerifyPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'checksumManifestVerifyPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("archiveTapeRotationPlanPanel", function(){
(function(){
var panel = document.getElementById('archiveTapeRotationPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'archiveTapeRotationPlan-card';
var l = document.createElement('div');
l.className = 'archiveTapeRotationPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'archiveTapeRotationPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderArchiveTapeRotationPlanPanel=function renderArchiveTapeRotationPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('archiveTapeRotationPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('archiveTapeRotationPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('archiveTapeRotationPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'archiveTapeRotationPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'archiveTapeRotationPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("restoreSampleTestPlanPanel", function(){
(function(){
var panel = document.getElementById('restoreSampleTestPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'restoreSampleTestPlan-card';
var l = document.createElement('div');
l.className = 'restoreSampleTestPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'restoreSampleTestPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRestoreSampleTestPlanPanel=function renderRestoreSampleTestPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('restoreSampleTestPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('restoreSampleTestPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('restoreSampleTestPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'restoreSampleTestPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'restoreSampleTestPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("rightsWindowCalendarPlanPanel", function(){
(function(){
var panel = document.getElementById('rightsWindowCalendarPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'rightsWindowCalendarPlan-card';
var l = document.createElement('div');
l.className = 'rightsWindowCalendarPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'rightsWindowCalendarPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRightsWindowCalendarPlanPanel=function renderRightsWindowCalendarPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('rightsWindowCalendarPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('rightsWindowCalendarPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('rightsWindowCalendarPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'rightsWindowCalendarPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'rightsWindowCalendarPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("territoryVersionMapPlanPanel", function(){
(function(){
var panel = document.getElementById('territoryVersionMapPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'territoryVersionMapPlan-card';
var l = document.createElement('div');
l.className = 'territoryVersionMapPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'territoryVersionMapPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderTerritoryVersionMapPlanPanel=function renderTerritoryVersionMapPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('territoryVersionMapPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('territoryVersionMapPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('territoryVersionMapPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'territoryVersionMapPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'territoryVersionMapPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("platformSpecMatrixPlanPanel", function(){
(function(){
var panel = document.getElementById('platformSpecMatrixPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'platformSpecMatrixPlan-card';
var l = document.createElement('div');
l.className = 'platformSpecMatrixPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'platformSpecMatrixPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPlatformSpecMatrixPlanPanel=function renderPlatformSpecMatrixPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('platformSpecMatrixPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('platformSpecMatrixPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('platformSpecMatrixPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'platformSpecMatrixPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'platformSpecMatrixPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("thumbnailAbTestPlanPanel", function(){
(function(){
var panel = document.getElementById('thumbnailAbTestPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'thumbnailAbTestPlan-card';
var l = document.createElement('div');
l.className = 'thumbnailAbTestPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'thumbnailAbTestPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderThumbnailAbTestPlanPanel=function renderThumbnailAbTestPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('thumbnailAbTestPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('thumbnailAbTestPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('thumbnailAbTestPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'thumbnailAbTestPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'thumbnailAbTestPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("trailerCutdownPlanPanel", function(){
(function(){
var panel = document.getElementById('trailerCutdownPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'trailerCutdownPlan-card';
var l = document.createElement('div');
l.className = 'trailerCutdownPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'trailerCutdownPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderTrailerCutdownPlanPanel=function renderTrailerCutdownPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('trailerCutdownPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('trailerCutdownPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('trailerCutdownPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'trailerCutdownPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'trailerCutdownPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("socialClipReframePlanPanel", function(){
(function(){
var panel = document.getElementById('socialClipReframePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'socialClipReframePlan-card';
var l = document.createElement('div');
l.className = 'socialClipReframePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'socialClipReframePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSocialClipReframePlanPanel=function renderSocialClipReframePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('socialClipReframePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('socialClipReframePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('socialClipReframePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'socialClipReframePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'socialClipReframePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("verticalSafeCropPlanPanel", function(){
(function(){
var panel = document.getElementById('verticalSafeCropPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'verticalSafeCropPlan-card';
var l = document.createElement('div');
l.className = 'verticalSafeCropPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'verticalSafeCropPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderVerticalSafeCropPlanPanel=function renderVerticalSafeCropPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('verticalSafeCropPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('verticalSafeCropPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('verticalSafeCropPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'verticalSafeCropPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'verticalSafeCropPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("accessibilityAuditReleasePlanPanel", function(){
(function(){
var panel = document.getElementById('accessibilityAuditReleasePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'accessibilityAuditReleasePlan-card';
var l = document.createElement('div');
l.className = 'accessibilityAuditReleasePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'accessibilityAuditReleasePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAccessibilityAuditReleasePlanPanel=function renderAccessibilityAuditReleasePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('accessibilityAuditReleasePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('accessibilityAuditReleasePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('accessibilityAuditReleasePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'accessibilityAuditReleasePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'accessibilityAuditReleasePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("releaseRollbackDrillPlanPanel", function(){
(function(){
var panel = document.getElementById('releaseRollbackDrillPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'releaseRollbackDrillPlan-card';
var l = document.createElement('div');
l.className = 'releaseRollbackDrillPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'releaseRollbackDrillPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderReleaseRollbackDrillPlanPanel=function renderReleaseRollbackDrillPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('releaseRollbackDrillPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('releaseRollbackDrillPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('releaseRollbackDrillPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'releaseRollbackDrillPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'releaseRollbackDrillPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("guofengSurfaceHatchPlanPanel", function(){
(function(){
var panel = document.getElementById('guofengSurfaceHatchPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'guofengSurfaceHatchPlan-card';
var l = document.createElement('div');
l.className = 'guofengSurfaceHatchPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'guofengSurfaceHatchPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGuofengSurfaceHatchPlanPanel=function renderGuofengSurfaceHatchPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('guofengSurfaceHatchPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('guofengSurfaceHatchPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('guofengSurfaceHatchPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'guofengSurfaceHatchPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'guofengSurfaceHatchPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("guofengImpastoFlipPlanPanel", function(){
(function(){
var panel = document.getElementById('guofengImpastoFlipPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'guofengImpastoFlipPlan-card';
var l = document.createElement('div');
l.className = 'guofengImpastoFlipPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'guofengImpastoFlipPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGuofengImpastoFlipPlanPanel=function renderGuofengImpastoFlipPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('guofengImpastoFlipPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('guofengImpastoFlipPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('guofengImpastoFlipPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'guofengImpastoFlipPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'guofengImpastoFlipPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("guofengDyeBurstPlanPanel", function(){
(function(){
var panel = document.getElementById('guofengDyeBurstPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'guofengDyeBurstPlan-card';
var l = document.createElement('div');
l.className = 'guofengDyeBurstPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'guofengDyeBurstPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGuofengDyeBurstPlanPanel=function renderGuofengDyeBurstPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('guofengDyeBurstPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('guofengDyeBurstPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('guofengDyeBurstPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'guofengDyeBurstPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'guofengDyeBurstPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("guofengBleachOwnHeroPlanPanel", function(){
(function(){
var panel = document.getElementById('guofengBleachOwnHeroPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'guofengBleachOwnHeroPlan-card';
var l = document.createElement('div');
l.className = 'guofengBleachOwnHeroPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'guofengBleachOwnHeroPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGuofengBleachOwnHeroPlanPanel=function renderGuofengBleachOwnHeroPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('guofengBleachOwnHeroPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('guofengBleachOwnHeroPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('guofengBleachOwnHeroPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'guofengBleachOwnHeroPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'guofengBleachOwnHeroPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("guofengThreeLayerDetailPlanPanel", function(){
(function(){
var panel = document.getElementById('guofengThreeLayerDetailPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'guofengThreeLayerDetailPlan-card';
var l = document.createElement('div');
l.className = 'guofengThreeLayerDetailPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'guofengThreeLayerDetailPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGuofengThreeLayerDetailPlanPanel=function renderGuofengThreeLayerDetailPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('guofengThreeLayerDetailPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('guofengThreeLayerDetailPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('guofengThreeLayerDetailPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'guofengThreeLayerDetailPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'guofengThreeLayerDetailPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("guofengStoryboardHardRulesPlanPanel", function(){
(function(){
var panel = document.getElementById('guofengStoryboardHardRulesPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'guofengStoryboardHardRulesPlan-card';
var l = document.createElement('div');
l.className = 'guofengStoryboardHardRulesPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'guofengStoryboardHardRulesPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGuofengStoryboardHardRulesPlanPanel=function renderGuofengStoryboardHardRulesPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('guofengStoryboardHardRulesPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('guofengStoryboardHardRulesPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('guofengStoryboardHardRulesPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'guofengStoryboardHardRulesPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'guofengStoryboardHardRulesPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("guofengSubjectDistinctnessPlanPanel", function(){
(function(){
var panel = document.getElementById('guofengSubjectDistinctnessPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'guofengSubjectDistinctnessPlan-card';
var l = document.createElement('div');
l.className = 'guofengSubjectDistinctnessPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'guofengSubjectDistinctnessPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGuofengSubjectDistinctnessPlanPanel=function renderGuofengSubjectDistinctnessPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('guofengSubjectDistinctnessPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('guofengSubjectDistinctnessPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('guofengSubjectDistinctnessPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'guofengSubjectDistinctnessPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'guofengSubjectDistinctnessPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("guofengCampathMoveTablePlanPanel", function(){
(function(){
var panel = document.getElementById('guofengCampathMoveTablePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'guofengCampathMoveTablePlan-card';
var l = document.createElement('div');
l.className = 'guofengCampathMoveTablePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'guofengCampathMoveTablePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGuofengCampathMoveTablePlanPanel=function renderGuofengCampathMoveTablePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('guofengCampathMoveTablePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('guofengCampathMoveTablePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('guofengCampathMoveTablePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'guofengCampathMoveTablePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'guofengCampathMoveTablePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("guofengDetonationKitPlanPanel", function(){
(function(){
var panel = document.getElementById('guofengDetonationKitPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'guofengDetonationKitPlan-card';
var l = document.createElement('div');
l.className = 'guofengDetonationKitPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'guofengDetonationKitPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGuofengDetonationKitPlanPanel=function renderGuofengDetonationKitPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('guofengDetonationKitPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('guofengDetonationKitPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('guofengDetonationKitPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'guofengDetonationKitPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'guofengDetonationKitPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("guofengCheckMetricsPlanPanel", function(){
(function(){
var panel = document.getElementById('guofengCheckMetricsPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'guofengCheckMetricsPlan-card';
var l = document.createElement('div');
l.className = 'guofengCheckMetricsPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'guofengCheckMetricsPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGuofengCheckMetricsPlanPanel=function renderGuofengCheckMetricsPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('guofengCheckMetricsPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('guofengCheckMetricsPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('guofengCheckMetricsPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'guofengCheckMetricsPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'guofengCheckMetricsPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("guofengGroundDabPlanPanel", function(){
(function(){
var panel = document.getElementById('guofengGroundDabPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'guofengGroundDabPlan-card';
var l = document.createElement('div');
l.className = 'guofengGroundDabPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'guofengGroundDabPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGuofengGroundDabPlanPanel=function renderGuofengGroundDabPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('guofengGroundDabPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('guofengGroundDabPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('guofengGroundDabPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'guofengGroundDabPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'guofengGroundDabPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("guofengSixGateIncrementalPlanPanel", function(){
(function(){
var panel = document.getElementById('guofengSixGateIncrementalPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'guofengSixGateIncrementalPlan-card';
var l = document.createElement('div');
l.className = 'guofengSixGateIncrementalPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'guofengSixGateIncrementalPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGuofengSixGateIncrementalPlanPanel=function renderGuofengSixGateIncrementalPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('guofengSixGateIncrementalPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('guofengSixGateIncrementalPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('guofengSixGateIncrementalPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'guofengSixGateIncrementalPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'guofengSixGateIncrementalPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("physikaMaterialPresetPlanPanel", function(){
(function(){
var panel = document.getElementById('physikaMaterialPresetPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'physikaMaterialPresetPlan-card';
var l = document.createElement('div');
l.className = 'physikaMaterialPresetPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'physikaMaterialPresetPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPhysikaMaterialPresetPlanPanel=function renderPhysikaMaterialPresetPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('physikaMaterialPresetPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('physikaMaterialPresetPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('physikaMaterialPresetPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'physikaMaterialPresetPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'physikaMaterialPresetPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("physikaCleanPenetrationPlanPanel", function(){
(function(){
var panel = document.getElementById('physikaCleanPenetrationPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'physikaCleanPenetrationPlan-card';
var l = document.createElement('div');
l.className = 'physikaCleanPenetrationPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'physikaCleanPenetrationPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPhysikaCleanPenetrationPlanPanel=function renderPhysikaCleanPenetrationPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('physikaCleanPenetrationPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('physikaCleanPenetrationPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('physikaCleanPenetrationPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'physikaCleanPenetrationPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'physikaCleanPenetrationPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("physikaShortFrameVerifyPlanPanel", function(){
(function(){
var panel = document.getElementById('physikaShortFrameVerifyPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'physikaShortFrameVerifyPlan-card';
var l = document.createElement('div');
l.className = 'physikaShortFrameVerifyPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'physikaShortFrameVerifyPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPhysikaShortFrameVerifyPlanPanel=function renderPhysikaShortFrameVerifyPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('physikaShortFrameVerifyPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('physikaShortFrameVerifyPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('physikaShortFrameVerifyPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'physikaShortFrameVerifyPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'physikaShortFrameVerifyPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("physikaErrorAsDataPlanPanel", function(){
(function(){
var panel = document.getElementById('physikaErrorAsDataPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'physikaErrorAsDataPlan-card';
var l = document.createElement('div');
l.className = 'physikaErrorAsDataPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'physikaErrorAsDataPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPhysikaErrorAsDataPlanPanel=function renderPhysikaErrorAsDataPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('physikaErrorAsDataPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('physikaErrorAsDataPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('physikaErrorAsDataPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'physikaErrorAsDataPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'physikaErrorAsDataPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("physikaIndependentCachePlanPanel", function(){
(function(){
var panel = document.getElementById('physikaIndependentCachePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'physikaIndependentCachePlan-card';
var l = document.createElement('div');
l.className = 'physikaIndependentCachePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'physikaIndependentCachePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPhysikaIndependentCachePlanPanel=function renderPhysikaIndependentCachePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('physikaIndependentCachePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('physikaIndependentCachePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('physikaIndependentCachePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'physikaIndependentCachePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'physikaIndependentCachePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("physikaBakeReportPlanPanel", function(){
(function(){
var panel = document.getElementById('physikaBakeReportPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'physikaBakeReportPlan-card';
var l = document.createElement('div');
l.className = 'physikaBakeReportPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'physikaBakeReportPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPhysikaBakeReportPlanPanel=function renderPhysikaBakeReportPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('physikaBakeReportPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('physikaBakeReportPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('physikaBakeReportPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'physikaBakeReportPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'physikaBakeReportPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("physikaBenchmarkCaliberPlanPanel", function(){
(function(){
var panel = document.getElementById('physikaBenchmarkCaliberPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'physikaBenchmarkCaliberPlan-card';
var l = document.createElement('div');
l.className = 'physikaBenchmarkCaliberPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'physikaBenchmarkCaliberPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPhysikaBenchmarkCaliberPlanPanel=function renderPhysikaBenchmarkCaliberPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('physikaBenchmarkCaliberPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('physikaBenchmarkCaliberPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('physikaBenchmarkCaliberPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'physikaBenchmarkCaliberPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'physikaBenchmarkCaliberPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("physikaBackendIsolationPlanPanel", function(){
(function(){
var panel = document.getElementById('physikaBackendIsolationPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'physikaBackendIsolationPlan-card';
var l = document.createElement('div');
l.className = 'physikaBackendIsolationPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'physikaBackendIsolationPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPhysikaBackendIsolationPlanPanel=function renderPhysikaBackendIsolationPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('physikaBackendIsolationPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('physikaBackendIsolationPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('physikaBackendIsolationPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'physikaBackendIsolationPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'physikaBackendIsolationPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("physikaClothMaterialResponsePlanPanel", function(){
(function(){
var panel = document.getElementById('physikaClothMaterialResponsePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'physikaClothMaterialResponsePlan-card';
var l = document.createElement('div');
l.className = 'physikaClothMaterialResponsePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'physikaClothMaterialResponsePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPhysikaClothMaterialResponsePlanPanel=function renderPhysikaClothMaterialResponsePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('physikaClothMaterialResponsePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('physikaClothMaterialResponsePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('physikaClothMaterialResponsePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'physikaClothMaterialResponsePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'physikaClothMaterialResponsePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("physikaSoftbodyVolumePlanPanel", function(){
(function(){
var panel = document.getElementById('physikaSoftbodyVolumePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'physikaSoftbodyVolumePlan-card';
var l = document.createElement('div');
l.className = 'physikaSoftbodyVolumePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'physikaSoftbodyVolumePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPhysikaSoftbodyVolumePlanPanel=function renderPhysikaSoftbodyVolumePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('physikaSoftbodyVolumePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('physikaSoftbodyVolumePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('physikaSoftbodyVolumePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'physikaSoftbodyVolumePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'physikaSoftbodyVolumePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("physikaFractureCollapsePlanPanel", function(){
(function(){
var panel = document.getElementById('physikaFractureCollapsePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'physikaFractureCollapsePlan-card';
var l = document.createElement('div');
l.className = 'physikaFractureCollapsePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'physikaFractureCollapsePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPhysikaFractureCollapsePlanPanel=function renderPhysikaFractureCollapsePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('physikaFractureCollapsePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('physikaFractureCollapsePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('physikaFractureCollapsePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'physikaFractureCollapsePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'physikaFractureCollapsePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("physikaPreviewFeatureGatePlanPanel", function(){
(function(){
var panel = document.getElementById('physikaPreviewFeatureGatePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'physikaPreviewFeatureGatePlan-card';
var l = document.createElement('div');
l.className = 'physikaPreviewFeatureGatePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'physikaPreviewFeatureGatePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPhysikaPreviewFeatureGatePlanPanel=function renderPhysikaPreviewFeatureGatePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('physikaPreviewFeatureGatePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('physikaPreviewFeatureGatePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('physikaPreviewFeatureGatePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'physikaPreviewFeatureGatePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'physikaPreviewFeatureGatePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("creativeOcclusionWhitespacePlanPanel", function(){
(function(){
var panel = document.getElementById('creativeOcclusionWhitespacePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'creativeOcclusionWhitespacePlan-card';
var l = document.createElement('div');
l.className = 'creativeOcclusionWhitespacePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'creativeOcclusionWhitespacePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCreativeOcclusionWhitespacePlanPanel=function renderCreativeOcclusionWhitespacePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('creativeOcclusionWhitespacePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('creativeOcclusionWhitespacePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('creativeOcclusionWhitespacePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'creativeOcclusionWhitespacePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'creativeOcclusionWhitespacePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("creativeScaleContrastPlanPanel", function(){
(function(){
var panel = document.getElementById('creativeScaleContrastPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'creativeScaleContrastPlan-card';
var l = document.createElement('div');
l.className = 'creativeScaleContrastPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'creativeScaleContrastPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCreativeScaleContrastPlanPanel=function renderCreativeScaleContrastPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('creativeScaleContrastPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('creativeScaleContrastPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('creativeScaleContrastPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'creativeScaleContrastPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'creativeScaleContrastPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("creativeTransplantPlanPanel", function(){
(function(){
var panel = document.getElementById('creativeTransplantPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'creativeTransplantPlan-card';
var l = document.createElement('div');
l.className = 'creativeTransplantPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'creativeTransplantPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCreativeTransplantPlanPanel=function renderCreativeTransplantPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('creativeTransplantPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('creativeTransplantPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('creativeTransplantPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'creativeTransplantPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'creativeTransplantPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("creativeIdentityDisplacementPlanPanel", function(){
(function(){
var panel = document.getElementById('creativeIdentityDisplacementPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'creativeIdentityDisplacementPlan-card';
var l = document.createElement('div');
l.className = 'creativeIdentityDisplacementPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'creativeIdentityDisplacementPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCreativeIdentityDisplacementPlanPanel=function renderCreativeIdentityDisplacementPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('creativeIdentityDisplacementPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('creativeIdentityDisplacementPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('creativeIdentityDisplacementPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'creativeIdentityDisplacementPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'creativeIdentityDisplacementPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("creativeUnusualViewpointPlanPanel", function(){
(function(){
var panel = document.getElementById('creativeUnusualViewpointPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'creativeUnusualViewpointPlan-card';
var l = document.createElement('div');
l.className = 'creativeUnusualViewpointPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'creativeUnusualViewpointPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCreativeUnusualViewpointPlanPanel=function renderCreativeUnusualViewpointPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('creativeUnusualViewpointPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('creativeUnusualViewpointPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('creativeUnusualViewpointPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'creativeUnusualViewpointPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'creativeUnusualViewpointPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("creativeVariantLibraryPlanPanel", function(){
(function(){
var panel = document.getElementById('creativeVariantLibraryPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'creativeVariantLibraryPlan-card';
var l = document.createElement('div');
l.className = 'creativeVariantLibraryPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'creativeVariantLibraryPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCreativeVariantLibraryPlanPanel=function renderCreativeVariantLibraryPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('creativeVariantLibraryPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('creativeVariantLibraryPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('creativeVariantLibraryPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'creativeVariantLibraryPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'creativeVariantLibraryPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("creativeVariableTemplatePlanPanel", function(){
(function(){
var panel = document.getElementById('creativeVariableTemplatePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'creativeVariableTemplatePlan-card';
var l = document.createElement('div');
l.className = 'creativeVariableTemplatePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'creativeVariableTemplatePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCreativeVariableTemplatePlanPanel=function renderCreativeVariableTemplatePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('creativeVariableTemplatePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('creativeVariableTemplatePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('creativeVariableTemplatePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'creativeVariableTemplatePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'creativeVariableTemplatePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("creativeThumbnailTestPlanPanel", function(){
(function(){
var panel = document.getElementById('creativeThumbnailTestPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'creativeThumbnailTestPlan-card';
var l = document.createElement('div');
l.className = 'creativeThumbnailTestPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'creativeThumbnailTestPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCreativeThumbnailTestPlanPanel=function renderCreativeThumbnailTestPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('creativeThumbnailTestPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('creativeThumbnailTestPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('creativeThumbnailTestPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'creativeThumbnailTestPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'creativeThumbnailTestPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("creativeSketchBatchPlanPanel", function(){
(function(){
var panel = document.getElementById('creativeSketchBatchPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'creativeSketchBatchPlan-card';
var l = document.createElement('div');
l.className = 'creativeSketchBatchPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'creativeSketchBatchPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCreativeSketchBatchPlanPanel=function renderCreativeSketchBatchPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('creativeSketchBatchPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('creativeSketchBatchPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('creativeSketchBatchPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'creativeSketchBatchPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'creativeSketchBatchPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("creativePromptFourLinePlanPanel", function(){
(function(){
var panel = document.getElementById('creativePromptFourLinePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'creativePromptFourLinePlan-card';
var l = document.createElement('div');
l.className = 'creativePromptFourLinePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'creativePromptFourLinePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCreativePromptFourLinePlanPanel=function renderCreativePromptFourLinePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('creativePromptFourLinePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('creativePromptFourLinePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('creativePromptFourLinePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'creativePromptFourLinePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'creativePromptFourLinePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("creativeInteractivePickerPlanPanel", function(){
(function(){
var panel = document.getElementById('creativeInteractivePickerPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'creativeInteractivePickerPlan-card';
var l = document.createElement('div');
l.className = 'creativeInteractivePickerPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'creativeInteractivePickerPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCreativeInteractivePickerPlanPanel=function renderCreativeInteractivePickerPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('creativeInteractivePickerPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('creativeInteractivePickerPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('creativeInteractivePickerPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'creativeInteractivePickerPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'creativeInteractivePickerPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("creativeDirectorFeedPlanPanel", function(){
(function(){
var panel = document.getElementById('creativeDirectorFeedPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'creativeDirectorFeedPlan-card';
var l = document.createElement('div');
l.className = 'creativeDirectorFeedPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'creativeDirectorFeedPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCreativeDirectorFeedPlanPanel=function renderCreativeDirectorFeedPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('creativeDirectorFeedPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('creativeDirectorFeedPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('creativeDirectorFeedPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'creativeDirectorFeedPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'creativeDirectorFeedPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("reworkMetallicLockPlanPanel", function(){
(function(){
var panel = document.getElementById('reworkMetallicLockPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'reworkMetallicLockPlan-card';
var l = document.createElement('div');
l.className = 'reworkMetallicLockPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'reworkMetallicLockPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderReworkMetallicLockPlanPanel=function renderReworkMetallicLockPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('reworkMetallicLockPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('reworkMetallicLockPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('reworkMetallicLockPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'reworkMetallicLockPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'reworkMetallicLockPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("reworkRoughnessTiersPlanPanel", function(){
(function(){
var panel = document.getElementById('reworkRoughnessTiersPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'reworkRoughnessTiersPlan-card';
var l = document.createElement('div');
l.className = 'reworkRoughnessTiersPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'reworkRoughnessTiersPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderReworkRoughnessTiersPlanPanel=function renderReworkRoughnessTiersPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('reworkRoughnessTiersPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('reworkRoughnessTiersPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('reworkRoughnessTiersPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'reworkRoughnessTiersPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'reworkRoughnessTiersPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("reworkNoncolorSpacePlanPanel", function(){
(function(){
var panel = document.getElementById('reworkNoncolorSpacePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'reworkNoncolorSpacePlan-card';
var l = document.createElement('div');
l.className = 'reworkNoncolorSpacePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'reworkNoncolorSpacePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderReworkNoncolorSpacePlanPanel=function renderReworkNoncolorSpacePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('reworkNoncolorSpacePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('reworkNoncolorSpacePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('reworkNoncolorSpacePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'reworkNoncolorSpacePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'reworkNoncolorSpacePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("reworkLightweightGlbPlanPanel", function(){
(function(){
var panel = document.getElementById('reworkLightweightGlbPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'reworkLightweightGlbPlan-card';
var l = document.createElement('div');
l.className = 'reworkLightweightGlbPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'reworkLightweightGlbPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderReworkLightweightGlbPlanPanel=function renderReworkLightweightGlbPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('reworkLightweightGlbPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('reworkLightweightGlbPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('reworkLightweightGlbPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'reworkLightweightGlbPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'reworkLightweightGlbPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("reworkThreePointLightPlanPanel", function(){
(function(){
var panel = document.getElementById('reworkThreePointLightPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'reworkThreePointLightPlan-card';
var l = document.createElement('div');
l.className = 'reworkThreePointLightPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'reworkThreePointLightPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderReworkThreePointLightPlanPanel=function renderReworkThreePointLightPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('reworkThreePointLightPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('reworkThreePointLightPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('reworkThreePointLightPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'reworkThreePointLightPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'reworkThreePointLightPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("reworkLocalSampleDenoisePlanPanel", function(){
(function(){
var panel = document.getElementById('reworkLocalSampleDenoisePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'reworkLocalSampleDenoisePlan-card';
var l = document.createElement('div');
l.className = 'reworkLocalSampleDenoisePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'reworkLocalSampleDenoisePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderReworkLocalSampleDenoisePlanPanel=function renderReworkLocalSampleDenoisePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('reworkLocalSampleDenoisePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('reworkLocalSampleDenoisePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('reworkLocalSampleDenoisePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'reworkLocalSampleDenoisePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'reworkLocalSampleDenoisePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("reworkRoughnessBakeExportPlanPanel", function(){
(function(){
var panel = document.getElementById('reworkRoughnessBakeExportPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'reworkRoughnessBakeExportPlan-card';
var l = document.createElement('div');
l.className = 'reworkRoughnessBakeExportPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'reworkRoughnessBakeExportPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderReworkRoughnessBakeExportPlanPanel=function renderReworkRoughnessBakeExportPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('reworkRoughnessBakeExportPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('reworkRoughnessBakeExportPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('reworkRoughnessBakeExportPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'reworkRoughnessBakeExportPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'reworkRoughnessBakeExportPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("reworkPromptGrammarPlanPanel", function(){
(function(){
var panel = document.getElementById('reworkPromptGrammarPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'reworkPromptGrammarPlan-card';
var l = document.createElement('div');
l.className = 'reworkPromptGrammarPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'reworkPromptGrammarPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderReworkPromptGrammarPlanPanel=function renderReworkPromptGrammarPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('reworkPromptGrammarPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('reworkPromptGrammarPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('reworkPromptGrammarPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'reworkPromptGrammarPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'reworkPromptGrammarPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("reworkPreserveInvariantsPlanPanel", function(){
(function(){
var panel = document.getElementById('reworkPreserveInvariantsPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'reworkPreserveInvariantsPlan-card';
var l = document.createElement('div');
l.className = 'reworkPreserveInvariantsPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'reworkPreserveInvariantsPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderReworkPreserveInvariantsPlanPanel=function renderReworkPreserveInvariantsPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('reworkPreserveInvariantsPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('reworkPreserveInvariantsPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('reworkPreserveInvariantsPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'reworkPreserveInvariantsPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'reworkPreserveInvariantsPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("reworkAcceptanceDeliverablePlanPanel", function(){
(function(){
var panel = document.getElementById('reworkAcceptanceDeliverablePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'reworkAcceptanceDeliverablePlan-card';
var l = document.createElement('div');
l.className = 'reworkAcceptanceDeliverablePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'reworkAcceptanceDeliverablePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderReworkAcceptanceDeliverablePlanPanel=function renderReworkAcceptanceDeliverablePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('reworkAcceptanceDeliverablePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('reworkAcceptanceDeliverablePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('reworkAcceptanceDeliverablePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'reworkAcceptanceDeliverablePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'reworkAcceptanceDeliverablePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("reworkPitTriageOrderPlanPanel", function(){
(function(){
var panel = document.getElementById('reworkPitTriageOrderPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'reworkPitTriageOrderPlan-card';
var l = document.createElement('div');
l.className = 'reworkPitTriageOrderPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'reworkPitTriageOrderPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderReworkPitTriageOrderPlanPanel=function renderReworkPitTriageOrderPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('reworkPitTriageOrderPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('reworkPitTriageOrderPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('reworkPitTriageOrderPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'reworkPitTriageOrderPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'reworkPitTriageOrderPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("reworkTemplateLibraryPlanPanel", function(){
(function(){
var panel = document.getElementById('reworkTemplateLibraryPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'reworkTemplateLibraryPlan-card';
var l = document.createElement('div');
l.className = 'reworkTemplateLibraryPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'reworkTemplateLibraryPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderReworkTemplateLibraryPlanPanel=function renderReworkTemplateLibraryPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('reworkTemplateLibraryPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('reworkTemplateLibraryPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('reworkTemplateLibraryPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'reworkTemplateLibraryPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'reworkTemplateLibraryPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("camera30BasicMovesPlanPanel", function(){
(function(){
var panel = document.getElementById('camera30BasicMovesPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'camera30BasicMovesPlan-card';
var l = document.createElement('div');
l.className = 'camera30BasicMovesPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'camera30BasicMovesPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCamera30BasicMovesPlanPanel=function renderCamera30BasicMovesPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('camera30BasicMovesPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('camera30BasicMovesPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('camera30BasicMovesPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'camera30BasicMovesPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'camera30BasicMovesPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("camera30AdvancedMovesPlanPanel", function(){
(function(){
var panel = document.getElementById('camera30AdvancedMovesPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'camera30AdvancedMovesPlan-card';
var l = document.createElement('div');
l.className = 'camera30AdvancedMovesPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'camera30AdvancedMovesPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCamera30AdvancedMovesPlanPanel=function renderCamera30AdvancedMovesPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('camera30AdvancedMovesPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('camera30AdvancedMovesPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('camera30AdvancedMovesPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'camera30AdvancedMovesPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'camera30AdvancedMovesPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("camera30CinematicMovesPlanPanel", function(){
(function(){
var panel = document.getElementById('camera30CinematicMovesPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'camera30CinematicMovesPlan-card';
var l = document.createElement('div');
l.className = 'camera30CinematicMovesPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'camera30CinematicMovesPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCamera30CinematicMovesPlanPanel=function renderCamera30CinematicMovesPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('camera30CinematicMovesPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('camera30CinematicMovesPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('camera30CinematicMovesPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'camera30CinematicMovesPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'camera30CinematicMovesPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("camera30DirectionVariantsPlanPanel", function(){
(function(){
var panel = document.getElementById('camera30DirectionVariantsPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'camera30DirectionVariantsPlan-card';
var l = document.createElement('div');
l.className = 'camera30DirectionVariantsPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'camera30DirectionVariantsPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCamera30DirectionVariantsPlanPanel=function renderCamera30DirectionVariantsPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('camera30DirectionVariantsPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('camera30DirectionVariantsPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('camera30DirectionVariantsPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'camera30DirectionVariantsPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'camera30DirectionVariantsPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("camera30TrajectoryPreviewPlanPanel", function(){
(function(){
var panel = document.getElementById('camera30TrajectoryPreviewPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'camera30TrajectoryPreviewPlan-card';
var l = document.createElement('div');
l.className = 'camera30TrajectoryPreviewPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'camera30TrajectoryPreviewPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCamera30TrajectoryPreviewPlanPanel=function renderCamera30TrajectoryPreviewPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('camera30TrajectoryPreviewPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('camera30TrajectoryPreviewPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('camera30TrajectoryPreviewPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'camera30TrajectoryPreviewPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'camera30TrajectoryPreviewPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("camera30PromptFormulaPlanPanel", function(){
(function(){
var panel = document.getElementById('camera30PromptFormulaPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'camera30PromptFormulaPlan-card';
var l = document.createElement('div');
l.className = 'camera30PromptFormulaPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'camera30PromptFormulaPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCamera30PromptFormulaPlanPanel=function renderCamera30PromptFormulaPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('camera30PromptFormulaPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('camera30PromptFormulaPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('camera30PromptFormulaPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'camera30PromptFormulaPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'camera30PromptFormulaPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("camera30ComboOrderPlanPanel", function(){
(function(){
var panel = document.getElementById('camera30ComboOrderPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'camera30ComboOrderPlan-card';
var l = document.createElement('div');
l.className = 'camera30ComboOrderPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'camera30ComboOrderPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCamera30ComboOrderPlanPanel=function renderCamera30ComboOrderPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('camera30ComboOrderPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('camera30ComboOrderPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('camera30ComboOrderPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'camera30ComboOrderPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'camera30ComboOrderPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("camera30LexiconGapPlanPanel", function(){
(function(){
var panel = document.getElementById('camera30LexiconGapPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'camera30LexiconGapPlan-card';
var l = document.createElement('div');
l.className = 'camera30LexiconGapPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'camera30LexiconGapPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCamera30LexiconGapPlanPanel=function renderCamera30LexiconGapPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('camera30LexiconGapPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('camera30LexiconGapPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('camera30LexiconGapPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'camera30LexiconGapPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'camera30LexiconGapPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("camera30ArcCranePlanPanel", function(){
(function(){
var panel = document.getElementById('camera30ArcCranePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'camera30ArcCranePlan-card';
var l = document.createElement('div');
l.className = 'camera30ArcCranePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'camera30ArcCranePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCamera30ArcCranePlanPanel=function renderCamera30ArcCranePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('camera30ArcCranePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('camera30ArcCranePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('camera30ArcCranePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'camera30ArcCranePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'camera30ArcCranePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("camera30FlythroughSpiralPlanPanel", function(){
(function(){
var panel = document.getElementById('camera30FlythroughSpiralPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'camera30FlythroughSpiralPlan-card';
var l = document.createElement('div');
l.className = 'camera30FlythroughSpiralPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'camera30FlythroughSpiralPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCamera30FlythroughSpiralPlanPanel=function renderCamera30FlythroughSpiralPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('camera30FlythroughSpiralPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('camera30FlythroughSpiralPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('camera30FlythroughSpiralPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'camera30FlythroughSpiralPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'camera30FlythroughSpiralPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("camera30OpticalZoomClassPlanPanel", function(){
(function(){
var panel = document.getElementById('camera30OpticalZoomClassPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'camera30OpticalZoomClassPlan-card';
var l = document.createElement('div');
l.className = 'camera30OpticalZoomClassPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'camera30OpticalZoomClassPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCamera30OpticalZoomClassPlanPanel=function renderCamera30OpticalZoomClassPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('camera30OpticalZoomClassPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('camera30OpticalZoomClassPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('camera30OpticalZoomClassPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'camera30OpticalZoomClassPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'camera30OpticalZoomClassPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("camera30RevealShotPlanPanel", function(){
(function(){
var panel = document.getElementById('camera30RevealShotPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'camera30RevealShotPlan-card';
var l = document.createElement('div');
l.className = 'camera30RevealShotPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'camera30RevealShotPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCamera30RevealShotPlanPanel=function renderCamera30RevealShotPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('camera30RevealShotPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('camera30RevealShotPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('camera30RevealShotPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'camera30RevealShotPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'camera30RevealShotPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("nanoTopologyGatePlanPanel", function(){
(function(){
var panel = document.getElementById('nanoTopologyGatePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'nanoTopologyGatePlan-card';
var l = document.createElement('div');
l.className = 'nanoTopologyGatePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'nanoTopologyGatePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderNanoTopologyGatePlanPanel=function renderNanoTopologyGatePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('nanoTopologyGatePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('nanoTopologyGatePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('nanoTopologyGatePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'nanoTopologyGatePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'nanoTopologyGatePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("nanoShotTableContractPlanPanel", function(){
(function(){
var panel = document.getElementById('nanoShotTableContractPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'nanoShotTableContractPlan-card';
var l = document.createElement('div');
l.className = 'nanoShotTableContractPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'nanoShotTableContractPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderNanoShotTableContractPlanPanel=function renderNanoShotTableContractPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('nanoShotTableContractPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('nanoShotTableContractPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('nanoShotTableContractPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'nanoShotTableContractPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'nanoShotTableContractPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("nanoTurnTokenBudgetPlanPanel", function(){
(function(){
var panel = document.getElementById('nanoTurnTokenBudgetPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'nanoTurnTokenBudgetPlan-card';
var l = document.createElement('div');
l.className = 'nanoTurnTokenBudgetPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'nanoTurnTokenBudgetPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderNanoTurnTokenBudgetPlanPanel=function renderNanoTurnTokenBudgetPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('nanoTurnTokenBudgetPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('nanoTurnTokenBudgetPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('nanoTurnTokenBudgetPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'nanoTurnTokenBudgetPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'nanoTurnTokenBudgetPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("nanoBanListPlanPanel", function(){
(function(){
var panel = document.getElementById('nanoBanListPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'nanoBanListPlan-card';
var l = document.createElement('div');
l.className = 'nanoBanListPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'nanoBanListPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderNanoBanListPlanPanel=function renderNanoBanListPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('nanoBanListPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('nanoBanListPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('nanoBanListPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'nanoBanListPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'nanoBanListPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("nanoDeterminismSeedPlanPanel", function(){
(function(){
var panel = document.getElementById('nanoDeterminismSeedPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'nanoDeterminismSeedPlan-card';
var l = document.createElement('div');
l.className = 'nanoDeterminismSeedPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'nanoDeterminismSeedPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderNanoDeterminismSeedPlanPanel=function renderNanoDeterminismSeedPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('nanoDeterminismSeedPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('nanoDeterminismSeedPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('nanoDeterminismSeedPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'nanoDeterminismSeedPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'nanoDeterminismSeedPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("nanoContactSheetReviewPlanPanel", function(){
(function(){
var panel = document.getElementById('nanoContactSheetReviewPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'nanoContactSheetReviewPlan-card';
var l = document.createElement('div');
l.className = 'nanoContactSheetReviewPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'nanoContactSheetReviewPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderNanoContactSheetReviewPlanPanel=function renderNanoContactSheetReviewPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('nanoContactSheetReviewPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('nanoContactSheetReviewPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('nanoContactSheetReviewPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'nanoContactSheetReviewPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'nanoContactSheetReviewPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("nanoFlatFilesPlanPanel", function(){
(function(){
var panel = document.getElementById('nanoFlatFilesPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'nanoFlatFilesPlan-card';
var l = document.createElement('div');
l.className = 'nanoFlatFilesPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'nanoFlatFilesPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderNanoFlatFilesPlanPanel=function renderNanoFlatFilesPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('nanoFlatFilesPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('nanoFlatFilesPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('nanoFlatFilesPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'nanoFlatFilesPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'nanoFlatFilesPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("nanoSharedPrimitivesPlanPanel", function(){
(function(){
var panel = document.getElementById('nanoSharedPrimitivesPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'nanoSharedPrimitivesPlan-card';
var l = document.createElement('div');
l.className = 'nanoSharedPrimitivesPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'nanoSharedPrimitivesPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderNanoSharedPrimitivesPlanPanel=function renderNanoSharedPrimitivesPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('nanoSharedPrimitivesPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('nanoSharedPrimitivesPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('nanoSharedPrimitivesPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'nanoSharedPrimitivesPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'nanoSharedPrimitivesPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("nanoDriverSceneSplitPlanPanel", function(){
(function(){
var panel = document.getElementById('nanoDriverSceneSplitPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'nanoDriverSceneSplitPlan-card';
var l = document.createElement('div');
l.className = 'nanoDriverSceneSplitPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'nanoDriverSceneSplitPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderNanoDriverSceneSplitPlanPanel=function renderNanoDriverSceneSplitPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('nanoDriverSceneSplitPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('nanoDriverSceneSplitPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('nanoDriverSceneSplitPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'nanoDriverSceneSplitPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'nanoDriverSceneSplitPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("nanoSafetyFloorPlanPanel", function(){
(function(){
var panel = document.getElementById('nanoSafetyFloorPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'nanoSafetyFloorPlan-card';
var l = document.createElement('div');
l.className = 'nanoSafetyFloorPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'nanoSafetyFloorPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderNanoSafetyFloorPlanPanel=function renderNanoSafetyFloorPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('nanoSafetyFloorPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('nanoSafetyFloorPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('nanoSafetyFloorPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'nanoSafetyFloorPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'nanoSafetyFloorPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("nanoFinalQaCommandPlanPanel", function(){
(function(){
var panel = document.getElementById('nanoFinalQaCommandPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'nanoFinalQaCommandPlan-card';
var l = document.createElement('div');
l.className = 'nanoFinalQaCommandPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'nanoFinalQaCommandPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderNanoFinalQaCommandPlanPanel=function renderNanoFinalQaCommandPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('nanoFinalQaCommandPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('nanoFinalQaCommandPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('nanoFinalQaCommandPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'nanoFinalQaCommandPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'nanoFinalQaCommandPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("nanoContextDisciplinePlanPanel", function(){
(function(){
var panel = document.getElementById('nanoContextDisciplinePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'nanoContextDisciplinePlan-card';
var l = document.createElement('div');
l.className = 'nanoContextDisciplinePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'nanoContextDisciplinePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderNanoContextDisciplinePlanPanel=function renderNanoContextDisciplinePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('nanoContextDisciplinePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('nanoContextDisciplinePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('nanoContextDisciplinePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'nanoContextDisciplinePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'nanoContextDisciplinePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("previsThreeTierGatePlanPanel", function(){
(function(){
var panel = document.getElementById('previsThreeTierGatePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'previsThreeTierGatePlan-card';
var l = document.createElement('div');
l.className = 'previsThreeTierGatePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'previsThreeTierGatePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPrevisThreeTierGatePlanPanel=function renderPrevisThreeTierGatePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('previsThreeTierGatePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('previsThreeTierGatePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('previsThreeTierGatePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'previsThreeTierGatePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'previsThreeTierGatePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("storyboardPanelDisciplinePlanPanel", function(){
(function(){
var panel = document.getElementById('storyboardPanelDisciplinePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'storyboardPanelDisciplinePlan-card';
var l = document.createElement('div');
l.className = 'storyboardPanelDisciplinePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'storyboardPanelDisciplinePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderStoryboardPanelDisciplinePlanPanel=function renderStoryboardPanelDisciplinePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('storyboardPanelDisciplinePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('storyboardPanelDisciplinePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('storyboardPanelDisciplinePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'storyboardPanelDisciplinePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'storyboardPanelDisciplinePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("storyboardPanelDurationBandPlanPanel", function(){
(function(){
var panel = document.getElementById('storyboardPanelDurationBandPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'storyboardPanelDurationBandPlan-card';
var l = document.createElement('div');
l.className = 'storyboardPanelDurationBandPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'storyboardPanelDurationBandPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderStoryboardPanelDurationBandPlanPanel=function renderStoryboardPanelDurationBandPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('storyboardPanelDurationBandPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('storyboardPanelDurationBandPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('storyboardPanelDurationBandPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'storyboardPanelDurationBandPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'storyboardPanelDurationBandPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("animaticProductionOrderPlanPanel", function(){
(function(){
var panel = document.getElementById('animaticProductionOrderPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'animaticProductionOrderPlan-card';
var l = document.createElement('div');
l.className = 'animaticProductionOrderPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'animaticProductionOrderPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAnimaticProductionOrderPlanPanel=function renderAnimaticProductionOrderPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('animaticProductionOrderPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('animaticProductionOrderPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('animaticProductionOrderPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'animaticProductionOrderPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'animaticProductionOrderPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("animaticMuteLockCheckPlanPanel", function(){
(function(){
var panel = document.getElementById('animaticMuteLockCheckPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'animaticMuteLockCheckPlan-card';
var l = document.createElement('div');
l.className = 'animaticMuteLockCheckPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'animaticMuteLockCheckPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAnimaticMuteLockCheckPlanPanel=function renderAnimaticMuteLockCheckPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('animaticMuteLockCheckPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('animaticMuteLockCheckPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('animaticMuteLockCheckPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'animaticMuteLockCheckPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'animaticMuteLockCheckPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("animaticCutReasonPlanPanel", function(){
(function(){
var panel = document.getElementById('animaticCutReasonPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'animaticCutReasonPlan-card';
var l = document.createElement('div');
l.className = 'animaticCutReasonPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'animaticCutReasonPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAnimaticCutReasonPlanPanel=function renderAnimaticCutReasonPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('animaticCutReasonPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('animaticCutReasonPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('animaticCutReasonPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'animaticCutReasonPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'animaticCutReasonPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("previsCameraMatchPlanPanel", function(){
(function(){
var panel = document.getElementById('previsCameraMatchPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'previsCameraMatchPlan-card';
var l = document.createElement('div');
l.className = 'previsCameraMatchPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'previsCameraMatchPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPrevisCameraMatchPlanPanel=function renderPrevisCameraMatchPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('previsCameraMatchPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('previsCameraMatchPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('previsCameraMatchPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'previsCameraMatchPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'previsCameraMatchPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("previsLockSchedulePlanPanel", function(){
(function(){
var panel = document.getElementById('previsLockSchedulePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'previsLockSchedulePlan-card';
var l = document.createElement('div');
l.className = 'previsLockSchedulePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'previsLockSchedulePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPrevisLockSchedulePlanPanel=function renderPrevisLockSchedulePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('previsLockSchedulePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('previsLockSchedulePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('previsLockSchedulePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'previsLockSchedulePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'previsLockSchedulePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("storyboardThumbnailFirstPlanPanel", function(){
(function(){
var panel = document.getElementById('storyboardThumbnailFirstPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'storyboardThumbnailFirstPlan-card';
var l = document.createElement('div');
l.className = 'storyboardThumbnailFirstPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'storyboardThumbnailFirstPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderStoryboardThumbnailFirstPlanPanel=function renderStoryboardThumbnailFirstPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('storyboardThumbnailFirstPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('storyboardThumbnailFirstPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('storyboardThumbnailFirstPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'storyboardThumbnailFirstPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'storyboardThumbnailFirstPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("storyboardShotSizeNotationPlanPanel", function(){
(function(){
var panel = document.getElementById('storyboardShotSizeNotationPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'storyboardShotSizeNotationPlan-card';
var l = document.createElement('div');
l.className = 'storyboardShotSizeNotationPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'storyboardShotSizeNotationPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderStoryboardShotSizeNotationPlanPanel=function renderStoryboardShotSizeNotationPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('storyboardShotSizeNotationPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('storyboardShotSizeNotationPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('storyboardShotSizeNotationPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'storyboardShotSizeNotationPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'storyboardShotSizeNotationPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("storyboardCameraArrowPlanPanel", function(){
(function(){
var panel = document.getElementById('storyboardCameraArrowPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'storyboardCameraArrowPlan-card';
var l = document.createElement('div');
l.className = 'storyboardCameraArrowPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'storyboardCameraArrowPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderStoryboardCameraArrowPlanPanel=function renderStoryboardCameraArrowPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('storyboardCameraArrowPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('storyboardCameraArrowPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('storyboardCameraArrowPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'storyboardCameraArrowPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'storyboardCameraArrowPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("storyboardActionBeatSplitPlanPanel", function(){
(function(){
var panel = document.getElementById('storyboardActionBeatSplitPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'storyboardActionBeatSplitPlan-card';
var l = document.createElement('div');
l.className = 'storyboardActionBeatSplitPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'storyboardActionBeatSplitPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderStoryboardActionBeatSplitPlanPanel=function renderStoryboardActionBeatSplitPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('storyboardActionBeatSplitPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('storyboardActionBeatSplitPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('storyboardActionBeatSplitPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'storyboardActionBeatSplitPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'storyboardActionBeatSplitPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("storyboardDialogueLineBreakPlanPanel", function(){
(function(){
var panel = document.getElementById('storyboardDialogueLineBreakPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'storyboardDialogueLineBreakPlan-card';
var l = document.createElement('div');
l.className = 'storyboardDialogueLineBreakPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'storyboardDialogueLineBreakPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderStoryboardDialogueLineBreakPlanPanel=function renderStoryboardDialogueLineBreakPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('storyboardDialogueLineBreakPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('storyboardDialogueLineBreakPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('storyboardDialogueLineBreakPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'storyboardDialogueLineBreakPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'storyboardDialogueLineBreakPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("storyboardCoveragePlanPlanPanel", function(){
(function(){
var panel = document.getElementById('storyboardCoveragePlanPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'storyboardCoveragePlanPlan-card';
var l = document.createElement('div');
l.className = 'storyboardCoveragePlanPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'storyboardCoveragePlanPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderStoryboardCoveragePlanPlanPanel=function renderStoryboardCoveragePlanPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('storyboardCoveragePlanPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('storyboardCoveragePlanPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('storyboardCoveragePlanPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'storyboardCoveragePlanPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'storyboardCoveragePlanPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("storyboardEyelineAxisPlanPanel", function(){
(function(){
var panel = document.getElementById('storyboardEyelineAxisPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'storyboardEyelineAxisPlan-card';
var l = document.createElement('div');
l.className = 'storyboardEyelineAxisPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'storyboardEyelineAxisPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderStoryboardEyelineAxisPlanPanel=function renderStoryboardEyelineAxisPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('storyboardEyelineAxisPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('storyboardEyelineAxisPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('storyboardEyelineAxisPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'storyboardEyelineAxisPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'storyboardEyelineAxisPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("storyboardScreenDirectionPlanPanel", function(){
(function(){
var panel = document.getElementById('storyboardScreenDirectionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'storyboardScreenDirectionPlan-card';
var l = document.createElement('div');
l.className = 'storyboardScreenDirectionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'storyboardScreenDirectionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderStoryboardScreenDirectionPlanPanel=function renderStoryboardScreenDirectionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('storyboardScreenDirectionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('storyboardScreenDirectionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('storyboardScreenDirectionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'storyboardScreenDirectionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'storyboardScreenDirectionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("storyboardCompositionAnchorPlanPanel", function(){
(function(){
var panel = document.getElementById('storyboardCompositionAnchorPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'storyboardCompositionAnchorPlan-card';
var l = document.createElement('div');
l.className = 'storyboardCompositionAnchorPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'storyboardCompositionAnchorPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderStoryboardCompositionAnchorPlanPanel=function renderStoryboardCompositionAnchorPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('storyboardCompositionAnchorPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('storyboardCompositionAnchorPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('storyboardCompositionAnchorPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'storyboardCompositionAnchorPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'storyboardCompositionAnchorPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("storyboardValueReadPlanPanel", function(){
(function(){
var panel = document.getElementById('storyboardValueReadPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'storyboardValueReadPlan-card';
var l = document.createElement('div');
l.className = 'storyboardValueReadPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'storyboardValueReadPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderStoryboardValueReadPlanPanel=function renderStoryboardValueReadPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('storyboardValueReadPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('storyboardValueReadPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('storyboardValueReadPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'storyboardValueReadPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'storyboardValueReadPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("storyboardColorScriptLinkPlanPanel", function(){
(function(){
var panel = document.getElementById('storyboardColorScriptLinkPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'storyboardColorScriptLinkPlan-card';
var l = document.createElement('div');
l.className = 'storyboardColorScriptLinkPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'storyboardColorScriptLinkPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderStoryboardColorScriptLinkPlanPanel=function renderStoryboardColorScriptLinkPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('storyboardColorScriptLinkPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('storyboardColorScriptLinkPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('storyboardColorScriptLinkPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'storyboardColorScriptLinkPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'storyboardColorScriptLinkPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("storyboardPropContinuityPlanPanel", function(){
(function(){
var panel = document.getElementById('storyboardPropContinuityPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'storyboardPropContinuityPlan-card';
var l = document.createElement('div');
l.className = 'storyboardPropContinuityPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'storyboardPropContinuityPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderStoryboardPropContinuityPlanPanel=function renderStoryboardPropContinuityPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('storyboardPropContinuityPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('storyboardPropContinuityPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('storyboardPropContinuityPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'storyboardPropContinuityPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'storyboardPropContinuityPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("storyboardCharacterPoseKeyPlanPanel", function(){
(function(){
var panel = document.getElementById('storyboardCharacterPoseKeyPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'storyboardCharacterPoseKeyPlan-card';
var l = document.createElement('div');
l.className = 'storyboardCharacterPoseKeyPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'storyboardCharacterPoseKeyPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderStoryboardCharacterPoseKeyPlanPanel=function renderStoryboardCharacterPoseKeyPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('storyboardCharacterPoseKeyPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('storyboardCharacterPoseKeyPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('storyboardCharacterPoseKeyPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'storyboardCharacterPoseKeyPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'storyboardCharacterPoseKeyPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("storyboardBackgroundDetailTierPlanPanel", function(){
(function(){
var panel = document.getElementById('storyboardBackgroundDetailTierPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'storyboardBackgroundDetailTierPlan-card';
var l = document.createElement('div');
l.className = 'storyboardBackgroundDetailTierPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'storyboardBackgroundDetailTierPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderStoryboardBackgroundDetailTierPlanPanel=function renderStoryboardBackgroundDetailTierPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('storyboardBackgroundDetailTierPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('storyboardBackgroundDetailTierPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('storyboardBackgroundDetailTierPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'storyboardBackgroundDetailTierPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'storyboardBackgroundDetailTierPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("storyboardPanelNumberingPlanPanel", function(){
(function(){
var panel = document.getElementById('storyboardPanelNumberingPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'storyboardPanelNumberingPlan-card';
var l = document.createElement('div');
l.className = 'storyboardPanelNumberingPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'storyboardPanelNumberingPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderStoryboardPanelNumberingPlanPanel=function renderStoryboardPanelNumberingPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('storyboardPanelNumberingPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('storyboardPanelNumberingPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('storyboardPanelNumberingPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'storyboardPanelNumberingPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'storyboardPanelNumberingPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  if (typeof window !== 'undefined' && typeof window.__dshRegisterDataShard === 'function') window.__dshRegisterDataShard(3, fns);
})();
