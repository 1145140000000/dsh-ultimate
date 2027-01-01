/* DSH Static Data Shard #0 (20270101-ae15) — 411 modules */
(function(){
  var fns = {};
  function reg(id, fn) { if (!fns[id]) fns[id] = []; fns[id].push(fn); }
  reg("snowCoverPanel", function(){
(function(){
var panel = document.getElementById('snowCoverPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'sn-card';
var l = document.createElement('div');
l.className = 'sn-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'sn-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSnowCoverPanel=function renderSnowCoverPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('snStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('snSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('snAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'sn-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'sn-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("rainWetPanel", function(){
(function(){
var panel = document.getElementById('rainWetPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'rw-card';
var l = document.createElement('div');
l.className = 'rw-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'rw-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRainWetPanel=function renderRainWetPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('rwStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('rwSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('rwAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'rw-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'rw-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("lightningArcPanel", function(){
(function(){
var panel = document.getElementById('lightningArcPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'la-card';
var l = document.createElement('div');
l.className = 'la-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'la-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderLightningArcPanel=function renderLightningArcPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('laStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('laSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('laAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'la-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'la-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("auroraSkyPanel", function(){
(function(){
var panel = document.getElementById('auroraSkyPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'as-card';
var l = document.createElement('div');
l.className = 'as-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'as-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAuroraSkyPanel=function renderAuroraSkyPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('asStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('asSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('asAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'as-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'as-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("shockwavePanel", function(){
(function(){
var panel = document.getElementById('shockwavePanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'sw-card';
var l = document.createElement('div');
l.className = 'sw-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'sw-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderShockwavePanel=function renderShockwavePanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('swStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('swSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('swAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'sw-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'sw-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("foamPanel", function(){
(function(){
var panel = document.getElementById('foamPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'fm-card';
var l = document.createElement('div');
l.className = 'fm-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'fm-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderWaterFoamPanel=function renderWaterFoamPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('fmStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('fmSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('fmAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'fm-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'fm-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("dustStormPanel", function(){
(function(){
var panel = document.getElementById('dustStormPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'ds-card';
var l = document.createElement('div');
l.className = 'ds-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'ds-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDustStormPanel=function renderDustStormPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('dsStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('dsSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('dsAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'ds-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'ds-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("pollenPanel", function(){
(function(){
var panel = document.getElementById('pollenPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'pl-card';
var l = document.createElement('div');
l.className = 'pl-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'pl-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPollenDriftPanel=function renderPollenDriftPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('plStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('plSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('plAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'pl-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'pl-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("magicTrailPanel", function(){
(function(){
var panel = document.getElementById('magicTrailPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'mt-card';
var l = document.createElement('div');
l.className = 'mt-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'mt-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMagicTrailPanel=function renderMagicTrailPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('mtStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('mtSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('mtAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'mt-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'mt-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("hologramPanel", function(){
(function(){
var panel = document.getElementById('hologramPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'hg-card';
var l = document.createElement('div');
l.className = 'hg-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'hg-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderHologramPanel=function renderHologramPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('hgStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('hgSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('hgAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'hg-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'hg-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("glitchPanel", function(){
(function(){
var panel = document.getElementById('glitchPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'gl-card';
var l = document.createElement('div');
l.className = 'gl-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'gl-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGlitchSplitPanel=function renderGlitchSplitPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('glStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('glSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('glAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'gl-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'gl-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("halftonePanel", function(){
(function(){
var panel = document.getElementById('halftonePanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'ht-card';
var l = document.createElement('div');
l.className = 'ht-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'ht-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderHalftonePanel=function renderHalftonePanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('htStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('htSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('htAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'ht-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'ht-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("volCloudPanel", function(){
(function(){
var panel = document.getElementById('volCloudPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'volCloud-card';
var l = document.createElement('div');
l.className = 'volCloud-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'volCloud-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderVolCloudPanel=function renderVolCloudPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('volCloudStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('volCloudSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('volCloudAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'volCloud-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'volCloud-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("fftOceanPanel", function(){
(function(){
var panel = document.getElementById('fftOceanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'fftOcean-card';
var l = document.createElement('div');
l.className = 'fftOcean-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'fftOcean-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderFftOceanPanel=function renderFftOceanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('fftOceanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('fftOceanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('fftOceanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'fftOcean-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'fftOcean-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("verletRopePanel", function(){
(function(){
var panel = document.getElementById('verletRopePanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'verletRope-card';
var l = document.createElement('div');
l.className = 'verletRope-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'verletRope-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderVerletRopePanel=function renderVerletRopePanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('verletRopeStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('verletRopeSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('verletRopeAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'verletRope-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'verletRope-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("flameFieldPanel", function(){
(function(){
var panel = document.getElementById('flameFieldPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'flameField-card';
var l = document.createElement('div');
l.className = 'flameField-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'flameField-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderFlameFieldPanel=function renderFlameFieldPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('flameFieldStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('flameFieldSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('flameFieldAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'flameField-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'flameField-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("frostIcePanel", function(){
(function(){
var panel = document.getElementById('frostIcePanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'frostIce-card';
var l = document.createElement('div');
l.className = 'frostIce-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'frostIce-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderFrostIcePanel=function renderFrostIcePanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('frostIceStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('frostIceSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('frostIceAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'frostIce-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'frostIce-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("lavaFlowPanel", function(){
(function(){
var panel = document.getElementById('lavaFlowPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'lavaFlow-card';
var l = document.createElement('div');
l.className = 'lavaFlow-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'lavaFlow-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderLavaFlowPanel=function renderLavaFlowPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('lavaFlowStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('lavaFlowSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('lavaFlowAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'lavaFlow-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'lavaFlow-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("inkWashPanel", function(){
(function(){
var panel = document.getElementById('inkWashPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'inkWash-card';
var l = document.createElement('div');
l.className = 'inkWash-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'inkWash-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderInkWashPanel=function renderInkWashPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('inkWashStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('inkWashSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('inkWashAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'inkWash-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'inkWash-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("crtVhsPanel", function(){
(function(){
var panel = document.getElementById('crtVhsPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'crtVhs-card';
var l = document.createElement('div');
l.className = 'crtVhs-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'crtVhs-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCrtVhsPanel=function renderCrtVhsPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('crtVhsStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('crtVhsSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('crtVhsAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'crtVhs-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'crtVhs-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("rainbowPanel", function(){
(function(){
var panel = document.getElementById('rainbowPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'rainbow-card';
var l = document.createElement('div');
l.className = 'rainbow-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'rainbow-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRainbowPanel=function renderRainbowPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('rainbowStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('rainbowSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('rainbowAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'rainbow-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'rainbow-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("haloPanel", function(){
(function(){
var panel = document.getElementById('haloPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'halo-card';
var l = document.createElement('div');
l.className = 'halo-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'halo-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIceHaloPanel=function renderIceHaloPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('haloStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('haloSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('haloAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'halo-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'halo-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("thinFilmPanel", function(){
(function(){
var panel = document.getElementById('thinFilmPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'thinFilm-card';
var l = document.createElement('div');
l.className = 'thinFilm-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'thinFilm-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderThinFilmPanel=function renderThinFilmPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('thinFilmStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('thinFilmSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('thinFilmAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'thinFilm-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'thinFilm-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("vortexPanel", function(){
(function(){
var panel = document.getElementById('vortexPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'vortex-card';
var l = document.createElement('div');
l.className = 'vortex-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'vortex-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderKarmanVortexPanel=function renderKarmanVortexPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('vortexStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('vortexSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('vortexAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'vortex-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'vortex-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("granularPanel", function(){
(function(){
var panel = document.getElementById('granularPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'granular-card';
var l = document.createElement('div');
l.className = 'granular-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'granular-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGranularAvalanchePanel=function renderGranularAvalanchePanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('granularStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('granularSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('granularAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'granular-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'granular-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("rt60Panel", function(){
(function(){
var panel = document.getElementById('rt60Panel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'rt60-card';
var l = document.createElement('div');
l.className = 'rt60-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'rt60-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRoomRt60Panel=function renderRoomRt60Panel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('rt60StatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('rt60SpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('rt60AlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'rt60-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'rt60-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("dopplerPanel", function(){
(function(){
var panel = document.getElementById('dopplerPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'doppler-card';
var l = document.createElement('div');
l.className = 'doppler-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'doppler-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDopplerMachPanel=function renderDopplerMachPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('dopplerStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('dopplerSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('dopplerAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'doppler-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'doppler-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("polarizationPanel", function(){
(function(){
var panel = document.getElementById('polarizationPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'polarization-card';
var l = document.createElement('div');
l.className = 'polarization-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'polarization-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPolarizationPanel=function renderPolarizationPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('polarizationStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('polarizationSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('polarizationAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'polarization-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'polarization-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("tirPanel", function(){
(function(){
var panel = document.getElementById('tirPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'tir-card';
var l = document.createElement('div');
l.className = 'tir-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'tir-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderTirPanel=function renderTirPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('tirStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('tirSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('tirAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'tir-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'tir-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("snellPanel", function(){
(function(){
var panel = document.getElementById('snellPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'snell-card';
var l = document.createElement('div');
l.className = 'snell-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'snell-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSnellPanel=function renderSnellPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('snellStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('snellSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('snellAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'snell-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'snell-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("fresnelPanel", function(){
(function(){
var panel = document.getElementById('fresnelPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'fresnel-card';
var l = document.createElement('div');
l.className = 'fresnel-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'fresnel-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderFresnelPanel=function renderFresnelPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('fresnelStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('fresnelSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('fresnelAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'fresnel-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'fresnel-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("beerLambertPanel", function(){
(function(){
var panel = document.getElementById('beerLambertPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'beerLambert-card';
var l = document.createElement('div');
l.className = 'beerLambert-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'beerLambert-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderBeerLambertPanel=function renderBeerLambertPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('beerLambertStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('beerLambertSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('beerLambertAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'beerLambert-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'beerLambert-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("blackbodyPanel", function(){
(function(){
var panel = document.getElementById('blackbodyPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'blackbody-card';
var l = document.createElement('div');
l.className = 'blackbody-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'blackbody-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderBlackbodyPanel=function renderBlackbodyPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('blackbodyStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('blackbodySpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('blackbodyAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'blackbody-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'blackbody-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("inverseSquarePanel", function(){
(function(){
var panel = document.getElementById('inverseSquarePanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'inverseSquare-card';
var l = document.createElement('div');
l.className = 'inverseSquare-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'inverseSquare-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderInverseSquarePanel=function renderInverseSquarePanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('inverseSquareStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('inverseSquareSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('inverseSquareAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'inverseSquare-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'inverseSquare-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("pendulumPanel", function(){
(function(){
var panel = document.getElementById('pendulumPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'pendulum-card';
var l = document.createElement('div');
l.className = 'pendulum-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'pendulum-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPendulumPanel=function renderPendulumPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('pendulumStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('pendulumSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('pendulumAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'pendulum-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'pendulum-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("projectilePanel", function(){
(function(){
var panel = document.getElementById('projectilePanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'projectile-card';
var l = document.createElement('div');
l.className = 'projectile-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'projectile-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderProjectilePanel=function renderProjectilePanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('projectileStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('projectileSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('projectileAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'projectile-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'projectile-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("keplerPanel", function(){
(function(){
var panel = document.getElementById('keplerPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'kepler-card';
var l = document.createElement('div');
l.className = 'kepler-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'kepler-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderKeplerPanel=function renderKeplerPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('keplerStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('keplerSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('keplerAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'kepler-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'kepler-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("reynoldsPanel", function(){
(function(){
var panel = document.getElementById('reynoldsPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'reynolds-card';
var l = document.createElement('div');
l.className = 'reynolds-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'reynolds-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderReynoldsPanel=function renderReynoldsPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('reynoldsStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('reynoldsSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('reynoldsAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'reynolds-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'reynolds-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("bernoulliPanel", function(){
(function(){
var panel = document.getElementById('bernoulliPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'bernoulli-card';
var l = document.createElement('div');
l.className = 'bernoulli-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'bernoulli-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderBernoulliPanel=function renderBernoulliPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('bernoulliStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('bernoulliSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('bernoulliAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'bernoulli-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'bernoulli-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("splPanel", function(){
(function(){
var panel = document.getElementById('splPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'spl-card';
var l = document.createElement('div');
l.className = 'spl-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'spl-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSplPanel=function renderSplPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('splStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('splSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('splAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'spl-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'spl-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("stringPanel", function(){
(function(){
var panel = document.getElementById('stringPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'stringHarm-card';
var l = document.createElement('div');
l.className = 'stringHarm-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'stringHarm-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderStringHarmPanel=function renderStringHarmPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('stringHarmStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('stringHarmSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('stringHarmAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'stringHarm-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'stringHarm-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("roomModePanel", function(){
(function(){
var panel = document.getElementById('roomModePanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'roomMode-card';
var l = document.createElement('div');
l.className = 'roomMode-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'roomMode-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRoomModePanel=function renderRoomModePanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('roomModeStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('roomModeSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('roomModeAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'roomMode-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'roomMode-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("diffractionPanel", function(){
(function(){
var panel = document.getElementById('diffractionPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'diffraction-card';
var l = document.createElement('div');
l.className = 'diffraction-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'diffraction-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDiffractionPanel=function renderDiffractionPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('diffractionStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('diffractionSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('diffractionAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'diffraction-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'diffraction-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("rayleighPanel", function(){
(function(){
var panel = document.getElementById('rayleighPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'rayleigh-card';
var l = document.createElement('div');
l.className = 'rayleigh-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'rayleigh-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRayleighPanel=function renderRayleighPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('rayleighStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('rayleighSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('rayleighAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'rayleigh-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'rayleigh-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("miredPanel", function(){
(function(){
var panel = document.getElementById('miredPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'mired-card';
var l = document.createElement('div');
l.className = 'mired-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'mired-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMiredPanel=function renderMiredPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('miredStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('miredSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('miredAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'mired-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'mired-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("srgbPanel", function(){
(function(){
var panel = document.getElementById('srgbPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'srgb-card';
var l = document.createElement('div');
l.className = 'srgb-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'srgb-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSrgbPanel=function renderSrgbPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('srgbStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('srgbSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('srgbAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'srgb-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'srgb-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("chromaPanel", function(){
(function(){
var panel = document.getElementById('chromaPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'chroma-card';
var l = document.createElement('div');
l.className = 'chroma-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'chroma-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderChromaPanel=function renderChromaPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('chromaStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('chromaSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('chromaAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'chroma-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'chroma-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("nyquistPanel", function(){
(function(){
var panel = document.getElementById('nyquistPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'nyquist-card';
var l = document.createElement('div');
l.className = 'nyquist-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'nyquist-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderNyquistPanel=function renderNyquistPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('nyquistStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('nyquistSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('nyquistAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'nyquist-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'nyquist-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("fftPanel", function(){
(function(){
var panel = document.getElementById('fftPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'fftRes-card';
var l = document.createElement('div');
l.className = 'fftRes-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'fftRes-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderFftResPanel=function renderFftResPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('fftResStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('fftResSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('fftResAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'fftRes-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'fftRes-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("convolutionPanel", function(){
(function(){
var panel = document.getElementById('convolutionPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'convolution-card';
var l = document.createElement('div');
l.className = 'convolution-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'convolution-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderConvolutionPanel=function renderConvolutionPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('convolutionStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('convolutionSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('convolutionAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'convolution-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'convolution-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("pidPanel", function(){
(function(){
var panel = document.getElementById('pidPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'pid-card';
var l = document.createElement('div');
l.className = 'pid-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'pid-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPidPanel=function renderPidPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('pidStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('pidSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('pidAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'pid-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'pid-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("kalmanPanel", function(){
(function(){
var panel = document.getElementById('kalmanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'kalman-card';
var l = document.createElement('div');
l.className = 'kalman-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'kalman-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderKalmanPanel=function renderKalmanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('kalmanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('kalmanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('kalmanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'kalman-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'kalman-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("thinLensPanel", function(){
(function(){
var panel = document.getElementById('thinLensPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'thinLens-card';
var l = document.createElement('div');
l.className = 'thinLens-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'thinLens-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderThinLensPanel=function renderThinLensPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('thinLensStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('thinLensSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('thinLensAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'thinLens-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'thinLens-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("exposureEvPanel", function(){
(function(){
var panel = document.getElementById('exposureEvPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'exposureEv-card';
var l = document.createElement('div');
l.className = 'exposureEv-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'exposureEv-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderExposureEvPanel=function renderExposureEvPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('exposureEvStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('exposureEvSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('exposureEvAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'exposureEv-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'exposureEv-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("ndFilterPanel", function(){
(function(){
var panel = document.getElementById('ndFilterPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'ndFilter-card';
var l = document.createElement('div');
l.className = 'ndFilter-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'ndFilter-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderNdFilterPanel=function renderNdFilterPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('ndFilterStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('ndFilterSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('ndFilterAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'ndFilter-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'ndFilter-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("cropFactorPanel", function(){
(function(){
var panel = document.getElementById('cropFactorPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'cropFactor-card';
var l = document.createElement('div');
l.className = 'cropFactor-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'cropFactor-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCropFactorPanel=function renderCropFactorPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('cropFactorStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('cropFactorSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('cropFactorAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'cropFactor-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'cropFactor-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("rollingShutterPanel", function(){
(function(){
var panel = document.getElementById('rollingShutterPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'rollingShutter-card';
var l = document.createElement('div');
l.className = 'rollingShutter-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'rollingShutter-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRollingShutterPanel=function renderRollingShutterPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('rollingShutterStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('rollingShutterSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('rollingShutterAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'rollingShutter-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'rollingShutter-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("flickerPanel", function(){
(function(){
var panel = document.getElementById('flickerPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'flicker-card';
var l = document.createElement('div');
l.className = 'flicker-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'flicker-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMainsFlickerPanel=function renderMainsFlickerPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('flickerStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('flickerSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('flickerAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'flicker-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'flicker-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("bitsPerPixelPanel", function(){
(function(){
var panel = document.getElementById('bitsPerPixelPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'bitsPerPixel-card';
var l = document.createElement('div');
l.className = 'bitsPerPixel-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'bitsPerPixel-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderBitsPerPixelPanel=function renderBitsPerPixelPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('bitsPerPixelStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('bitsPerPixelSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('bitsPerPixelAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'bitsPerPixel-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'bitsPerPixel-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("gopPanel", function(){
(function(){
var panel = document.getElementById('gopPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'gop-card';
var l = document.createElement('div');
l.className = 'gop-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'gop-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGopIntervalPanel=function renderGopIntervalPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('gopStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('gopSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('gopAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'gop-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'gop-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("crestPanel", function(){
(function(){
var panel = document.getElementById('crestPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'crest-card';
var l = document.createElement('div');
l.className = 'crest-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'crest-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCrestFactorPanel=function renderCrestFactorPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('crestStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('crestSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('crestAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'crest-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'crest-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("compressorPanel", function(){
(function(){
var panel = document.getElementById('compressorPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'compressor-card';
var l = document.createElement('div');
l.className = 'compressor-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'compressor-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCompressorGrPanel=function renderCompressorGrPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('compressorStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('compressorSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('compressorAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'compressor-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'compressor-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("eqQPanel", function(){
(function(){
var panel = document.getElementById('eqQPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'eqQ-card';
var l = document.createElement('div');
l.className = 'eqQ-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'eqQ-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderEqQPanel=function renderEqQPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('eqQStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('eqQSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('eqQAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'eqQ-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'eqQ-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("tempoDelayPanel", function(){
(function(){
var panel = document.getElementById('tempoDelayPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'tempoDelay-card';
var l = document.createElement('div');
l.className = 'tempoDelay-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'tempoDelay-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderTempoDelayPanel=function renderTempoDelayPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('tempoDelayStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('tempoDelaySpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('tempoDelayAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'tempoDelay-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'tempoDelay-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("haasPanel", function(){
(function(){
var panel = document.getElementById('haasPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'haas-card';
var l = document.createElement('div');
l.className = 'haas-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'haas-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderHaasDelayPanel=function renderHaasDelayPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('haasStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('haasSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('haasAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'haas-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'haas-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("midSidePanel", function(){
(function(){
var panel = document.getElementById('midSidePanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'midSide-card';
var l = document.createElement('div');
l.className = 'midSide-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'midSide-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMidSidePanel=function renderMidSidePanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('midSideStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('midSideSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('midSideAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'midSide-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'midSide-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("pitchCentsPanel", function(){
(function(){
var panel = document.getElementById('pitchCentsPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'pitchCents-card';
var l = document.createElement('div');
l.className = 'pitchCents-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'pitchCents-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPitchCentsPanel=function renderPitchCentsPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('pitchCentsStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('pitchCentsSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('pitchCentsAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'pitchCents-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'pitchCents-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("timeStretchPanel", function(){
(function(){
var panel = document.getElementById('timeStretchPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'timeStretch-card';
var l = document.createElement('div');
l.className = 'timeStretch-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'timeStretch-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderTimeStretchPanel=function renderTimeStretchPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('timeStretchStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('timeStretchSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('timeStretchAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'timeStretch-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'timeStretch-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("truePeakPanel", function(){
(function(){
var panel = document.getElementById('truePeakPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'truePeak-card';
var l = document.createElement('div');
l.className = 'truePeak-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'truePeak-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderTruePeakPanel=function renderTruePeakPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('truePeakStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('truePeakSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('truePeakAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'truePeak-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'truePeak-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("ditherPanel", function(){
(function(){
var panel = document.getElementById('ditherPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'dither-card';
var l = document.createElement('div');
l.className = 'dither-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'dither-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDitherSnrPanel=function renderDitherSnrPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('ditherStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('ditherSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('ditherAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'dither-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'dither-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("deltaEPanel", function(){
(function(){
var panel = document.getElementById('deltaEPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'deltaE-card';
var l = document.createElement('div');
l.className = 'deltaE-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'deltaE-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDeltaEPanel=function renderDeltaEPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('deltaEStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('deltaESpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('deltaEAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'deltaE-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'deltaE-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("pqHdrPanel", function(){
(function(){
var panel = document.getElementById('pqHdrPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'pqHdr-card';
var l = document.createElement('div');
l.className = 'pqHdr-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'pqHdr-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPqHdrPanel=function renderPqHdrPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('pqHdrStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('pqHdrSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('pqHdrAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'pqHdr-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'pqHdr-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("bayerPanel", function(){
(function(){
var panel = document.getElementById('bayerPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'bayer-card';
var l = document.createElement('div');
l.className = 'bayer-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'bayer-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderBayerPanel=function renderBayerPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('bayerStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('bayerSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('bayerAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'bayer-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'bayer-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("chromaKeyPanel", function(){
(function(){
var panel = document.getElementById('chromaKeyPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'chromaKey-card';
var l = document.createElement('div');
l.className = 'chromaKey-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'chromaKey-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderChromaKeyPanel=function renderChromaKeyPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('chromaKeyStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('chromaKeySpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('chromaKeyAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'chromaKey-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'chromaKey-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("planarTrackPanel", function(){
(function(){
var panel = document.getElementById('planarTrackPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'planarTrack-card';
var l = document.createElement('div');
l.className = 'planarTrack-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'planarTrack-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPlanarTrackPanel=function renderPlanarTrackPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('planarTrackStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('planarTrackSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('planarTrackAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'planarTrack-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'planarTrack-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("stabCropPanel", function(){
(function(){
var panel = document.getElementById('stabCropPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'stabCrop-card';
var l = document.createElement('div');
l.className = 'stabCrop-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'stabCrop-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderStabCropPanel=function renderStabCropPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('stabCropStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('stabCropSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('stabCropAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'stabCrop-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'stabCrop-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("bilateralPanel", function(){
(function(){
var panel = document.getElementById('bilateralPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'bilateral-card';
var l = document.createElement('div');
l.className = 'bilateral-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'bilateral-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderBilateralPanel=function renderBilateralPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('bilateralStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('bilateralSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('bilateralAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'bilateral-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'bilateral-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("lkFlowPanel", function(){
(function(){
var panel = document.getElementById('lkFlowPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'lkFlow-card';
var l = document.createElement('div');
l.className = 'lkFlow-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'lkFlow-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderLkFlowPanel=function renderLkFlowPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('lkFlowStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('lkFlowSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('lkFlowAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'lkFlow-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'lkFlow-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("guidedPanel", function(){
(function(){
var panel = document.getElementById('guidedPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'guided-card';
var l = document.createElement('div');
l.className = 'guided-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'guided-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGuidedPanel=function renderGuidedPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('guidedStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('guidedSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('guidedAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'guided-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'guided-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("nlmPanel", function(){
(function(){
var panel = document.getElementById('nlmPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'nlm-card';
var l = document.createElement('div');
l.className = 'nlm-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'nlm-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderNlmPanel=function renderNlmPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('nlmStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('nlmSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('nlmAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'nlm-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'nlm-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("harrisPanel", function(){
(function(){
var panel = document.getElementById('harrisPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'harris-card';
var l = document.createElement('div');
l.className = 'harris-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'harris-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderHarrisPanel=function renderHarrisPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('harrisStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('harrisSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('harrisAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'harris-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'harris-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("siftPanel", function(){
(function(){
var panel = document.getElementById('siftPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'sift-card';
var l = document.createElement('div');
l.className = 'sift-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'sift-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSiftPanel=function renderSiftPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('siftStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('siftSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('siftAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'sift-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'sift-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("houghPanel", function(){
(function(){
var panel = document.getElementById('houghPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'hough-card';
var l = document.createElement('div');
l.className = 'hough-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'hough-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderHoughPanel=function renderHoughPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('houghStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('houghSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('houghAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'hough-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'hough-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("ransacPanel", function(){
(function(){
var panel = document.getElementById('ransacPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'ransac-card';
var l = document.createElement('div');
l.className = 'ransac-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'ransac-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRansacPanel=function renderRansacPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('ransacStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('ransacSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('ransacAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'ransac-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'ransac-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("epipolarPanel", function(){
(function(){
var panel = document.getElementById('epipolarPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'epipolar-card';
var l = document.createElement('div');
l.className = 'epipolar-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'epipolar-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderEpipolarPanel=function renderEpipolarPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('epipolarStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('epipolarSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('epipolarAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'epipolar-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'epipolar-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("stereoPanel", function(){
(function(){
var panel = document.getElementById('stereoPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'stereo-card';
var l = document.createElement('div');
l.className = 'stereo-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'stereo-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderStereoPanel=function renderStereoPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('stereoStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('stereoSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('stereoAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'stereo-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'stereo-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("structuredPanel", function(){
(function(){
var panel = document.getElementById('structuredPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'structured-card';
var l = document.createElement('div');
l.className = 'structured-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'structured-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderStructuredPanel=function renderStructuredPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('structuredStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('structuredSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('structuredAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'structured-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'structured-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("tofPanel", function(){
(function(){
var panel = document.getElementById('tofPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'tof-card';
var l = document.createElement('div');
l.className = 'tof-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'tof-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderTofPanel=function renderTofPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('tofStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('tofSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('tofAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'tof-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'tof-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("focusStackPanel", function(){
(function(){
var panel = document.getElementById('focusStackPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'focusStack-card';
var l = document.createElement('div');
l.className = 'focusStack-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'focusStack-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderFocusStackPanel=function renderFocusStackPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('focusStackStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('focusStackSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('focusStackAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'focusStack-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'focusStack-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("srShiftPanel", function(){
(function(){
var panel = document.getElementById('srShiftPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'srShift-card';
var l = document.createElement('div');
l.className = 'srShift-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'srShift-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSrShiftPanel=function renderSrShiftPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('srShiftStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('srShiftSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('srShiftAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'srShift-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'srShift-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("lapPyramidPanel", function(){
(function(){
var panel = document.getElementById('lapPyramidPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'lapPyramid-card';
var l = document.createElement('div');
l.className = 'lapPyramid-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'lapPyramid-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderLapPyramidPanel=function renderLapPyramidPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('lapPyramidStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('lapPyramidSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('lapPyramidAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'lapPyramid-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'lapPyramid-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("integralPanel", function(){
(function(){
var panel = document.getElementById('integralPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'integral-card';
var l = document.createElement('div');
l.className = 'integral-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'integral-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIntegralPanel=function renderIntegralPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('integralStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('integralSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('integralAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'integral-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'integral-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("cannyPanel", function(){
(function(){
var panel = document.getElementById('cannyPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'canny-card';
var l = document.createElement('div');
l.className = 'canny-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'canny-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCannyPanel=function renderCannyPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('cannyStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('cannySpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('cannyAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'canny-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'canny-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("morphPanel", function(){
(function(){
var panel = document.getElementById('morphPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'morph-card';
var l = document.createElement('div');
l.className = 'morph-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'morph-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMorphPanel=function renderMorphPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('morphStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('morphSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('morphAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'morph-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'morph-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("distTransformPanel", function(){
(function(){
var panel = document.getElementById('distTransformPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'distTransform-card';
var l = document.createElement('div');
l.className = 'distTransform-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'distTransform-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDistTransformPanel=function renderDistTransformPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('distTransformStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('distTransformSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('distTransformAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'distTransform-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'distTransform-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("watershedPanel", function(){
(function(){
var panel = document.getElementById('watershedPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'watershed-card';
var l = document.createElement('div');
l.className = 'watershed-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'watershed-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderWatershedPanel=function renderWatershedPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('watershedStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('watershedSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('watershedAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'watershed-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'watershed-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("meanShiftPanel", function(){
(function(){
var panel = document.getElementById('meanShiftPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'meanShift-card';
var l = document.createElement('div');
l.className = 'meanShift-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'meanShift-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMeanShiftPanel=function renderMeanShiftPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('meanShiftStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('meanShiftSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('meanShiftAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'meanShift-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'meanShift-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("graphCutPanel", function(){
(function(){
var panel = document.getElementById('graphCutPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'graphCut-card';
var l = document.createElement('div');
l.className = 'graphCut-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'graphCut-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGraphCutPanel=function renderGraphCutPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('graphCutStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('graphCutSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('graphCutAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'graphCut-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'graphCut-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("poissonPanel", function(){
(function(){
var panel = document.getElementById('poissonPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'poisson-card';
var l = document.createElement('div');
l.className = 'poisson-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'poisson-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPoissonPanel=function renderPoissonPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('poissonStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('poissonSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('poissonAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'poisson-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'poisson-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("inpaintPanel", function(){
(function(){
var panel = document.getElementById('inpaintPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'inpaint-card';
var l = document.createElement('div');
l.className = 'inpaint-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'inpaint-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderInpaintPanel=function renderInpaintPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('inpaintStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('inpaintSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('inpaintAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'inpaint-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'inpaint-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("nlm2Panel", function(){
(function(){
var panel = document.getElementById('nlm2Panel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'nlm2-card';
var l = document.createElement('div');
l.className = 'nlm2-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'nlm2-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderNlm2Panel=function renderNlm2Panel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('nlm2StatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('nlm2SpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('nlm2AlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'nlm2-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'nlm2-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("waveletPanel", function(){
(function(){
var panel = document.getElementById('waveletPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'wavelet-card';
var l = document.createElement('div');
l.className = 'wavelet-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'wavelet-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderWaveletPanel=function renderWaveletPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('waveletStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('waveletSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('waveletAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'wavelet-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'wavelet-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("tvPanel", function(){
(function(){
var panel = document.getElementById('tvPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'tv-card';
var l = document.createElement('div');
l.className = 'tv-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'tv-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderTotalVariationPanel=function renderTotalVariationPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('tvStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('tvSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('tvAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'tv-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'tv-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("csPanel", function(){
(function(){
var panel = document.getElementById('csPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'cs-card';
var l = document.createElement('div');
l.className = 'cs-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'cs-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCompressedSensingPanel=function renderCompressedSensingPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('csStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('csSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('csAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'cs-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'cs-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("ompPanel", function(){
(function(){
var panel = document.getElementById('ompPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'omp-card';
var l = document.createElement('div');
l.className = 'omp-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'omp-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSparseOmpPanel=function renderSparseOmpPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('ompStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('ompSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('ompAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'omp-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'omp-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("slicPanel", function(){
(function(){
var panel = document.getElementById('slicPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'slic-card';
var l = document.createElement('div');
l.className = 'slic-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'slic-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSlicPanel=function renderSlicPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('slicStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('slicSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('slicAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'slic-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'slic-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("snakePanel", function(){
(function(){
var panel = document.getElementById('snakePanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'snake-card';
var l = document.createElement('div');
l.className = 'snake-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'snake-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderActiveContourPanel=function renderActiveContourPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('snakeStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('snakeSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('snakeAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'snake-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'snake-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("levelSetPanel", function(){
(function(){
var panel = document.getElementById('levelSetPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'levelSet-card';
var l = document.createElement('div');
l.className = 'levelSet-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'levelSet-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderLevelSetPanel=function renderLevelSetPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('levelSetStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('levelSetSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('levelSetAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'levelSet-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'levelSet-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("hsFlowPanel", function(){
(function(){
var panel = document.getElementById('hsFlowPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'hsFlow-card';
var l = document.createElement('div');
l.className = 'hsFlow-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'hsFlow-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderHornSchunckPanel=function renderHornSchunckPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('hsFlowStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('hsFlowSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('hsFlowAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'hsFlow-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'hsFlow-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("phaseCorrPanel", function(){
(function(){
var panel = document.getElementById('phaseCorrPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'phaseCorr-card';
var l = document.createElement('div');
l.className = 'phaseCorr-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'phaseCorr-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPhaseCorrPanel=function renderPhaseCorrPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('phaseCorrStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('phaseCorrSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('phaseCorrAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'phaseCorr-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'phaseCorr-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("nccPanel", function(){
(function(){
var panel = document.getElementById('nccPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'ncc-card';
var l = document.createElement('div');
l.className = 'ncc-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'ncc-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderTemplateNccPanel=function renderTemplateNccPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('nccStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('nccSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('nccAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'ncc-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'ncc-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("orbPanel", function(){
(function(){
var panel = document.getElementById('orbPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'orb-card';
var l = document.createElement('div');
l.className = 'orb-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'orb-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderOrbHammingPanel=function renderOrbHammingPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('orbStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('orbSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('orbAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'orb-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'orb-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("tfidfPanel", function(){
(function(){
var panel = document.getElementById('tfidfPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'tfidf-card';
var l = document.createElement('div');
l.className = 'tfidf-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'tfidf-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderTfIdfPanel=function renderTfIdfPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('tfidfStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('tfidfSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('tfidfAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'tfidf-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'tfidf-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("svmPanel", function(){
(function(){
var panel = document.getElementById('svmPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'svm-card';
var l = document.createElement('div');
l.className = 'svm-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'svm-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSvmMarginPanel=function renderSvmMarginPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('svmStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('svmSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('svmAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'svm-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'svm-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("forestPanel", function(){
(function(){
var panel = document.getElementById('forestPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'forest-card';
var l = document.createElement('div');
l.className = 'forest-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'forest-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRandomForestPanel=function renderRandomForestPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('forestStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('forestSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('forestAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'forest-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'forest-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("kmeansPanel", function(){
(function(){
var panel = document.getElementById('kmeansPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'kmeans-card';
var l = document.createElement('div');
l.className = 'kmeans-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'kmeans-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderKmeansPanel=function renderKmeansPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('kmeansStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('kmeansSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('kmeansAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'kmeans-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'kmeans-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("pcaPanel", function(){
(function(){
var panel = document.getElementById('pcaPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'pca-card';
var l = document.createElement('div');
l.className = 'pca-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'pca-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPcaVariancePanel=function renderPcaVariancePanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('pcaStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('pcaSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('pcaAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'pca-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'pca-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("tsnePanel", function(){
(function(){
var panel = document.getElementById('tsnePanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'tsne-card';
var l = document.createElement('div');
l.className = 'tsne-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'tsne-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderTsnePanel=function renderTsnePanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('tsneStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('tsneSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('tsneAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'tsne-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'tsne-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("ceKlPanel", function(){
(function(){
var panel = document.getElementById('ceKlPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'ceKl-card';
var l = document.createElement('div');
l.className = 'ceKl-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'ceKl-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCrossEntropyPanel=function renderCrossEntropyPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('ceKlStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('ceKlSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('ceKlAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'ceKl-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'ceKl-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("gdLrPanel", function(){
(function(){
var panel = document.getElementById('gdLrPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'gdLr-card';
var l = document.createElement('div');
l.className = 'gdLr-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'gdLr-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGradientDescentPanel=function renderGradientDescentPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('gdLrStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('gdLrSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('gdLrAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'gdLr-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'gdLr-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("adamPanel", function(){
(function(){
var panel = document.getElementById('adamPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'adam-card';
var l = document.createElement('div');
l.className = 'adam-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'adam-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAdamPanel=function renderAdamPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('adamStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('adamSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('adamAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'adam-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'adam-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("dropoutPanel", function(){
(function(){
var panel = document.getElementById('dropoutPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'dropout-card';
var l = document.createElement('div');
l.className = 'dropout-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'dropout-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDropoutPanel=function renderDropoutPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('dropoutStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('dropoutSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('dropoutAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'dropout-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'dropout-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("batchNormPanel", function(){
(function(){
var panel = document.getElementById('batchNormPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'batchNorm-card';
var l = document.createElement('div');
l.className = 'batchNorm-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'batchNorm-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderBatchNormPanel=function renderBatchNormPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('batchNormStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('batchNormSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('batchNormAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'batchNorm-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'batchNorm-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("weightDecayPanel", function(){
(function(){
var panel = document.getElementById('weightDecayPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'weightDecay-card';
var l = document.createElement('div');
l.className = 'weightDecay-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'weightDecay-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderWeightDecayPanel=function renderWeightDecayPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('weightDecayStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('weightDecaySpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('weightDecayAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'weightDecay-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'weightDecay-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("lrSchedulePanel", function(){
(function(){
var panel = document.getElementById('lrSchedulePanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'lrSchedule-card';
var l = document.createElement('div');
l.className = 'lrSchedule-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'lrSchedule-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderLrSchedulePanel=function renderLrSchedulePanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('lrScheduleStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('lrScheduleSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('lrScheduleAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'lrSchedule-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'lrSchedule-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("gradClipPanel", function(){
(function(){
var panel = document.getElementById('gradClipPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'gradClip-card';
var l = document.createElement('div');
l.className = 'gradClip-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'gradClip-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGradClipPanel=function renderGradClipPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('gradClipStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('gradClipSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('gradClipAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'gradClip-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'gradClip-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("focalPanel", function(){
(function(){
var panel = document.getElementById('focalPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'focal-card';
var l = document.createElement('div');
l.className = 'focal-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'focal-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderFocalLossPanel=function renderFocalLossPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('focalStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('focalSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('focalAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'focal-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'focal-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("dicePanel", function(){
(function(){
var panel = document.getElementById('dicePanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'dice-card';
var l = document.createElement('div');
l.className = 'dice-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'dice-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDiceIouPanel=function renderDiceIouPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('diceStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('diceSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('diceAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'dice-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'dice-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("prfPanel", function(){
(function(){
var panel = document.getElementById('prfPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'prf-card';
var l = document.createElement('div');
l.className = 'prf-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'prf-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPrfPanel=function renderPrfPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('prfStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('prfSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('prfAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'prf-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'prf-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("rocPanel", function(){
(function(){
var panel = document.getElementById('rocPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'roc-card';
var l = document.createElement('div');
l.className = 'roc-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'roc-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRocYoudenPanel=function renderRocYoudenPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('rocStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('rocSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('rocAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'roc-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'roc-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("biasVarPanel", function(){
(function(){
var panel = document.getElementById('biasVarPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'biasVar-card';
var l = document.createElement('div');
l.className = 'biasVar-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'biasVar-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderBiasVariancePanel=function renderBiasVariancePanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('biasVarStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('biasVarSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('biasVarAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'biasVar-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'biasVar-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("earlyStopPanel", function(){
(function(){
var panel = document.getElementById('earlyStopPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'earlyStop-card';
var l = document.createElement('div');
l.className = 'earlyStop-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'earlyStop-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderEarlyStoppingPanel=function renderEarlyStoppingPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('earlyStopStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('earlyStopSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('earlyStopAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'earlyStop-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'earlyStop-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("cvPanel", function(){
(function(){
var panel = document.getElementById('cvPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'cv-card';
var l = document.createElement('div');
l.className = 'cv-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'cv-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCrossValidationPanel=function renderCrossValidationPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('cvStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('cvSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('cvAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'cv-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'cv-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("bootstrapPanel", function(){
(function(){
var panel = document.getElementById('bootstrapPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'bootstrap-card';
var l = document.createElement('div');
l.className = 'bootstrap-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'bootstrap-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderBootstrapCiPanel=function renderBootstrapCiPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('bootstrapStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('bootstrapSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('bootstrapAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'bootstrap-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'bootstrap-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("bayesPanel", function(){
(function(){
var panel = document.getElementById('bayesPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'bayes-card';
var l = document.createElement('div');
l.className = 'bayes-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'bayes-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderBayesPosteriorPanel=function renderBayesPosteriorPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('bayesStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('bayesSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('bayesAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'bayes-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'bayes-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("infoGainPanel", function(){
(function(){
var panel = document.getElementById('infoGainPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'infoGain-card';
var l = document.createElement('div');
l.className = 'infoGain-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'infoGain-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderInfoGainPanel=function renderInfoGainPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('infoGainStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('infoGainSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('infoGainAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'infoGain-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'infoGain-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("gbdtPanel", function(){
(function(){
var panel = document.getElementById('gbdtPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'gbdt-card';
var l = document.createElement('div');
l.className = 'gbdt-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'gbdt-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGbdtShrinkagePanel=function renderGbdtShrinkagePanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('gbdtStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('gbdtSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('gbdtAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'gbdt-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'gbdt-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("attentionPanel", function(){
(function(){
var panel = document.getElementById('attentionPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'attention-card';
var l = document.createElement('div');
l.className = 'attention-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'attention-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAttentionScalingPanel=function renderAttentionScalingPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('attentionStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('attentionSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('attentionAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'attention-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'attention-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("posEncPanel", function(){
(function(){
var panel = document.getElementById('posEncPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'posEnc-card';
var l = document.createElement('div');
l.className = 'posEnc-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'posEnc-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPositionalEncodingPanel=function renderPositionalEncodingPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('posEncStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('posEncSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('posEncAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'posEnc-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'posEnc-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("bpePanel", function(){
(function(){
var panel = document.getElementById('bpePanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'bpe-card';
var l = document.createElement('div');
l.className = 'bpe-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'bpe-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderBpeVocabPanel=function renderBpeVocabPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('bpeStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('bpeSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('bpeAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'bpe-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'bpe-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("pplPanel", function(){
(function(){
var panel = document.getElementById('pplPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'ppl-card';
var l = document.createElement('div');
l.className = 'ppl-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'ppl-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderLmPerplexityPanel=function renderLmPerplexityPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('pplStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('pplSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('pplAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'ppl-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'ppl-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("beamPanel", function(){
(function(){
var panel = document.getElementById('beamPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'beam-card';
var l = document.createElement('div');
l.className = 'beam-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'beam-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderBeamSearchPanel=function renderBeamSearchPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('beamStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('beamSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('beamAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'beam-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'beam-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("tempSamplePanel", function(){
(function(){
var panel = document.getElementById('tempSamplePanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'tempSample-card';
var l = document.createElement('div');
l.className = 'tempSample-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'tempSample-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderTemperatureSamplingPanel=function renderTemperatureSamplingPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('tempSampleStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('tempSampleSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('tempSampleAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'tempSample-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'tempSample-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("topPPanel", function(){
(function(){
var panel = document.getElementById('topPPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'topP-card';
var l = document.createElement('div');
l.className = 'topP-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'topP-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderTopPPanel=function renderTopPPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('topPStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('topPSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('topPAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'topP-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'topP-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("kvCachePanel", function(){
(function(){
var panel = document.getElementById('kvCachePanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'kvCache-card';
var l = document.createElement('div');
l.className = 'kvCache-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'kvCache-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderKvCachePanel=function renderKvCachePanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('kvCacheStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('kvCacheSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('kvCacheAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'kvCache-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'kvCache-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("quantPanel", function(){
(function(){
var panel = document.getElementById('quantPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'quant-card';
var l = document.createElement('div');
l.className = 'quant-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'quant-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderInt8QuantPanel=function renderInt8QuantPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('quantStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('quantSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('quantAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'quant-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'quant-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("loraPanel", function(){
(function(){
var panel = document.getElementById('loraPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'lora-card';
var l = document.createElement('div');
l.className = 'lora-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'lora-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderLoraRankPanel=function renderLoraRankPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('loraStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('loraSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('loraAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'lora-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'lora-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("distillPanel", function(){
(function(){
var panel = document.getElementById('distillPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'distill-card';
var l = document.createElement('div');
l.className = 'distill-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'distill-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDistillationPanel=function renderDistillationPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('distillStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('distillSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('distillAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'distill-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'distill-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("engineSelectPanel", function(){
(function(){
var panel = document.getElementById('engineSelectPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'engineSelect-card';
var l = document.createElement('div');
l.className = 'engineSelect-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'engineSelect-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderEngineSelectPanel=function renderEngineSelectPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('engineSelectStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('engineSelectSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('engineSelectAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'engineSelect-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'engineSelect-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("clayGatePanel", function(){
(function(){
var panel = document.getElementById('clayGatePanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'clayGate-card';
var l = document.createElement('div');
l.className = 'clayGate-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'clayGate-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderClayGatePanel=function renderClayGatePanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('clayGateStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('clayGateSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('clayGateAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'clayGate-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'clayGate-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("reviewLoopPanel", function(){
(function(){
var panel = document.getElementById('reviewLoopPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'reviewLoop-card';
var l = document.createElement('div');
l.className = 'reviewLoop-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'reviewLoop-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderClipReviewPanel=function renderClipReviewPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('reviewLoopStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('reviewLoopSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('reviewLoopAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'reviewLoop-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'reviewLoop-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("fixPhrasePanel", function(){
(function(){
var panel = document.getElementById('fixPhrasePanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'fixPhrase-card';
var l = document.createElement('div');
l.className = 'fixPhrase-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'fixPhrase-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPinpointFixPanel=function renderPinpointFixPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('fixPhraseStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('fixPhraseSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('fixPhraseAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'fixPhrase-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'fixPhrase-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("dualAgentPanel", function(){
(function(){
var panel = document.getElementById('dualAgentPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'dualAgent-card';
var l = document.createElement('div');
l.className = 'dualAgent-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'dualAgent-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDualAgentPanel=function renderDualAgentPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('dualAgentStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('dualAgentSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('dualAgentAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'dualAgent-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'dualAgent-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("whiteModelPanel", function(){
(function(){
var panel = document.getElementById('whiteModelPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'whiteModel-card';
var l = document.createElement('div');
l.className = 'whiteModel-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'whiteModel-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderWhiteModelPanel=function renderWhiteModelPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('whiteModelStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('whiteModelSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('whiteModelAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'whiteModel-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'whiteModel-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("libRegistryPanel", function(){
(function(){
var panel = document.getElementById('libRegistryPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'libRegistry-card';
var l = document.createElement('div');
l.className = 'libRegistry-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'libRegistry-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderLibRegistryPanel=function renderLibRegistryPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('libRegistryStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('libRegistrySpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('libRegistryAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'libRegistry-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'libRegistry-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("longTaskPanel", function(){
(function(){
var panel = document.getElementById('longTaskPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'longTask-card';
var l = document.createElement('div');
l.className = 'longTask-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'longTask-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderLongTaskPanel=function renderLongTaskPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('longTaskStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('longTaskSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('longTaskAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'longTask-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'longTask-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("uvSeamPanel", function(){
(function(){
var panel = document.getElementById('uvSeamPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'uvSeam-card';
var l = document.createElement('div');
l.className = 'uvSeam-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'uvSeam-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderUvSeamPanel=function renderUvSeamPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('uvSeamStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('uvSeamSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('uvSeamAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'uvSeam-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'uvSeam-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("delightPanel", function(){
(function(){
var panel = document.getElementById('delightPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'delight-card';
var l = document.createElement('div');
l.className = 'delight-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'delight-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDelightPanel=function renderDelightPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('delightStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('delightSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('delightAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'delight-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'delight-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("texResPanel", function(){
(function(){
var panel = document.getElementById('texResPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'texRes-card';
var l = document.createElement('div');
l.className = 'texRes-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'texRes-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderTexResPanel=function renderTexResPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('texResStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('texResSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('texResAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'texRes-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'texRes-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("pbrMaterialPanel", function(){
(function(){
var panel = document.getElementById('pbrMaterialPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'pbrMat-card';
var l = document.createElement('div');
l.className = 'pbrMat-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'pbrMat-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPbrMatPanel=function renderPbrMatPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('pbrMatStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('pbrMatSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('pbrMatAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'pbrMat-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'pbrMat-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("normalChoicePanel", function(){
(function(){
var panel = document.getElementById('normalChoicePanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'normalChoice-card';
var l = document.createElement('div');
l.className = 'normalChoice-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'normalChoice-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderNormalChoicePanel=function renderNormalChoicePanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('normalChoiceStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('normalChoiceSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('normalChoiceAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'normalChoice-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'normalChoice-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("threePointPanel", function(){
(function(){
var panel = document.getElementById('threePointPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'threePoint-card';
var l = document.createElement('div');
l.className = 'threePoint-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'threePoint-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderThreePointPanel=function renderThreePointPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('threePointStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('threePointSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('threePointAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'threePoint-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'threePoint-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("renderBakePanel", function(){
(function(){
var panel = document.getElementById('renderBakePanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'renderBake-card';
var l = document.createElement('div');
l.className = 'renderBake-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'renderBake-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRenderBakePanel=function renderRenderBakePanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('renderBakeStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('renderBakeSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('renderBakeAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'renderBake-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'renderBake-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("diagPhrasePanel", function(){
(function(){
var panel = document.getElementById('diagPhrasePanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'diagPhrase-card';
var l = document.createElement('div');
l.className = 'diagPhrase-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'diagPhrase-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDiagPhrasePanel=function renderDiagPhrasePanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('diagPhraseStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('diagPhraseSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('diagPhraseAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'diagPhrase-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'diagPhrase-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("qcLoopPanel", function(){
(function(){
var panel = document.getElementById('qcLoopPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'qcLoop-card';
var l = document.createElement('div');
l.className = 'qcLoop-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'qcLoop-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderQcLoopPanel=function renderQcLoopPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('qcLoopStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('qcLoopSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('qcLoopAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'qcLoop-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'qcLoop-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("errorReportPanel", function(){
(function(){
var panel = document.getElementById('errorReportPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'errorReport-card';
var l = document.createElement('div');
l.className = 'errorReport-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'errorReport-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderErrorReportPanel=function renderErrorReportPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('errorReportStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('errorReportSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('errorReportAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'errorReport-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'errorReport-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("rollbackPanel", function(){
(function(){
var panel = document.getElementById('rollbackPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'rollback-card';
var l = document.createElement('div');
l.className = 'rollback-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'rollback-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRollbackPanel=function renderRollbackPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('rollbackStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('rollbackSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('rollbackAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'rollback-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'rollback-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("brakePanel", function(){
(function(){
var panel = document.getElementById('brakePanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'brake-card';
var l = document.createElement('div');
l.className = 'brake-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'brake-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIterBrakePanel=function renderIterBrakePanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('brakeStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('brakeSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('brakeAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'brake-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'brake-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("punchPanel", function(){
(function(){
var panel = document.getElementById('punchPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'punch-card';
var l = document.createElement('div');
l.className = 'punch-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'punch-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPunchFeelPanel=function renderPunchFeelPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('punchStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('punchSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('punchAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'punch-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'punch-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("dashPanel", function(){
(function(){
var panel = document.getElementById('dashPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'dash-card';
var l = document.createElement('div');
l.className = 'dash-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'dash-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDashFeelPanel=function renderDashFeelPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('dashStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('dashSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('dashAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'dash-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'dash-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("iaidoPanel", function(){
(function(){
var panel = document.getElementById('iaidoPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'iaido-card';
var l = document.createElement('div');
l.className = 'iaido-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'iaido-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIaidoFeelPanel=function renderIaidoFeelPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('iaidoStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('iaidoSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('iaidoAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'iaido-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'iaido-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("comboPanel", function(){
(function(){
var panel = document.getElementById('comboPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'combo-card';
var l = document.createElement('div');
l.className = 'combo-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'combo-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderComboFeelPanel=function renderComboFeelPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('comboStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('comboSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('comboAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'combo-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'combo-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("landingPanel", function(){
(function(){
var panel = document.getElementById('landingPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'landing-card';
var l = document.createElement('div');
l.className = 'landing-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'landing-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderLandingFeelPanel=function renderLandingFeelPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('landingStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('landingSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('landingAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'landing-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'landing-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("lightFivePanel", function(){
(function(){
var panel = document.getElementById('lightFivePanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'lightFive-card';
var l = document.createElement('div');
l.className = 'lightFive-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'lightFive-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderLightFivePanel=function renderLightFivePanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('lightFiveStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('lightFiveSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('lightFiveAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'lightFive-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'lightFive-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("plasticPanel", function(){
(function(){
var panel = document.getElementById('plasticPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'plastic-card';
var l = document.createElement('div');
l.className = 'plastic-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'plastic-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPlasticLookPanel=function renderPlasticLookPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('plasticStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('plasticSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('plasticAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'plastic-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'plastic-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("lensFourPanel", function(){
(function(){
var panel = document.getElementById('lensFourPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'lensFour-card';
var l = document.createElement('div');
l.className = 'lensFour-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'lensFour-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderLensFourPanel=function renderLensFourPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('lensFourStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('lensFourSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('lensFourAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'lensFour-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'lensFour-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("pairMatrixPanel", function(){
(function(){
var panel = document.getElementById('pairMatrixPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'pairMatrix-card';
var l = document.createElement('div');
l.className = 'pairMatrix-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'pairMatrix-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPairMatrixPanel=function renderPairMatrixPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('pairMatrixStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('pairMatrixSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('pairMatrixAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'pairMatrix-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'pairMatrix-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("interpRoutePanel", function(){
(function(){
var panel = document.getElementById('interpRoutePanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'interpRoute-card';
var l = document.createElement('div');
l.className = 'interpRoute-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'interpRoute-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderInterpRoutePanel=function renderInterpRoutePanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('interpRouteStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('interpRouteSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('interpRouteAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'interpRoute-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'interpRoute-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("interpCutPanel", function(){
(function(){
var panel = document.getElementById('interpCutPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'interpCut-card';
var l = document.createElement('div');
l.className = 'interpCut-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'interpCut-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderInterpCutPanel=function renderInterpCutPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('interpCutStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('interpCutSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('interpCutAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'interpCut-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'interpCut-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("interpCadencePanel", function(){
(function(){
var panel = document.getElementById('interpCadencePanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'interpCadence-card';
var l = document.createElement('div');
l.className = 'interpCadence-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'interpCadence-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderInterpCadencePanel=function renderInterpCadencePanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('interpCadenceStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('interpCadenceSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('interpCadenceAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'interpCadence-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'interpCadence-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("interpQcPanel", function(){
(function(){
var panel = document.getElementById('interpQcPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'interpQc-card';
var l = document.createElement('div');
l.className = 'interpQc-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'interpQc-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderInterpQcPanel=function renderInterpQcPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('interpQcStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('interpQcSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('interpQcAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'interpQc-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'interpQc-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("srRoutePanel", function(){
(function(){
var panel = document.getElementById('srRoutePanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'srRoute-card';
var l = document.createElement('div');
l.className = 'srRoute-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'srRoute-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSrRoutePanel=function renderSrRoutePanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('srRouteStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('srRouteSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('srRouteAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'srRoute-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'srRoute-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("temporalDenoisePanel", function(){
(function(){
var panel = document.getElementById('temporalDenoisePanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'temporalDenoise-card';
var l = document.createElement('div');
l.className = 'temporalDenoise-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'temporalDenoise-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderTemporalDenoisePanel=function renderTemporalDenoisePanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('temporalDenoiseStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('temporalDenoiseSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('temporalDenoiseAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'temporalDenoise-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'temporalDenoise-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("pulldownPanel", function(){
(function(){
var panel = document.getElementById('pulldownPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'pulldown-card';
var l = document.createElement('div');
l.className = 'pulldown-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'pulldown-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPulldownPanel=function renderPulldownPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('pulldownStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('pulldownSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('pulldownAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'pulldown-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'pulldown-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("colorMatrixPanel", function(){
(function(){
var panel = document.getElementById('colorMatrixPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'colorMatrix-card';
var l = document.createElement('div');
l.className = 'colorMatrix-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'colorMatrix-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderColorMatrixPanel=function renderColorMatrixPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('colorMatrixStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('colorMatrixSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('colorMatrixAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'colorMatrix-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'colorMatrix-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("gammaPanel", function(){
(function(){
var panel = document.getElementById('gammaPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'gamma-card';
var l = document.createElement('div');
l.className = 'gamma-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'gamma-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGammaOetfPanel=function renderGammaOetfPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('gammaStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('gammaSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('gammaAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'gamma-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'gamma-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("ditherPatternPanel", function(){
(function(){
var panel = document.getElementById('ditherPatternPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'ditherPattern-card';
var l = document.createElement('div');
l.className = 'ditherPattern-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'ditherPattern-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDitherPatternPanel=function renderDitherPatternPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('ditherPatternStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('ditherPatternSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('ditherPatternAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'ditherPattern-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'ditherPattern-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("unsharpPanel", function(){
(function(){
var panel = document.getElementById('unsharpPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'unsharp-card';
var l = document.createElement('div');
l.className = 'unsharp-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'unsharp-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderUnsharpPanel=function renderUnsharpPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('unsharpStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('unsharpSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('unsharpAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'unsharp-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'unsharp-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("deblockPanel", function(){
(function(){
var panel = document.getElementById('deblockPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'deblock-card';
var l = document.createElement('div');
l.className = 'deblock-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'deblock-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDeblockPanel=function renderDeblockPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('deblockStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('deblockSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('deblockAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'deblock-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'deblock-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("deringPanel", function(){
(function(){
var panel = document.getElementById('deringPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'dering-card';
var l = document.createElement('div');
l.className = 'dering-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'dering-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDeringPanel=function renderDeringPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('deringStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('deringSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('deringAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'dering-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'dering-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("lanczosPanel", function(){
(function(){
var panel = document.getElementById('lanczosPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'lanczos-card';
var l = document.createElement('div');
l.className = 'lanczos-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'lanczos-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderLanczosPanel=function renderLanczosPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('lanczosStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('lanczosSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('lanczosAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'lanczos-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'lanczos-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("smaaPanel", function(){
(function(){
var panel = document.getElementById('smaaPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'smaa-card';
var l = document.createElement('div');
l.className = 'smaa-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'smaa-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSmaaPanel=function renderSmaaPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('smaaStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('smaaSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('smaaAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'smaa-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'smaa-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("bokehPanel", function(){
(function(){
var panel = document.getElementById('bokehPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'bokeh-card';
var l = document.createElement('div');
l.className = 'bokeh-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'bokeh-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderBokehPanel=function renderBokehPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('bokehStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('bokehSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('bokehAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'bokeh-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'bokeh-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("breathingPanel", function(){
(function(){
var panel = document.getElementById('breathingPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'breathing-card';
var l = document.createElement('div');
l.className = 'breathing-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'breathing-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderFocusBreathingPanel=function renderFocusBreathingPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('breathingStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('breathingSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('breathingAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'breathing-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'breathing-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("fringingPanel", function(){
(function(){
var panel = document.getElementById('fringingPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'fringing-card';
var l = document.createElement('div');
l.className = 'fringing-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'fringing-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderFringingPanel=function renderFringingPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('fringingStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('fringingSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('fringingAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'fringing-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'fringing-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("moirePanel", function(){
(function(){
var panel = document.getElementById('moirePanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'moire-card';
var l = document.createElement('div');
l.className = 'moire-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'moire-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMoirePanel=function renderMoirePanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('moireStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('moireSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('moireAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'moire-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'moire-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("globalShutterPanel", function(){
(function(){
var panel = document.getElementById('globalShutterPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'globalShutter-card';
var l = document.createElement('div');
l.className = 'globalShutter-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'globalShutter-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGlobalShutterPanel=function renderGlobalShutterPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('globalShutterStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('globalShutterSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('globalShutterAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'globalShutter-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'globalShutter-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("sensorNoisePanel", function(){
(function(){
var panel = document.getElementById('sensorNoisePanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'sensorNoise-card';
var l = document.createElement('div');
l.className = 'sensorNoise-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'sensorNoise-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSensorNoisePanel=function renderSensorNoisePanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('sensorNoiseStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('sensorNoiseSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('sensorNoiseAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'sensorNoise-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'sensorNoise-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("dynamicRangePanel", function(){
(function(){
var panel = document.getElementById('dynamicRangePanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'dynamicRange-card';
var l = document.createElement('div');
l.className = 'dynamicRange-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'dynamicRange-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDynamicRangePanel=function renderDynamicRangePanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('dynamicRangeStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('dynamicRangeSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('dynamicRangeAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'dynamicRange-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'dynamicRange-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("rolloffPanel", function(){
(function(){
var panel = document.getElementById('rolloffPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'rolloff-card';
var l = document.createElement('div');
l.className = 'rolloff-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'rolloff-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderHighlightRolloffPanel=function renderHighlightRolloffPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('rolloffStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('rolloffSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('rolloffAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'rolloff-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'rolloff-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("shadowFloorPanel", function(){
(function(){
var panel = document.getElementById('shadowFloorPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'shadowFloor-card';
var l = document.createElement('div');
l.className = 'shadowFloor-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'shadowFloor-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderShadowFloorPanel=function renderShadowFloorPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('shadowFloorStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('shadowFloorSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('shadowFloorAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'shadowFloor-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'shadowFloor-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("qpQuantStepPanel", function(){
(function(){
var panel = document.getElementById('qpQuantStepPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'qpQuantStep-card';
var l = document.createElement('div');
l.className = 'qpQuantStep-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'qpQuantStep-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderQpQuantStepPanel=function renderQpQuantStepPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('qpQuantStepStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('qpQuantStepSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('qpQuantStepAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'qpQuantStep-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'qpQuantStep-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("crfRateControlPanel", function(){
(function(){
var panel = document.getElementById('crfRateControlPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'crfRateControl-card';
var l = document.createElement('div');
l.className = 'crfRateControl-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'crfRateControl-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCrfRateControlPanel=function renderCrfRateControlPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('crfRateControlStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('crfRateControlSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('crfRateControlAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'crfRateControl-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'crfRateControl-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("twoPassEncodePanel", function(){
(function(){
var panel = document.getElementById('twoPassEncodePanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'twoPassEncode-card';
var l = document.createElement('div');
l.className = 'twoPassEncode-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'twoPassEncode-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderTwoPassEncodePanel=function renderTwoPassEncodePanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('twoPassEncodeStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('twoPassEncodeSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('twoPassEncodeAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'twoPassEncode-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'twoPassEncode-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("bframePyramidPanel", function(){
(function(){
var panel = document.getElementById('bframePyramidPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'bframePyramid-card';
var l = document.createElement('div');
l.className = 'bframePyramid-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'bframePyramid-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderBframePyramidPanel=function renderBframePyramidPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('bframePyramidStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('bframePyramidSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('bframePyramidAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'bframePyramid-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'bframePyramid-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("motionEstimationPanel", function(){
(function(){
var panel = document.getElementById('motionEstimationPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'motionEstimation-card';
var l = document.createElement('div');
l.className = 'motionEstimation-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'motionEstimation-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMotionEstimationPanel=function renderMotionEstimationPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('motionEstimationStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('motionEstimationSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('motionEstimationAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'motionEstimation-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'motionEstimation-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("rateDistortionPanel", function(){
(function(){
var panel = document.getElementById('rateDistortionPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'rateDistortion-card';
var l = document.createElement('div');
l.className = 'rateDistortion-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'rateDistortion-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRateDistortionPanel=function renderRateDistortionPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('rateDistortionStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('rateDistortionSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('rateDistortionAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'rateDistortion-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'rateDistortion-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("chromaSubsamplePanel", function(){
(function(){
var panel = document.getElementById('chromaSubsamplePanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'chromaSubsample-card';
var l = document.createElement('div');
l.className = 'chromaSubsample-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'chromaSubsample-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderChromaSubsamplePanel=function renderChromaSubsamplePanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('chromaSubsampleStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('chromaSubsampleSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('chromaSubsampleAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'chromaSubsample-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'chromaSubsample-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("tenBitPipelinePanel", function(){
(function(){
var panel = document.getElementById('tenBitPipelinePanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'tenBitPipeline-card';
var l = document.createElement('div');
l.className = 'tenBitPipeline-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'tenBitPipeline-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderTenBitPipelinePanel=function renderTenBitPipelinePanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('tenBitPipelineStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('tenBitPipelineSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('tenBitPipelineAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'tenBitPipeline-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'tenBitPipeline-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("hdrStaticMetadataPanel", function(){
(function(){
var panel = document.getElementById('hdrStaticMetadataPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'hdrStaticMetadata-card';
var l = document.createElement('div');
l.className = 'hdrStaticMetadata-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'hdrStaticMetadata-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderHdrStaticMetadataPanel=function renderHdrStaticMetadataPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('hdrStaticMetadataStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('hdrStaticMetadataSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('hdrStaticMetadataAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'hdrStaticMetadata-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'hdrStaticMetadata-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("hdrDynamicMetadataPanel", function(){
(function(){
var panel = document.getElementById('hdrDynamicMetadataPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'hdrDynamicMetadata-card';
var l = document.createElement('div');
l.className = 'hdrDynamicMetadata-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'hdrDynamicMetadata-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderHdrDynamicMetadataPanel=function renderHdrDynamicMetadataPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('hdrDynamicMetadataStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('hdrDynamicMetadataSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('hdrDynamicMetadataAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'hdrDynamicMetadata-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'hdrDynamicMetadata-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("toneMapPeakPanel", function(){
(function(){
var panel = document.getElementById('toneMapPeakPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'toneMapPeak-card';
var l = document.createElement('div');
l.className = 'toneMapPeak-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'toneMapPeak-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderToneMapPeakPanel=function renderToneMapPeakPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('toneMapPeakStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('toneMapPeakSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('toneMapPeakAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'toneMapPeak-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'toneMapPeak-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("intraRefreshPanel", function(){
(function(){
var panel = document.getElementById('intraRefreshPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'intraRefresh-card';
var l = document.createElement('div');
l.className = 'intraRefresh-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'intraRefresh-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIntraRefreshPanel=function renderIntraRefreshPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('intraRefreshStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('intraRefreshSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('intraRefreshAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'intraRefresh-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'intraRefresh-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("vbvBufferPanel", function(){
(function(){
var panel = document.getElementById('vbvBufferPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'vbvBuffer-card';
var l = document.createElement('div');
l.className = 'vbvBuffer-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'vbvBuffer-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderVbvBufferPanel=function renderVbvBufferPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('vbvBufferStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('vbvBufferSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('vbvBufferAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'vbvBuffer-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'vbvBuffer-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("sceneCutKeyframePanel", function(){
(function(){
var panel = document.getElementById('sceneCutKeyframePanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'sceneCutKeyframe-card';
var l = document.createElement('div');
l.className = 'sceneCutKeyframe-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'sceneCutKeyframe-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSceneCutKeyframePanel=function renderSceneCutKeyframePanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('sceneCutKeyframeStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('sceneCutKeyframeSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('sceneCutKeyframeAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'sceneCutKeyframe-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'sceneCutKeyframe-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("avDriftCorrectPanel", function(){
(function(){
var panel = document.getElementById('avDriftCorrectPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'avDriftCorrect-card';
var l = document.createElement('div');
l.className = 'avDriftCorrect-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'avDriftCorrect-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAvDriftCorrectPanel=function renderAvDriftCorrectPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('avDriftCorrectStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('avDriftCorrectSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('avDriftCorrectAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'avDriftCorrect-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'avDriftCorrect-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("dropframeTimecodePanel", function(){
(function(){
var panel = document.getElementById('dropframeTimecodePanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'dropframeTimecode-card';
var l = document.createElement('div');
l.className = 'dropframeTimecode-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'dropframeTimecode-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDropframeTimecodePanel=function renderDropframeTimecodePanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('dropframeTimecodeStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('dropframeTimecodeSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('dropframeTimecodeAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'dropframeTimecode-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'dropframeTimecode-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("proxyMediaPanel", function(){
(function(){
var panel = document.getElementById('proxyMediaPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'proxyMedia-card';
var l = document.createElement('div');
l.className = 'proxyMedia-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'proxyMedia-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderProxyMediaPanel=function renderProxyMediaPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('proxyMediaStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('proxyMediaSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('proxyMediaAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'proxyMedia-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'proxyMedia-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("smartRenderCachePanel", function(){
(function(){
var panel = document.getElementById('smartRenderCachePanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'smartRenderCache-card';
var l = document.createElement('div');
l.className = 'smartRenderCache-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'smartRenderCache-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSmartRenderCachePanel=function renderSmartRenderCachePanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('smartRenderCacheStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('smartRenderCacheSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('smartRenderCacheAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'smartRenderCache-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'smartRenderCache-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("multicamSyncPanel", function(){
(function(){
var panel = document.getElementById('multicamSyncPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'multicamSync-card';
var l = document.createElement('div');
l.className = 'multicamSync-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'multicamSync-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMulticamSyncPanel=function renderMulticamSyncPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('multicamSyncStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('multicamSyncSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('multicamSyncAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'multicamSync-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'multicamSync-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("phaseCorrelationAudioPanel", function(){
(function(){
var panel = document.getElementById('phaseCorrelationAudioPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'phaseCorrelationAudio-card';
var l = document.createElement('div');
l.className = 'phaseCorrelationAudio-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'phaseCorrelationAudio-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPhaseCorrelationAudioPanel=function renderPhaseCorrelationAudioPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('phaseCorrelationAudioStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('phaseCorrelationAudioSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('phaseCorrelationAudioAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'phaseCorrelationAudio-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'phaseCorrelationAudio-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("monoCompatCheckPanel", function(){
(function(){
var panel = document.getElementById('monoCompatCheckPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'monoCompatCheck-card';
var l = document.createElement('div');
l.className = 'monoCompatCheck-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'monoCompatCheck-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMonoCompatCheckPanel=function renderMonoCompatCheckPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('monoCompatCheckStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('monoCompatCheckSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('monoCompatCheckAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'monoCompatCheck-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'monoCompatCheck-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("reverbPredelayPanel", function(){
(function(){
var panel = document.getElementById('reverbPredelayPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'reverbPredelay-card';
var l = document.createElement('div');
l.className = 'reverbPredelay-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'reverbPredelay-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderReverbPredelayPanel=function renderReverbPredelayPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('reverbPredelayStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('reverbPredelaySpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('reverbPredelayAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'reverbPredelay-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'reverbPredelay-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("sidechainCompressPanel", function(){
(function(){
var panel = document.getElementById('sidechainCompressPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'sidechainCompress-card';
var l = document.createElement('div');
l.className = 'sidechainCompress-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'sidechainCompress-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSidechainCompressPanel=function renderSidechainCompressPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('sidechainCompressStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('sidechainCompressSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('sidechainCompressAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'sidechainCompress-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'sidechainCompress-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("masterLimiterPanel", function(){
(function(){
var panel = document.getElementById('masterLimiterPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'masterLimiter-card';
var l = document.createElement('div');
l.className = 'masterLimiter-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'masterLimiter-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMasterLimiterPanel=function renderMasterLimiterPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('masterLimiterStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('masterLimiterSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('masterLimiterAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'masterLimiter-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'masterLimiter-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("loudnessNormalizePanel", function(){
(function(){
var panel = document.getElementById('loudnessNormalizePanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'loudnessNormalize-card';
var l = document.createElement('div');
l.className = 'loudnessNormalize-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'loudnessNormalize-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderLoudnessNormalizePanel=function renderLoudnessNormalizePanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('loudnessNormalizeStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('loudnessNormalizeSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('loudnessNormalizeAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'loudnessNormalize-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'loudnessNormalize-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("loudnessRangePanel", function(){
(function(){
var panel = document.getElementById('loudnessRangePanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'loudnessRange-card';
var l = document.createElement('div');
l.className = 'loudnessRange-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'loudnessRange-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderLoudnessRangePanel=function renderLoudnessRangePanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('loudnessRangeStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('loudnessRangeSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('loudnessRangeAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'loudnessRange-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'loudnessRange-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("dialogueIntelligibilityPanel", function(){
(function(){
var panel = document.getElementById('dialogueIntelligibilityPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'dialogueIntelligibility-card';
var l = document.createElement('div');
l.className = 'dialogueIntelligibility-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'dialogueIntelligibility-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDialogueIntelligibilityPanel=function renderDialogueIntelligibilityPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('dialogueIntelligibilityStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('dialogueIntelligibilitySpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('dialogueIntelligibilityAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'dialogueIntelligibility-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'dialogueIntelligibility-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("noiseGatePanel", function(){
(function(){
var panel = document.getElementById('noiseGatePanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'noiseGate-card';
var l = document.createElement('div');
l.className = 'noiseGate-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'noiseGate-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderNoiseGatePanel=function renderNoiseGatePanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('noiseGateStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('noiseGateSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('noiseGateAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'noiseGate-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'noiseGate-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("deEsserPanel", function(){
(function(){
var panel = document.getElementById('deEsserPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'deEsser-card';
var l = document.createElement('div');
l.className = 'deEsser-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'deEsser-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDeEsserPanel=function renderDeEsserPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('deEsserStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('deEsserSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('deEsserAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'deEsser-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'deEsser-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("eqShelfPanel", function(){
(function(){
var panel = document.getElementById('eqShelfPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'eqShelf-card';
var l = document.createElement('div');
l.className = 'eqShelf-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'eqShelf-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderEqShelfPanel=function renderEqShelfPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('eqShelfStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('eqShelfSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('eqShelfAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'eqShelf-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'eqShelf-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("multibandCompressPanel", function(){
(function(){
var panel = document.getElementById('multibandCompressPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'multibandCompress-card';
var l = document.createElement('div');
l.className = 'multibandCompress-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'multibandCompress-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMultibandCompressPanel=function renderMultibandCompressPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('multibandCompressStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('multibandCompressSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('multibandCompressAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'multibandCompress-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'multibandCompress-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("stereoImagerPanel", function(){
(function(){
var panel = document.getElementById('stereoImagerPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'stereoImager-card';
var l = document.createElement('div');
l.className = 'stereoImager-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'stereoImager-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderStereoImagerPanel=function renderStereoImagerPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('stereoImagerStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('stereoImagerSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('stereoImagerAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'stereoImager-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'stereoImager-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("surroundDownmixPanel", function(){
(function(){
var panel = document.getElementById('surroundDownmixPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'surroundDownmix-card';
var l = document.createElement('div');
l.className = 'surroundDownmix-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'surroundDownmix-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSurroundDownmixPanel=function renderSurroundDownmixPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('surroundDownmixStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('surroundDownmixSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('surroundDownmixAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'surroundDownmix-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'surroundDownmix-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("atmosObjectPanel", function(){
(function(){
var panel = document.getElementById('atmosObjectPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'atmosObject-card';
var l = document.createElement('div');
l.className = 'atmosObject-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'atmosObject-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAtmosObjectPanel=function renderAtmosObjectPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('atmosObjectStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('atmosObjectSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('atmosObjectAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'atmosObject-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'atmosObject-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("binauralRenderPanel", function(){
(function(){
var panel = document.getElementById('binauralRenderPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'binauralRender-card';
var l = document.createElement('div');
l.className = 'binauralRender-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'binauralRender-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderBinauralRenderPanel=function renderBinauralRenderPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('binauralRenderStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('binauralRenderSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('binauralRenderAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'binauralRender-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'binauralRender-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("sampleRateConvertPanel", function(){
(function(){
var panel = document.getElementById('sampleRateConvertPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'sampleRateConvert-card';
var l = document.createElement('div');
l.className = 'sampleRateConvert-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'sampleRateConvert-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSampleRateConvertPanel=function renderSampleRateConvertPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('sampleRateConvertStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('sampleRateConvertSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('sampleRateConvertAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'sampleRateConvert-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'sampleRateConvert-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("audioDitherPanel", function(){
(function(){
var panel = document.getElementById('audioDitherPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'audioDither-card';
var l = document.createElement('div');
l.className = 'audioDither-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'audioDither-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAudioDitherPanel=function renderAudioDitherPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('audioDitherStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('audioDitherSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('audioDitherAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'audioDither-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'audioDither-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("encoderDelayPanel", function(){
(function(){
var panel = document.getElementById('encoderDelayPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'encoderDelay-card';
var l = document.createElement('div');
l.className = 'encoderDelay-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'encoderDelay-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderEncoderDelayPanel=function renderEncoderDelayPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('encoderDelayStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('encoderDelaySpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('encoderDelayAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'encoderDelay-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'encoderDelay-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("aacBitratePanel", function(){
(function(){
var panel = document.getElementById('aacBitratePanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'aacBitrate-card';
var l = document.createElement('div');
l.className = 'aacBitrate-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'aacBitrate-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAacBitratePanel=function renderAacBitratePanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('aacBitrateStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('aacBitrateSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('aacBitrateAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'aacBitrate-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'aacBitrate-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("opusBitratePanel", function(){
(function(){
var panel = document.getElementById('opusBitratePanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'opusBitrate-card';
var l = document.createElement('div');
l.className = 'opusBitrate-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'opusBitrate-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderOpusBitratePanel=function renderOpusBitratePanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('opusBitrateStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('opusBitrateSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('opusBitrateAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'opusBitrate-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'opusBitrate-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("flacLosslessPanel", function(){
(function(){
var panel = document.getElementById('flacLosslessPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'flacLossless-card';
var l = document.createElement('div');
l.className = 'flacLossless-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'flacLossless-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderFlacLosslessPanel=function renderFlacLosslessPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('flacLosslessStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('flacLosslessSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('flacLosslessAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'flacLossless-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'flacLossless-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("audioDescriptionPanel", function(){
(function(){
var panel = document.getElementById('audioDescriptionPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'audioDescription-card';
var l = document.createElement('div');
l.className = 'audioDescription-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'audioDescription-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAudioDescriptionPanel=function renderAudioDescriptionPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('audioDescriptionStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('audioDescriptionSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('audioDescriptionAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'audioDescription-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'audioDescription-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("captionTimingPanel", function(){
(function(){
var panel = document.getElementById('captionTimingPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'captionTiming-card';
var l = document.createElement('div');
l.className = 'captionTiming-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'captionTiming-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCaptionTimingPanel=function renderCaptionTimingPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('captionTimingStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('captionTimingSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('captionTimingAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'captionTiming-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'captionTiming-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("hearingAssistPanel", function(){
(function(){
var panel = document.getElementById('hearingAssistPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'hearingAssist-card';
var l = document.createElement('div');
l.className = 'hearingAssist-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'hearingAssist-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderHearingAssistPanel=function renderHearingAssistPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('hearingAssistStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('hearingAssistSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('hearingAssistAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'hearingAssist-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'hearingAssist-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("loudnessConsistencyPanel", function(){
(function(){
var panel = document.getElementById('loudnessConsistencyPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'loudnessConsistency-card';
var l = document.createElement('div');
l.className = 'loudnessConsistency-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'loudnessConsistency-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderLoudnessConsistencyPanel=function renderLoudnessConsistencyPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('loudnessConsistencyStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('loudnessConsistencySpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('loudnessConsistencyAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'loudnessConsistency-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'loudnessConsistency-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("masterVersioningPanel", function(){
(function(){
var panel = document.getElementById('masterVersioningPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'masterVersioning-card';
var l = document.createElement('div');
l.className = 'masterVersioning-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'masterVersioning-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMasterVersioningPanel=function renderMasterVersioningPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('masterVersioningStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('masterVersioningSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('masterVersioningAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'masterVersioning-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'masterVersioning-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("deliveryPackagePanel", function(){
(function(){
var panel = document.getElementById('deliveryPackagePanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'deliveryPackage-card';
var l = document.createElement('div');
l.className = 'deliveryPackage-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'deliveryPackage-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDeliveryPackagePanel=function renderDeliveryPackagePanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('deliveryPackageStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('deliveryPackageSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('deliveryPackageAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'deliveryPackage-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'deliveryPackage-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("effectCraftPanel", function(){
(function(){
var panel = document.getElementById('effectCraftPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'effectCraft-card';
var l = document.createElement('div');
l.className = 'effectCraft-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'effectCraft-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderEffectCraftPanel=function renderEffectCraftPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('effectCraftStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('effectCraftSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('effectCraftAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'effectCraft-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'effectCraft-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("archiveChecksumPanel", function(){
(function(){
var panel = document.getElementById('archiveChecksumPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'archiveChecksum-card';
var l = document.createElement('div');
l.className = 'archiveChecksum-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'archiveChecksum-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderArchiveChecksumPanel=function renderArchiveChecksumPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('archiveChecksumStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('archiveChecksumSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('archiveChecksumAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'archiveChecksum-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'archiveChecksum-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("streamBitratePanel", function(){
(function(){
var panel = document.getElementById('streamBitratePanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'streamBitrate-card';
var l = document.createElement('div');
l.className = 'streamBitrate-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'streamBitrate-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderStreamBitratePanel=function renderStreamBitratePanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('streamBitrateStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('streamBitrateSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('streamBitrateAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'streamBitrate-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'streamBitrate-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("abrLadderPanel", function(){
(function(){
var panel = document.getElementById('abrLadderPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'abrLadder-card';
var l = document.createElement('div');
l.className = 'abrLadder-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'abrLadder-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAbrLadderPanel=function renderAbrLadderPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('abrLadderStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('abrLadderSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('abrLadderAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'abrLadder-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'abrLadder-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("hlsSegmentPanel", function(){
(function(){
var panel = document.getElementById('hlsSegmentPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'hlsSegment-card';
var l = document.createElement('div');
l.className = 'hlsSegment-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'hlsSegment-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderHlsSegmentPanel=function renderHlsSegmentPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('hlsSegmentStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('hlsSegmentSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('hlsSegmentAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'hlsSegment-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'hlsSegment-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("llHlsPanel", function(){
(function(){
var panel = document.getElementById('llHlsPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'llHls-card';
var l = document.createElement('div');
l.className = 'llHls-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'llHls-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderLlHlsPanel=function renderLlHlsPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('llHlsStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('llHlsSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('llHlsAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'llHls-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'llHls-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("srtRetransmitPanel", function(){
(function(){
var panel = document.getElementById('srtRetransmitPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'srtRetransmit-card';
var l = document.createElement('div');
l.className = 'srtRetransmit-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'srtRetransmit-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSrtRetransmitPanel=function renderSrtRetransmitPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('srtRetransmitStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('srtRetransmitSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('srtRetransmitAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'srtRetransmit-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'srtRetransmit-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("webrtcLatencyPanel", function(){
(function(){
var panel = document.getElementById('webrtcLatencyPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'webrtcLatency-card';
var l = document.createElement('div');
l.className = 'webrtcLatency-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'webrtcLatency-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderWebrtcLatencyPanel=function renderWebrtcLatencyPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('webrtcLatencyStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('webrtcLatencySpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('webrtcLatencyAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'webrtcLatency-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'webrtcLatency-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("latencyBudgetPanel", function(){
(function(){
var panel = document.getElementById('latencyBudgetPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'latencyBudget-card';
var l = document.createElement('div');
l.className = 'latencyBudget-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'latencyBudget-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderLatencyBudgetPanel=function renderLatencyBudgetPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('latencyBudgetStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('latencyBudgetSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('latencyBudgetAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'latencyBudget-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'latencyBudget-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("fecOverheadPanel", function(){
(function(){
var panel = document.getElementById('fecOverheadPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'fecOverhead-card';
var l = document.createElement('div');
l.className = 'fecOverhead-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'fecOverhead-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderFecOverheadPanel=function renderFecOverheadPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('fecOverheadStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('fecOverheadSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('fecOverheadAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'fecOverhead-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'fecOverhead-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("cdnCachePanel", function(){
(function(){
var panel = document.getElementById('cdnCachePanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'cdnCache-card';
var l = document.createElement('div');
l.className = 'cdnCache-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'cdnCache-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCdnCachePanel=function renderCdnCachePanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('cdnCacheStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('cdnCacheSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('cdnCacheAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'cdnCache-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'cdnCache-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("drmLicensePanel", function(){
(function(){
var panel = document.getElementById('drmLicensePanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'drmLicense-card';
var l = document.createElement('div');
l.className = 'drmLicense-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'drmLicense-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDrmLicensePanel=function renderDrmLicensePanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('drmLicenseStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('drmLicenseSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('drmLicenseAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'drmLicense-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'drmLicense-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("watermarkStrengthPanel", function(){
(function(){
var panel = document.getElementById('watermarkStrengthPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'watermarkStrength-card';
var l = document.createElement('div');
l.className = 'watermarkStrength-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'watermarkStrength-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderWatermarkStrengthPanel=function renderWatermarkStrengthPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('watermarkStrengthStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('watermarkStrengthSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('watermarkStrengthAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'watermarkStrength-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'watermarkStrength-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("contentFingerprintPanel", function(){
(function(){
var panel = document.getElementById('contentFingerprintPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'contentFingerprint-card';
var l = document.createElement('div');
l.className = 'contentFingerprint-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'contentFingerprint-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderContentFingerprintPanel=function renderContentFingerprintPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('contentFingerprintStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('contentFingerprintSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('contentFingerprintAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'contentFingerprint-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'contentFingerprint-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("copyrightMatchPanel", function(){
(function(){
var panel = document.getElementById('copyrightMatchPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'copyrightMatch-card';
var l = document.createElement('div');
l.className = 'copyrightMatch-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'copyrightMatch-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCopyrightMatchPanel=function renderCopyrightMatchPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('copyrightMatchStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('copyrightMatchSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('copyrightMatchAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'copyrightMatch-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'copyrightMatch-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("moderationClassifyPanel", function(){
(function(){
var panel = document.getElementById('moderationClassifyPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'moderationClassify-card';
var l = document.createElement('div');
l.className = 'moderationClassify-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'moderationClassify-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderModerationClassifyPanel=function renderModerationClassifyPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('moderationClassifyStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('moderationClassifySpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('moderationClassifyAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'moderationClassify-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'moderationClassify-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("sceneTaggingPanel", function(){
(function(){
var panel = document.getElementById('sceneTaggingPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'sceneTagging-card';
var l = document.createElement('div');
l.className = 'sceneTagging-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'sceneTagging-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSceneTaggingPanel=function renderSceneTaggingPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('sceneTaggingStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('sceneTaggingSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('sceneTaggingAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'sceneTagging-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'sceneTagging-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("ocrExtractPanel", function(){
(function(){
var panel = document.getElementById('ocrExtractPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'ocrExtract-card';
var l = document.createElement('div');
l.className = 'ocrExtract-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'ocrExtract-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderOcrExtractPanel=function renderOcrExtractPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('ocrExtractStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('ocrExtractSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('ocrExtractAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'ocrExtract-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'ocrExtract-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("asrWerPanel", function(){
(function(){
var panel = document.getElementById('asrWerPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'asrWer-card';
var l = document.createElement('div');
l.className = 'asrWer-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'asrWer-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAsrWerPanel=function renderAsrWerPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('asrWerStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('asrWerSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('asrWerAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'asrWer-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'asrWer-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("speakerDiarizationPanel", function(){
(function(){
var panel = document.getElementById('speakerDiarizationPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'speakerDiarization-card';
var l = document.createElement('div');
l.className = 'speakerDiarization-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'speakerDiarization-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSpeakerDiarizationPanel=function renderSpeakerDiarizationPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('speakerDiarizationStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('speakerDiarizationSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('speakerDiarizationAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'speakerDiarization-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'speakerDiarization-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("emotionRecognizePanel", function(){
(function(){
var panel = document.getElementById('emotionRecognizePanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'emotionRecognize-card';
var l = document.createElement('div');
l.className = 'emotionRecognize-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'emotionRecognize-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderEmotionRecognizePanel=function renderEmotionRecognizePanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('emotionRecognizeStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('emotionRecognizeSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('emotionRecognizeAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'emotionRecognize-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'emotionRecognize-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("summaryCoveragePanel", function(){
(function(){
var panel = document.getElementById('summaryCoveragePanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'summaryCoverage-card';
var l = document.createElement('div');
l.className = 'summaryCoverage-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'summaryCoverage-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSummaryCoveragePanel=function renderSummaryCoveragePanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('summaryCoverageStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('summaryCoverageSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('summaryCoverageAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'summaryCoverage-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'summaryCoverage-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("keywordExtractPanel", function(){
(function(){
var panel = document.getElementById('keywordExtractPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'keywordExtract-card';
var l = document.createElement('div');
l.className = 'keywordExtract-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'keywordExtract-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderKeywordExtractPanel=function renderKeywordExtractPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('keywordExtractStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('keywordExtractSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('keywordExtractAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'keywordExtract-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'keywordExtract-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("coverScorePanel", function(){
(function(){
var panel = document.getElementById('coverScorePanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'coverScore-card';
var l = document.createElement('div');
l.className = 'coverScore-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'coverScore-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCoverScorePanel=function renderCoverScorePanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('coverScoreStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('coverScoreSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('coverScoreAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'coverScore-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'coverScore-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("titleScorePanel", function(){
(function(){
var panel = document.getElementById('titleScorePanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'titleScore-card';
var l = document.createElement('div');
l.className = 'titleScore-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'titleScore-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderTitleScorePanel=function renderTitleScorePanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('titleScoreStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('titleScoreSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('titleScoreAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'titleScore-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'titleScore-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("coldStartPanel", function(){
(function(){
var panel = document.getElementById('coldStartPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'coldStart-card';
var l = document.createElement('div');
l.className = 'coldStart-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'coldStart-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderColdStartPanel=function renderColdStartPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('coldStartStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('coldStartSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('coldStartAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'coldStart-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'coldStart-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("lbsSkinningPanel", function(){
(function(){
var panel = document.getElementById('lbsSkinningPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'lbsSkinning-card';
var l = document.createElement('div');
l.className = 'lbsSkinning-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'lbsSkinning-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderLbsSkinningPanel=function renderLbsSkinningPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('lbsSkinningStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('lbsSkinningSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('lbsSkinningAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'lbsSkinning-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'lbsSkinning-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("morphDeltaPanel", function(){
(function(){
var panel = document.getElementById('morphDeltaPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'morphDelta-card';
var l = document.createElement('div');
l.className = 'morphDelta-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'morphDelta-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMorphDeltaPanel=function renderMorphDeltaPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('morphDeltaStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('morphDeltaSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('morphDeltaAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'morphDelta-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'morphDelta-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("arkit52MapPanel", function(){
(function(){
var panel = document.getElementById('arkit52MapPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'arkit52Map-card';
var l = document.createElement('div');
l.className = 'arkit52Map-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'arkit52Map-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderArkit52MapPanel=function renderArkit52MapPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('arkit52MapStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('arkit52MapSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('arkit52MapAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'arkit52Map-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'arkit52Map-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("xpbdCompliancePanel", function(){
(function(){
var panel = document.getElementById('xpbdCompliancePanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'xpbdCompliance-card';
var l = document.createElement('div');
l.className = 'xpbdCompliance-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'xpbdCompliance-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderXpbdCompliancePanel=function renderXpbdCompliancePanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('xpbdComplianceStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('xpbdComplianceSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('xpbdComplianceAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'xpbdCompliance-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'xpbdCompliance-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("clothConstraintsPanel", function(){
(function(){
var panel = document.getElementById('clothConstraintsPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'clothConstraints-card';
var l = document.createElement('div');
l.className = 'clothConstraints-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'clothConstraints-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderClothConstraintsPanel=function renderClothConstraintsPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('clothConstraintsStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('clothConstraintsSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('clothConstraintsAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'clothConstraints-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'clothConstraints-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("hairChainLraPanel", function(){
(function(){
var panel = document.getElementById('hairChainLraPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'hairChainLra-card';
var l = document.createElement('div');
l.className = 'hairChainLra-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'hairChainLra-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderHairChainLraPanel=function renderHairChainLraPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('hairChainLraStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('hairChainLraSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('hairChainLraAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'hairChainLra-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'hairChainLra-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("ragdollLimitsPanel", function(){
(function(){
var panel = document.getElementById('ragdollLimitsPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'ragdollLimits-card';
var l = document.createElement('div');
l.className = 'ragdollLimits-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'ragdollLimits-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRagdollLimitsPanel=function renderRagdollLimitsPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('ragdollLimitsStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('ragdollLimitsSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('ragdollLimitsAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'ragdollLimits-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'ragdollLimits-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("pathArcHandheldPanel", function(){
(function(){
var panel = document.getElementById('pathArcHandheldPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'pathArcHandheld-card';
var l = document.createElement('div');
l.className = 'pathArcHandheld-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'pathArcHandheld-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPathArcHandheldPanel=function renderPathArcHandheldPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('pathArcHandheldStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('pathArcHandheldSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('pathArcHandheldAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'pathArcHandheld-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'pathArcHandheld-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("constraintWeightPanel", function(){
(function(){
var panel = document.getElementById('constraintWeightPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'constraintWeight-card';
var l = document.createElement('div');
l.className = 'constraintWeight-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'constraintWeight-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderConstraintWeightPanel=function renderConstraintWeightPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('constraintWeightStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('constraintWeightSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('constraintWeightAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'constraintWeight-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'constraintWeight-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("animLayerAdditivePanel", function(){
(function(){
var panel = document.getElementById('animLayerAdditivePanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'animLayerAdditive-card';
var l = document.createElement('div');
l.className = 'animLayerAdditive-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'animLayerAdditive-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAnimLayerAdditivePanel=function renderAnimLayerAdditivePanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('animLayerAdditiveStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('animLayerAdditiveSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('animLayerAdditiveAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'animLayerAdditive-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'animLayerAdditive-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("loopSeamPanel", function(){
(function(){
var panel = document.getElementById('loopSeamPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'loopSeam-card';
var l = document.createElement('div');
l.className = 'loopSeam-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'loopSeam-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderLoopSeamPanel=function renderLoopSeamPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('loopSeamStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('loopSeamSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('loopSeamAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'loopSeam-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'loopSeam-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("blendSpacePanel", function(){
(function(){
var panel = document.getElementById('blendSpacePanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'blendSpace-card';
var l = document.createElement('div');
l.className = 'blendSpace-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'blendSpace-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderBlendSpacePanel=function renderBlendSpacePanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('blendSpaceStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('blendSpaceSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('blendSpaceAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'blendSpace-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'blendSpace-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("stateTransitionPanel", function(){
(function(){
var panel = document.getElementById('stateTransitionPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'stateTransition-card';
var l = document.createElement('div');
l.className = 'stateTransition-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'stateTransition-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderStateTransitionPanel=function renderStateTransitionPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('stateTransitionStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('stateTransitionSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('stateTransitionAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'stateTransition-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'stateTransition-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("rootMotionPanel", function(){
(function(){
var panel = document.getElementById('rootMotionPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'rootMotion-card';
var l = document.createElement('div');
l.className = 'rootMotion-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'rootMotion-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRootMotionPanel=function renderRootMotionPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('rootMotionStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('rootMotionSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('rootMotionAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'rootMotion-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'rootMotion-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("footGroundingPanel", function(){
(function(){
var panel = document.getElementById('footGroundingPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'footGrounding-card';
var l = document.createElement('div');
l.className = 'footGrounding-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'footGrounding-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderFootGroundingPanel=function renderFootGroundingPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('footGroundingStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('footGroundingSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('footGroundingAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'footGrounding-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'footGrounding-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("gripContactPanel", function(){
(function(){
var panel = document.getElementById('gripContactPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'gripContact-card';
var l = document.createElement('div');
l.className = 'gripContact-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'gripContact-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGripContactPanel=function renderGripContactPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('gripContactStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('gripContactSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('gripContactAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'gripContact-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'gripContact-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("gazeTargetPanel", function(){
(function(){
var panel = document.getElementById('gazeTargetPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'gazeTarget-card';
var l = document.createElement('div');
l.className = 'gazeTarget-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'gazeTarget-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGazeTargetPanel=function renderGazeTargetPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('gazeTargetStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('gazeTargetSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('gazeTargetAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'gazeTarget-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'gazeTarget-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("idleBreathingPanel", function(){
(function(){
var panel = document.getElementById('idleBreathingPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'idleBreathing-card';
var l = document.createElement('div');
l.className = 'idleBreathing-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'idleBreathing-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIdleBreathingPanel=function renderIdleBreathingPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('idleBreathingStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('idleBreathingSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('idleBreathingAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'idleBreathing-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'idleBreathing-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("windTurbulencePanel", function(){
(function(){
var panel = document.getElementById('windTurbulencePanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'windTurbulence-card';
var l = document.createElement('div');
l.className = 'windTurbulence-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'windTurbulence-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderWindTurbulencePanel=function renderWindTurbulencePanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('windTurbulenceStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('windTurbulenceSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('windTurbulenceAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'windTurbulence-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'windTurbulence-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("particleLifetimePanel", function(){
(function(){
var panel = document.getElementById('particleLifetimePanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'particleLifetime-card';
var l = document.createElement('div');
l.className = 'particleLifetime-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'particleLifetime-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderParticleLifetimePanel=function renderParticleLifetimePanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('particleLifetimeStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('particleLifetimeSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('particleLifetimeAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'particleLifetime-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'particleLifetime-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("rigidSleepPanel", function(){
(function(){
var panel = document.getElementById('rigidSleepPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'rigidSleep-card';
var l = document.createElement('div');
l.className = 'rigidSleep-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'rigidSleep-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRigidSleepPanel=function renderRigidSleepPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('rigidSleepStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('rigidSleepSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('rigidSleepAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'rigidSleep-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'rigidSleep-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("solverResidualPanel", function(){
(function(){
var panel = document.getElementById('solverResidualPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'solverResidual-card';
var l = document.createElement('div');
l.className = 'solverResidual-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'solverResidual-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSolverResidualPanel=function renderSolverResidualPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('solverResidualStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('solverResidualSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('solverResidualAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'solverResidual-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'solverResidual-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("collisionMarginPanel", function(){
(function(){
var panel = document.getElementById('collisionMarginPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'collisionMargin-card';
var l = document.createElement('div');
l.className = 'collisionMargin-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'collisionMargin-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCollisionMarginPanel=function renderCollisionMarginPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('collisionMarginStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('collisionMarginSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('collisionMarginAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'collisionMargin-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'collisionMargin-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("simCachePanel", function(){
(function(){
var panel = document.getElementById('simCachePanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'simCache-card';
var l = document.createElement('div');
l.className = 'simCache-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'simCache-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSimCachePanel=function renderSimCachePanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('simCacheStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('simCacheSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('simCacheAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'simCache-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'simCache-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("toonBandsPanel", function(){
(function(){
var panel = document.getElementById('toonBandsPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'toonBands-card';
var l = document.createElement('div');
l.className = 'toonBands-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'toonBands-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderToonBandsPanel=function renderToonBandsPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('toonBandsStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('toonBandsSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('toonBandsAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'toonBands-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'toonBands-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("toonSpecRimPanel", function(){
(function(){
var panel = document.getElementById('toonSpecRimPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'toonSpecRim-card';
var l = document.createElement('div');
l.className = 'toonSpecRim-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'toonSpecRim-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderToonSpecRimPanel=function renderToonSpecRimPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('toonSpecRimStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('toonSpecRimSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('toonSpecRimAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'toonSpecRim-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'toonSpecRim-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("outlineDualPanel", function(){
(function(){
var panel = document.getElementById('outlineDualPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'outlineDual-card';
var l = document.createElement('div');
l.className = 'outlineDual-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'outlineDual-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderOutlineDualPanel=function renderOutlineDualPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('outlineDualStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('outlineDualSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('outlineDualAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'outlineDual-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'outlineDual-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("ssaoKernelPanel", function(){
(function(){
var panel = document.getElementById('ssaoKernelPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'ssaoKernel-card';
var l = document.createElement('div');
l.className = 'ssaoKernel-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'ssaoKernel-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSsaoKernelPanel=function renderSsaoKernelPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('ssaoKernelStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('ssaoKernelSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('ssaoKernelAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'ssaoKernel-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'ssaoKernel-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("ssaoDenoisePanel", function(){
(function(){
var panel = document.getElementById('ssaoDenoisePanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'ssaoDenoise-card';
var l = document.createElement('div');
l.className = 'ssaoDenoise-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'ssaoDenoise-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSsaoDenoisePanel=function renderSsaoDenoisePanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('ssaoDenoiseStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('ssaoDenoiseSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('ssaoDenoiseAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'ssaoDenoise-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'ssaoDenoise-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("volumeExtinctionPanel", function(){
(function(){
var panel = document.getElementById('volumeExtinctionPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'volumeExtinction-card';
var l = document.createElement('div');
l.className = 'volumeExtinction-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'volumeExtinction-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderVolumeExtinctionPanel=function renderVolumeExtinctionPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('volumeExtinctionStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('volumeExtinctionSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('volumeExtinctionAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'volumeExtinction-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'volumeExtinction-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("phaseHgPanel", function(){
(function(){
var panel = document.getElementById('phaseHgPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'phaseHg-card';
var l = document.createElement('div');
l.className = 'phaseHg-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'phaseHg-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPhaseHgPanel=function renderPhaseHgPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('phaseHgStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('phaseHgSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('phaseHgAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'phaseHg-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'phaseHg-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("volumeMarchCostPanel", function(){
(function(){
var panel = document.getElementById('volumeMarchCostPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'volumeMarchCost-card';
var l = document.createElement('div');
l.className = 'volumeMarchCost-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'volumeMarchCost-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderVolumeMarchCostPanel=function renderVolumeMarchCostPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('volumeMarchCostStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('volumeMarchCostSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('volumeMarchCostAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'volumeMarchCost-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'volumeMarchCost-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("reflectionProbePanel", function(){
(function(){
var panel = document.getElementById('reflectionProbePanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'reflectionProbe-card';
var l = document.createElement('div');
l.className = 'reflectionProbe-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'reflectionProbe-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderReflectionProbePanel=function renderReflectionProbePanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('reflectionProbeStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('reflectionProbeSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('reflectionProbeAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'reflectionProbe-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'reflectionProbe-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("lightProbeShPanel", function(){
(function(){
var panel = document.getElementById('lightProbeShPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'lightProbeSh-card';
var l = document.createElement('div');
l.className = 'lightProbeSh-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'lightProbeSh-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderLightProbeShPanel=function renderLightProbeShPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('lightProbeShStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('lightProbeShSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('lightProbeShAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'lightProbeSh-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'lightProbeSh-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("occlusionHizPanel", function(){
(function(){
var panel = document.getElementById('occlusionHizPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'occlusionHiz-card';
var l = document.createElement('div');
l.className = 'occlusionHiz-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'occlusionHiz-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderOcclusionHizPanel=function renderOcclusionHizPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('occlusionHizStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('occlusionHizSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('occlusionHizAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'occlusionHiz-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'occlusionHiz-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("frustumCullPanel", function(){
(function(){
var panel = document.getElementById('frustumCullPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'frustumCull-card';
var l = document.createElement('div');
l.className = 'frustumCull-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'frustumCull-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderFrustumCullPanel=function renderFrustumCullPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('frustumCullStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('frustumCullSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('frustumCullAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'frustumCull-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'frustumCull-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("lodHysteresisPanel", function(){
(function(){
var panel = document.getElementById('lodHysteresisPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'lodHysteresis-card';
var l = document.createElement('div');
l.className = 'lodHysteresis-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'lodHysteresis-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderLodHysteresisPanel=function renderLodHysteresisPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('lodHysteresisStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('lodHysteresisSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('lodHysteresisAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'lodHysteresis-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'lodHysteresis-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("tessellationPanel", function(){
(function(){
var panel = document.getElementById('tessellationPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'tessellation-card';
var l = document.createElement('div');
l.className = 'tessellation-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'tessellation-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderTessellationPanel=function renderTessellationPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('tessellationStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('tessellationSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('tessellationAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'tessellation-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'tessellation-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("instancingBatchPanel", function(){
(function(){
var panel = document.getElementById('instancingBatchPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'instancingBatch-card';
var l = document.createElement('div');
l.className = 'instancingBatch-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'instancingBatch-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderInstancingBatchPanel=function renderInstancingBatchPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('instancingBatchStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('instancingBatchSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('instancingBatchAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'instancingBatch-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'instancingBatch-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("drawcallBudgetPanel", function(){
(function(){
var panel = document.getElementById('drawcallBudgetPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'drawcallBudget-card';
var l = document.createElement('div');
l.className = 'drawcallBudget-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'drawcallBudget-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDrawcallBudgetPanel=function renderDrawcallBudgetPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('drawcallBudgetStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('drawcallBudgetSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('drawcallBudgetAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'drawcallBudget-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'drawcallBudget-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("daynightSunPanel", function(){
(function(){
var panel = document.getElementById('daynightSunPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'daynightSun-card';
var l = document.createElement('div');
l.className = 'daynightSun-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'daynightSun-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDaynightSunPanel=function renderDaynightSunPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('daynightSunStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('daynightSunSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('daynightSunAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'daynightSun-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'daynightSun-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("cloudCoverPanel", function(){
(function(){
var panel = document.getElementById('cloudCoverPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'cloudCover-card';
var l = document.createElement('div');
l.className = 'cloudCover-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'cloudCover-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCloudCoverPanel=function renderCloudCoverPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('cloudCoverStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('cloudCoverSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('cloudCoverAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'cloudCover-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'cloudCover-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("rainParticlesPanel", function(){
(function(){
var panel = document.getElementById('rainParticlesPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'rainParticles-card';
var l = document.createElement('div');
l.className = 'rainParticles-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'rainParticles-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRainParticlesPanel=function renderRainParticlesPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('rainParticlesStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('rainParticlesSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('rainParticlesAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'rainParticles-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'rainParticles-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("snowAccumPanel", function(){
(function(){
var panel = document.getElementById('snowAccumPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'snowAccum-card';
var l = document.createElement('div');
l.className = 'snowAccum-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'snowAccum-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSnowAccumPanel=function renderSnowAccumPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('snowAccumStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('snowAccumSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('snowAccumAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'snowAccum-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'snowAccum-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("heightFogPanel", function(){
(function(){
var panel = document.getElementById('heightFogPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'heightFog-card';
var l = document.createElement('div');
l.className = 'heightFog-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'heightFog-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderHeightFogPanel=function renderHeightFogPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('hfStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('hfSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('hfAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'heightFog-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'heightFog-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("exposureAdaptPanel", function(){
(function(){
var panel = document.getElementById('exposureAdaptPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'exposureAdapt-card';
var l = document.createElement('div');
l.className = 'exposureAdapt-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'exposureAdapt-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderExposureAdaptPanel=function renderExposureAdaptPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('exposureAdaptStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('exposureAdaptSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('exposureAdaptAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'exposureAdapt-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'exposureAdapt-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("vignettePanel", function(){
(function(){
var panel = document.getElementById('vignettePanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'vignette-card';
var l = document.createElement('div');
l.className = 'vignette-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'vignette-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderVignettePanel=function renderVignettePanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('vignetteStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('vignetteSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('vignetteAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'vignette-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'vignette-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("guofengScenePanel", function(){
(function(){
var panel = document.getElementById('guofengScenePanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'guofengScene-card';
var l = document.createElement('div');
l.className = 'guofengScene-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'guofengScene-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGuofengScenePanel=function renderGuofengScenePanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var badge = document.getElementById('guofengSceneStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('guofengSceneSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('guofengSceneAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'guofengScene-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length};
};
})();
  });
  reg("chromaticAberrationPanel", function(){
(function(){
var panel = document.getElementById('chromaticAberrationPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'chromaticAberration-card';
var l = document.createElement('div');
l.className = 'chromaticAberration-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'chromaticAberration-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderChromaticAberrationPanel=function renderChromaticAberrationPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('chromaticAberrationStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('chromaticAberrationSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('chromaticAberrationAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'chromaticAberration-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'chromaticAberration-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("watercolorLayersPanel", function(){
(function(){
var panel = document.getElementById('watercolorLayersPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'watercolorLayers-card';
var l = document.createElement('div');
l.className = 'watercolorLayers-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'watercolorLayers-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderWatercolorLayersPanel=function renderWatercolorLayersPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('watercolorLayersStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('watercolorLayersSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('watercolorLayersAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'watercolorLayers-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'watercolorLayers-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("edgeDarkeningPanel", function(){
(function(){
var panel = document.getElementById('edgeDarkeningPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'edgeDarkening-card';
var l = document.createElement('div');
l.className = 'edgeDarkening-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'edgeDarkening-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderEdgeDarkeningPanel=function renderEdgeDarkeningPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('edgeDarkeningStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('edgeDarkeningSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('edgeDarkeningAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'edgeDarkening-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'edgeDarkening-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("wetMaskLeadPanel", function(){
(function(){
var panel = document.getElementById('wetMaskLeadPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'wetMaskLead-card';
var l = document.createElement('div');
l.className = 'wetMaskLead-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'wetMaskLead-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderWetMaskLeadPanel=function renderWetMaskLeadPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('wetMaskLeadStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('wetMaskLeadSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('wetMaskLeadAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'wetMaskLead-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'wetMaskLead-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("capillarySqrtPanel", function(){
(function(){
var panel = document.getElementById('capillarySqrtPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'capillarySqrt-card';
var l = document.createElement('div');
l.className = 'capillarySqrt-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'capillarySqrt-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCapillarySqrtPanel=function renderCapillarySqrtPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('capillarySqrtStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('capillarySqrtSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('capillarySqrtAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'capillarySqrt-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'capillarySqrt-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("paperToothPanel", function(){
(function(){
var panel = document.getElementById('paperToothPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'paperTooth-card';
var l = document.createElement('div');
l.className = 'paperTooth-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'paperTooth-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPaperToothPanel=function renderPaperToothPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('paperToothStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('paperToothSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('paperToothAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'paperTooth-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'paperTooth-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("pigmentKmPanel", function(){
(function(){
var panel = document.getElementById('pigmentKmPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'pigmentKm-card';
var l = document.createElement('div');
l.className = 'pigmentKm-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'pigmentKm-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPigmentKmPanel=function renderPigmentKmPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('pigmentKmStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('pigmentKmSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('pigmentKmAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'pigmentKm-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'pigmentKm-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("eikonalFrontPanel", function(){
(function(){
var panel = document.getElementById('eikonalFrontPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'eikonalFront-card';
var l = document.createElement('div');
l.className = 'eikonalFront-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'eikonalFront-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderEikonalFrontPanel=function renderEikonalFrontPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('eikonalFrontStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('eikonalFrontSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('eikonalFrontAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'eikonalFront-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'eikonalFront-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("feedbackDiffusionPanel", function(){
(function(){
var panel = document.getElementById('feedbackDiffusionPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'feedbackDiffusion-card';
var l = document.createElement('div');
l.className = 'feedbackDiffusion-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'feedbackDiffusion-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderFeedbackDiffusionPanel=function renderFeedbackDiffusionPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('feedbackDiffusionStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('feedbackDiffusionSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('feedbackDiffusionAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'feedbackDiffusion-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'feedbackDiffusion-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("storyboardTimingPanel", function(){
(function(){
var panel = document.getElementById('storyboardTimingPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'storyboardTiming-card';
var l = document.createElement('div');
l.className = 'storyboardTiming-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'storyboardTiming-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderStoryboardTimingPanel=function renderStoryboardTimingPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('storyboardTimingStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('storyboardTimingSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('storyboardTimingAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'storyboardTiming-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'storyboardTiming-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("timesheetExposurePanel", function(){
(function(){
var panel = document.getElementById('timesheetExposurePanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'timesheetExposure-card';
var l = document.createElement('div');
l.className = 'timesheetExposure-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'timesheetExposure-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderTimesheetExposurePanel=function renderTimesheetExposurePanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('timesheetExposureStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('timesheetExposureSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('timesheetExposureAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'timesheetExposure-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'timesheetExposure-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("inbetweenSpacingPanel", function(){
(function(){
var panel = document.getElementById('inbetweenSpacingPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'inbetweenSpacing-card';
var l = document.createElement('div');
l.className = 'inbetweenSpacing-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'inbetweenSpacing-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderInbetweenSpacingPanel=function renderInbetweenSpacingPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('inbetweenSpacingStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('inbetweenSpacingSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('inbetweenSpacingAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'inbetweenSpacing-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'inbetweenSpacing-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("keyPoseDensityPanel", function(){
(function(){
var panel = document.getElementById('keyPoseDensityPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'keyPoseDensity-card';
var l = document.createElement('div');
l.className = 'keyPoseDensity-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'keyPoseDensity-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderKeyPoseDensityPanel=function renderKeyPoseDensityPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('keyPoseDensityStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('keyPoseDensitySpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('keyPoseDensityAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'keyPoseDensity-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'keyPoseDensity-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("layoutPerspectivePanel", function(){
(function(){
var panel = document.getElementById('layoutPerspectivePanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'layoutPerspective-card';
var l = document.createElement('div');
l.className = 'layoutPerspective-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'layoutPerspective-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderLayoutPerspectivePanel=function renderLayoutPerspectivePanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('layoutPerspectiveStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('layoutPerspectiveSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('layoutPerspectiveAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'layoutPerspective-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'layoutPerspective-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("colorModelSheetPanel", function(){
(function(){
var panel = document.getElementById('colorModelSheetPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'colorModelSheet-card';
var l = document.createElement('div');
l.className = 'colorModelSheet-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'colorModelSheet-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderColorModelSheetPanel=function renderColorModelSheetPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('colorModelSheetStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('colorModelSheetSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('colorModelSheetAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'colorModelSheet-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'colorModelSheet-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("paintCheckPanel", function(){
(function(){
var panel = document.getElementById('paintCheckPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'paintCheck-card';
var l = document.createElement('div');
l.className = 'paintCheck-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'paintCheck-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPaintCheckPanel=function renderPaintCheckPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('paintCheckStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('paintCheckSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('paintCheckAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'paintCheck-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'paintCheck-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("registrationPegPanel", function(){
(function(){
var panel = document.getElementById('registrationPegPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'registrationPeg-card';
var l = document.createElement('div');
l.className = 'registrationPeg-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'registrationPeg-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRegistrationPegPanel=function renderRegistrationPegPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('registrationPegStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('registrationPegSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('registrationPegAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'registrationPeg-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'registrationPeg-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("printRegistrationPanel", function(){
(function(){
var panel = document.getElementById('printRegistrationPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'printRegistration-card';
var l = document.createElement('div');
l.className = 'printRegistration-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'printRegistration-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPrintRegistrationPanel=function renderPrintRegistrationPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('printRegistrationStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('printRegistrationSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('printRegistrationAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'printRegistration-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'printRegistration-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("spotColorPanel", function(){
(function(){
var panel = document.getElementById('spotColorPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'spotColor-card';
var l = document.createElement('div');
l.className = 'spotColor-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'spotColor-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSpotColorPanel=function renderSpotColorPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('spotColorStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('spotColorSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('spotColorAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'spotColor-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'spotColor-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("embossFoilPanel", function(){
(function(){
var panel = document.getElementById('embossFoilPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'embossFoil-card';
var l = document.createElement('div');
l.className = 'embossFoil-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'embossFoil-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderEmbossFoilPanel=function renderEmbossFoilPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('embossFoilStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('embossFoilSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('embossFoilAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'embossFoil-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'embossFoil-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("risographLayersPanel", function(){
(function(){
var panel = document.getElementById('risographLayersPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'risographLayers-card';
var l = document.createElement('div');
l.className = 'risographLayers-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'risographLayers-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRisographLayersPanel=function renderRisographLayersPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('risographLayersStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('risographLayersSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('risographLayersAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'risographLayers-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'risographLayers-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("letterpressImpressionPanel", function(){
(function(){
var panel = document.getElementById('letterpressImpressionPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'letterpressImpression-card';
var l = document.createElement('div');
l.className = 'letterpressImpression-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'letterpressImpression-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderLetterpressImpressionPanel=function renderLetterpressImpressionPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('letterpressImpressionStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('letterpressImpressionSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('letterpressImpressionAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'letterpressImpression-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'letterpressImpression-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("screenPrintMeshPanel", function(){
(function(){
var panel = document.getElementById('screenPrintMeshPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'screenPrintMesh-card';
var l = document.createElement('div');
l.className = 'screenPrintMesh-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'screenPrintMesh-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderScreenPrintMeshPanel=function renderScreenPrintMeshPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('screenPrintMeshStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('screenPrintMeshSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('screenPrintMeshAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'screenPrintMesh-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'screenPrintMesh-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("paperGrainPanel", function(){
(function(){
var panel = document.getElementById('paperGrainPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'paperGrain-card';
var l = document.createElement('div');
l.className = 'paperGrain-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'paperGrain-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPaperGrainPanel=function renderPaperGrainPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('paperGrainStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('paperGrainSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('paperGrainAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'paperGrain-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'paperGrain-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("bookBindingPanel", function(){
(function(){
var panel = document.getElementById('bookBindingPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'bookBinding-card';
var l = document.createElement('div');
l.className = 'bookBinding-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'bookBinding-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderBookBindingPanel=function renderBookBindingPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('bookBindingStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('bookBindingSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('bookBindingAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'bookBinding-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'bookBinding-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("bpyHeadlessModelPanel", function(){
(function(){
var panel = document.getElementById('bpyHeadlessModelPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'bpyHeadlessModel-card';
var l = document.createElement('div');
l.className = 'bpyHeadlessModel-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'bpyHeadlessModel-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderBpyHeadlessModelPanel=function renderBpyHeadlessModelPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('bpyHeadlessModelStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('bpyHeadlessModelSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('bpyHeadlessModelAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'bpyHeadlessModel-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'bpyHeadlessModel-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("bpySilentFailuresPanel", function(){
(function(){
var panel = document.getElementById('bpySilentFailuresPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'bpySilentFailures-card';
var l = document.createElement('div');
l.className = 'bpySilentFailures-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'bpySilentFailures-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderBpySilentFailuresPanel=function renderBpySilentFailuresPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('bpySilentFailuresStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('bpySilentFailuresSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('bpySilentFailuresAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'bpySilentFailures-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'bpySilentFailures-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("blockoutSweepPanel", function(){
(function(){
var panel = document.getElementById('blockoutSweepPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'blockoutSweep-card';
var l = document.createElement('div');
l.className = 'blockoutSweep-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'blockoutSweep-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderBlockoutSweepPanel=function renderBlockoutSweepPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('blockoutSweepStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('blockoutSweepSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('blockoutSweepAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'blockoutSweep-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'blockoutSweep-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("geometryNodesScatterPanel", function(){
(function(){
var panel = document.getElementById('geometryNodesScatterPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'geometryNodesScatter-card';
var l = document.createElement('div');
l.className = 'geometryNodesScatter-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'geometryNodesScatter-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGeometryNodesScatterPanel=function renderGeometryNodesScatterPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('geometryNodesScatterStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('geometryNodesScatterSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('geometryNodesScatterAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'geometryNodesScatter-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'geometryNodesScatter-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("retopoEdgeflowPanel", function(){
(function(){
var panel = document.getElementById('retopoEdgeflowPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'retopoEdgeflow-card';
var l = document.createElement('div');
l.className = 'retopoEdgeflow-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'retopoEdgeflow-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRetopoEdgeflowPanel=function renderRetopoEdgeflowPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('retopoEdgeflowStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('retopoEdgeflowSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('retopoEdgeflowAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'retopoEdgeflow-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'retopoEdgeflow-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("uvTexelDensityPanel", function(){
(function(){
var panel = document.getElementById('uvTexelDensityPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'uvTexelDensity-card';
var l = document.createElement('div');
l.className = 'uvTexelDensity-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'uvTexelDensity-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderUvTexelDensityPanel=function renderUvTexelDensityPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('uvTexelDensityStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('uvTexelDensitySpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('uvTexelDensityAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'uvTexelDensity-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'uvTexelDensity-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("hatchDirectionFieldPanel", function(){
(function(){
var panel = document.getElementById('hatchDirectionFieldPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'hatchDirectionField-card';
var l = document.createElement('div');
l.className = 'hatchDirectionField-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'hatchDirectionField-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderHatchDirectionFieldPanel=function renderHatchDirectionFieldPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('hatchDirectionFieldStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('hatchDirectionFieldSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('hatchDirectionFieldAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'hatchDirectionField-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'hatchDirectionField-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("crosshatchTaperPanel", function(){
(function(){
var panel = document.getElementById('crosshatchTaperPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'crosshatchTaper-card';
var l = document.createElement('div');
l.className = 'crosshatchTaper-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'crosshatchTaper-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCrosshatchTaperPanel=function renderCrosshatchTaperPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('crosshatchTaperStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('crosshatchTaperSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('crosshatchTaperAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'crosshatchTaper-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'crosshatchTaper-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("sculptMultiresPanel", function(){
(function(){
var panel = document.getElementById('sculptMultiresPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'sculptMultires-card';
var l = document.createElement('div');
l.className = 'sculptMultires-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'sculptMultires-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSculptMultiresPanel=function renderSculptMultiresPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('sculptMultiresStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('sculptMultiresSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('sculptMultiresAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'sculptMultires-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'sculptMultires-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("brushStrokeDynamicsPanel", function(){
(function(){
var panel = document.getElementById('brushStrokeDynamicsPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'brushStrokeDynamics-card';
var l = document.createElement('div');
l.className = 'brushStrokeDynamics-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'brushStrokeDynamics-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderBrushStrokeDynamicsPanel=function renderBrushStrokeDynamicsPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('brushStrokeDynamicsStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('brushStrokeDynamicsSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('brushStrokeDynamicsAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'brushStrokeDynamics-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'brushStrokeDynamics-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("leafClusterScatterPanel", function(){
(function(){
var panel = document.getElementById('leafClusterScatterPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'leafClusterScatter-card';
var l = document.createElement('div');
l.className = 'leafClusterScatter-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'leafClusterScatter-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderLeafClusterScatterPanel=function renderLeafClusterScatterPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('leafClusterScatterStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('leafClusterScatterSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('leafClusterScatterAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'leafClusterScatter-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'leafClusterScatter-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("curveModelingSweepPanel", function(){
(function(){
var panel = document.getElementById('curveModelingSweepPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'curveModelingSweep-card';
var l = document.createElement('div');
l.className = 'curveModelingSweep-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'curveModelingSweep-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCurveModelingSweepPanel=function renderCurveModelingSweepPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('curveModelingSweepStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('curveModelingSweepSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('curveModelingSweepAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'curveModelingSweep-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'curveModelingSweep-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("modifierStackOrderPanel", function(){
(function(){
var panel = document.getElementById('modifierStackOrderPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'modifierStackOrder-card';
var l = document.createElement('div');
l.className = 'modifierStackOrder-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'modifierStackOrder-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderModifierStackOrderPanel=function renderModifierStackOrderPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('modifierStackOrderStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('modifierStackOrderSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('modifierStackOrderAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'modifierStackOrder-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'modifierStackOrder-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("booleanCleanupPanel", function(){
(function(){
var panel = document.getElementById('booleanCleanupPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'booleanCleanup-card';
var l = document.createElement('div');
l.className = 'booleanCleanup-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'booleanCleanup-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderBooleanCleanupPanel=function renderBooleanCleanupPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('booleanCleanupStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('booleanCleanupSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('booleanCleanupAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'booleanCleanup-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'booleanCleanup-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("proceduralMaterialNodesPanel", function(){
(function(){
var panel = document.getElementById('proceduralMaterialNodesPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'proceduralMaterialNodes-card';
var l = document.createElement('div');
l.className = 'proceduralMaterialNodes-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'proceduralMaterialNodes-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderProceduralMaterialNodesPanel=function renderProceduralMaterialNodesPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('proceduralMaterialNodesStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('proceduralMaterialNodesSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('proceduralMaterialNodesAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'proceduralMaterialNodes-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'proceduralMaterialNodes-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("vertexPaintMaskPanel", function(){
(function(){
var panel = document.getElementById('vertexPaintMaskPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'vertexPaintMask-card';
var l = document.createElement('div');
l.className = 'vertexPaintMask-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'vertexPaintMask-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderVertexPaintMaskPanel=function renderVertexPaintMaskPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('vertexPaintMaskStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('vertexPaintMaskSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('vertexPaintMaskAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'vertexPaintMask-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'vertexPaintMask-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("rigWeightPaintPanel", function(){
(function(){
var panel = document.getElementById('rigWeightPaintPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'rigWeightPaint-card';
var l = document.createElement('div');
l.className = 'rigWeightPaint-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'rigWeightPaint-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRigWeightPaintPanel=function renderRigWeightPaintPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('rigWeightPaintStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('rigWeightPaintSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('rigWeightPaintAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'rigWeightPaint-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'rigWeightPaint-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("shapeKeyBlendPanel", function(){
(function(){
var panel = document.getElementById('shapeKeyBlendPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'shapeKeyBlend-card';
var l = document.createElement('div');
l.className = 'shapeKeyBlend-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'shapeKeyBlend-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderShapeKeyBlendPanel=function renderShapeKeyBlendPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('shapeKeyBlendStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('shapeKeyBlendSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('shapeKeyBlendAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'shapeKeyBlend-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'shapeKeyBlend-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("greasePencilLineartPanel", function(){
(function(){
var panel = document.getElementById('greasePencilLineartPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'greasePencilLineart-card';
var l = document.createElement('div');
l.className = 'greasePencilLineart-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'greasePencilLineart-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGreasePencilLineartPanel=function renderGreasePencilLineartPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('greasePencilLineartStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('greasePencilLineartSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('greasePencilLineartAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'greasePencilLineart-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'greasePencilLineart-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("inkBrushPressurePanel", function(){
(function(){
var panel = document.getElementById('inkBrushPressurePanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'inkBrushPressure-card';
var l = document.createElement('div');
l.className = 'inkBrushPressure-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'inkBrushPressure-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderInkBrushPressurePanel=function renderInkBrushPressurePanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('inkBrushPressureStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('inkBrushPressureSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('inkBrushPressureAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'inkBrushPressure-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'inkBrushPressure-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("toonShaderRampPanel", function(){
(function(){
var panel = document.getElementById('toonShaderRampPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'toonShaderRamp-card';
var l = document.createElement('div');
l.className = 'toonShaderRamp-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'toonShaderRamp-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderToonShaderRampPanel=function renderToonShaderRampPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('toonShaderRampStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('toonShaderRampSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('toonShaderRampAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'toonShaderRamp-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'toonShaderRamp-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("hairCardAuthoringPanel", function(){
(function(){
var panel = document.getElementById('hairCardAuthoringPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'hairCardAuthoring-card';
var l = document.createElement('div');
l.className = 'hairCardAuthoring-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'hairCardAuthoring-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderHairCardAuthoringPanel=function renderHairCardAuthoringPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('hairCardAuthoringStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('hairCardAuthoringSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('hairCardAuthoringAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'hairCardAuthoring-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'hairCardAuthoring-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("clothPatternSewingPanel", function(){
(function(){
var panel = document.getElementById('clothPatternSewingPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'clothPatternSewing-card';
var l = document.createElement('div');
l.className = 'clothPatternSewing-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'clothPatternSewing-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderClothPatternSewingPanel=function renderClothPatternSewingPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('clothPatternSewingStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('clothPatternSewingSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('clothPatternSewingAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'clothPatternSewing-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'clothPatternSewing-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("sceneAssemblyCheckPanel", function(){
(function(){
var panel = document.getElementById('sceneAssemblyCheckPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'sceneAssemblyCheck-card';
var l = document.createElement('div');
l.className = 'sceneAssemblyCheck-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'sceneAssemblyCheck-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSceneAssemblyCheckPanel=function renderSceneAssemblyCheckPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('sceneAssemblyCheckStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('sceneAssemblyCheckSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('sceneAssemblyCheckAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'sceneAssemblyCheck-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'sceneAssemblyCheck-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("hdriEnvironmentRigPanel", function(){
(function(){
var panel = document.getElementById('hdriEnvironmentRigPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'hdriEnvironmentRig-card';
var l = document.createElement('div');
l.className = 'hdriEnvironmentRig-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'hdriEnvironmentRig-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderHdriEnvironmentRigPanel=function renderHdriEnvironmentRigPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('hdriEnvironmentRigStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('hdriEnvironmentRigSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('hdriEnvironmentRigAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'hdriEnvironmentRig-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'hdriEnvironmentRig-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("goboLightPatternPanel", function(){
(function(){
var panel = document.getElementById('goboLightPatternPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'goboLightPattern-card';
var l = document.createElement('div');
l.className = 'goboLightPattern-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'goboLightPattern-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGoboLightPatternPanel=function renderGoboLightPatternPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('goboLightPatternStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('goboLightPatternSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('goboLightPatternAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'goboLightPattern-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'goboLightPattern-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("lightLinkingGroupsPanel", function(){
(function(){
var panel = document.getElementById('lightLinkingGroupsPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'lightLinkingGroups-card';
var l = document.createElement('div');
l.className = 'lightLinkingGroups-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'lightLinkingGroups-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderLightLinkingGroupsPanel=function renderLightLinkingGroupsPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('lightLinkingGroupsStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('lightLinkingGroupsSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('lightLinkingGroupsAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'lightLinkingGroups-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'lightLinkingGroups-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("shadowCatcherPlanePanel", function(){
(function(){
var panel = document.getElementById('shadowCatcherPlanePanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'shadowCatcherPlane-card';
var l = document.createElement('div');
l.className = 'shadowCatcherPlane-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'shadowCatcherPlane-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderShadowCatcherPlanePanel=function renderShadowCatcherPlanePanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('shadowCatcherPlaneStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('shadowCatcherPlaneSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('shadowCatcherPlaneAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'shadowCatcherPlane-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'shadowCatcherPlane-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("renderLayerOverridePanel", function(){
(function(){
var panel = document.getElementById('renderLayerOverridePanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'renderLayerOverride-card';
var l = document.createElement('div');
l.className = 'renderLayerOverride-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'renderLayerOverride-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRenderLayerOverridePanel=function renderRenderLayerOverridePanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('renderLayerOverrideStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('renderLayerOverrideSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('renderLayerOverrideAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'renderLayerOverride-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'renderLayerOverride-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("cryptomatteIdPassPanel", function(){
(function(){
var panel = document.getElementById('cryptomatteIdPassPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'cryptomatteIdPass-card';
var l = document.createElement('div');
l.className = 'cryptomatteIdPass-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'cryptomatteIdPass-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCryptomatteIdPassPanel=function renderCryptomatteIdPassPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('cryptomatteIdPassStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('cryptomatteIdPassSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('cryptomatteIdPassAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'cryptomatteIdPass-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'cryptomatteIdPass-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("deepHoldoutCompositePanel", function(){
(function(){
var panel = document.getElementById('deepHoldoutCompositePanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'deepHoldoutComposite-card';
var l = document.createElement('div');
l.className = 'deepHoldoutComposite-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'deepHoldoutComposite-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDeepHoldoutCompositePanel=function renderDeepHoldoutCompositePanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('deepHoldoutCompositeStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('deepHoldoutCompositeSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('deepHoldoutCompositeAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'deepHoldoutComposite-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'deepHoldoutComposite-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("motionVectorPassPanel", function(){
(function(){
var panel = document.getElementById('motionVectorPassPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'motionVectorPass-card';
var l = document.createElement('div');
l.className = 'motionVectorPass-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'motionVectorPass-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMotionVectorPassPanel=function renderMotionVectorPassPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('motionVectorPassStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('motionVectorPassSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('motionVectorPassAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'motionVectorPass-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'motionVectorPass-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("aovChannelBudgetPanel", function(){
(function(){
var panel = document.getElementById('aovChannelBudgetPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'aovChannelBudget-card';
var l = document.createElement('div');
l.className = 'aovChannelBudget-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'aovChannelBudget-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAovChannelBudgetPanel=function renderAovChannelBudgetPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('aovChannelBudgetStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('aovChannelBudgetSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('aovChannelBudgetAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'aovChannelBudget-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'aovChannelBudget-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("renderDenoiseGuidePanel", function(){
(function(){
var panel = document.getElementById('renderDenoiseGuidePanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'renderDenoiseGuide-card';
var l = document.createElement('div');
l.className = 'renderDenoiseGuide-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'renderDenoiseGuide-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRenderDenoiseGuidePanel=function renderRenderDenoiseGuidePanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('renderDenoiseGuideStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('renderDenoiseGuideSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('renderDenoiseGuideAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'renderDenoiseGuide-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'renderDenoiseGuide-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("fireflyClampStrategyPanel", function(){
(function(){
var panel = document.getElementById('fireflyClampStrategyPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'fireflyClampStrategy-card';
var l = document.createElement('div');
l.className = 'fireflyClampStrategy-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'fireflyClampStrategy-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderFireflyClampStrategyPanel=function renderFireflyClampStrategyPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('fireflyClampStrategyStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('fireflyClampStrategySpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('fireflyClampStrategyAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'fireflyClampStrategy-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'fireflyClampStrategy-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("causticsPhotonBudgetPanel", function(){
(function(){
var panel = document.getElementById('causticsPhotonBudgetPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'causticsPhotonBudget-card';
var l = document.createElement('div');
l.className = 'causticsPhotonBudget-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'causticsPhotonBudget-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCausticsPhotonBudgetPanel=function renderCausticsPhotonBudgetPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('causticsPhotonBudgetStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('causticsPhotonBudgetSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('causticsPhotonBudgetAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'causticsPhotonBudget-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'causticsPhotonBudget-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("sheenFabricAuthoringPanel", function(){
(function(){
var panel = document.getElementById('sheenFabricAuthoringPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'sheenFabricAuthoring-card';
var l = document.createElement('div');
l.className = 'sheenFabricAuthoring-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'sheenFabricAuthoring-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSheenFabricAuthoringPanel=function renderSheenFabricAuthoringPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('sheenFabricAuthoringStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('sheenFabricAuthoringSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('sheenFabricAuthoringAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'sheenFabricAuthoring-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'sheenFabricAuthoring-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("clearcoatLayerAuthoringPanel", function(){
(function(){
var panel = document.getElementById('clearcoatLayerAuthoringPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'clearcoatLayerAuthoring-card';
var l = document.createElement('div');
l.className = 'clearcoatLayerAuthoring-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'clearcoatLayerAuthoring-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderClearcoatLayerAuthoringPanel=function renderClearcoatLayerAuthoringPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('clearcoatLayerAuthoringStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('clearcoatLayerAuthoringSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('clearcoatLayerAuthoringAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'clearcoatLayerAuthoring-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'clearcoatLayerAuthoring-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("anisotropyBrushedMetalPanel", function(){
(function(){
var panel = document.getElementById('anisotropyBrushedMetalPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'anisotropyBrushedMetal-card';
var l = document.createElement('div');
l.className = 'anisotropyBrushedMetal-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'anisotropyBrushedMetal-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAnisotropyBrushedMetalPanel=function renderAnisotropyBrushedMetalPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('anisotropyBrushedMetalStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('anisotropyBrushedMetalSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('anisotropyBrushedMetalAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'anisotropyBrushedMetal-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'anisotropyBrushedMetal-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("displacementMicropolygonPanel", function(){
(function(){
var panel = document.getElementById('displacementMicropolygonPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'displacementMicropolygon-card';
var l = document.createElement('div');
l.className = 'displacementMicropolygon-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'displacementMicropolygon-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDisplacementMicropolygonPanel=function renderDisplacementMicropolygonPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('displacementMicropolygonStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('displacementMicropolygonSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('displacementMicropolygonAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'displacementMicropolygon-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'displacementMicropolygon-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("normalMapTangentBasisPanel", function(){
(function(){
var panel = document.getElementById('normalMapTangentBasisPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'normalMapTangentBasis-card';
var l = document.createElement('div');
l.className = 'normalMapTangentBasis-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'normalMapTangentBasis-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderNormalMapTangentBasisPanel=function renderNormalMapTangentBasisPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('normalMapTangentBasisStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('normalMapTangentBasisSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('normalMapTangentBasisAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'normalMapTangentBasis-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'normalMapTangentBasis-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("triplanarBlendSharpnessPanel", function(){
(function(){
var panel = document.getElementById('triplanarBlendSharpnessPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'triplanarBlendSharpness-card';
var l = document.createElement('div');
l.className = 'triplanarBlendSharpness-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'triplanarBlendSharpness-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderTriplanarBlendSharpnessPanel=function renderTriplanarBlendSharpnessPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('triplanarBlendSharpnessStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('triplanarBlendSharpnessSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('triplanarBlendSharpnessAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'triplanarBlendSharpness-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'triplanarBlendSharpness-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("decalProjectionAuthoringPanel", function(){
(function(){
var panel = document.getElementById('decalProjectionAuthoringPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'decalProjectionAuthoring-card';
var l = document.createElement('div');
l.className = 'decalProjectionAuthoring-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'decalProjectionAuthoring-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDecalProjectionAuthoringPanel=function renderDecalProjectionAuthoringPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('decalProjectionAuthoringStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('decalProjectionAuthoringSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('decalProjectionAuthoringAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'decalProjectionAuthoring-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'decalProjectionAuthoring-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("parallaxOcclusionDepthPanel", function(){
(function(){
var panel = document.getElementById('parallaxOcclusionDepthPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'parallaxOcclusionDepth-card';
var l = document.createElement('div');
l.className = 'parallaxOcclusionDepth-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'parallaxOcclusionDepth-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderParallaxOcclusionDepthPanel=function renderParallaxOcclusionDepthPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('parallaxOcclusionDepthStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('parallaxOcclusionDepthSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('parallaxOcclusionDepthAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'parallaxOcclusionDepth-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'parallaxOcclusionDepth-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("groomGuideCurvesPanel", function(){
(function(){
var panel = document.getElementById('groomGuideCurvesPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'groomGuideCurves-card';
var l = document.createElement('div');
l.className = 'groomGuideCurves-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'groomGuideCurves-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGroomGuideCurvesPanel=function renderGroomGuideCurvesPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('groomGuideCurvesStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('groomGuideCurvesSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('groomGuideCurvesAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'groomGuideCurves-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'groomGuideCurves-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("strandClumpNoisePanel", function(){
(function(){
var panel = document.getElementById('strandClumpNoisePanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'strandClumpNoise-card';
var l = document.createElement('div');
l.className = 'strandClumpNoise-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'strandClumpNoise-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderStrandClumpNoisePanel=function renderStrandClumpNoisePanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('strandClumpNoiseStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('strandClumpNoiseSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('strandClumpNoiseAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'strandClumpNoise-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'strandClumpNoise-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("featherBarbAuthoringPanel", function(){
(function(){
var panel = document.getElementById('featherBarbAuthoringPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'featherBarbAuthoring-card';
var l = document.createElement('div');
l.className = 'featherBarbAuthoring-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'featherBarbAuthoring-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderFeatherBarbAuthoringPanel=function renderFeatherBarbAuthoringPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('featherBarbAuthoringStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('featherBarbAuthoringSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('featherBarbAuthoringAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'featherBarbAuthoring-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'featherBarbAuthoring-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("barkGrooveAuthoringPanel", function(){
(function(){
var panel = document.getElementById('barkGrooveAuthoringPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'barkGrooveAuthoring-card';
var l = document.createElement('div');
l.className = 'barkGrooveAuthoring-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'barkGrooveAuthoring-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderBarkGrooveAuthoringPanel=function renderBarkGrooveAuthoringPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('barkGrooveAuthoringStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('barkGrooveAuthoringSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('barkGrooveAuthoringAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'barkGrooveAuthoring-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'barkGrooveAuthoring-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("rockStrataLayeringPanel", function(){
(function(){
var panel = document.getElementById('rockStrataLayeringPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'rockStrataLayering-card';
var l = document.createElement('div');
l.className = 'rockStrataLayering-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'rockStrataLayering-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRockStrataLayeringPanel=function renderRockStrataLayeringPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('rockStrataLayeringStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('rockStrataLayeringSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('rockStrataLayeringAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'rockStrataLayering-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'rockStrataLayering-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("iceCrackNetworkPanel", function(){
(function(){
var panel = document.getElementById('iceCrackNetworkPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'iceCrackNetwork-card';
var l = document.createElement('div');
l.className = 'iceCrackNetwork-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'iceCrackNetwork-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIceCrackNetworkPanel=function renderIceCrackNetworkPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('iceCrackNetworkStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('iceCrackNetworkSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('iceCrackNetworkAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'iceCrackNetwork-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'iceCrackNetwork-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("sandDuneRipplePanel", function(){
(function(){
var panel = document.getElementById('sandDuneRipplePanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'sandDuneRipple-card';
var l = document.createElement('div');
l.className = 'sandDuneRipple-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'sandDuneRipple-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSandDuneRipplePanel=function renderSandDuneRipplePanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('sandDuneRippleStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('sandDuneRippleSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('sandDuneRippleAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'sandDuneRipple-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'sandDuneRipple-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("coralBranchGrowthPanel", function(){
(function(){
var panel = document.getElementById('coralBranchGrowthPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'coralBranchGrowth-card';
var l = document.createElement('div');
l.className = 'coralBranchGrowth-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'coralBranchGrowth-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCoralBranchGrowthPanel=function renderCoralBranchGrowthPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('coralBranchGrowthStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('coralBranchGrowthSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('coralBranchGrowthAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'coralBranchGrowth-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'coralBranchGrowth-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("mushroomCapGillPanel", function(){
(function(){
var panel = document.getElementById('mushroomCapGillPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'mushroomCapGill-card';
var l = document.createElement('div');
l.className = 'mushroomCapGill-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'mushroomCapGill-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMushroomCapGillPanel=function renderMushroomCapGillPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('mushroomCapGillStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('mushroomCapGillSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('mushroomCapGillAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'mushroomCapGill-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'mushroomCapGill-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("pineNeedleClusterPanel", function(){
(function(){
var panel = document.getElementById('pineNeedleClusterPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'pineNeedleCluster-card';
var l = document.createElement('div');
l.className = 'pineNeedleCluster-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'pineNeedleCluster-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPineNeedleClusterPanel=function renderPineNeedleClusterPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('pineNeedleClusterStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('pineNeedleClusterSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('pineNeedleClusterAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'pineNeedleCluster-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'pineNeedleCluster-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("bambooNodeJointPanel", function(){
(function(){
var panel = document.getElementById('bambooNodeJointPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'bambooNodeJoint-card';
var l = document.createElement('div');
l.className = 'bambooNodeJoint-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'bambooNodeJoint-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderBambooNodeJointPanel=function renderBambooNodeJointPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('bambooNodeJointStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('bambooNodeJointSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('bambooNodeJointAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'bambooNodeJoint-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'bambooNodeJoint-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("lotusLeafVeinPanel", function(){
(function(){
var panel = document.getElementById('lotusLeafVeinPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'lotusLeafVein-card';
var l = document.createElement('div');
l.className = 'lotusLeafVein-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'lotusLeafVein-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderLotusLeafVeinPanel=function renderLotusLeafVeinPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('lotusLeafVeinStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('lotusLeafVeinSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('lotusLeafVeinAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'lotusLeafVein-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'lotusLeafVein-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("spiderWebRadialPanel", function(){
(function(){
var panel = document.getElementById('spiderWebRadialPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'spiderWebRadial-card';
var l = document.createElement('div');
l.className = 'spiderWebRadial-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'spiderWebRadial-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSpiderWebRadialPanel=function renderSpiderWebRadialPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('spiderWebRadialStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('spiderWebRadialSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('spiderWebRadialAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'spiderWebRadial-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'spiderWebRadial-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("honeycombCellWallPanel", function(){
(function(){
var panel = document.getElementById('honeycombCellWallPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'honeycombCellWall-card';
var l = document.createElement('div');
l.className = 'honeycombCellWall-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'honeycombCellWall-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderHoneycombCellWallPanel=function renderHoneycombCellWallPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('honeycombCellWallStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('honeycombCellWallSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('honeycombCellWallAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'honeycombCellWall-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'honeycombCellWall-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("scaleArmorOverlapPanel", function(){
(function(){
var panel = document.getElementById('scaleArmorOverlapPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'scaleArmorOverlap-card';
var l = document.createElement('div');
l.className = 'scaleArmorOverlap-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'scaleArmorOverlap-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderScaleArmorOverlapPanel=function renderScaleArmorOverlapPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('scaleArmorOverlapStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('scaleArmorOverlapSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('scaleArmorOverlapAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'scaleArmorOverlap-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'scaleArmorOverlap-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("shellSpiralGrowthPanel", function(){
(function(){
var panel = document.getElementById('shellSpiralGrowthPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'shellSpiralGrowth-card';
var l = document.createElement('div');
l.className = 'shellSpiralGrowth-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'shellSpiralGrowth-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderShellSpiralGrowthPanel=function renderShellSpiralGrowthPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('shellSpiralGrowthStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('shellSpiralGrowthSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('shellSpiralGrowthAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'shellSpiralGrowth-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'shellSpiralGrowth-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("crystalClusterGrowthPanel", function(){
(function(){
var panel = document.getElementById('crystalClusterGrowthPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'crystalClusterGrowth-card';
var l = document.createElement('div');
l.className = 'crystalClusterGrowth-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'crystalClusterGrowth-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCrystalClusterGrowthPanel=function renderCrystalClusterGrowthPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('crystalClusterGrowthStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('crystalClusterGrowthSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('crystalClusterGrowthAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'crystalClusterGrowth-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'crystalClusterGrowth-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("lavaCrustPlatePanel", function(){
(function(){
var panel = document.getElementById('lavaCrustPlatePanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'lavaCrustPlate-card';
var l = document.createElement('div');
l.className = 'lavaCrustPlate-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'lavaCrustPlate-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderLavaCrustPlatePanel=function renderLavaCrustPlatePanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('lavaCrustPlateStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('lavaCrustPlateSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('lavaCrustPlateAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'lavaCrustPlate-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'lavaCrustPlate-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("snowflakeBranchSymmetryPanel", function(){
(function(){
var panel = document.getElementById('snowflakeBranchSymmetryPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'snowflakeBranchSymmetry-card';
var l = document.createElement('div');
l.className = 'snowflakeBranchSymmetry-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'snowflakeBranchSymmetry-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSnowflakeBranchSymmetryPanel=function renderSnowflakeBranchSymmetryPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('snowflakeBranchSymmetryStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('snowflakeBranchSymmetrySpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('snowflakeBranchSymmetryAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'snowflakeBranchSymmetry-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'snowflakeBranchSymmetry-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("leafVeinBranchingPanel", function(){
(function(){
var panel = document.getElementById('leafVeinBranchingPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'leafVeinBranching-card';
var l = document.createElement('div');
l.className = 'leafVeinBranching-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'leafVeinBranching-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderLeafVeinBranchingPanel=function renderLeafVeinBranchingPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('leafVeinBranchingStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('leafVeinBranchingSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('leafVeinBranchingAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'leafVeinBranching-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'leafVeinBranching-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  if (typeof window !== 'undefined' && typeof window.__dshRegisterDataShard === 'function') window.__dshRegisterDataShard(0, fns);
})();
